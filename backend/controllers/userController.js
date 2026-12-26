const User = require('../models/User');
const Document = require('../models/Document');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { notifyAdmins, createNotification } = require('../services/notificationService');

const normalizeStringArray = (val) => {
  if (Array.isArray(val)) {
    return [...new Set(val.map((item) => String(item).trim()).filter(Boolean))];
  }
  if (typeof val === 'string') {
    return [
      ...new Set(
        val
          .split(',')
          .map((item) => item.trim())
          .filter(Boolean)
      ),
    ];
  }
  return undefined;
};

/**
 * GET /api/users/profile
 */
const getProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const documents = await Document.find({ user: user._id }).sort({ uploadedAt: -1 });
  const userObj = user.toJSON();
  userObj.profileCompletion = user.calculateProfileCompletion();

  res.status(200).json({
    success: true,
    message: 'Profile retrieved successfully.',
    data: {
      user: userObj,
      documents,
    },
  });
});

/**
 * PUT /api/users/profile
 */
const updateProfile = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const allowedCommon = ['name', 'phone', 'bio'];
  for (const field of allowedCommon) {
    if (req.body[field] !== undefined) {
      user[field] = String(req.body[field]).trim();
    }
  }

  if (user.role === 'student') {
    const studentFields = ['college', 'degree', 'branch', 'academicYear'];
    for (const field of studentFields) {
      if (req.body[field] !== undefined) {
        user[field] = String(req.body[field]).trim();
      }
    }
    if (req.body.skills !== undefined) {
      const parsed = normalizeStringArray(req.body.skills);
      if (parsed) user.skills = parsed.slice(0, 30);
    }
    if (req.body.careerInterests !== undefined) {
      const parsed = normalizeStringArray(req.body.careerInterests);
      if (parsed) user.careerInterests = parsed.slice(0, 20);
    }
  }

  if (user.role === 'organizer') {
    const orgFields = [
      'organizationName',
      'organizationType',
      'organizationWebsite',
      'organizationDescription',
    ];
    for (const field of orgFields) {
      if (req.body[field] !== undefined) {
        user[field] = String(req.body[field]).trim();
      }
    }
  }

  await user.save();

  const updated = user.toJSON();
  updated.profileCompletion = user.calculateProfileCompletion();

  res.status(200).json({
    success: true,
    message: 'Profile updated successfully.',
    data: { user: updated },
  });
});

/**
 * GET /api/users/:id
 * Controlled profile access: self, admin, or organizer viewing an applicant to their own opportunity.
 */
const getUserById = asyncHandler(async (req, res) => {
  const targetId = req.params.id;
  const requester = req.user;

  const isSelf = String(requester._id) === String(targetId);
  const isAdmin = requester.role === 'admin';

  if (!isSelf && !isAdmin) {
    if (requester.role === 'organizer') {
      const freshOrg = await User.findById(requester._id).select('isVerified verificationStatus isActive');
      if (!freshOrg || !freshOrg.isActive || !freshOrg.isVerified || freshOrg.verificationStatus !== 'verified') {
        throw new ApiError(403, 'Your organization must be approved by an administrator before you can perform this action.');
      }
      const myOppIds = await Opportunity.find({ createdBy: requester._id }).distinct('_id');
      const hasApplied = await Application.exists({
        student: targetId,
        opportunity: { $in: myOppIds },
      });
      if (!hasApplied) {
        throw new ApiError(403, 'You can only view profiles of students who applied to your opportunities.');
      }
    } else {
      throw new ApiError(403, 'You are not authorized to view this profile.');
    }
  }

  const user = await User.findById(targetId);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const documents = await Document.find({
    user: targetId,
    documentType: { $in: ['resume', 'certificate'] },
  }).sort({ uploadedAt: -1 });

  res.status(200).json({
    success: true,
    message: 'User profile retrieved successfully.',
    data: {
      user: user.toJSON(),
      documents,
    },
  });
});

/**
 * GET /api/users/dashboard/student
 * Returns real MongoDB dashboard metrics, recent notifications, deadlines, and recommendations.
 */
const getStudentDashboard = asyncHandler(async (req, res) => {
  const studentId = req.user._id;
  const user = await User.findById(studentId);
  const SavedOpportunity = require('../models/SavedOpportunity');
  const Notification = require('../models/Notification');

  const [
    statusBreakdown,
    recentApplications,
    savedCount,
    unreadNotifications,
    recentNotifications,
    appliedOppIds,
  ] = await Promise.all([
    Application.aggregate([
      { $match: { student: studentId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({ student: studentId })
      .sort({ appliedAt: -1 })
      .limit(5)
      .populate({
        path: 'opportunity',
        select: 'title organization location mode deadline category status stipend prize',
        populate: { path: 'category', select: 'name slug color icon' },
      }),
    SavedOpportunity.countDocuments({ student: studentId }),
    Notification.countDocuments({ user: studentId, isRead: false }),
    Notification.find({ user: studentId }).sort({ createdAt: -1 }).limit(5),
    Application.find({ student: studentId }).distinct('opportunity'),
  ]);

  const counts = {
    total: 0,
    Pending: 0,
    'Under Review': 0,
    Shortlisted: 0,
    Accepted: 0,
    Rejected: 0,
    Withdrawn: 0,
  };
  for (const row of statusBreakdown) {
    counts[row._id] = row.count;
    counts.total += row.count;
  }

  const now = new Date();
  const twoWeeks = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

  // Only show listings that students are actually allowed to view
  const activeCreatorIds = await User.find({
    $or: [
      { role: 'admin', isActive: true },
      { role: 'organizer', isVerified: true, verificationStatus: 'verified', isActive: true },
    ],
  }).distinct('_id');

  const basePublicVisibility = {
    status: 'Published',
    isArchived: { $ne: true },
    $and: [
      { $or: [{ reviewStatus: 'Approved' }, { reviewStatus: { $exists: false } }] },
      {
        $or: [
          { sourceType: 'external', reviewStatus: 'Approved' },
          { sourceType: { $ne: 'external' }, createdBy: { $in: activeCreatorIds } },
        ],
      },
    ],
  };

  const upcomingDeadlines = await Opportunity.find({
    ...basePublicVisibility,
    deadline: { $gte: now, $lte: twoWeeks },
  })
    .sort({ deadline: 1 })
    .limit(5)
    .populate('category', 'name slug color icon');

  const recommendationFilter = {
    ...basePublicVisibility,
    $and: [
      ...basePublicVisibility.$and,
      { $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: now } }] },
    ],
    _id: { $nin: appliedOppIds },
  };
  if (user.skills && user.skills.length > 0) {
    const skillRegexes = user.skills.map((s) => new RegExp(s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'));
    recommendationFilter.$and.push({
      $or: [{ requiredSkills: { $in: skillRegexes } }, { isFeatured: true }],
    });
  }

  let recommended = await Opportunity.find(recommendationFilter)
    .sort({ isFeatured: -1, createdAt: -1 })
    .limit(6)
    .populate('category', 'name slug color icon');

  if (recommended.length < 3) {
    recommended = await Opportunity.find({
      ...basePublicVisibility,
      $and: [
        ...basePublicVisibility.$and,
        { $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: now } }] },
      ],
      _id: { $nin: appliedOppIds },
    })
      .sort({ isFeatured: -1, createdAt: -1 })
      .limit(6)
      .populate('category', 'name slug color icon');
  }

  res.status(200).json({
    success: true,
    message: 'Student dashboard data retrieved successfully.',
    data: {
      profileCompletion: user.calculateProfileCompletion(),
      stats: {
        totalApplications: counts.total,
        pendingApplications: counts.Pending,
        underReviewApplications: counts['Under Review'],
        shortlistedApplications: counts.Shortlisted,
        acceptedApplications: counts.Accepted,
        rejectedApplications: counts.Rejected,
        withdrawnApplications: counts.Withdrawn,
        savedOpportunities: savedCount,
        unreadNotifications,
      },
      recentApplications,
      recentNotifications,
      upcomingDeadlines,
      recommendedOpportunities: recommended,
    },
  });
});

/**
 * GET /api/users/dashboard/organizer
 * Returns real MongoDB organizer metrics and chart aggregations.
 */
const getOrganizerDashboard = asyncHandler(async (req, res) => {
  const organizerId = req.user._id;
  const user = await User.findById(organizerId).populate('verificationReviewedBy', 'name email');
  const unreadNotifications = await Notification.countDocuments({
    user: organizerId,
    isRead: false,
  });
  const recentNotifications = await Notification.find({ user: organizerId })
    .sort({ createdAt: -1 })
    .limit(5);

  const oppIds = await Opportunity.find({ createdBy: organizerId }).distinct('_id');

  const [
    oppStatusCounts,
    appStatusCounts,
    recentApplications,
    recentOpportunities,
    topOpportunities,
  ] = await Promise.all([
    Opportunity.aggregate([
      { $match: { createdBy: organizerId } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.aggregate([
      { $match: { opportunity: { $in: oppIds } } },
      { $group: { _id: '$status', count: { $sum: 1 } } },
    ]),
    Application.find({ opportunity: { $in: oppIds } })
      .sort({ appliedAt: -1 })
      .limit(6)
      .populate('student', 'name email college degree branch profileImage skills')
      .populate('opportunity', 'title category deadline'),
    Opportunity.find({ createdBy: organizerId })
      .sort({ createdAt: -1 })
      .limit(5)
      .populate('category', 'name slug color icon'),
    Opportunity.aggregate([
      { $match: { createdBy: organizerId } },
      {
        $lookup: {
          from: 'applications',
          localField: '_id',
          foreignField: 'opportunity',
          as: 'apps',
        },
      },
      {
        $project: {
          title: 1,
          status: 1,
          viewsCount: 1,
          applicants: { $size: '$apps' },
        },
      },
      { $sort: { applicants: -1, createdAt: -1 } },
      { $limit: 6 },
    ]),
  ]);

  const oppStats = { total: 0, Published: 0, Draft: 0, Unpublished: 0, Closed: 0, Rejected: 0 };
  for (const row of oppStatusCounts) {
    oppStats[row._id] = row.count;
    oppStats.total += row.count;
  }

  const appStats = { total: 0, Pending: 0, 'Under Review': 0, Shortlisted: 0, Accepted: 0, Rejected: 0, Withdrawn: 0 };
  for (const row of appStatusCounts) {
    appStats[row._id] = row.count;
    appStats.total += row.count;
  }

  const applicationStatusChart = Object.entries(appStats)
    .filter(([k]) => k !== 'total')
    .map(([name, value]) => ({ name, value }));

  res.status(200).json({
    success: true,
    message: 'Organizer dashboard data retrieved successfully.',
    data: {
      verificationStatus: user.verificationStatus,
      isVerified: user.isVerified,
      isActive: user.isActive,
      verificationNote: user.verificationNote,
      rejectionReason: user.rejectionReason,
      suspensionReason: user.suspensionReason,
      verificationRequestedAt: user.verificationRequestedAt || user.createdAt,
      verificationReviewedAt: user.verificationReviewedAt,
      verificationReviewedBy: user.verificationReviewedBy,
      verificationHistory: user.verificationHistory || [],
      organizationName: user.organizationName,
      organizationType: user.organizationType,
      organizationWebsite: user.organizationWebsite,
      organizationDescription: user.organizationDescription,
      organizationLogo: user.organizationLogo,
      createdAt: user.createdAt,
      profileCompletion: user.calculateProfileCompletion(),
      unreadNotifications,
      recentNotifications,
      stats: {
        totalOpportunities: oppStats.total,
        publishedOpportunities: oppStats.Published,
        draftOpportunities: oppStats.Draft,
        totalApplicants: appStats.total,
        pendingApplications: appStats.Pending,
        underReviewApplications: appStats['Under Review'],
        shortlistedApplicants: appStats.Shortlisted,
        acceptedApplicants: appStats.Accepted,
        rejectedApplicants: appStats.Rejected,
      },
      recentApplications,
      recentOpportunities,
      charts: {
        opportunityPerformance: topOpportunities.map((o) => ({
          name: o.title.length > 22 ? `${o.title.slice(0, 22)}...` : o.title,
          applicants: o.applicants,
          views: o.viewsCount || 0,
        })),
        applicationStatus: applicationStatusChart,
      },
    },
  });
});

/**
 * GET /api/users/verification-status (Organizer only)
 */
const getVerificationStatus = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id)
    .populate('verificationReviewedBy', 'name email')
    .populate('verificationHistory.changedBy', 'name email role');

  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  const unreadNotifications = await Notification.countDocuments({
    user: user._id,
    isRead: false,
  });

  res.status(200).json({
    success: true,
    message: 'Verification status retrieved successfully.',
    data: {
      verificationStatus: user.verificationStatus,
      isVerified: user.isVerified,
      isActive: user.isActive,
      organizationName: user.organizationName,
      organizationType: user.organizationType,
      organizationWebsite: user.organizationWebsite,
      organizationDescription: user.organizationDescription,
      organizationLogo: user.organizationLogo,
      verificationNote: user.verificationNote,
      rejectionReason: user.rejectionReason,
      suspensionReason: user.suspensionReason,
      verificationRequestedAt: user.verificationRequestedAt || user.createdAt,
      verificationReviewedAt: user.verificationReviewedAt,
      verificationReviewedBy: user.verificationReviewedBy,
      verificationHistory: user.verificationHistory || [],
      createdAt: user.createdAt,
      unreadNotifications,
    },
  });
});

/**
 * POST /api/users/verification/resubmit (Organizer only)
 * Allows rejected organizers to update details and submit a new verification request.
 * Prevents duplicate pending requests and never auto-approves.
 */
const resubmitVerification = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  if (user.verificationStatus === 'pending') {
    throw new ApiError(409, 'A verification request is already pending admin review.');
  }

  if (user.verificationStatus === 'verified' && user.isVerified) {
    throw new ApiError(400, 'Your organization is already approved and verified.');
  }

  if (user.verificationStatus === 'suspended' || !user.isActive) {
    throw new ApiError(403, 'Suspended accounts cannot resubmit verification. Please contact an administrator.');
  }

  // Optionally update submitted organization details
  const orgFields = [
    'organizationName',
    'organizationType',
    'organizationWebsite',
    'organizationDescription',
    'phone',
  ];
  for (const field of orgFields) {
    if (req.body[field] !== undefined) {
      user[field] = String(req.body[field]).trim();
    }
  }

  if (!user.organizationName || !user.organizationDescription) {
    throw new ApiError(422, 'Organization name and description are required to resubmit for verification.');
  }

  const now = new Date();
  const note = String(req.body.note || 'Updated organization details and resubmitted for review.').trim();

  user.verificationStatus = 'pending';
  user.isVerified = false;
  user.verificationRequestedAt = now;
  user.rejectionReason = '';
  user.verificationNote = '';
  user.verificationHistory.push({
    status: 'pending',
    note,
    changedAt: now,
    changedBy: user._id,
  });

  await user.save();

  await Promise.all([
    createNotification({
      user: user._id,
      title: 'Verification Request Resubmitted',
      message:
        'Your updated organization details have been resubmitted successfully. Our admin team will review your account shortly.',
      type: 'verification',
    }),
    notifyAdmins({
      title: 'Recruiter Verification Resubmitted',
      message: `${user.organizationName} (${user.email}) updated their profile and resubmitted for admin approval.`,
      type: 'verification',
    }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Verification request resubmitted successfully and is now pending admin review.',
    data: {
      verificationStatus: user.verificationStatus,
      isVerified: user.isVerified,
      verificationRequestedAt: user.verificationRequestedAt,
      verificationHistory: user.verificationHistory,
      user: user.toJSON(),
    },
  });
});

module.exports = {
  getProfile,
  updateProfile,
  getUserById,
  getStudentDashboard,
  getOrganizerDashboard,
  getVerificationStatus,
  resubmitVerification,
};
