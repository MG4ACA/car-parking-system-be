const fs = require('fs').promises;
const path = require('path');
const sharp = require('sharp');
const { v4: uuidv4 } = require('uuid');
const logger = require('../config/logger');
const { AppError } = require('../utils/errorTypes');

/**
 * Image Service
 * Handles image upload, compression, storage, and retrieval
 */
class ImageService {
  constructor() {
    this.uploadDir = process.env.UPLOAD_DIR || './uploads';
    this.compressionQuality = 80;
    this.maxWidth = 1920;
    this.maxHeight = 1080;
    this.imageRetentionDays = parseInt(process.env.IMAGE_RETENTION_DAYS) || 30;
  }

  /**
   * Save and compress an uploaded image
   * @param {Object} file - Multer file object
   * @param {String} type - 'entry' or 'exit'
   * @returns {Promise<String>} - Relative path to saved image
   */
  async saveImage(file, type = 'entry') {
    try {
      // Validate type
      if (!['entry', 'exit'].includes(type)) {
        throw new AppError(
          'Invalid image type. Must be "entry" or "exit"',
          400,
          'INVALID_IMAGE_TYPE'
        );
      }

      // Create date-based directory structure: uploads/entry/2026-01-13/
      const today = new Date().toISOString().split('T')[0];
      const targetDir = path.join(this.uploadDir, type, today);

      // Ensure directory exists
      await fs.mkdir(targetDir, { recursive: true });

      // Generate unique filename
      const filename = `${uuidv4()}.jpg`;
      const fullPath = path.join(targetDir, filename);

      // Compress and save image using sharp
      await sharp(file.buffer)
        .resize(this.maxWidth, this.maxHeight, {
          fit: 'inside',
          withoutEnlargement: true,
        })
        .jpeg({
          quality: this.compressionQuality,
          progressive: true,
        })
        .toFile(fullPath);

      // Return relative path (for database storage)
      const relativePath = path.join(type, today, filename).replace(/\\/g, '/');

      logger.info(`Image saved successfully: ${relativePath}`, {
        originalName: file.originalname,
        size: file.size,
        type,
      });

      return relativePath;
    } catch (error) {
      logger.error('Failed to save image:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to save image', 500, 'IMAGE_SAVE_ERROR', error.message);
    }
  }

  /**
   * Get image file path and verify it exists
   * @param {String} relativePath - Relative path from database
   * @returns {Promise<String>} - Absolute file path
   */
  async getImagePath(relativePath) {
    try {
      if (!relativePath) {
        throw new AppError('Image path is required', 400, 'IMAGE_PATH_REQUIRED');
      }

      const fullPath = path.join(this.uploadDir, relativePath);

      // Check if file exists
      try {
        await fs.access(fullPath);
      } catch {
        throw new AppError('Image not found', 404, 'IMAGE_NOT_FOUND');
      }

      return fullPath;
    } catch (error) {
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to retrieve image', 500, 'IMAGE_RETRIEVAL_ERROR', error.message);
    }
  }

  /**
   * Delete an image file
   * @param {String} relativePath - Relative path from database
   * @returns {Promise<Boolean>}
   */
  async deleteImage(relativePath) {
    try {
      if (!relativePath) {
        return false;
      }

      const fullPath = path.join(this.uploadDir, relativePath);

      // Check if file exists before deleting
      try {
        await fs.access(fullPath);
        await fs.unlink(fullPath);
        logger.info(`Image deleted: ${relativePath}`);
        return true;
      } catch (error) {
        logger.warn(`Image not found for deletion: ${relativePath}`);
        return false;
      }
    } catch (error) {
      logger.error('Failed to delete image:', error);
      return false;
    }
  }

  /**
   * Move image to archive folder
   * @param {String} relativePath - Relative path from database
   * @returns {Promise<String>} - New archived path
   */
  async archiveImage(relativePath) {
    try {
      if (!relativePath) {
        throw new AppError('Image path is required', 400, 'IMAGE_PATH_REQUIRED');
      }

      const sourcePath = path.join(this.uploadDir, relativePath);
      const archivePath = relativePath.replace(/^(entry|exit)\//, '$1/archive/');
      const targetPath = path.join(this.uploadDir, archivePath);

      // Ensure archive directory exists
      await fs.mkdir(path.dirname(targetPath), { recursive: true });

      // Move file to archive
      await fs.rename(sourcePath, targetPath);

      logger.info(`Image archived: ${relativePath} -> ${archivePath}`);

      return archivePath;
    } catch (error) {
      logger.error('Failed to archive image:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to archive image', 500, 'IMAGE_ARCHIVE_ERROR', error.message);
    }
  }

  /**
   * Get images older than specified days
   * @param {Number} days - Number of days
   * @param {String} type - 'entry' or 'exit' or null for both
   * @returns {Promise<Array>} - Array of old image paths
   */
  async getOldImages(days = null, type = null) {
    try {
      const retentionDays = days || this.imageRetentionDays;
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

      const oldImages = [];
      const types = type ? [type] : ['entry', 'exit'];

      for (const imageType of types) {
        const typeDir = path.join(this.uploadDir, imageType);

        try {
          await fs.access(typeDir);
        } catch {
          continue; // Directory doesn't exist, skip
        }

        // Get all date directories
        const dateDirs = await fs.readdir(typeDir);

        for (const dateDir of dateDirs) {
          // Skip archive directory
          if (dateDir === 'archive') continue;

          // Parse date (format: YYYY-MM-DD)
          const dirDate = new Date(dateDir);

          if (dirDate < cutoffDate) {
            const fullDir = path.join(typeDir, dateDir);
            const files = await fs.readdir(fullDir);

            for (const file of files) {
              const relativePath = path.join(imageType, dateDir, file).replace(/\\/g, '/');
              oldImages.push(relativePath);
            }
          }
        }
      }

      return oldImages;
    } catch (error) {
      logger.error('Failed to get old images:', error);
      throw new AppError('Failed to get old images', 500, 'GET_OLD_IMAGES_ERROR', error.message);
    }
  }

  /**
   * Get storage statistics
   * @returns {Promise<Object>} - Storage stats
   */
  async getStorageStats() {
    try {
      const stats = {
        entry: { count: 0, size: 0 },
        exit: { count: 0, size: 0 },
        archive: { count: 0, size: 0 },
        total: { count: 0, size: 0 },
      };

      const types = ['entry', 'exit'];

      for (const type of types) {
        const typeDir = path.join(this.uploadDir, type);

        try {
          await fs.access(typeDir);
        } catch {
          continue;
        }

        const dateDirs = await fs.readdir(typeDir);

        for (const dateDir of dateDirs) {
          const fullDir = path.join(typeDir, dateDir);
          const files = await fs.readdir(fullDir);

          for (const file of files) {
            const filePath = path.join(fullDir, file);
            const fileStat = await fs.stat(filePath);

            if (dateDir === 'archive') {
              stats.archive.count++;
              stats.archive.size += fileStat.size;
            } else {
              stats[type].count++;
              stats[type].size += fileStat.size;
            }
          }
        }
      }

      stats.total.count = stats.entry.count + stats.exit.count + stats.archive.count;
      stats.total.size = stats.entry.size + stats.exit.size + stats.archive.size;

      return stats;
    } catch (error) {
      logger.error('Failed to get storage stats:', error);
      throw new AppError('Failed to get storage stats', 500, 'STORAGE_STATS_ERROR', error.message);
    }
  }

  /**
   * Validate image file
   * @param {Object} file - Multer file object
   * @returns {Object} - Validation result
   */
  validateImage(file) {
    const allowedMimeTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/heic'];
    const maxSize = parseInt(process.env.MAX_FILE_SIZE) || 10485760; // 10MB

    if (!file) {
      return {
        valid: false,
        error: 'No file provided',
      };
    }

    if (!allowedMimeTypes.includes(file.mimetype)) {
      return {
        valid: false,
        error: 'Invalid file type. Only JPG, PNG, and HEIC images are allowed',
      };
    }

    if (file.size > maxSize) {
      return {
        valid: false,
        error: `File size exceeds maximum limit of ${maxSize / 1024 / 1024}MB`,
      };
    }

    return {
      valid: true,
    };
  }
}

module.exports = new ImageService();
