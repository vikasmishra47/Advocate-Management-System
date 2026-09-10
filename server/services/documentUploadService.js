const path = require('path');
const fs = require('fs');
const multer = require('multer');
const ApiError = require('../utils/ApiError');

function uploadDir() {
  return path.resolve(process.env.UPLOAD_DIR || path.join(__dirname, '..', 'uploads'));
}

function ensureUploadDir() {
  const dir = uploadDir();
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
  return dir;
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, ensureUploadDir());
  },
  filename(_req, file, cb) {
    const safe = file.originalname.replace(/[^\w.\-() ]+/g, '_');
    cb(null, `${Date.now()}-${safe}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 15 * 1024 * 1024 },
});

function fileTypeFromName(name) {
  const ext = (name.split('.').pop() || '').toLowerCase();
  if (ext === 'pdf') return 'pdf';
  if (['jpg', 'jpeg', 'png', 'gif', 'webp'].includes(ext)) return 'image';
  if (['doc', 'docx'].includes(ext)) return 'doc';
  return 'file';
}

function publicUrl(storedName) {
  return `/uploads/${storedName}`;
}

function absolutePath(storedName) {
  return path.join(uploadDir(), storedName);
}

function removeFile(storedName) {
  if (!storedName) return;
  const full = absolutePath(path.basename(storedName));
  if (fs.existsSync(full)) {
    fs.unlinkSync(full);
  }
}

function storedNameFromUrl(fileUrl) {
  if (!fileUrl) return '';
  return path.basename(fileUrl);
}

function requireFile(req, _res, next) {
  if (!req.file) {
    return next(new ApiError(422, 'A file is required'));
  }
  next();
}

module.exports = {
  upload,
  fileTypeFromName,
  publicUrl,
  removeFile,
  storedNameFromUrl,
  ensureUploadDir,
  requireFile,
};
