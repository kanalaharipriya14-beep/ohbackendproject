const express = require('express');
const { body, param } = require('express-validator');
const {
  getOpportunities,
  getOpportunityById,
  createOpportunity,
  updateOpportunity,
  updateOpportunityStatus,
  deleteOpportunity,
  getRecommendations,
} = require('../controllers/opportunityController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize, requireVerifiedOrganizer } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getOpportunities);

router.get('/recommendations', protect, authorize('student'), getRecommendations);

router.get(
  '/:id',
  optionalAuth,
  [param('id').isMongoId().withMessage('Invalid opportunity ID')],
  validate,
  getOpportunityById
);

router.post(
  '/',
  protect,
  authorize('organizer', 'admin'),
  requireVerifiedOrganizer,
  [
    body('title').trim().notEmpty().withMessage('Title is required').isLength({ max: 160 }),
    body('description').trim().notEmpty().withMessage('Description is required').isLength({ max: 5000 }),
    body('category').isMongoId().withMessage('A valid category ID is required'),
    body('eligibility').trim().notEmpty().withMessage('Eligibility criteria is required'),
    body('location').trim().notEmpty().withMessage('Location is required'),
    body('mode').isIn(['Remote', 'Hybrid', 'Onsite']).withMessage('Mode must be Remote, Hybrid, or Onsite'),
    body('paymentType').optional().isIn(['Paid', 'Unpaid']).withMessage('Payment type must be Paid or Unpaid'),
    body('openings').optional().isInt({ min: 1 }).withMessage('Openings must be at least 1'),
    body('deadline').isISO8601().withMessage('A valid ISO deadline date is required'),
    body('status')
      .optional()
      .isIn(['Draft', 'Published', 'Unpublished', 'Closed', 'Rejected'])
      .withMessage('Invalid status'),
  ],
  validate,
  createOpportunity
);

router.put(
  '/:id',
  protect,
  authorize('organizer', 'admin'),
  requireVerifiedOrganizer,
  [
    param('id').isMongoId().withMessage('Invalid opportunity ID'),
    body('category').optional().isMongoId().withMessage('Invalid category ID'),
    body('mode').optional().isIn(['Remote', 'Hybrid', 'Onsite']).withMessage('Invalid mode'),
    body('paymentType').optional().isIn(['Paid', 'Unpaid']).withMessage('Invalid payment type'),
    body('openings').optional().isInt({ min: 1 }).withMessage('Openings must be at least 1'),
    body('deadline').optional().isISO8601().withMessage('Deadline must be a valid date'),
  ],
  validate,
  updateOpportunity
);

router.patch(
  '/:id/status',
  protect,
  authorize('organizer', 'admin'),
  requireVerifiedOrganizer,
  [
    param('id').isMongoId().withMessage('Invalid opportunity ID'),
    body('status')
      .optional()
      .isIn(['Draft', 'Published', 'Unpublished', 'Closed', 'Rejected'])
      .withMessage('Invalid opportunity status'),
  ],
  validate,
  updateOpportunityStatus
);

router.delete(
  '/:id',
  protect,
  authorize('organizer', 'admin'),
  requireVerifiedOrganizer,
  [param('id').isMongoId().withMessage('Invalid opportunity ID')],
  validate,
  deleteOpportunity
);

module.exports = router;
