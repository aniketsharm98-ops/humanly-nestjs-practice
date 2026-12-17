const multer = require('multer');
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const ApiError = require('../utils/ApiError');

const uploadsDir = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
}

const MIME_TO_EXTENSIONS = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
  'image/gif': ['.gif'],
  'image/svg+xml': ['.svg'],
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (_req, file, cb) => {
    const allowedExts = MIME_TO_EXTENSIONS[file.mimetype] || [];
    const ext = path.extname(file.originalname).toLowerCase();
    const finalExt = allowedExts.includes(ext) ? ext : allowedExts[0] || '.png';
    const safeName = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${finalExt}`;
    cb(null, safeName);
  },
});

const uploadImage = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB
  },
  fileFilter: (_req, file, cb) => {
    const allowedExts = MIME_TO_EXTENSIONS[file.mimetype];
    if (!allowedExts) {
      return cb(
        new ApiError(
          400,
          'Unsupported file type. Allowed formats: JPG, PNG, WebP, GIF, SVG.'
        )
      );
    }
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (ext && !allowedExts.includes(ext)) {
      return cb(
        new ApiError(
          400,
          `File extension (${ext}) does not match MIME type (${file.mimetype}).`
        )
      );
    }
    return cb(null, true);
  },
});

function verifyUploadedImageSignature(file) {
  if (!file || !file.path) {
    throw new ApiError(400, 'No uploaded file found.');
  }

  let valid = false;
  try {
    const buffer = fs.readFileSync(file.path);
    if (buffer.length === 0) {
      throw new ApiError(400, 'Uploaded image file is empty.');
    }

    if (file.mimetype === 'image/png') {
      valid =
        buffer.length >= 8 &&
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47 &&
        buffer[4] === 0x0d &&
        buffer[5] === 0x0a &&
        buffer[6] === 0x1a &&
        buffer[7] === 0x0a;
    } else if (file.mimetype === 'image/jpeg') {
      valid =
        buffer.length >= 3 &&
        buffer[0] === 0xff &&
        buffer[1] === 0xd8 &&
        buffer[2] === 0xff;
    } else if (file.mimetype === 'image/gif') {
      const header = buffer.subarray(0, 6).toString('ascii');
      valid = header === 'GIF87a' || header === 'GIF89a';
    } else if (file.mimetype === 'image/webp') {
      valid =
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP';
    } else if (file.mimetype === 'image/svg+xml') {
      const text = buffer.toString('utf8');
      const hasSvgTag = /<svg[\s>]/i.test(text);
      const hasUnsafePayload =
        /<script[\s>]/i.test(text) ||
        /\bon\w+\s*=/i.test(text) ||
        /javascript:/i.test(text);
      if (hasUnsafePayload) {
        throw new ApiError(400, 'SVG file contains potentially unsafe script content.');
      }
      valid = hasSvgTag;
    }

    if (!valid) {
      throw new ApiError(
        400,
        'Uploaded file content does not match a valid image signature.'
      );
    }
  } catch (err) {
    if (fs.existsSync(file.path)) {
      fs.unlinkSync(file.path);
    }
    throw err;
  }
}

module.exports = { uploadImage, uploadsDir, verifyUploadedImageSignature };
