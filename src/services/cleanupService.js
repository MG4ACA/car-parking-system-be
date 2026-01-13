const cron = require('node-cron');
const logger = require('../config/logger');
const imageService = require('./imageService');
const { ParkingSession } = require('../models');

/**
 * Cleanup Service - Scheduled image cleanup
 * Archives images older than 30 days (configurable)
 */
class CleanupService {
  constructor() {
    this.isRunning = false;
    this.lastRunTime = null;
    this.cronJob = null;
    this.imageRetentionDays = parseInt(process.env.IMAGE_RETENTION_DAYS) || 30;
  }

  /**
   * Initialize scheduled cleanup job
   * Runs daily at 2 AM
   */
  initializeScheduler() {
    // Schedule: "0 2 * * *" = Every day at 2:00 AM
    this.cronJob = cron.schedule('0 2 * * *', async () => {
      logger.info('Starting scheduled image cleanup job');
      await this.runCleanup();
    });

    logger.info(
      `Image cleanup scheduler initialized (retention: ${this.imageRetentionDays} days, runs daily at 2 AM)`
    );
  }

  /**
   * Stop the scheduler
   */
  stopScheduler() {
    if (this.cronJob) {
      this.cronJob.stop();
      logger.info('Image cleanup scheduler stopped');
    }
  }

  /**
   * Run cleanup process
   * @param {Boolean} isDryRun - If true, only report what would be deleted
   * @returns {Promise<Object>} - Cleanup results
   */
  async runCleanup(isDryRun = false) {
    if (this.isRunning) {
      logger.warn('Cleanup job already running, skipping...');
      return {
        success: false,
        message: 'Cleanup job already in progress',
      };
    }

    this.isRunning = true;
    const startTime = Date.now();

    try {
      logger.info(`Starting cleanup process (dry run: ${isDryRun})`);

      // Get old images
      const oldImages = await imageService.getOldImages(this.imageRetentionDays);

      if (oldImages.length === 0) {
        logger.info('No images to clean up');
        return {
          success: true,
          message: 'No images to clean up',
          imagesProcessed: 0,
          imagesArchived: 0,
          imagesFailed: 0,
          duration: Date.now() - startTime,
        };
      }

      logger.info(`Found ${oldImages.length} images older than ${this.imageRetentionDays} days`);

      let archived = 0;
      let failed = 0;
      const failedImages = [];

      // Process each image
      for (const imagePath of oldImages) {
        try {
          if (!isDryRun) {
            // Check if image is referenced in any parking session
            const isReferenced = await this.isImageReferenced(imagePath);

            if (isReferenced) {
              // Archive instead of delete if still referenced
              await imageService.archiveImage(imagePath);
              archived++;
            } else {
              // Delete if not referenced
              await imageService.deleteImage(imagePath);
              archived++;
            }
          } else {
            // Dry run - just count
            archived++;
          }
        } catch (error) {
          logger.error(`Failed to process image: ${imagePath}`, error);
          failed++;
          failedImages.push({
            path: imagePath,
            error: error.message,
          });
        }
      }

      const duration = Date.now() - startTime;

      const result = {
        success: true,
        message: isDryRun ? 'Dry run completed' : 'Cleanup completed successfully',
        imagesProcessed: oldImages.length,
        imagesArchived: archived,
        imagesFailed: failed,
        duration,
        failedImages: failed > 0 ? failedImages : undefined,
        isDryRun,
      };

      logger.info('Cleanup process completed:', result);

      this.lastRunTime = new Date();

      return result;
    } catch (error) {
      logger.error('Cleanup process failed:', error);
      return {
        success: false,
        message: 'Cleanup process failed',
        error: error.message,
        duration: Date.now() - startTime,
      };
    } finally {
      this.isRunning = false;
    }
  }

  /**
   * Check if image is still referenced in database
   * @param {String} imagePath - Relative image path
   * @returns {Promise<Boolean>}
   */
  async isImageReferenced(imagePath) {
    try {
      const session = await ParkingSession.findOne({
        where: {
          [require('sequelize').Op.or]: [
            { entry_image_path: imagePath },
            { exit_image_path: imagePath },
          ],
        },
      });

      return session !== null;
    } catch (error) {
      logger.error('Failed to check image reference:', error);
      return true; // Assume referenced if check fails (safer)
    }
  }

  /**
   * Clean up orphaned images (not referenced in database)
   * @returns {Promise<Object>}
   */
  async cleanupOrphanedImages() {
    try {
      logger.info('Starting orphaned images cleanup');

      // Get all parking sessions with image paths
      const sessions = await ParkingSession.findAll({
        attributes: ['entry_image_path', 'exit_image_path'],
      });

      const referencedImages = new Set();
      sessions.forEach((session) => {
        if (session.entry_image_path) referencedImages.add(session.entry_image_path);
        if (session.exit_image_path) referencedImages.add(session.exit_image_path);
      });

      // Get all images from filesystem
      const allImages = await imageService.getOldImages(0); // Get all images regardless of age

      let deleted = 0;
      let failed = 0;

      for (const imagePath of allImages) {
        if (!referencedImages.has(imagePath)) {
          try {
            await imageService.deleteImage(imagePath);
            deleted++;
          } catch (error) {
            logger.error(`Failed to delete orphaned image: ${imagePath}`, error);
            failed++;
          }
        }
      }

      logger.info(`Orphaned images cleanup completed: ${deleted} deleted, ${failed} failed`);

      return {
        success: true,
        message: 'Orphaned images cleanup completed',
        totalImages: allImages.length,
        referencedImages: referencedImages.size,
        orphanedDeleted: deleted,
        failed,
      };
    } catch (error) {
      logger.error('Orphaned images cleanup failed:', error);
      return {
        success: false,
        message: 'Orphaned images cleanup failed',
        error: error.message,
      };
    }
  }

  /**
   * Get cleanup service status
   * @returns {Object}
   */
  getStatus() {
    return {
      isRunning: this.isRunning,
      lastRunTime: this.lastRunTime,
      nextRunTime: this.cronJob ? this.cronJob.nextDate() : null,
      retentionDays: this.imageRetentionDays,
      schedulerActive: this.cronJob ? true : false,
    };
  }

  /**
   * Clean up images for a specific date
   * @param {String} date - Date in YYYY-MM-DD format
   * @param {String} type - 'entry' or 'exit'
   * @returns {Promise<Object>}
   */
  async cleanupByDate(date, type = null) {
    try {
      logger.info(`Cleaning up images for date: ${date}, type: ${type || 'all'}`);

      const types = type ? [type] : ['entry', 'exit'];
      let archived = 0;
      let failed = 0;

      for (const imageType of types) {
        const images = await imageService.getOldImages(0, imageType);
        const dateImages = images.filter((path) => path.includes(date));

        for (const imagePath of dateImages) {
          try {
            await imageService.archiveImage(imagePath);
            archived++;
          } catch (error) {
            logger.error(`Failed to archive image: ${imagePath}`, error);
            failed++;
          }
        }
      }

      return {
        success: true,
        message: `Cleanup completed for ${date}`,
        date,
        type: type || 'all',
        imagesArchived: archived,
        imagesFailed: failed,
      };
    } catch (error) {
      logger.error('Date-specific cleanup failed:', error);
      return {
        success: false,
        message: 'Date-specific cleanup failed',
        error: error.message,
      };
    }
  }
}

module.exports = new CleanupService();
