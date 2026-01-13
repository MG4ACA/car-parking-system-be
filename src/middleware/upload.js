const multer = require('multer');
const { AppError } = require('../utils/errorTypes');

/**
 * Multer configuration for image uploads
 * Uses memory storage for processing with sharp before saving
 */

// Memory storage (files stored in buffer for processing)
const storage = multer.memoryStorage();

// File filter - validate file types
const fileFilter = (req, file, cb) => {
  const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic'];

  if (allowedMimeTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      new AppError(
        'Invalid file type. Only JPG, PNG, and HEIC images are allowed',
        400,
        'INVALID_FILE_TYPE'
      ),
      false
    );
  }
};

// Multer configuration
const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: {
    fileSize: parseInt(process.env.MAX_FILE_SIZE) || 10485760, // 10MB default
  },
});

/**
 * Single image upload middleware
 */
const uploadSingle = upload.single('image');

/**
 * Multiple images upload middleware (max 5)
 */
const uploadMultiple = upload.array('images', 5);

/**
 * Handle multer errors
 */
const handleUploadError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    // Multer-specific errors
    if (err.code === 'LIMIT_FILE_SIZE') {
      const maxSize = (parseInt(process.env.MAX_FILE_SIZE) || 10485760) / 1024 / 1024;
      return res.status(400).json({
        success: false,
        error: 'File size limit exceeded',
        message: `Maximum file size is ${maxSize}MB`,
        code: 'FILE_TOO_LARGE',
        timestamp: new Date().toISOString(),
      });
    }

    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: 'Too many files',
        message: 'Maximum 5 files allowed',
        code: 'TOO_MANY_FILES',
        timestamp: new Date().toISOString(),
      });
    }

    if (err.code === 'LIMIT_UNEXPECTED_FILE') {
      return res.status(400).json({
        success: false,
        error: 'Unexpected file field',
        message: 'Invalid file field name',
        code: 'UNEXPECTED_FIELD',
        timestamp: new Date().toISOString(),
      });
    }

    // Generic multer error
    return res.status(400).json({
      success: false,
      error: 'File upload error',
      message: err.message,
      code: 'UPLOAD_ERROR',
      timestamp: new Date().toISOString(),
    });
  }

  if (err instanceof AppError) {
    // Custom app errors (from fileFilter)
    return res.status(err.statusCode).json({
      success: false,
      error: err.message,
      message: err.message,
      code: err.code,
      timestamp: new Date().toISOString(),
    });
  }

  // Pass other errors to next middleware
  next(err);
};

/**
 * Wrapper to handle upload errors gracefully
 */
const uploadSingleWithErrorHandling = (req, res, next) => {
  uploadSingle(req, res, (err) => {
    if (err) {
      return handleUploadError(err, req, res, next);
    }
    next();
  });
};

const uploadMultipleWithErrorHandling = (req, res, next) => {
  uploadMultiple(req, res, (err) => {
    if (err) {
      return handleUploadError(err, req, res, next);
    }
    next();
  });
};

module.exports = {
  uploadSingle: uploadSingleWithErrorHandling,
  uploadMultiple: uploadMultipleWithErrorHandling,
  handleUploadError,
  upload, // Raw multer instance if needed
};
