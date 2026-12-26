const Opportunity = require('../models/Opportunity');
const Category = require('../models/Category');
const User = require('../models/User');
const Application = require('../models/Application');
const SavedOpportunity = require('../models/SavedOpportunity');
const ExternalApplication = require('../models/ExternalApplication');
const ApiError = require('../utils/ApiError');
const { buildOpportunityFilter, getOpportunitySort } = require('../services/opportunityService');
const { computeMatch, getRecommendationsForStudent } = require('../services/recommendationService');

// Convert comma-separated string or array of skills into a clean unique array
const parseSkills = (rawSkills) => {
  if (Array.isArray(rawSkills)) {
    return [...new Set(rawSkills.map((skill) => String(skill).trim()).filter(Boolean))];
  }
  if (typeof rawSkills === 'string') {
    return [
      ...new Set(
        rawSkills
          .split(',')
          .map((skill) => skill.trim())
          .filter(Boolean)
      ),
    ];
  }
  return [];
};

/**
 * GET /api/opportunities
 * Discovery endpoint with server-side search, filter, sort, and pagination.
 * Supports `mine=true` for authenticated organizers to manage their own listings.
 */
const getOpportunities = async (req, res, next) => {
  try {
    // 1. Extract and clamp pagination values
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 9, 1), 50);
    const skip = (page - 1) * limit;

    const isMine = req.query.mine === 'true';
    let includeNonPublished = false;

    if (isMine) {
      if (!req.user || (req.user.role !== 'organizer' && req.user.role !== 'admin')) {
        return next(new ApiError(403, 'Only organizers or admins can filter by mine=true.'));
      }
      req.query.createdBy = String(req.user._id);
      includeNonPublished = true;
    } else if (req.user?.role === 'admin' && req.query.includeAll === 'true') {
      includeNonPublished = true;
    }

    // 2. Build safe MongoDB filter and sort objects from query parameters
    const filter = await buildOpportunityFilter(req.query, { includeNonPublished });

    // Hide internal opportunities created by unverified, rejected, or suspended organizers
    // while allowing admin-approved external opportunities to remain visible.
    if (!includeNonPublished) {
      const activeCreatorIds = await User.find({
        $or: [
          { role: 'admin', isActive: true },
          {
            role: 'organizer',
            isVerified: true,
            verificationStatus: 'verified',
            isActive: true,
          },
        ],
      }).distinct('_id');

      if (!filter.createdBy) {
        filter.$and = [
          ...(filter.$and || []),
          {
            $or: [
              { sourceType: 'external', reviewStatus: 'Approved' },
              { sourceType: { $ne: 'external' }, createdBy: { $in: activeCreatorIds } },
            ],
          },
        ];
      }
    }

    const sortOptions = getOpportunitySort(req.query.sort);

    // 3. Query paginated documents and total count in parallel
    const [opportunities, total] = await Promise.all([
      Opportunity.find(filter)
        .sort(sortOptions)
        .skip(skip)
        .limit(limit)
        .populate('category', 'name slug icon color')
        .populate('createdBy', 'name organizationName organizationLogo isVerified verificationStatus'),
      Opportunity.countDocuments(filter),
    ]);

    let savedIdSet = new Set();
    let appliedIdSet = new Set();
    let externalAppStatusMap = {};
    let applicantCountMap = {};

    // Attach student-specific saved/applied/tracker flags and match scores
    if (req.user?.role === 'student' && opportunities.length > 0) {
      const opportunityIds = opportunities.map((item) => item._id);
      const [savedDocs, appliedDocs, externalAppDocs] = await Promise.all([
        SavedOpportunity.find({ student: req.user._id, opportunity: { $in: opportunityIds } }).select('opportunity'),
        Application.find({ student: req.user._id, opportunity: { $in: opportunityIds } }).select('opportunity'),
        ExternalApplication.find({ student: req.user._id, opportunity: { $in: opportunityIds } }).select('opportunity status'),
      ]);
      savedIdSet = new Set(savedDocs.map((doc) => String(doc.opportunity)));
      appliedIdSet = new Set(appliedDocs.map((doc) => String(doc.opportunity)));
      externalAppStatusMap = Object.fromEntries(
        externalAppDocs.map((doc) => [String(doc.opportunity), doc.status])
      );
    }

    if ((isMine || req.user?.role === 'admin') && opportunities.length > 0) {
      const opportunityIds = opportunities.map((item) => item._id);
      const countRows = await Application.aggregate([
        { $match: { opportunity: { $in: opportunityIds } } },
        { $group: { _id: '$opportunity', count: { $sum: 1 } } },
      ]);
      applicantCountMap = Object.fromEntries(
        countRows.map((row) => [String(row._id), row.count])
      );
    }

    const enrichedOpportunities = opportunities.map((item) => {
      const json = item.toJSON();
      if (req.user?.role === 'student') {
        json.isSaved = savedIdSet.has(String(item._id));
        json.hasApplied = appliedIdSet.has(String(item._id));
        json.externalApplicationStatus = externalAppStatusMap[String(item._id)] || null;
        json.recommendation = computeMatch(req.user, item);
      }
      if (isMine || req.user?.role === 'admin') {
        json.applicantCount = applicantCountMap[String(item._id)] || 0;
      }
      return json;
    });

    return res.status(200).json({
      success: true,
      message: 'Opportunities retrieved successfully.',
      data: {
        opportunities: enrichedOpportunities,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(Math.ceil(total / limit), 1),
          hasNextPage: page * limit < total,
          hasPrevPage: page > 1,
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/opportunities/:id
 * Retrieves a single opportunity with creator, visibility, and student state checks.
 */
const getOpportunityById = async (req, res, next) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id)
      .populate('category', 'name slug icon color')
      .populate(
        'createdBy',
        'name email role organizationName organizationType organizationWebsite organizationDescription organizationLogo isVerified verificationStatus isActive'
      );

    if (!opportunity) {
      return next(new ApiError(404, 'Opportunity not found.'));
    }

    const isOwner = req.user && String(opportunity.createdBy?._id) === String(req.user._id);
    const isAdmin = req.user?.role === 'admin';
    const isExternal = opportunity.sourceType === 'external';
    const isReviewApproved = !opportunity.reviewStatus || opportunity.reviewStatus === 'Approved';
    const creator = opportunity.createdBy;
    const creatorIsPubliclyActive =
      isExternal ||
      creator?.role === 'admin' ||
      (creator?.isVerified === true &&
        creator?.verificationStatus === 'verified' &&
        creator?.isActive !== false);

    if (
      (opportunity.status !== 'Published' || !isReviewApproved || opportunity.isArchived || !creatorIsPubliclyActive) &&
      !isOwner &&
      !isAdmin
    ) {
      return next(new ApiError(404, 'Opportunity not found or not currently published.'));
    }

    // Increment views asynchronously for public (non-owner) visits
    if (!isOwner) {
      Opportunity.updateOne({ _id: opportunity._id }, { $inc: { viewsCount: 1 } }).catch(() => {});
    }

    const payload = opportunity.toJSON();

    if (req.user?.role === 'student') {
      const [savedDoc, existingApplication, externalApplication] = await Promise.all([
        SavedOpportunity.findOne({ student: req.user._id, opportunity: opportunity._id }),
        Application.findOne({ student: req.user._id, opportunity: opportunity._id }).select('status appliedAt'),
        isExternal
          ? ExternalApplication.findOne({ student: req.user._id, opportunity: opportunity._id })
          : Promise.resolve(null),
      ]);
      payload.isSaved = Boolean(savedDoc);
      payload.savedId = savedDoc ? savedDoc._id : null;
      payload.hasApplied = Boolean(existingApplication);
      payload.myApplication = existingApplication || null;
      payload.externalApplication = externalApplication || null;
      payload.recommendation = computeMatch(req.user, opportunity);
    }

    if (isOwner || isAdmin) {
      payload.applicantCount = await Application.countDocuments({ opportunity: opportunity._id });
    }

    return res.status(200).json({
      success: true,
      message: 'Opportunity retrieved successfully.',
      data: { opportunity: payload },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * POST /api/opportunities (Verified Organizer / Admin)
 */
const createOpportunity = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      organization,
      requiredSkills,
      eligibility,
      location,
      mode,
      paymentType = 'Paid',
      stipend = '',
      prize = '',
      duration = '',
      openings = 1,
      deadline,
      instructions = '',
      status = 'Draft',
      isFeatured = false,
    } = req.body;

    const categoryDoc = await Category.findById(category);
    if (!categoryDoc) {
      return next(new ApiError(400, 'Selected category does not exist.'));
    }

    const deadlineDate = new Date(deadline);
    if (Number.isNaN(deadlineDate.getTime()) || deadlineDate <= new Date()) {
      return next(new ApiError(422, 'Application deadline must be a valid future date.'));
    }

    const allowedInitialStatuses =
      req.user.role === 'admin'
        ? ['Draft', 'Published', 'Unpublished', 'Closed', 'Rejected']
        : ['Draft', 'Published'];
    const finalStatus = allowedInitialStatuses.includes(status) ? status : 'Draft';

    const newOpportunity = await Opportunity.create({
      title: title.trim(),
      description: description.trim(),
      category: categoryDoc._id,
      organization: (organization || req.user.organizationName || req.user.name).trim(),
      createdBy: req.user._id,
      requiredSkills: parseSkills(requiredSkills),
      eligibility: eligibility.trim(),
      location: location.trim(),
      mode,
      paymentType,
      stipend: String(stipend || '').trim(),
      prize: String(prize || '').trim(),
      duration: String(duration || '').trim(),
      openings: Math.max(parseInt(openings, 10) || 1, 1),
      deadline: deadlineDate,
      instructions: String(instructions || '').trim(),
      status: finalStatus,
      isFeatured: req.user.role === 'admin' ? Boolean(isFeatured) : false,
      sourceType: 'internal',
      sourceName: 'OpportunityHub Recruiter',
      importMethod: 'recruiter',
      reviewStatus: 'Approved',
    });

    const populatedOpportunity = await newOpportunity.populate([
      { path: 'category', select: 'name slug icon color' },
      { path: 'createdBy', select: 'name organizationName isVerified verificationStatus' },
    ]);

    return res.status(201).json({
      success: true,
      message:
        finalStatus === 'Published'
          ? 'Opportunity published successfully.'
          : 'Opportunity saved as draft successfully.',
      data: { opportunity: populatedOpportunity },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PUT /api/opportunities/:id (Owner Organizer / Admin)
 */
const updateOpportunity = async (req, res, next) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) {
      return next(new ApiError(404, 'Opportunity not found.'));
    }

    // Ownership check: prevent one organizer from editing another organizer's listing
    const isOwner = String(opportunity.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return next(new ApiError(403, 'Forbidden: You can only edit opportunities that you created.'));
    }

    const editableTextFields = [
      'title',
      'description',
      'organization',
      'eligibility',
      'location',
      'mode',
      'paymentType',
      'stipend',
      'prize',
      'duration',
      'instructions',
    ];

    for (const field of editableTextFields) {
      if (req.body[field] !== undefined) {
        opportunity[field] = String(req.body[field]).trim();
      }
    }

    if (req.body.category !== undefined) {
      const categoryDoc = await Category.findById(req.body.category);
      if (!categoryDoc) {
        return next(new ApiError(400, 'Selected category does not exist.'));
      }
      opportunity.category = categoryDoc._id;
    }

    if (req.body.requiredSkills !== undefined) {
      opportunity.requiredSkills = parseSkills(req.body.requiredSkills);
    }

    if (req.body.openings !== undefined) {
      opportunity.openings = Math.max(parseInt(req.body.openings, 10) || 1, 1);
    }

    if (req.body.deadline !== undefined) {
      const deadlineDate = new Date(req.body.deadline);
      if (Number.isNaN(deadlineDate.getTime())) {
        return next(new ApiError(422, 'Deadline must be a valid date.'));
      }
      opportunity.deadline = deadlineDate;
    }

    if (req.body.status !== undefined) {
      const allowedStatuses =
        req.user.role === 'admin'
          ? ['Draft', 'Published', 'Unpublished', 'Closed', 'Rejected']
          : ['Draft', 'Published', 'Unpublished', 'Closed'];
      if (!allowedStatuses.includes(req.body.status)) {
        return next(new ApiError(400, 'Invalid status value for your role.'));
      }
      opportunity.status = req.body.status;
    }

    if (req.user.role === 'admin' && req.body.isFeatured !== undefined) {
      opportunity.isFeatured = Boolean(req.body.isFeatured);
    }

    await opportunity.save();

    const populatedOpportunity = await opportunity.populate([
      { path: 'category', select: 'name slug icon color' },
      { path: 'createdBy', select: 'name organizationName isVerified verificationStatus' },
    ]);

    return res.status(200).json({
      success: true,
      message: 'Opportunity updated successfully.',
      data: { opportunity: populatedOpportunity },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/opportunities/:id/status (Owner Organizer / Admin)
 */
const updateOpportunityStatus = async (req, res, next) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) {
      return next(new ApiError(404, 'Opportunity not found.'));
    }

    const isOwner = String(opportunity.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return next(
        new ApiError(403, 'Forbidden: You can only update status for your own opportunities.')
      );
    }

    const { status, isFeatured } = req.body;
    const allowedStatuses =
      req.user.role === 'admin'
        ? ['Draft', 'Published', 'Unpublished', 'Closed', 'Rejected']
        : ['Draft', 'Published', 'Unpublished', 'Closed'];

    if (status !== undefined) {
      if (!allowedStatuses.includes(status)) {
        return next(new ApiError(400, 'Invalid status transition.'));
      }
      opportunity.status = status;
    }

    if (req.user.role === 'admin' && isFeatured !== undefined) {
      opportunity.isFeatured = Boolean(isFeatured);
    }

    await opportunity.save();

    return res.status(200).json({
      success: true,
      message: `Opportunity status updated to ${opportunity.status}.`,
      data: { opportunity },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/opportunities/:id (Owner Organizer / Admin)
 */
const deleteOpportunity = async (req, res, next) => {
  try {
    const opportunity = await Opportunity.findById(req.params.id);
    if (!opportunity) {
      return next(new ApiError(404, 'Opportunity not found.'));
    }

    const isOwner = String(opportunity.createdBy) === String(req.user._id);
    if (!isOwner && req.user.role !== 'admin') {
      return next(new ApiError(403, 'Forbidden: You can only delete opportunities that you created.'));
    }

    await Promise.all([
      Application.deleteMany({ opportunity: opportunity._id }),
      SavedOpportunity.deleteMany({ opportunity: opportunity._id }),
      opportunity.deleteOne(),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Opportunity and related records deleted successfully.',
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/opportunities/recommendations (Student only)
 * Calculates deterministic skill/interest/branch matching scores.
 */
const getRecommendations = async (req, res, next) => {
  try {
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 12, 1), 30);
    const recommendations = await getRecommendationsForStudent(req.user, limit);

    return res.status(200).json({
      success: true,
      message: 'Personalized recommendations calculated from your profile.',
      data: { recommendations },
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  getOpportunities,
  getOpportunityById,
  createOpportunity,
  updateOpportunity,
  updateOpportunityStatus,
  deleteOpportunity,
  getRecommendations,
};
