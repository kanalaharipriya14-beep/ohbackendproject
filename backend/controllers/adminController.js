const User = require('../models/User');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const { streamCsvResponse } = require('../utils/csvExporter');
const { notifyVerificationUpdate, createNotification } = require('../services/notificationService');
const { escapeRegex } = require('../services/opportunityService');

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const buildMonthlySeries = (rows, monthsBack = 6) => {
  const now = new Date();
  const map = new Map(rows.map((r) => [`${r._id.year}-${r._id.month}`, r.count]));
  const result = [];
  for (let i = monthsBack - 1; i >= 0; i -= 1) {
    const dt = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${dt.getFullYear()}-${dt.getMonth() + 1}`;
    result.push({
      month: `${MONTH_NAMES[dt.getMonth()]} ${String(dt.getFullYear()).slice(-2)}`,
      count: map.get(key) || 0,
    });
  }
  return result;
};

/**
 * GET /api/admin/dashboard
 * Full platform analytics from real MongoDB aggregations.
 */
const getAdminDashboard = asyncHandler(async (_req, res) => {
  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5);
  sixMonthsAgo.setDate(1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [
    totalStudents,
    totalOrganizers,
    verifiedOrganizers,
    pendingOrganizers,
    totalAdmins,
    totalOpportunities,
    publishedOpportunities,
    totalApplications,
    appStatusAgg,
    oppByCategoryAgg,
    monthlyOppsAgg,
    monthlyAppsAgg,
    recentUsers,
    recentOpportunities,
  ] = await Promise.all([
    User.countDocuments({ role: 'student' }),
    User.countDocuments({ role: 'organizer' }),
    User.countDocuments({ role: 'organizer', verificationStatus: 'verified' }),
    User.countDocuments({ role: 'organizer', verificationStatus: 'pending' }),
    User.countDocuments({ role: 'admin' }),
    Opportunity.countDocuments({}),
    Opportunity.countDocuments({ status: 'Published', isArchived: { $ne: true } }),
    Application.countDocuments({}),
    Application.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
    Opportunity.aggregate([
      { $group: { _id: '$category', count: { $sum: 1 } } },
      {
        $lookup: {
          from: 'categories',
          localField: '_id',
          foreignField: '_id',
          as: 'cat',
        },
      },
      { $unwind: { path: '$cat', preserveNullAndEmptyArrays: true } },
      {
        $project: {
          name: { $ifNull: ['$cat.name', 'Uncategorized'] },
          color: { $ifNull: ['$cat.color', '#635BFF'] },
          count: 1,
        },
      },
      { $sort: { count: -1 } },
    ]),
    Opportunity.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    Application.aggregate([
      { $match: { appliedAt: { $gte: sixMonthsAgo } } },
      {
        $group: {
          _id: { year: { $year: '$appliedAt' }, month: { $month: '$appliedAt' } },
          count: { $sum: 1 },
        },
      },
    ]),
    User.find({ role: { $ne: 'admin' } })
      .sort({ createdAt: -1 })
      .limit(6)
      .select('name email role organizationName verificationStatus isActive createdAt'),
    Opportunity.find({})
      .sort({ createdAt: -1 })
      .limit(6)
      .populate('category', 'name color')
      .populate('createdBy', 'name organizationName isVerified'),
  ]);

  const statusBreakdown = {
    Pending: 0,
    'Under Review': 0,
    Shortlisted: 0,
    Accepted: 0,
    Rejected: 0,
    Withdrawn: 0,
  };
  for (const row of appStatusAgg) {
    statusBreakdown[row._id] = row.count;
  }

  const oppSeries = buildMonthlySeries(monthlyOppsAgg, 6);
  const appSeries = buildMonthlySeries(monthlyAppsAgg, 6);
  const monthlyTrends = oppSeries.map((o, idx) => ({
    month: o.month,
    opportunities: o.count,
    applications: appSeries[idx]?.count || 0,
  }));

  res.status(200).json({
    success: true,
    message: 'Admin dashboard analytics retrieved successfully.',
    data: {
      stats: {
        totalStudents,
        totalOrganizers,
        verifiedOrganizers,
        pendingOrganizers,
        totalOpportunities,
        publishedOpportunities,
        totalApplications,
      },
      usersByRole: [
        { name: 'Students', value: totalStudents, color: '#635BFF' },
        { name: 'Organizers', value: totalOrganizers, color: '#8B5CF6' },
        { name: 'Admins', value: totalAdmins, color: '#10172A' },
      ],
      applicationStatusBreakdown: Object.entries(statusBreakdown).map(([name, value]) => ({
        name,
        value,
      })),
      opportunitiesByCategory: oppByCategoryAgg,
      monthlyTrends,
      recentRegistrations: recentUsers,
      recentOpportunities,
    },
  });
});

/**
 * GET /api/admin/users
 */
const getUsers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = {};
  if (req.query.role && req.query.role !== 'All') {
    filter.role = req.query.role;
  }
  if (req.query.status === 'active') filter.isActive = true;
  if (req.query.status === 'suspended') filter.isActive = false;

  if (req.query.search && req.query.search.trim()) {
    const r = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ name: r }, { email: r }, { college: r }, { organizationName: r }];
  }

  const [users, total] = await Promise.all([
    User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    User.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    message: 'Users retrieved successfully.',
    data: {
      users,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(Math.ceil(total / limit), 1),
      },
    },
  });
});

/**
 * GET /api/admin/organizers
 * Paginated, searchable, sortable, filterable organizer verification management
 * with real MongoDB summary counts.
 */
const getOrganizers = asyncHandler(async (req, res) => {
  const page = Math.max(parseInt(req.query.page, 10) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit, 10) || 20, 1), 100);
  const skip = (page - 1) * limit;

  const filter = { role: 'organizer' };
  const rawStatus = String(req.query.verificationStatus || 'All').toLowerCase();
  if (rawStatus && rawStatus !== 'all') {
    filter.verificationStatus = rawStatus === 'approved' ? 'verified' : rawStatus;
  }
  if (req.query.search && req.query.search.trim()) {
    const r = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [
      { name: r },
      { email: r },
      { organizationName: r },
      { organizationType: r },
    ];
  }

  let sort = { createdAt: -1 };
  if (req.query.sort === 'oldest') sort = { createdAt: 1 };
  else if (req.query.sort === 'name') sort = { organizationName: 1, name: 1 };
  else if (req.query.sort === 'requested') sort = { verificationRequestedAt: -1, createdAt: -1 };

  const [organizers, total, statsAgg] = await Promise.all([
    User.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .populate('verificationReviewedBy', 'name email'),
    User.countDocuments(filter),
    User.aggregate([
      { $match: { role: 'organizer' } },
      { $group: { _id: '$verificationStatus', count: { $sum: 1 } } },
    ]),
  ]);

  const ids = organizers.map((o) => o._id);
  const oppCounts = ids.length
    ? await Opportunity.aggregate([
        { $match: { createdBy: { $in: ids } } },
        { $group: { _id: '$createdBy', count: { $sum: 1 } } },
      ])
    : [];
  const oppCountMap = Object.fromEntries(oppCounts.map((c) => [String(c._id), c.count]));

  const counts = { total: 0, pending: 0, verified: 0, rejected: 0, suspended: 0 };
  for (const row of statsAgg) {
    if (counts[row._id] !== undefined) {
      counts[row._id] = row.count;
    }
    counts.total += row.count;
  }

  const enriched = organizers.map((org) => ({
    ...org.toJSON(),
    opportunityCount: oppCountMap[String(org._id)] || 0,
  }));

  res.status(200).json({
    success: true,
    message: 'Organizers retrieved successfully.',
    data: {
      organizers: enriched,
      stats: counts,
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
});

/**
 * GET /api/admin/organizers/:id
 * Full recruiter profile and verification history for admin review.
 */
const getOrganizerById = asyncHandler(async (req, res) => {
  const organizer = await User.findOne({ _id: req.params.id, role: 'organizer' })
    .populate('verificationReviewedBy', 'name email')
    .populate('verificationHistory.changedBy', 'name email role');

  if (!organizer) {
    throw new ApiError(404, 'Organizer account not found.');
  }

  const [opportunityCount, publishedCount] = await Promise.all([
    Opportunity.countDocuments({ createdBy: organizer._id }),
    Opportunity.countDocuments({ createdBy: organizer._id, status: 'Published' }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Organizer verification details retrieved successfully.',
    data: {
      organizer: {
        ...organizer.toJSON(),
        opportunityCount,
        publishedCount,
      },
    },
  });
});

/**
 * PATCH /api/admin/organizers/:id/verification
 * Supports approving ('verified' / 'approved'), rejecting ('rejected'),
 * suspending ('suspended'), moving to pending, or reactivating ('reactivate').
 */
const updateOrganizerVerification = asyncHandler(async (req, res) => {
  const rawStatus = String(req.body.verificationStatus || '').toLowerCase();
  const reason = String(req.body.reason || req.body.note || '').trim();
  const action = String(req.body.action || '').toLowerCase();

  const organizer = await User.findOne({ _id: req.params.id, role: 'organizer' });
  if (!organizer) {
    throw new ApiError(404, 'Organizer account not found.');
  }

  const now = new Date();
  let isReactivation = false;
  let targetStatus = rawStatus === 'approved' ? 'verified' : rawStatus;

  if (action === 'reactivate' || rawStatus === 'reactivate') {
    isReactivation = true;
    // Restore to verified if previously approved before suspension, otherwise pending
    const lastNonSuspended = [...(organizer.verificationHistory || [])]
      .reverse()
      .find((entry) => entry.status !== 'suspended');
    targetStatus =
      lastNonSuspended?.status === 'verified'
        ? 'verified'
        : lastNonSuspended?.status === 'rejected'
        ? 'rejected'
        : 'pending';
  }

  const allowed = ['pending', 'verified', 'rejected', 'suspended'];
  if (!allowed.includes(targetStatus)) {
    throw new ApiError(
      422,
      'Invalid verificationStatus. Must be one of: pending, verified (approved), rejected, suspended, or reactivate.'
    );
  }

  if ((targetStatus === 'rejected' || targetStatus === 'suspended') && !reason) {
    throw new ApiError(
      422,
      `A reason is required when ${targetStatus === 'rejected' ? 'rejecting' : 'suspending'} an organizer.`
    );
  }

  organizer.verificationStatus = targetStatus;
  organizer.isVerified = targetStatus === 'verified';
  organizer.isActive = targetStatus !== 'suspended';
  organizer.verificationNote = reason;
  organizer.verificationReviewedAt = now;
  organizer.verificationReviewedBy = req.user._id;

  if (targetStatus === 'rejected') {
    organizer.rejectionReason = reason;
  } else if (targetStatus === 'verified') {
    organizer.rejectionReason = '';
    organizer.suspensionReason = '';
  } else if (targetStatus === 'suspended') {
    organizer.suspensionReason = reason;
  } else if (targetStatus === 'pending') {
    organizer.suspensionReason = '';
  }

  organizer.verificationHistory.push({
    status: targetStatus,
    note: reason || (isReactivation ? `Account reactivated (${targetStatus}).` : `Status updated to ${targetStatus}.`),
    changedAt: now,
    changedBy: req.user._id,
  });

  await organizer.save();

  await notifyVerificationUpdate({
    organizerId: organizer._id,
    status: targetStatus,
    note: reason,
    isReactivation,
  });

  const populated = await User.findById(organizer._id)
    .populate('verificationReviewedBy', 'name email')
    .populate('verificationHistory.changedBy', 'name email role');

  const label = targetStatus === 'verified' ? 'approved' : targetStatus;

  res.status(200).json({
    success: true,
    message: isReactivation
      ? `Organizer reactivated (${label}).`
      : `Organizer verification status updated to ${label}.`,
    data: { organizer: populated },
  });
});

/**
 * PATCH /api/admin/users/:id/status
 */
const updateUserStatus = asyncHandler(async (req, res) => {
  const { isActive } = req.body;
  if (typeof isActive !== 'boolean') {
    throw new ApiError(422, 'isActive must be a boolean value.');
  }

  if (String(req.params.id) === String(req.user._id) && !isActive) {
    throw new ApiError(400, 'You cannot suspend your own administrator account.');
  }

  const user = await User.findById(req.params.id);
  if (!user) {
    throw new ApiError(404, 'User not found.');
  }

  user.isActive = isActive;
  await user.save();

  await createNotification({
    user: user._id,
    title: isActive ? 'Account Activated' : 'Account Suspended',
    message: isActive
      ? 'Your OpportunityHub account has been activated by an administrator.'
      : 'Your OpportunityHub account has been suspended by an administrator. Contact support for details.',
    type: 'system',
  });

  res.status(200).json({
    success: true,
    message: `User account ${isActive ? 'activated' : 'suspended'} successfully.`,
    data: { user },
  });
});

/**
 * GET /api/admin/opportunities
 */
const getAllOpportunities = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }
  if (req.query.category && req.query.category !== 'All') {
    filter.category = req.query.category;
  }
  if (req.query.search && req.query.search.trim()) {
    const r = new RegExp(escapeRegex(req.query.search.trim()), 'i');
    filter.$or = [{ title: r }, { organization: r }, { location: r }];
  }

  const opportunities = await Opportunity.find(filter)
    .sort({ createdAt: -1 })
    .populate('category', 'name slug color')
    .populate('createdBy', 'name email organizationName isVerified verificationStatus');

  const oppIds = opportunities.map((o) => o._id);
  const appCounts = await Application.aggregate([
    { $match: { opportunity: { $in: oppIds } } },
    { $group: { _id: '$opportunity', count: { $sum: 1 } } },
  ]);
  const appMap = Object.fromEntries(appCounts.map((c) => [String(c._id), c.count]));

  const enriched = opportunities.map((o) => ({
    ...o.toJSON(),
    applicantCount: appMap[String(o._id)] || 0,
  }));

  res.status(200).json({
    success: true,
    message: 'All opportunities retrieved successfully.',
    data: { opportunities: enriched },
  });
});

/**
 * GET /api/admin/applications
 */
const getAllApplications = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }

  let applications = await Application.find(filter)
    .sort({ appliedAt: -1 })
    .limit(200)
    .populate('student', 'name email college degree branch')
    .populate({
      path: 'opportunity',
      select: 'title organization category deadline',
      populate: { path: 'category', select: 'name color' },
    })
    .populate('resume', 'originalName fileSize');

  if (req.query.search && req.query.search.trim()) {
    const q = req.query.search.trim().toLowerCase();
    applications = applications.filter(
      (a) =>
        a.student?.name?.toLowerCase().includes(q) ||
        a.student?.email?.toLowerCase().includes(q) ||
        a.opportunity?.title?.toLowerCase().includes(q) ||
        a.opportunity?.organization?.toLowerCase().includes(q)
    );
  }

  res.status(200).json({
    success: true,
    message: 'All applications retrieved successfully.',
    data: { applications },
  });
});

/**
 * GET /api/admin/export/:entity
 * Streams real MongoDB records as RFC 4180 CSV using Node.js Streams
 * (Mongoose cursor Readable -> CsvTransformStream -> ByteCounterDuplex -> HTTP response Writable).
 */
const exportCsv = asyncHandler(async (req, res) => {
  const entity = String(req.params.entity || '').toLowerCase();
  const timestamp = new Date().toISOString().slice(0, 10);

  if (entity === 'users' || entity === 'organizers') {
    const query = entity === 'organizers' ? { role: 'organizer' } : {};
    const cursor = User.find(query).sort({ createdAt: -1 }).lean().cursor();
    const columns = [
      { header: 'ID', accessor: (r) => String(r._id) },
      { header: 'Name', accessor: 'name' },
      { header: 'Email', accessor: 'email' },
      { header: 'Role', accessor: 'role' },
      { header: 'Phone', accessor: 'phone' },
      { header: 'College', accessor: 'college' },
      { header: 'Degree', accessor: 'degree' },
      { header: 'Branch', accessor: 'branch' },
      { header: 'Academic Year', accessor: 'academicYear' },
      { header: 'Organization', accessor: 'organizationName' },
      { header: 'Org Type', accessor: 'organizationType' },
      { header: 'Org Website', accessor: 'organizationWebsite' },
      { header: 'Verification Status', accessor: 'verificationStatus' },
      { header: 'Active', accessor: (r) => (r.isActive ? 'Yes' : 'No') },
      { header: 'Created At', accessor: 'createdAt' },
    ];
    await streamCsvResponse({
      res,
      filename: `opportunityhub-${entity}-${timestamp}.csv`,
      columns,
      sourceStream: cursor,
    });
    return;
  }

  if (entity === 'opportunities') {
    const cursor = Opportunity.find({})
      .populate('category', 'name')
      .populate('createdBy', 'name email')
      .sort({ createdAt: -1 })
      .lean()
      .cursor();
    const columns = [
      { header: 'ID', accessor: (r) => String(r._id) },
      { header: 'Title', accessor: 'title' },
      { header: 'Category', accessor: (r) => r.category?.name || '' },
      { header: 'Organization', accessor: 'organization' },
      { header: 'Created By', accessor: (r) => r.createdBy?.email || '' },
      { header: 'Location', accessor: 'location' },
      { header: 'Mode', accessor: 'mode' },
      { header: 'Payment Type', accessor: 'paymentType' },
      { header: 'Stipend', accessor: 'stipend' },
      { header: 'Prize', accessor: 'prize' },
      { header: 'Duration', accessor: 'duration' },
      { header: 'Openings', accessor: 'openings' },
      { header: 'Deadline', accessor: 'deadline' },
      { header: 'Status', accessor: 'status' },
      { header: 'Featured', accessor: (r) => (r.isFeatured ? 'Yes' : 'No') },
      { header: 'Skills', accessor: (r) => (r.requiredSkills || []).join('; ') },
      { header: 'Created At', accessor: 'createdAt' },
    ];
    await streamCsvResponse({
      res,
      filename: `opportunityhub-opportunities-${timestamp}.csv`,
      columns,
      sourceStream: cursor,
    });
    return;
  }

  if (entity === 'applications') {
    const cursor = Application.find({})
      .populate('student', 'name email college degree branch')
      .populate('opportunity', 'title organization deadline')
      .sort({ appliedAt: -1 })
      .lean()
      .cursor();
    const columns = [
      { header: 'Application ID', accessor: (r) => String(r._id) },
      { header: 'Student Name', accessor: (r) => r.student?.name || '' },
      { header: 'Student Email', accessor: (r) => r.student?.email || '' },
      { header: 'College', accessor: (r) => r.student?.college || '' },
      { header: 'Opportunity Title', accessor: (r) => r.opportunity?.title || '' },
      { header: 'Organization', accessor: (r) => r.opportunity?.organization || '' },
      { header: 'Status', accessor: 'status' },
      { header: 'Applied At', accessor: 'appliedAt' },
      { header: 'Updated At', accessor: 'updatedAt' },
    ];
    await streamCsvResponse({
      res,
      filename: `opportunityhub-applications-${timestamp}.csv`,
      columns,
      sourceStream: cursor,
    });
    return;
  }

  throw new ApiError(400, 'Invalid export entity. Supported: users, organizers, opportunities, applications.');
});

module.exports = {
  getAdminDashboard,
  getUsers,
  getOrganizers,
  getOrganizerById,
  updateOrganizerVerification,
  updateUserStatus,
  getAllOpportunities,
  getAllApplications,
  exportCsv,
};
