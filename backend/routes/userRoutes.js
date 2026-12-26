const express = require('express');
const { body, param } = require('express-validator');
const {
  getProfile,
  updateProfile,
  getUserById,
  getStudentDashboard,
  getOrganizerDashboard,
  getVerificationStatus,
  resubmitVerification,
} = require('../controllers/userController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.get('/dashboard/student', authorize('student'), getStudentDashboard);
router.get('/dashboard/organizer', authorize('organizer'), getOrganizerDashboard);
router.get('/verification-status', authorize('organizer'), getVerificationStatus);
router.post(
  '/verification/resubmit',
  authorize('organizer'),
  [
    body('organizationName').optional().trim().notEmpty().withMessage('Organization name cannot be empty'),
    body('organizationWebsite')
      .optional({ values: 'falsy' })
      .trim()
      .isURL({ require_protocol: false })
      .withMessage('Organization website must be a valid URL'),
    body('note').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  resubmitVerification
);

router.get('/profile', getProfile);

router.put(
  '/profile',
  [
    body('name').optional().trim().notEmpty().withMessage('Name cannot be empty').isLength({ max: 100 }),
    body('phone').optional().trim().isLength({ max: 25 }).withMessage('Phone number is too long'),
    body('bio').optional().trim().isLength({ max: 1000 }).withMessage('Bio cannot exceed 1000 characters'),
    body('organizationWebsite')
      .optional({ values: 'falsy' })
      .trim()
      .isURL({ require_protocol: false })
      .withMessage('Organization website must be a valid URL'),
  ],
  validate,
  updateProfile
);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid user ID')],
  validate,
  getUserById
);

module.exports = router;
