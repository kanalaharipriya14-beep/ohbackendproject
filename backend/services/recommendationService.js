const Opportunity = require('../models/Opportunity');
const Application = require('../models/Application');
const User = require('../models/User');

/**
 * Transparent, deterministic skill-based recommendation scoring.
 * Never fabricates random match percentages or guarantees eligibility.
 */
const normalizeToken = (str) => String(str || '').trim().toLowerCase();

const computeMatch = (student, opportunity) => {
  const studentSkills = (student.skills || []).map(normalizeToken).filter(Boolean);
  const studentSkillSet = new Set(studentSkills);
  const requiredSkills = (opportunity.requiredSkills || []).map((s) => String(s).trim()).filter(Boolean);

  const matchingSkills = [];
  const missingSkills = [];

  for (const skill of requiredSkills) {
    const norm = normalizeToken(skill);
    const matched =
      studentSkillSet.has(norm) ||
      studentSkills.some((sk) => sk.includes(norm) || norm.includes(sk));
    if (matched) matchingSkills.push(skill);
    else missingSkills.push(skill);
  }

  let score = 0;
  const reasons = [];

  // 1. Skill overlap (up to 60 points)
  if (requiredSkills.length > 0) {
    const skillRatio = matchingSkills.length / requiredSkills.length;
    score += Math.round(skillRatio * 60);
    if (matchingSkills.length > 0) {
      reasons.push(`Matches ${matchingSkills.length}/${requiredSkills.length} listed skills`);
    }
  } else {
    score += 20;
    reasons.push('Open skill profile');
  }

  // 2. Career interest vs category (up to 20 points)
  const interests = (student.careerInterests || []).map(normalizeToken);
  const catName = normalizeToken(opportunity.category?.name || '');
  if (catName && interests.some((i) => i.includes(catName) || catName.includes(i))) {
    score += 20;
    reasons.push(`Matches your interest in ${opportunity.category.name}`);
  }

  // 3. Degree / Branch / Year text relevance in eligibility or description (up to 15 points)
  const academicTokens = [student.degree, student.branch, student.academicYear]
    .map(normalizeToken)
    .filter((t) => t.length >= 2);
  const textBlob = `${opportunity.eligibility || ''} ${opportunity.title || ''} ${opportunity.description || ''}`.toLowerCase();
  const academicHits = academicTokens.filter((t) => textBlob.includes(t));
  if (academicHits.length > 0) {
    score += Math.min(academicHits.length * 5, 15);
    reasons.push('Relevant to your academic background');
  }

  // 4. Active deadline bonus (5 points)
  if (!opportunity.deadline || new Date(opportunity.deadline) >= new Date()) {
    score += 5;
  }

  return {
    matchScore: Math.min(score, 100),
    matchingSkills,
    missingSkills,
    matchReasons: reasons,
  };
};

const getRecommendationsForStudent = async (student, limit = 12) => {
  const now = new Date();
  const [appliedOppIds, allowedCreators] = await Promise.all([
    Application.find({ student: student._id }).distinct('opportunity'),
    User.find({
      $or: [
        { role: 'admin', isActive: true },
        { role: 'organizer', isVerified: true, verificationStatus: 'verified', isActive: true },
      ],
    }).distinct('_id'),
  ]);

  const candidates = await Opportunity.find({
    status: 'Published',
    isArchived: { $ne: true },
    _id: { $nin: appliedOppIds },
    $and: [
      { $or: [{ reviewStatus: 'Approved' }, { reviewStatus: { $exists: false } }] },
      { $or: [{ sourceType: 'external' }, { createdBy: { $in: allowedCreators } }] },
      { $or: [{ deadline: null }, { deadline: { $exists: false } }, { deadline: { $gte: now } }] },
    ],
  })
    .sort({ isFeatured: -1, createdAt: -1 })
    .limit(60)
    .populate('category', 'name slug color icon')
    .populate('createdBy', 'name organizationName organizationLogo isVerified verificationStatus');

  const scored = candidates.map((opp) => ({
    ...opp.toJSON(),
    recommendation: computeMatch(student, opp),
  }));

  scored.sort((a, b) => b.recommendation.matchScore - a.recommendation.matchScore);
  return scored.slice(0, limit);
};

module.exports = { computeMatch, getRecommendationsForStudent };
