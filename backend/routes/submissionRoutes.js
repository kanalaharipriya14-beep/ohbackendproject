const express = require('express');
const { body, param } = require('express-validator');
const rateLimit = require('express-rate-limit');
const {
  createSubmission,
  getMySubmissions,
  getAllSubmissions,
  reviewSubmission,
} = require('../controllers/submissionController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

const submitLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 15,
  message: {
    success: false,
    message: 'Too many opportunity suggestions submitted this hour. Please try again later.',
    data: null,
  },
});

router.use(protect);

router.post(
  '/',
  authorize('student'),
  submitLimiter,
  [
    body('title').trim().notEmpty().withMessage('Opportunity title is required'),
    body('organization').trim().notEmpty().withMessage('Organization is required'),
    body('category').isMongoId().withMessage('Valid category is required'),
    body('officialURL').trim().notEmpty().withMessage('Official URL is required'),
  ],
  validate,
  createSubmission
);

router.get('/my', authorize('student'), getMySubmissions);
router.get('/', authorize('admin'), getAllSubmissions);
router.patch(
  '/:id/review',
  authorize('admin'),
  [
    param('id').isMongoId().withMessage('Invalid submission ID'),
    body('action').isIn(['approve', 'reject']).withMessage('Action must be approve or reject'),
  ],
  validate,
  reviewSubmission
);

module.exports = router;
