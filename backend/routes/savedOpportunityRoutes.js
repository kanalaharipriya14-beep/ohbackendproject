const express = require('express');
const { param } = require('express-validator');
const {
  saveOpportunity,
  getSavedOpportunities,
  removeSavedOpportunity,
} = require('../controllers/savedOpportunityController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.use(protect, authorize('student'));

router.post('/', saveOpportunity);
router.get('/', getSavedOpportunities);
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid saved opportunity ID')],
  validate,
  removeSavedOpportunity
);

module.exports = router;
