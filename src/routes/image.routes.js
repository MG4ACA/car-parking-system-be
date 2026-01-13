const express = require('express');
const router = express.Router();
const imageController = require('../controllers/imageController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const { uploadSingle, uploadMultiple, handleUploadError } = require('../middleware/upload');
const {
  validateImageUpload,
  validateMultipleImagesUpload,
  validateImagePath,
  validateCleanup,
  validateCleanupByDate,
  validateArchiveImage,
} = require('../validators/imageValidator');

/**
 * Image Routes
 * Base path: /api/images
 */

/**
 * @route   POST /api/images/upload
 * @desc    Upload single image with optional OCR
 * @access  Operator, Admin
 */
router.post(
  '/upload',
  authenticate,
  authorize('operator', 'admin'),
  uploadSingle,
  handleUploadError,
  validateImageUpload,
  imageController.uploadImage
);

/**
 * @route   POST /api/images/upload-multiple
 * @desc    Upload multiple images with optional OCR
 * @access  Operator, Admin
 */
router.post(
  '/upload-multiple',
  authenticate,
  authorize('operator', 'admin'),
  uploadMultiple,
  handleUploadError,
  validateMultipleImagesUpload,
  imageController.uploadMultipleImages
);

/**
 * @route   GET /api/images/stats
 * @desc    Get storage statistics
 * @access  Admin
 */
router.get('/stats', authenticate, authorize('admin'), imageController.getStorageStats);

/**
 * @route   POST /api/images/cleanup
 * @desc    Trigger manual cleanup
 * @access  Admin
 */
router.post(
  '/cleanup',
  authenticate,
  authorize('admin'),
  validateCleanup,
  imageController.triggerCleanup
);

/**
 * @route   POST /api/images/cleanup-orphaned
 * @desc    Clean up orphaned images (not referenced in database)
 * @access  Admin
 */
router.post(
  '/cleanup-orphaned',
  authenticate,
  authorize('admin'),
  imageController.cleanupOrphanedImages
);

/**
 * @route   POST /api/images/cleanup-by-date
 * @desc    Clean up images by specific date
 * @access  Admin
 */
router.post(
  '/cleanup-by-date',
  authenticate,
  authorize('admin'),
  validateCleanupByDate,
  imageController.cleanupByDate
);

/**
 * @route   GET /api/images/cleanup-status
 * @desc    Get cleanup service status
 * @access  Admin
 */
router.get('/cleanup-status', authenticate, authorize('admin'), imageController.getCleanupStatus);

/**
 * @route   GET /api/images/ocr-status
 * @desc    Get OCR service status
 * @access  Admin
 */
router.get('/ocr-status', authenticate, authorize('admin'), imageController.getOCRStatus);

/**
 * @route   POST /api/images/archive
 * @desc    Archive an image
 * @access  Admin
 */
router.post(
  '/archive',
  authenticate,
  authorize('admin'),
  validateArchiveImage,
  imageController.archiveImage
);

/**
 * @route   GET /api/images/:type/:date/:filename
 * @desc    Get image by path
 * @access  Authenticated users
 */
router.get('/:type/:date/:filename', authenticate, validateImagePath, imageController.getImage);

/**
 * @route   DELETE /api/images/:type/:date/:filename
 * @desc    Delete image
 * @access  Admin
 */
router.delete(
  '/:type/:date/:filename',
  authenticate,
  authorize('admin'),
  validateImagePath,
  imageController.deleteImage
);

module.exports = router;
