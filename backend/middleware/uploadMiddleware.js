const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const ApiError = require('../utils/ApiError');
const { UPLOADS_ROOT, UPLOAD_SUBDIRS, sanitizeFilename } = require('../utils/fileHelper');

const ALLOWED_FILE_RULES = {
  resume: {
    mimeTypes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
    extensions: ['.pdf', '.doc', '.docx'],
    maxSize: 5 * 1024 * 1024, // 5 MB
    label: 'PDF, DOC, or DOCX',
  },
  certificate: {
    mimeTypes: ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'],
    extensions: ['.pdf', '.jpg', '.jpeg', '.png', '.webp'],
    maxSize: 5 * 1024 * 1024, // 5 MB
    label: 'PDF, JPG, PNG, or WEBP',
  },
  profile: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    extensions: ['.jpg', '.jpeg', '.png', '.webp'],
    maxSize: 2 * 1024 * 1024, // 2 MB
    label: 'JPG, PNG, or WEBP',
  },
  logo: {
    mimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    extensions: ['.jpg', '.jpeg', '.png', '.webp'],
    maxSize: 2 * 1024 * 1024, // 2 MB
    label: 'JPG, PNG, or WEBP',
  },
};

const fs = require('fs');

/**
 * Validates file header magic bytes to reject spoofed extensions / MIME types.
 */
const hasValidMagicBytes = (filePath, ext) => {
  try {
    const fd = fs.openSync(filePath, 'r');
    const buf = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buf, 0, 12, 0);
    fs.closeSync(fd);
    if (bytesRead < 4) return false;

    if (ext === '.pdf') return buf.slice(0, 4).toString('ascii') === '%PDF';
    if (ext === '.png') return buf.slice(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47]));
    if (ext === '.jpg' || ext === '.jpeg') return buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
    if (ext === '.webp') {
      return bytesRead >= 12 && buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP';
    }
    if (ext === '.docx') return buf.slice(0, 4).equals(Buffer.from([0x50, 0x4b, 0x03, 0x04]));
    if (ext === '.doc') return buf.slice(0, 4).equals(Buffer.from([0xd0, 0xcf, 0x11, 0xe0]));
    return false;
  } catch {
    return false;
  }
};

const getDocType = (req) => {
  const raw = String(req.body?.documentType || req.query?.documentType || 'resume').toLowerCase();
  return Object.prototype.hasOwnProperty.call(ALLOWED_FILE_RULES, raw) ? raw : null;
};

const storage = multer.diskStorage({
  destination: (req, _file, cb) => {
    const docType = getDocType(req);
    if (!docType) {
      return cb(new ApiError(400, 'Invalid documentType. Must be resume, certificate, profile, or logo.'));
    }
    const subDir = UPLOAD_SUBDIRS[docType] || 'resumes';
    cb(null, path.join(UPLOADS_ROOT, subDir));
  },
  filename: (req, file, cb) => {
    const docType = getDocType(req) || 'file';
    const ext = path.extname(file.originalname || '').toLowerCase();
    const base = path.basename(sanitizeFilename(file.originalname), ext).slice(0, 40);
    const uniqueId = crypto.randomBytes(12).toString('hex');
    cb(null, `${docType}-${Date.now()}-${uniqueId}-${base}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const docType = getDocType(req);
  if (!docType) {
    return cb(new ApiError(400, 'Invalid documentType. Must be resume, certificate, profile, or logo.'));
  }

  const rule = ALLOWED_FILE_RULES[docType];
  const ext = path.extname(file.originalname || '').toLowerCase();
  const mimeValid = rule.mimeTypes.includes(file.mimetype);
  const extValid = rule.extensions.includes(ext);

  if (!mimeValid || !extValid) {
    return cb(
      new ApiError(
        400,
        `Invalid file type for ${docType}. Allowed formats: ${rule.label}.`
      )
    );
  }

  cb(null, true);
};

// Use max global limit (5 MB) in Multer, then verify docType-specific size inside uploadSingleDocument
const uploader = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
  },
});

const uploadSingleDocument = (req, res, next) => {
  const handler = uploader.single('file');
  handler(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new ApiError(400, 'File exceeds the maximum allowed size of 5 MB.'));
      }
      return next(new ApiError(400, `Upload error: ${err.message}`));
    }
    if (err) {
      return next(err);
    }
    if (!req.file) {
      return next(new ApiError(400, 'Please select a file to upload under the field name "file".'));
    }

    const docType = getDocType(req);
    const rule = ALLOWED_FILE_RULES[docType];
    if (rule && req.file.size > rule.maxSize) {
      const { deleteFileSafely } = require('../utils/fileHelper');
      deleteFileSafely(req.file.path);
      return next(
        new ApiError(
          400,
          `File too large for ${docType}. Maximum allowed size is ${Math.round(
            rule.maxSize / (1024 * 1024)
          )} MB.`
        )
      );
    }

    const ext = path.extname(req.file.originalname || '').toLowerCase();
    if (!hasValidMagicBytes(req.file.path, ext)) {
      const { deleteFileSafely } = require('../utils/fileHelper');
      deleteFileSafely(req.file.path);
      return next(
        new ApiError(
          400,
          'Uploaded file content does not match its declared file extension.'
        )
      );
    }

    req.documentType = docType;
    next();
  });
};

module.exports = { uploadSingleDocument, ALLOWED_FILE_RULES };
