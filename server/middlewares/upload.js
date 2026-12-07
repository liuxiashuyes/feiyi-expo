const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const multer = require('multer');
const config = require('../config');
const { badRequest } = require('../utils/errors');

function monthDir() {
  const d = new Date();
  const name = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}`;
  const dir = path.join(config.upload.dir, name);
  fs.mkdirSync(dir, { recursive: true });
  return { dir, name };
}

const storage = multer.diskStorage({
  destination(req, file, cb) {
    const { dir } = monthDir();
    cb(null, dir);
  },
  filename(req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = config.upload.allowedExt.includes(ext) ? ext : '.bin';
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${safeExt}`);
  },
});

/** 白名单：扩展名 + MIME 双重校验 */
function fileFilter(req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!config.upload.allowedExt.includes(ext)) {
    return cb(badRequest(`不支持的文件类型，仅允许 ${config.upload.allowedExt.join(' / ')}`));
  }
  if (!config.upload.allowedMime.includes(file.mimetype)) {
    return cb(badRequest('文件 MIME 类型与扩展名不匹配'));
  }
  return cb(null, true);
}

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: config.upload.maxSize, files: 1 },
});

module.exports = { upload };
