const express = require('express');
const { body, param } = require('express-validator');
const {
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/categoryController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.get('/', optionalAuth, getCategories);

router.post(
  '/',
  protect,
  authorize('admin'),
  [
    body('name').trim().notEmpty().withMessage('Category name is required').isLength({ max: 80 }),
    body('description').trim().notEmpty().withMessage('Category description is required').isLength({ max: 300 }),
    body('icon').optional().trim(),
    body('color').optional().trim(),
  ],
  validate,
  createCategory
);

router.put(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid category ID')],
  validate,
  updateCategory
);

router.delete(
  '/:id',
  protect,
  authorize('admin'),
  [param('id').isMongoId().withMessage('Invalid category ID')],
  validate,
  deleteCategory
);

module.exports = router;
