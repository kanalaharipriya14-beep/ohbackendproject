const mongoose = require('mongoose');
const Application = require('../models/Application');
const Opportunity = require('../models/Opportunity');
const Document = require('../models/Document');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const {
  notifyApplicationReceived,
  notifyApplicationStatusChange,
} = require('../services/notificationService');

/**
 * POST /api/applications (Student only)
 * Submits an application for an internal published opportunity.
 */
const applyForOpportunity = async (req, res, next) => {
  try {
    const {
      opportunityId,
      opportunity: opportunityAlt,
      resumeId,
      resume: resumeAlt,
      coverLetter = '',
    } = req.body;
    const targetOpportunityId = opportunityId || opportunityAlt;
    const targetResumeId = resumeId || resumeAlt || null;

    if (!targetOpportunityId || !mongoose.Types.ObjectId.isValid(targetOpportunityId)) {
      return next(new ApiError(400, 'A valid opportunityId is required.'));
    }

    const opportunity = await Opportunity.findById(targetOpportunityId);
    if (!opportunity || opportunity.status !== 'Published' || opportunity.isArchived) {
      return next(
        new ApiError(404, 'Opportunity not found or is no longer accepting applications.')
      );
    }

    // External opportunities must be submitted on their official website
    if (opportunity.sourceType === 'external') {
      return next(
        new ApiError(
          400,
          'External opportunities must be applied to on the official website. Use the External Application Tracker to record your progress.'
        )
      );
    }

    if (opportunity.deadline && new Date(opportunity.deadline) < new Date()) {
      return next(new ApiError(400, 'The application deadline for this opportunity has passed.'));
    }

    // Prevent duplicate applications by the same student
    const existingApplication = await Application.findOne({
      student: req.user._id,
      opportunity: opportunity._id,
    });
    if (existingApplication) {
      return next(new ApiError(409, 'You have already applied for this opportunity.'));
    }

    let validResumeId = null;
    if (targetResumeId) {
      if (!mongoose.Types.ObjectId.isValid(targetResumeId)) {
        return next(new ApiError(400, 'Invalid resume document ID.'));
      }
      const resumeDoc = await Document.findOne({
        _id: targetResumeId,
        user: req.user._id,
        documentType: 'resume',
      });
      if (!resumeDoc) {
        return next(new ApiError(404, 'Selected resume document was not found in your account.'));
      }
      validResumeId = resumeDoc._id;
    }

    const newApplication = await Application.create({
      student: req.user._id,
      opportunity: opportunity._id,
      resume: validResumeId,
      coverLetter: String(coverLetter || '').trim(),
      status: 'Pending',
      statusHistory: [
        {
          status: 'Pending',
          changedBy: req.user._id,
          note: 'Application submitted by student.',
        },
      ],
    });

    await notifyApplicationReceived({
      studentId: req.user._id,
      organizerId: opportunity.createdBy,
      opportunity,
      applicationId: newApplication._id,
    });

    const populatedApplication = await newApplication.populate([
      {
        path: 'opportunity',
        select: 'title organization location mode deadline category status stipend prize',
        populate: { path: 'category', select: 'name slug color icon' },
      },
      { path: 'resume', select: 'originalName fileType fileSize uploadedAt' },
    ]);

    return res.status(201).json({
      success: true,
      message: 'Application submitted successfully.',
      data: { application: populatedApplication },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/applications/my (Student only)
 */
const getMyApplications = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 50);
    const skip = (page - 1) * limit;

    const filter = { student: req.user._id };
    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }

    const [applications, total] = await Promise.all([
      Application.find(filter)
        .sort({ appliedAt: -1 })
        .skip(skip)
        .limit(limit)
        .populate({
          path: 'opportunity',
          select: 'title organization location mode deadline category status stipend prize duration',
          populate: { path: 'category', select: 'name slug color icon' },
        })
        .populate('resume', 'originalName fileType fileSize uploadedAt'),
      Application.countDocuments(filter),
    ]);

    return res.status(200).json({
      success: true,
      message: 'Your applications retrieved successfully.',
      data: {
        applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(Math.ceil(total / limit), 1),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/applications (Organizer: own opportunity applicants | Admin: all)
 */
const getApplications = async (req, res, next) => {
  try {
    const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
    const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 25, 1), 100);
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.user.role === 'organizer') {
      const ownedOpportunityIds = await Opportunity.find({ createdBy: req.user._id }).distinct('_id');
      if (req.query.opportunityId) {
        if (!mongoose.Types.ObjectId.isValid(req.query.opportunityId)) {
          return next(new ApiError(400, 'Invalid opportunityId.'));
        }
        const ownsTarget = ownedOpportunityIds.some(
          (id) => String(id) === String(req.query.opportunityId)
        );
        if (!ownsTarget) {
          return next(
            new ApiError(403, 'Forbidden: You can only view applicants for your own opportunities.')
          );
        }
        filter.opportunity = new mongoose.Types.ObjectId(req.query.opportunityId);
      } else {
        filter.opportunity = { $in: ownedOpportunityIds };
      }
    } else if (req.user.role === 'admin' && req.query.opportunityId) {
      if (mongoose.Types.ObjectId.isValid(req.query.opportunityId)) {
        filter.opportunity = new mongoose.Types.ObjectId(req.query.opportunityId);
      }
    }

    if (req.query.status && req.query.status !== 'All') {
      filter.status = req.query.status;
    }

    let applications = await Application.find(filter)
      .sort({ appliedAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('student', 'name email phone college degree branch academicYear skills profileImage bio')
      .populate({
        path: 'opportunity',
        select: 'title organization category deadline mode location createdBy',
        populate: { path: 'category', select: 'name slug color' },
      })
      .populate('resume', 'originalName fileType fileSize uploadedAt');

    if (req.query.search && req.query.search.trim()) {
      const searchText = req.query.search.trim().toLowerCase();
      applications = applications.filter(
        (applicationDoc) =>
          applicationDoc.student?.name?.toLowerCase().includes(searchText) ||
          applicationDoc.student?.email?.toLowerCase().includes(searchText) ||
          applicationDoc.student?.college?.toLowerCase().includes(searchText) ||
          applicationDoc.opportunity?.title?.toLowerCase().includes(searchText)
      );
    }

    const total = await Application.countDocuments(filter);

    return res.status(200).json({
      success: true,
      message: 'Applications retrieved successfully.',
      data: {
        applications,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(Math.ceil(total / limit), 1),
        },
      },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/applications/:id
 */
const getApplicationById = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id)
      .populate('student', 'name email phone college degree branch academicYear skills careerInterests profileImage bio')
      .populate({
        path: 'opportunity',
        select: 'title organization category deadline mode location duration stipend prize createdBy',
        populate: { path: 'category', select: 'name slug color icon' },
      })
      .populate('resume', 'originalName fileType fileSize uploadedAt');

    if (!application) {
      return next(new ApiError(404, 'Application not found.'));
    }

    const isStudentOwner = String(application.student?._id) === String(req.user._id);
    const isOpportunityOwner = String(application.opportunity?.createdBy) === String(req.user._id);
    const isAdmin = req.user.role === 'admin';

    if (!isStudentOwner && !isOpportunityOwner && !isAdmin) {
      return next(new ApiError(403, 'You are not authorized to view this application.'));
    }

    if (isOpportunityOwner && req.user.role === 'organizer') {
      const freshOrganizer = await User.findById(req.user._id).select(
        'isVerified verificationStatus isActive'
      );
      if (
        !freshOrganizer ||
        !freshOrganizer.isActive ||
        !freshOrganizer.isVerified ||
        freshOrganizer.verificationStatus !== 'verified'
      ) {
        return next(
          new ApiError(
            403,
            'Your organization must be approved by an administrator before you can perform this action.'
          )
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: 'Application retrieved successfully.',
      data: { application },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * PATCH /api/applications/:id/status (Owner Organizer / Admin)
 */
const updateApplicationStatus = async (req, res, next) => {
  try {
    const { status, note = '' } = req.body;
    const allowedStatuses = ['Pending', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'];

    if (!allowedStatuses.includes(status)) {
      return next(
        new ApiError(
          422,
          `Invalid status. Organizers and admins can set status to: ${allowedStatuses.join(', ')}.`
        )
      );
    }

    const application = await Application.findById(req.params.id).populate('opportunity');
    if (!application) {
      return next(new ApiError(404, 'Application not found.'));
    }

    if (application.status === 'Withdrawn') {
      return next(new ApiError(400, 'Cannot update a withdrawn application.'));
    }

    const isOpportunityOwner = String(application.opportunity?.createdBy) === String(req.user._id);
    if (!isOpportunityOwner && req.user.role !== 'admin') {
      return next(
        new ApiError(
          403,
          'Forbidden: You can only update applications for opportunities that you created.'
        )
      );
    }

    application.status = status;
    if (note) {
      application.organizerNote = String(note).trim();
    }
    application.statusHistory.push({
      status,
      changedBy: req.user._id,
      note: String(note || `Status updated to ${status}`).trim(),
    });

    await application.save();

    await notifyApplicationStatusChange({
      studentId: application.student,
      opportunity: application.opportunity,
      applicationId: application._id,
      status,
      note: String(note || '').trim(),
    });

    const populatedApplication = await application.populate([
      { path: 'student', select: 'name email college degree branch profileImage' },
      { path: 'opportunity', select: 'title organization deadline' },
      { path: 'resume', select: 'originalName fileType fileSize uploadedAt' },
    ]);

    return res.status(200).json({
      success: true,
      message: `Application status updated to ${status}.`,
      data: { application: populatedApplication },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/applications/:id (Student withdraws own application / Admin deletes)
 */
const withdrawOrDeleteApplication = async (req, res, next) => {
  try {
    const application = await Application.findById(req.params.id).populate('opportunity');
    if (!application) {
      return next(new ApiError(404, 'Application not found.'));
    }

    if (req.user.role === 'student') {
      if (String(application.student) !== String(req.user._id)) {
        return next(new ApiError(403, 'Forbidden: You can only withdraw your own applications.'));
      }
      if (['Accepted', 'Rejected'].includes(application.status)) {
        return next(
          new ApiError(400, `Cannot withdraw an application that is already ${application.status}.`)
        );
      }
      application.status = 'Withdrawn';
      application.statusHistory.push({
        status: 'Withdrawn',
        changedBy: req.user._id,
        note: 'Application withdrawn by student.',
      });
      await application.save();

      return res.status(200).json({
        success: true,
        message: 'Application withdrawn successfully.',
        data: { application },
      });
    }

    if (req.user.role === 'admin') {
      await application.deleteOne();
      return res.status(200).json({
        success: true,
        message: 'Application deleted successfully.',
        data: null,
      });
    }

    return next(new ApiError(403, 'Organizers cannot delete student applications.'));
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  applyForOpportunity,
  getMyApplications,
  getApplications,
  getApplicationById,
  updateApplicationStatus,
  withdrawOrDeleteApplication,
};
