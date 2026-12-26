const express = require('express');
const multer = require('multer');
const { body, param } = require('express-validator');
const {
  getImportStats,
  getSources,
  updateSource,
  syncAllSources,
  cronSyncAllSources,
  syncOneSource,
  getImportLogs,
  previewUrlImport,
  createManualExternalListing,
  downloadCsvTemplate,
  previewBulkImport,
  commitBulkImport,
  getExternalReviewQueue,
  reviewExternalOpportunity,
} = require('../controllers/importController');
const { protect } = require('../middleware/authMiddleware');
const { authorize } = require('../middleware/roleMiddleware');
const validate = require('../middleware/validateMiddleware');
const { verifyCronSecret } = require('../middleware/securityMiddleware');
const ApiError = require('../utils/ApiError');

const router = express.Router();

// Memory-storage Multer for CSV/XLSX bulk import (strict extension + 5 MB cap; legacy .xls removed)
const spreadsheetUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ok = /\.(csv|xlsx)$/i.test(file.originalname || '');
    if (!ok) {
      return cb(new ApiError(400, 'Only .csv or .xlsx files are permitted. Please convert legacy .xls files to .xlsx or .csv.'));
    }
    cb(null, true);
  },
});

// Dedicated external cron scheduler endpoint (never public; requires SYNC_CRON_SECRET)
router.post('/cron-sync', verifyCronSecret, cronSyncAllSources);

router.use(protect, authorize('admin'));

router.get('/stats', getImportStats);
router.get('/sources', getSources);
router.patch('/sources/:id', [param('id').isMongoId()], validate, updateSource);
router.post('/sync', syncAllSources);
router.post('/sources/:id/sync', [param('id').isMongoId()], validate, syncOneSource);
router.get('/logs', getImportLogs);

router.post(
  '/url-preview',
  [body('url').trim().notEmpty().withMessage('URL is required')],
  validate,
  previewUrlImport
);

router.post(
  '/manual',
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('organization').trim().notEmpty().withMessage('Organization is required'),
    body('category').isMongoId().withMessage('Valid category ID is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
  ],
  validate,
  createManualExternalListing
);

router.get('/template', downloadCsvTemplate);
router.post('/bulk-preview', spreadsheetUpload.single('file'), previewBulkImport);
router.post('/bulk-commit', commitBulkImport);

router.get('/review', getExternalReviewQueue);
router.patch(
  '/review/:id',
  [
    param('id').isMongoId().withMessage('Invalid opportunity ID'),
    body('action')
      .optional()
      .isIn(['approve', 'reject', 'unpublish', 'archive', 'edit'])
      .withMessage('Invalid review action'),
  ],
  validate,
  reviewExternalOpportunity
);

module.exports = router;
