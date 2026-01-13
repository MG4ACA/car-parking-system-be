const imageService = require('../services/imageService');
const ocrService = require('../services/ocrService');
const cleanupService = require('../services/cleanupService');
const logger = require('../config/logger');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const { ValidationError } = require('../utils/errorTypes');
const path = require('path');

/**
 * Image Controller - Handles image upload, retrieval, and management
 */

/**
 * Upload image with OCR processing
 * @route POST /api/images/upload
 * @access Operator, Admin
 */
exports.uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ValidationError('No image file provided');
    }

    const { type } = req.body; // 'entry' or 'exit'

    if (!['entry', 'exit'].includes(type)) {
      throw new ValidationError('Invalid image type. Must be entry or exit');
    }

    // Validate image
    const validation = imageService.validateImage(req.file);
    if (!validation.valid) {
      throw new ValidationError(validation.error);
    }

    logger.info(`Uploading ${type} image: ${req.file.originalname}`);

    // Save and compress image
    const imagePath = await imageService.saveImage(req.file, type);

    // Perform OCR if requested
    let ocrResult = null;
    if (req.body.performOCR === 'true' || req.body.performOCR === true) {
      try {
        const fullPath = await imageService.getImagePath(imagePath);
        ocrResult = await ocrService.detectLicensePlate(fullPath);

        logger.info('OCR result:', {
          plateNumber: ocrResult.plateNumber,
          confidence: ocrResult.confidence,
          manualEntryRequired: ocrResult.manualEntryRequired,
        });
      } catch (ocrError) {
        logger.error('OCR processing failed:', ocrError);
        // OCR failure doesn't fail the upload
        ocrResult = {
          success: false,
          error: ocrError.message,
          manualEntryRequired: true,
        };
      }
    }

    const response = {
      imagePath,
      type,
      originalName: req.file.originalname,
      size: req.file.size,
      uploadedAt: new Date(),
    };

    if (ocrResult) {
      response.ocr = ocrResult;
    }

    logger.info('Image uploaded successfully:', imagePath);

    return successResponse(res, response, 'Image uploaded successfully', 201);
  } catch (error) {
    logger.error('Image upload failed:', error);
    next(error);
  }
};

/**
 * Upload multiple images with OCR
 * @route POST /api/images/upload-multiple
 * @access Operator, Admin
 */
exports.uploadMultipleImages = async (req, res, next) => {
  try {
    if (!req.files || req.files.length === 0) {
      throw new ValidationError('No image files provided');
    }

    const { type } = req.body;

    if (!['entry', 'exit'].includes(type)) {
      throw new ValidationError('Invalid image type. Must be entry or exit');
    }

    logger.info(`Uploading ${req.files.length} ${type} images`);

    const uploadResults = [];
    const imagePaths = [];

    // Upload all images
    for (const file of req.files) {
      try {
        const validation = imageService.validateImage(file);
        if (!validation.valid) {
          uploadResults.push({
            originalName: file.originalname,
            success: false,
            error: validation.error,
          });
          continue;
        }

        const imagePath = await imageService.saveImage(file, type);
        imagePaths.push(imagePath);

        uploadResults.push({
          originalName: file.originalname,
          success: true,
          imagePath,
          size: file.size,
        });
      } catch (error) {
        logger.error(`Failed to upload image: ${file.originalname}`, error);
        uploadResults.push({
          originalName: file.originalname,
          success: false,
          error: error.message,
        });
      }
    }

    // Perform OCR on all uploaded images
    let ocrResult = null;
    if (req.body.performOCR === 'true' || req.body.performOCR === true) {
      try {
        const fullPaths = await Promise.all(
          imagePaths.map((path) => imageService.getImagePath(path))
        );
        ocrResult = await ocrService.detectFromMultipleImages(fullPaths);

        logger.info('Multi-image OCR result:', {
          plateNumber: ocrResult.plateNumber,
          confidence: ocrResult.confidence,
          detections: ocrResult.detections.length,
        });
      } catch (ocrError) {
        logger.error('OCR processing failed:', ocrError);
        ocrResult = {
          success: false,
          error: ocrError.message,
          manualEntryRequired: true,
        };
      }
    }

    const successCount = uploadResults.filter((r) => r.success).length;
    const failCount = uploadResults.filter((r) => !r.success).length;

    const response = {
      totalFiles: req.files.length,
      successCount,
      failCount,
      type,
      results: uploadResults,
      imagePaths: imagePaths,
      uploadedAt: new Date(),
    };

    if (ocrResult) {
      response.ocr = ocrResult;
    }

    logger.info(`Multiple images uploaded: ${successCount} success, ${failCount} failed`);

    return successResponse(res, response, 'Images upload completed', 201);
  } catch (error) {
    logger.error('Multiple images upload failed:', error);
    next(error);
  }
};

/**
 * Get image by path
 * @route GET /api/images/:type/:date/:filename
 * @access Authenticated users
 */
exports.getImage = async (req, res, next) => {
  try {
    const { type, date, filename } = req.params;

    if (!['entry', 'exit', 'archive'].includes(type)) {
      throw new ValidationError('Invalid image type');
    }

    // Construct relative path
    const relativePath = path.join(type, date, filename);

    // Get full path
    const fullPath = await imageService.getImagePath(relativePath);

    logger.info('Serving image:', relativePath);

    // Send file
    res.sendFile(fullPath, (err) => {
      if (err) {
        logger.error('Failed to send image:', err);
        next(err);
      }
    });
  } catch (error) {
    logger.error('Failed to get image:', error);
    next(error);
  }
};

/**
 * Get storage statistics
 * @route GET /api/images/stats
 * @access Admin
 */
exports.getStorageStats = async (req, res, next) => {
  try {
    logger.info('Fetching storage statistics');

    const stats = await imageService.getStorageStats();

    return successResponse(res, stats, 'Storage statistics retrieved successfully');
  } catch (error) {
    logger.error('Failed to get storage stats:', error);
    next(error);
  }
};

/**
 * Trigger manual cleanup
 * @route POST /api/images/cleanup
 * @access Admin
 */
exports.triggerCleanup = async (req, res, next) => {
  try {
    const { dryRun } = req.body;

    logger.info(`Manual cleanup triggered (dry run: ${dryRun || false})`);

    const result = await cleanupService.runCleanup(dryRun === true);

    return successResponse(res, result, 'Cleanup process completed');
  } catch (error) {
    logger.error('Manual cleanup failed:', error);
    next(error);
  }
};

/**
 * Clean up orphaned images
 * @route POST /api/images/cleanup-orphaned
 * @access Admin
 */
exports.cleanupOrphanedImages = async (req, res, next) => {
  try {
    logger.info('Orphaned images cleanup triggered');

    const result = await cleanupService.cleanupOrphanedImages();

    return successResponse(res, result, 'Orphaned images cleanup completed');
  } catch (error) {
    logger.error('Orphaned images cleanup failed:', error);
    next(error);
  }
};

/**
 * Clean up images by date
 * @route POST /api/images/cleanup-by-date
 * @access Admin
 */
exports.cleanupByDate = async (req, res, next) => {
  try {
    const { date, type } = req.body;

    if (!date) {
      throw new ValidationError('Date is required');
    }

    if (type && !['entry', 'exit'].includes(type)) {
      throw new ValidationError('Invalid type. Must be entry or exit');
    }

    logger.info(`Date-specific cleanup triggered: ${date}, type: ${type || 'all'}`);

    const result = await cleanupService.cleanupByDate(date, type);

    return successResponse(res, result, 'Date-specific cleanup completed');
  } catch (error) {
    logger.error('Date-specific cleanup failed:', error);
    next(error);
  }
};

/**
 * Get cleanup service status
 * @route GET /api/images/cleanup-status
 * @access Admin
 */
exports.getCleanupStatus = async (req, res, next) => {
  try {
    const status = cleanupService.getStatus();

    return successResponse(res, status, 'Cleanup status retrieved successfully');
  } catch (error) {
    logger.error('Failed to get cleanup status:', error);
    next(error);
  }
};

/**
 * Get OCR service status
 * @route GET /api/images/ocr-status
 * @access Admin
 */
exports.getOCRStatus = async (req, res, next) => {
  try {
    const status = ocrService.getStatus();

    return successResponse(res, status, 'OCR status retrieved successfully');
  } catch (error) {
    logger.error('Failed to get OCR status:', error);
    next(error);
  }
};

/**
 * Delete image
 * @route DELETE /api/images/:type/:date/:filename
 * @access Admin
 */
exports.deleteImage = async (req, res, next) => {
  try {
    const { type, date, filename } = req.params;

    if (!['entry', 'exit', 'archive'].includes(type)) {
      throw new ValidationError('Invalid image type');
    }

    // Construct relative path
    const relativePath = path.join(type, date, filename);

    logger.info('Deleting image:', relativePath);

    await imageService.deleteImage(relativePath);

    return successResponse(res, { imagePath: relativePath }, 'Image deleted successfully');
  } catch (error) {
    logger.error('Failed to delete image:', error);
    next(error);
  }
};

/**
 * Archive image
 * @route POST /api/images/archive
 * @access Admin
 */
exports.archiveImage = async (req, res, next) => {
  try {
    const { imagePath } = req.body;

    if (!imagePath) {
      throw new ValidationError('Image path is required');
    }

    logger.info('Archiving image:', imagePath);

    const archivedPath = await imageService.archiveImage(imagePath);

    return successResponse(
      res,
      { originalPath: imagePath, archivedPath },
      'Image archived successfully'
    );
  } catch (error) {
    logger.error('Failed to archive image:', error);
    next(error);
  }
};
