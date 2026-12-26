const OpportunitySubmission = require('../models/OpportunitySubmission');
const Opportunity = require('../models/Opportunity');
const Category = require('../models/Category');
const ImportLog = require('../models/ImportLog');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { assertSafePublicUrl, normalizeUrl } = require('../utils/urlSecurity');
const { findDuplicateOpportunity } = require('../services/externalSyncService');
const { createNotification, notifyAdmins } = require('../services/notificationService');

/**
 * POST /api/submissions (Student)
 */
const createSubmission = asyncHandler(async (req, res) => {
  const {
    title,
    organization,
    category,
    officialURL,
    deadline,
    location = 'Online / Not specified',
    mode = 'Remote',
    additionalInfo = '',
  } = req.body;

  await assertSafePublicUrl(officialURL);

  const catDoc = await Category.findById(category);
  if (!catDoc) throw new ApiError(400, 'Selected category does not exist.');

  const normUrl = normalizeUrl(officialURL);

  // Prevent duplicates in existing opportunities AND pending submissions
  const [dupOpp, dupSub] = await Promise.all([
    findDuplicateOpportunity({ normalizedSourceURL: normUrl, organization, title }),
    OpportunitySubmission.findOne({ normalizedURL: normUrl, status: 'Pending Review' }),
  ]);

  if (dupOpp) {
    throw new ApiError(409, 'This opportunity is already listed on OpportunityHub.');
  }
  if (dupSub) {
    throw new ApiError(409, 'This opportunity URL has already been submitted and is pending admin review.');
  }

  let deadlineDate = null;
  if (deadline) {
    const dt = new Date(deadline);
    if (Number.isNaN(dt.getTime())) throw new ApiError(422, 'Deadline must be a valid date.');
    deadlineDate = dt;
  }

  const submission = await OpportunitySubmission.create({
    submittedBy: req.user._id,
    title: title.trim(),
    organization: organization.trim(),
    category: catDoc._id,
    officialURL: officialURL.trim(),
    normalizedURL: normUrl,
    deadline: deadlineDate,
    location: String(location || '').trim(),
    mode: ['Remote', 'Hybrid', 'Onsite'].includes(mode) ? mode : 'Remote',
    additionalInfo: String(additionalInfo || '').trim(),
    status: 'Pending Review',
  });

  await notifyAdmins({
    title: 'New Community Opportunity Suggestion',
    message: `${req.user.name} suggested "${submission.title}" by ${submission.organization} for admin review.`,
    type: 'announcement',
  });

  res.status(201).json({
    success: true,
    message: 'Thank you! Your opportunity suggestion has been submitted for admin review.',
    data: { submission },
  });
});

/**
 * GET /api/submissions/my (Student)
 */
const getMySubmissions = asyncHandler(async (req, res) => {
  const submissions = await OpportunitySubmission.find({ submittedBy: req.user._id })
    .sort({ createdAt: -1 })
    .populate('category', 'name slug color');

  res.status(200).json({
    success: true,
    message: 'Your submitted opportunities retrieved successfully.',
    data: { submissions },
  });
});

/**
 * GET /api/submissions (Admin)
 */
const getAllSubmissions = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }

  const submissions = await OpportunitySubmission.find(filter)
    .sort({ createdAt: -1 })
    .populate('submittedBy', 'name email college')
    .populate('category', 'name slug color')
    .populate('reviewedBy', 'name email');

  res.status(200).json({
    success: true,
    message: 'Community submissions retrieved successfully.',
    data: { submissions },
  });
});

/**
 * PATCH /api/submissions/:id/review (Admin)
 */
const reviewSubmission = asyncHandler(async (req, res) => {
  const { action, adminNote = '' } = req.body;
  if (!['approve', 'reject'].includes(action)) {
    throw new ApiError(422, 'Action must be "approve" or "reject".');
  }

  const submission = await OpportunitySubmission.findById(req.params.id);
  if (!submission) throw new ApiError(404, 'Submission not found.');
  if (submission.status !== 'Pending Review') {
    throw new ApiError(400, `This submission has already been ${submission.status.toLowerCase()}.`);
  }

  const now = new Date();
  submission.reviewedBy = req.user._id;
  submission.reviewedAt = now;
  submission.adminNote = String(adminNote || '').trim();

  if (action === 'approve') {
    const opp = await Opportunity.create({
      title: submission.title,
      organization: submission.organization,
      category: submission.category,
      description: submission.additionalInfo || 'Community-suggested external opportunity. Refer to the official link for complete details.',
      eligibility: 'Refer to the official application link for eligibility details.',
      location: submission.location || 'Online / Not specified',
      mode: submission.mode || 'Remote',
      deadline: submission.deadline,
      createdBy: req.user._id,
      sourceType: 'external',
      sourceName: 'Community Submission',
      sourceURL: submission.officialURL,
      normalizedSourceURL: submission.normalizedURL,
      externalApplyURL: submission.officialURL,
      sourceAttribution: 'Suggested by the OpportunityHub student community & reviewed by Admin.',
      importedAt: now,
      lastVerifiedAt: now,
      importMethod: 'community_submission',
      reviewStatus: 'Approved',
      status: submission.deadline && submission.deadline < now ? 'Closed' : 'Published',
      reviewedBy: req.user._id,
      reviewedAt: now,
    });

    submission.status = 'Approved';
    submission.publishedOpportunity = opp._id;
    await submission.save();

    await ImportLog.create({
      sourceName: 'Community Submission',
      importMethod: 'community_submission',
      triggeredBy: req.user._id,
      startedAt: now,
      finishedAt: new Date(),
      status: 'success',
      totalRecords: 1,
      validRecords: 1,
      importedCount: 1,
    });

    await createNotification({
      user: submission.submittedBy,
      title: 'Suggestion Approved & Published!',
      message: `Your suggested opportunity "${submission.title}" has been approved and published on OpportunityHub.`,
      type: 'announcement',
      relatedOpportunity: opp._id,
    });

    return res.status(200).json({
      success: true,
      message: 'Submission approved and published as an external opportunity.',
      data: { submission, opportunity: opp },
    });
  }

  submission.status = 'Rejected';
  await submission.save();

  await createNotification({
    user: submission.submittedBy,
    title: 'Opportunity Suggestion Declined',
    message: adminNote
      ? `Your suggested opportunity "${submission.title}" was declined. Note: ${adminNote}`
      : `Your suggested opportunity "${submission.title}" was declined by the admin team.`,
    type: 'system',
  });

  res.status(200).json({
    success: true,
    message: 'Submission rejected.',
    data: { submission },
  });
});

module.exports = {
  createSubmission,
  getMySubmissions,
  getAllSubmissions,
  reviewSubmission,
};
