const fs = require('fs');
const fsp = fs.promises;
const path = require('path');

const UPLOADS_ROOT = path.resolve(__dirname, '..', 'uploads');

const UPLOAD_SUBDIRS = {
  resume: 'resumes',
  certificate: 'certificates',
  profile: 'profiles',
  logo: 'profiles',
  export: 'exports',
};

const ensureUploadDirs = async () => {
  const uniqueDirs = [...new Set(Object.values(UPLOAD_SUBDIRS))];
  await Promise.all(
    uniqueDirs.map((dir) => fsp.mkdir(path.join(UPLOADS_ROOT, dir), { recursive: true }))
  );
};

/**
 * Resolves a stored relative path securely inside UPLOADS_ROOT,
 * throwing an error if path traversal is detected.
 */
const resolveSafePath = (storedRelativePath) => {
  const normalized = path.normalize(storedRelativePath).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.resolve(UPLOADS_ROOT, normalized);
  if (!fullPath.startsWith(UPLOADS_ROOT + path.sep) && fullPath !== UPLOADS_ROOT) {
    throw new Error('Invalid file path: path traversal detected');
  }
  return fullPath;
};

const fileExists = async (filePath) => {
  try {
    await fsp.access(filePath, fs.constants.F_OK);
    return true;
  } catch {
    return false;
  }
};

const deleteFileSafely = async (filePath) => {
  if (!filePath) return false;
  try {
    const resolved = path.isAbsolute(filePath) ? filePath : resolveSafePath(filePath);
    if (!resolved.startsWith(UPLOADS_ROOT + path.sep)) {
      return false;
    }
    if (await fileExists(resolved)) {
      await fsp.unlink(resolved);
      return true;
    }
    return false;
  } catch (err) {
    console.warn(`File cleanup warning for ${filePath}:`, err.message);
    return false;
  }
};

const sanitizeFilename = (name) => {
  return String(name || 'file')
    .replace(/[/\\?%*:|"<>]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 120);
};

module.exports = {
  UPLOADS_ROOT,
  UPLOAD_SUBDIRS,
  ensureUploadDirs,
  resolveSafePath,
  fileExists,
  deleteFileSafely,
  sanitizeFilename,
};
