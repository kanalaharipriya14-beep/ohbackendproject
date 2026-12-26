const mongoose = require('mongoose');
const ExternalApplication = require('../models/ExternalApplication');
const Opportunity = require('../models/Opportunity');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/**
 * GET /api/external-applications (Student only)
 */
const getMyExternalApplications = asyncHandler(async (req, res) => {
  const filter = { student: req.user._id };
  if (req.query.status && req.query.status !== 'All') {
    filter.status = req.query.status;
  }

  const applications = await ExternalApplication.find(filter)
    .sort({ updatedAt: -1 })
    .populate({
      path: 'opportunity',
      select: 'title organization location mode deadline category sourceName externalApplyURL stipend prize status',
      populate: { path: 'category', select: 'name slug color icon' },
    });

  res.status(200).json({
    success: true,
    message: 'External tracked applications retrieved successfully.',
    data: { applications },
  });
});

/**
 * POST /api/external-applications (Student only)
 * Creates or updates a student's self-reported tracker entry for an external opportunity.
 */
const upsertExternalApplication = asyncHandler(async (req, res) => {
  const { opportunityId, status = 'Interested', appliedDate, notes = '' } = req.body;

  if (!opportunityId || !mongoose.Types.ObjectId.isValid(opportunityId)) {
    throw new ApiError(400, 'A valid opportunityId is required.');
  }

  const opp = await Opportunity.findById(opportunityId);
  if (!opp || opp.sourceType !== 'external') {
    throw new ApiError(404, 'External opportunity not found.');
  }

  if (!ExternalApplication.STATUSES.includes(status)) {
    throw new ApiError(422, `Invalid status. Allowed: ${ExternalApplication.STATUSES.join(', ')}.`);
  }

  let dateVal = null;
  if (appliedDate) {
    const dt = new Date(appliedDate);
    if (!Number.isNaN(dt.getTime())) dateVal = dt;
  } else if (status === 'Applied') {
    dateVal = new Date();
  }

  const entry = await ExternalApplication.findOneAndUpdate(
    { student: req.user._id, opportunity: opp._id },
    {
      $set: {
        status,
        appliedDate: dateVal,
        notes: String(notes || '').trim(),
      },
    },
    { new: true, upsert: true, runValidators: true }
  ).populate({
    path: 'opportunity',
    select: 'title organization location mode deadline category sourceName externalApplyURL',
    populate: { path: 'category', select: 'name slug color' },
  });

  res.status(200).json({
    success: true,
    message: `External application tracker updated (${status}).`,
    data: { application: entry },
  });
});

/**
 * PATCH /api/external-applications/:id (Student only)
 */
const updateExternalApplication = asyncHandler(async (req, res) => {
  const entry = await ExternalApplication.findOne({ _id: req.params.id, student: req.user._id });
  if (!entry) throw new ApiError(404, 'Tracked external application not found.');

  if (req.body.status !== undefined) {
    if (!ExternalApplication.STATUSES.includes(req.body.status)) {
      throw new ApiError(422, 'Invalid external application status.');
    }
    entry.status = req.body.status;
  }
  if (req.body.appliedDate !== undefined) {
    entry.appliedDate = req.body.appliedDate ? new Date(req.body.appliedDate) : null;
  }
  if (req.body.notes !== undefined) {
    entry.notes = String(req.body.notes || '').trim();
  }
  await entry.save();

  res.status(200).json({
    success: true,
    message: 'External application updated.',
    data: { application: entry },
  });
});

/**
 * DELETE /api/external-applications/:id (Student only)
 */
const deleteExternalApplication = asyncHandler(async (req, res) => {
  const entry = await ExternalApplication.findOneAndDelete({
    _id: req.params.id,
    student: req.user._id,
  });
  if (!entry) throw new ApiError(404, 'Tracked external application not found.');

  res.status(200).json({
    success: true,
    message: 'Removed from external application tracker.',
    data: null,
  });
});

module.exports = {
  getMyExternalApplications,
  upsertExternalApplication,
  updateExternalApplication,
  deleteExternalApplication,
};
