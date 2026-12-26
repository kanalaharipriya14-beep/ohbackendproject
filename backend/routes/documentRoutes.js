const express = require('express');
const { param } = require('express-validator');
const {
  uploadDocument,
  getMyDocuments,
  downloadDocument,
  deleteDocument,
} = require('../controllers/documentController');
const { protect, optionalAuth } = require('../middleware/authMiddleware');
const { uploadSingleDocument } = require('../middleware/uploadMiddleware');
const validate = require('../middleware/validateMiddleware');

const router = express.Router();

router.post('/upload', protect, uploadSingleDocument, uploadDocument);

router.get('/', protect, getMyDocuments);

router.get(
  '/:id/download',
  optionalAuth,
  [param('id').isMongoId().withMessage('Invalid document ID')],
  validate,
  downloadDocument
);

router.delete(
  '/:id',
  protect,
  [param('id').isMongoId().withMessage('Invalid document ID')],
  validate,
  deleteDocument
);

module.exports = router;
