const express = require('express');
const { body, param } = require('express-validator');
const {
  getAdminDashboard,
  getUsers,
  getOrganizers,
  getOrganizerById,
  updateOrganizerVerification,
  updateUserStatus,
  getAllOpportunities,
  getAllApplications,
  exportCsv,
} = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorize('admin'));

router.get('/dashboard', getAdminDashboard);
router.get('/users', getUsers);
router.get('/organizers', getOrganizers);
router.get(
  '/organizers/:id',
  [param('id').isMongoId().withMessage('Invalid organizer ID')],
  validate,
  getOrganizerById
);
router.get('/opportunities', getAllOpportunities);
router.get('/applications', getAllApplications);

router.patch(
  '/organizers/:id/verification',
  [
    param('id').isMongoId().withMessage('Invalid organizer ID'),
    body('verificationStatus')
      .optional()
      .isIn(['pending', 'verified', 'approved', 'rejected', 'suspended', 'reactivate'])
      .withMessage('Invalid verification status'),
    body('action').optional().isIn(['approve', 'reject', 'suspend', 'reactivate']),
    body('note').optional().trim().isLength({ max: 500 }),
    body('reason').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  updateOrganizerVerification
);

router.patch(
  '/users/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid user ID'),
    body('isActive').isBoolean().withMessage('isActive must be a boolean'),
  ],
  validate,
  updateUserStatus
);

router.get('/export/:entity', exportCsv);

module.exports = router;
