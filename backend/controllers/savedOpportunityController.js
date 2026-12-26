const mongoose = require('mongoose');
const SavedOpportunity = require('../models/SavedOpportunity');
const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const ApiError = require('../utils/ApiError');

/**
 * POST /api/saved (Student only)
 * Bookmarks a published opportunity for the logged-in student.
 */
const saveOpportunity = async (req, res, next) => {
  try {
    const targetOpportunityId = req.body.opportunityId || req.body.opportunity;
    if (!targetOpportunityId || !mongoose.Types.ObjectId.isValid(targetOpportunityId)) {
      return next(new ApiError(400, 'A valid opportunityId is required.'));
    }

    const opportunity = await Opportunity.findById(targetOpportunityId);
    const isApproved = !opportunity?.reviewStatus || opportunity.reviewStatus === 'Approved';
    if (!opportunity || opportunity.status !== 'Published' || opportunity.isArchived || !isApproved) {
      return next(new ApiError(404, 'Opportunity not found.'));
    }

    // Prevent saving the same opportunity twice
    const existingBookmark = await SavedOpportunity.findOne({
      student: req.user._id,
      opportunity: opportunity._id,
    });
    if (existingBookmark) {
      return next(new ApiError(409, 'Opportunity is already in your saved list.'));
    }

    const savedBookmark = await SavedOpportunity.create({
      student: req.user._id,
      opportunity: opportunity._id,
    });

    const populatedBookmark = await savedBookmark.populate({
      path: 'opportunity',
      populate: { path: 'category', select: 'name slug color icon' },
    });

    return res.status(201).json({
      success: true,
      message: 'Opportunity saved successfully.',
      data: { saved: populatedBookmark },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * GET /api/saved (Student only)
 * Lists all saved opportunities along with the student's application status.
 */
const getSavedOpportunities = async (req, res, next) => {
  try {
    const savedItems = await SavedOpportunity.find({ student: req.user._id })
      .sort({ savedAt: -1 })
      .populate({
        path: 'opportunity',
        populate: [
          { path: 'category', select: 'name slug color icon' },
          { path: 'createdBy', select: 'organizationName organizationLogo isVerified' },
        ],
      });

    const opportunityIds = savedItems
      .filter((item) => item.opportunity)
      .map((item) => item.opportunity._id);

    const appliedDocs = await Application.find({
      student: req.user._id,
      opportunity: { $in: opportunityIds },
    }).select('opportunity status');

    const appliedStatusMap = Object.fromEntries(
      appliedDocs.map((appDoc) => [String(appDoc.opportunity), appDoc.status])
    );

    const enrichedItems = savedItems
      .filter((item) => item.opportunity)
      .map((item) => {
        const json = item.toJSON();
        json.applicationStatus = appliedStatusMap[String(item.opportunity._id)] || null;
        return json;
      });

    return res.status(200).json({
      success: true,
      message: 'Saved opportunities retrieved successfully.',
      data: { saved: enrichedItems },
    });
  } catch (error) {
    return next(error);
  }
};

/**
 * DELETE /api/saved/:id (Student only)
 * Accepts either SavedOpportunity._id or Opportunity._id.
 */
const removeSavedOpportunity = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return next(new ApiError(400, 'Invalid saved opportunity ID.'));
    }

    const deletedBookmark = await SavedOpportunity.findOneAndDelete({
      student: req.user._id,
      $or: [{ _id: id }, { opportunity: id }],
    });

    if (!deletedBookmark) {
      return next(new ApiError(404, 'Saved opportunity not found.'));
    }

    return res.status(200).json({
      success: true,
      message: 'Opportunity removed from saved list.',
      data: null,
    });
  } catch (error) {
    return next(error);
  }
};

module.exports = {
  saveOpportunity,
  getSavedOpportunities,
  removeSavedOpportunity,
};
