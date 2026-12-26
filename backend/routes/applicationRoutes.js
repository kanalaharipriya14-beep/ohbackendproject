const express = require('express');
const { body, param } = require('express-validator');
const {
  applyForOpportunity,
  getMyApplications,
  getApplications,
  getApplicationById,
  updateApplicationStatus,
  withdrawOrDeleteApplication,
} = require('../controllers/applicationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize, requireVerifiedOrganizer } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect);

router.post(
  '/',
  authorize('student'),
  [
    body('opportunityId').optional().isMongoId().withMessage('Invalid opportunityId'),
    body('opportunity').optional().isMongoId().withMessage('Invalid opportunity ID'),
    body('resumeId').optional({ values: 'falsy' }).isMongoId().withMessage('Invalid resumeId'),
    body('coverLetter').optional().trim().isLength({ max: 3000 }).withMessage('Cover letter is too long'),
  ],
  validate,
  applyForOpportunity
);

router.get('/my', authorize('student'), getMyApplications);

router.get('/', authorize('organizer', 'admin'), requireVerifiedOrganizer, getApplications);

router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid application ID')],
  validate,
  getApplicationById
);

router.patch(
  '/:id/status',
  authorize('organizer', 'admin'),
  requireVerifiedOrganizer,
  [
    param('id').isMongoId().withMessage('Invalid application ID'),
    body('status')
      .isIn(['Pending', 'Under Review', 'Shortlisted', 'Accepted', 'Rejected'])
      .withMessage('Invalid application status'),
    body('note').optional().trim().isLength({ max: 1000 }),
  ],
  validate,
  updateApplicationStatus
);

router.delete(
  '/:id',
  authorize('student', 'admin'),
  [param('id').isMongoId().withMessage('Invalid application ID')],
  validate,
  withdrawOrDeleteApplication
);

module.exports = router;
