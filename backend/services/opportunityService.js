const mongoose = require('mongoose');
const Opportunity = require('../models/Opportunity');
const Category = require('../models/Category');

/**
 * Escapes special RegExp characters so user search text is matched literally (safe regex search).
 */
const escapeRegex = (str) => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/**
 * Builds a MongoDB filter object from query parameters.
 */
/**
 * Builds a MongoDB filter object from query parameters (Module 9).
 * Uses `andConditions` so multiple `$or` blocks (search, reviewStatus, active deadline)
 * never overwrite each other.
 */
const buildOpportunityFilter = async (query, { includeNonPublished = false } = {}) => {
  const filter = {};
  const andConditions = [];

  if (!includeNonPublished) {
    filter.status = 'Published';
    filter.isArchived = { $ne: true };
    andConditions.push({
      $or: [{ reviewStatus: 'Approved' }, { reviewStatus: { $exists: false } }],
    });
    // Exclude expired listings from active discovery unless explicitly disabled
    if (query.includeExpired !== 'true') {
      const now = new Date();
      andConditions.push({
        $or: [
          { deadline: null },
          { deadline: { $exists: false } },
          { deadline: { $gte: now } },
        ],
      });
    }
  } else if (query.status && query.status !== 'All') {
    filter.status = query.status;
  }

  if (query.sourceType && ['internal', 'external'].includes(query.sourceType)) {
    if (query.sourceType === 'internal') {
      andConditions.push({
        $or: [{ sourceType: 'internal' }, { sourceType: { $exists: false } }],
      });
    } else {
      filter.sourceType = 'external';
    }
  }

  if (query.sourceName && query.sourceName.trim() && query.sourceName !== 'All') {
    filter.sourceName = new RegExp(`^${escapeRegex(query.sourceName.trim())}$`, 'i');
  }

  if (query.search && query.search.trim()) {
    const safe = escapeRegex(query.search.trim());
    const regex = new RegExp(safe, 'i');
    andConditions.push({
      $or: [
        { title: regex },
        { organization: regex },
        { description: regex },
        { requiredSkills: regex },
        { sourceName: regex },
      ],
    });
  }

  if (query.category && query.category !== 'All') {
    if (mongoose.Types.ObjectId.isValid(query.category)) {
      filter.category = new mongoose.Types.ObjectId(query.category);
    } else {
      const catDoc = await Category.findOne({
        $or: [{ slug: query.category.toLowerCase() }, { name: new RegExp(`^${escapeRegex(query.category)}$`, 'i') }],
      }).select('_id');
      if (catDoc) {
        filter.category = catDoc._id;
      } else {
        // Force empty result when unknown category slug is requested
        filter.category = new mongoose.Types.ObjectId();
      }
    }
  }

  if (query.skill && query.skill.trim()) {
    const skills = query.skill
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((s) => new RegExp(escapeRegex(s), 'i'));
    if (skills.length > 0) {
      filter.requiredSkills = { $in: skills };
    }
  }

  if (query.location && query.location.trim()) {
    filter.location = new RegExp(escapeRegex(query.location.trim()), 'i');
  }

  if (query.mode && query.mode !== 'All') {
    filter.mode = query.mode;
  }

  if (query.paymentType && query.paymentType !== 'All') {
    filter.paymentType = query.paymentType;
  }

  if (query.featured === 'true') {
    filter.isFeatured = true;
  }

  if (query.deadlineBefore) {
    const dt = new Date(query.deadlineBefore);
    if (!Number.isNaN(dt.getTime())) {
      andConditions.push({ deadline: { $ne: null, $lte: dt } });
    }
  }

  if (query.activeOnly === 'true') {
    const now = new Date();
    andConditions.push({
      $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: now } }],
    });
  }

  if (query.createdBy && mongoose.Types.ObjectId.isValid(query.createdBy)) {
    filter.createdBy = new mongoose.Types.ObjectId(query.createdBy);
  }

  if (andConditions.length > 0) {
    filter.$and = andConditions;
  }

  return filter;
};

const getOpportunitySort = (sortKey = 'newest') => {
  switch (sortKey) {
    case 'deadline':
      return { deadline: 1, createdAt: -1 };
    case 'oldest':
      return { createdAt: 1 };
    case 'featured':
    case 'relevance':
      return { isFeatured: -1, viewsCount: -1, createdAt: -1 };
    case 'popular':
      return { viewsCount: -1, createdAt: -1 };
    case 'newest':
    default:
      return { createdAt: -1 };
  }
};

const getCategoryCountsMap = async () => {
  const now = new Date();
  const counts = await Opportunity.aggregate([
    {
      $match: {
        status: 'Published',
        isArchived: { $ne: true },
        $and: [
          { $or: [{ reviewStatus: 'Approved' }, { reviewStatus: { $exists: false } }] },
          {
            $or: [
              { deadline: null },
              { deadline: { $exists: false } },
              { deadline: { $gte: now } },
            ],
          },
        ],
      },
    },
    { $group: { _id: '$category', count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(counts.map((c) => [String(c._id), c.count]));
};

module.exports = {
  escapeRegex,
  buildOpportunityFilter,
  getOpportunitySort,
  getCategoryCountsMap,
};
