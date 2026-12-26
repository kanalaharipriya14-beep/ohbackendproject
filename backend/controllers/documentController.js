const path = require('path');
const Document = require('../models/Document');
const User = require('../models/User');
const Application = require('../models/Application');
const Opportunity = require('../models/Opportunity');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');
const {
  UPLOAD_SUBDIRS,
  resolveSafePath,
  fileExists,
  deleteFileSafely,
  sanitizeFilename,
} = require('../utils/fileHelper');

/**
 * POST /api/documents/upload
 * Uploads a resume, certificate, profile image, or organization logo via Multer.
 */
const uploadDocument = asyncHandler(async (req, res) => {
  const docType = req.documentType || 'resume';
  const subDir = UPLOAD_SUBDIRS[docType] || 'resumes';
  const relativePath = path.posix.join(subDir, req.file.filename);

  const doc = await Document.create({
    user: req.user._id,
    originalName: req.file.originalname,
    storedName: req.file.filename,
    fileType: req.file.mimetype,
    fileSize: req.file.size,
    filePath: relativePath,
    documentType: docType,
  });

  // Update user's profileImage / organizationLogo URL when applicable
  if (docType === 'profile') {
    await User.findByIdAndUpdate(req.user._id, {
      profileImage: `/api/documents/${doc._id}/download?inline=true`,
    });
  } else if (docType === 'logo') {
    await User.findByIdAndUpdate(req.user._id, {
      organizationLogo: `/api/documents/${doc._id}/download?inline=true`,
    });
  }

  res.status(201).json({
    success: true,
    message: `${docType.charAt(0).toUpperCase() + docType.slice(1)} uploaded successfully.`,
    data: { document: doc },
  });
});

/**
 * GET /api/documents
 * Returns documents belonging to the current user.
 */
const getMyDocuments = asyncHandler(async (req, res) => {
  const filter = { user: req.user._id };
  if (req.query.documentType) {
    filter.documentType = req.query.documentType;
  }

  const documents = await Document.find(filter).sort({ uploadedAt: -1 });

  res.status(200).json({
    success: true,
    message: 'Documents retrieved successfully.',
    data: { documents },
  });
});

/**
 * GET /api/documents/:id/download
 * Streams file securely with strict authorization and path-traversal checks.
 */
const downloadDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  const isPublicAvatar = doc.documentType === 'logo' || doc.documentType === 'profile';
  const requester = req.user;

  if (!isPublicAvatar) {
    if (!requester) {
      throw new ApiError(401, 'Authentication required to download this document.');
    }

    const isOwner = String(doc.user) === String(requester._id);
    const isAdmin = requester.role === 'admin';
    let isAuthorizedOrganizer = false;

    if (requester.role === 'organizer' && !isOwner) {
      const freshOrg = await User.findById(requester._id).select('isVerified verificationStatus isActive');
      if (!freshOrg || !freshOrg.isActive || !freshOrg.isVerified || freshOrg.verificationStatus !== 'verified') {
        throw new ApiError(403, 'Your organization must be approved by an administrator before you can perform this action.');
      }
      const myOppIds = await Opportunity.find({ createdBy: requester._id }).distinct('_id');
      const linkedApp = await Application.exists({
        student: doc.user,
        opportunity: { $in: myOppIds },
      });
      isAuthorizedOrganizer = Boolean(linkedApp);
    }

    if (!isOwner && !isAdmin && !isAuthorizedOrganizer) {
      throw new ApiError(403, 'Forbidden: You are not authorized to access this document.');
    }
  }

  let absolutePath;
  try {
    absolutePath = resolveSafePath(doc.filePath);
  } catch {
    throw new ApiError(403, 'Access denied: invalid file path.');
  }

  if (!(await fileExists(absolutePath))) {
    throw new ApiError(404, 'Document file no longer exists on the server.');
  }

  const safeDownloadName = sanitizeFilename(doc.originalName);
  const disposition = req.query.inline === 'true' && doc.fileType.startsWith('image/')
    ? 'inline'
    : 'attachment';

  res.setHeader('Content-Type', doc.fileType || 'application/octet-stream');
  res.setHeader('Content-Disposition', `${disposition}; filename="${safeDownloadName}"`);
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const fs = require('fs');
  const readStream = fs.createReadStream(absolutePath);
  readStream.on('error', () => {
    if (!res.headersSent) {
      res.status(500).json({ success: false, message: 'Failed to stream document.', data: null });
    } else {
      res.end();
    }
  });
  readStream.pipe(res);
});

/**
 * DELETE /api/documents/:id
 */
const deleteDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findById(req.params.id);
  if (!doc) {
    throw new ApiError(404, 'Document not found.');
  }

  const isOwner = String(doc.user) === String(req.user._id);
  if (!isOwner && req.user.role !== 'admin') {
    throw new ApiError(403, 'Forbidden: You can only delete your own documents.');
  }

  await deleteFileSafely(doc.filePath);

  if (doc.documentType === 'profile') {
    await User.findByIdAndUpdate(doc.user, { profileImage: '' });
  } else if (doc.documentType === 'logo') {
    await User.findByIdAndUpdate(doc.user, { organizationLogo: '' });
  }

  await doc.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Document deleted successfully.',
    data: null,
  });
});

module.exports = {
  uploadDocument,
  getMyDocuments,
  downloadDocument,
  deleteDocument,
};
