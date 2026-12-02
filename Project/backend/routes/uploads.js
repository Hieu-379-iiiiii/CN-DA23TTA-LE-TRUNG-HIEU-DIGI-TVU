const express = require('express');
const fs = require('fs');
const path = require('path');
const multer = require('multer');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const allowedTypes = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/svg+xml',
]);

const extensions = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/svg+xml': '.svg',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    cb(null, `${suffix}${extensions[file.mimetype] || path.extname(file.originalname).toLowerCase()}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 25 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!allowedTypes.has(file.mimetype)) {
      const error = new Error('Only JPEG, PNG, WEBP, and SVG images are allowed');
      error.status = 400;
      return cb(error);
    }
    cb(null, true);
  },
});

router.post('/image', authenticate, (req, res, next) => {
  upload.single('image')(req, res, error => {
    if (error) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        error.status = 400;
        error.message = 'Image must be 25 MB or smaller';
      }
      return next(error);
    }
    if (!req.file) {
      const error = new Error('An image file is required');
      error.status = 400;
      return next(error);
    }

    const baseUrl = process.env.BACKEND_PUBLIC_URL
      || `${req.protocol}://${req.get('host')}`;
    res.status(201).json({
      success: true,
      data: {
        url: `${baseUrl}/uploads/${encodeURIComponent(req.file.filename)}`,
        filename: req.file.filename,
      },
    });
  });
});

module.exports = router;
