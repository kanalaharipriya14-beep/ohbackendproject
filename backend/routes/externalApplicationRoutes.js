const express = require('express');
const { body, param } = require('express-validator');
const {
  getMyExternalApplications,
  upsertExternalApplication,
  updateExternalApplication,
  deleteExternalApplication,
} = require('../controllers/externalApplicationController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorize('student'));

router.get('/', getMyExternalApplications);
router.post(
  '/',
  [body('opportunityId').isMongoId().withMessage('Valid opportunityId is required')],
  validate,
  upsertExternalApplication
);
router.patch('/:id', [param('id').isMongoId().withMessage('Invalid ID')], validate, updateExternalApplication);
router.delete('/:id', [param('id').isMongoId().withMessage('Invalid ID')], validate, deleteExternalApplication);

module.exports = router;
