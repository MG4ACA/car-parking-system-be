const express = require('express');
const settingController = require('../controllers/settingController');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/rbac');
const { validate, validateQuery } = require('../middleware/validation');
const {
  createSettingSchema,
  updateSettingSchema,
  getSettingsQuerySchema,
} = require('../validators/settingValidator');

const router = express.Router();

/**
 * @route   GET /api/settings
 * @desc    Get all system settings (paginated)
 * @access  Public - all users can view
 */
router.get('/', validateQuery(getSettingsQuerySchema), settingController.getSettings);

/**
 * @route   GET /api/settings/:key
 * @desc    Get setting by key
 * @access  Public
 */
router.get(
  '/:key',
  (req, res, next) => {
    // Basic key validation without Joi schema (simple string check)
    if (!req.params.key || req.params.key.length < 3 || req.params.key.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Invalid setting key',
        message: 'Setting key must be between 3-50 characters',
        timestamp: new Date().toISOString(),
      });
    }
    next();
  },
  settingController.getSettingByKey
);

/**
 * @route   POST /api/settings
 * @desc    Create new system setting
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createSettingSchema),
  settingController.createSetting
);

/**
 * @route   PUT /api/settings/:key
 * @desc    Update system setting
 * @access  Private (Admin only)
 */
router.put(
  '/:key',
  authenticate,
  requireAdmin,
  (req, res, next) => {
    // Basic key validation without Joi schema (simple string check)
    if (!req.params.key || req.params.key.length < 3 || req.params.key.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Invalid setting key',
        message: 'Setting key must be between 3-50 characters',
        timestamp: new Date().toISOString(),
      });
    }
    next();
  },
  validate(updateSettingSchema),
  settingController.updateSetting
);

/**
 * @route   DELETE /api/settings/:key
 * @desc    Delete system setting
 * @access  Private (Admin only)
 */
router.delete(
  '/:key',
  authenticate,
  requireAdmin,
  (req, res, next) => {
    // Basic key validation without Joi schema (simple string check)
    if (!req.params.key || req.params.key.length < 3 || req.params.key.length > 50) {
      return res.status(400).json({
        success: false,
        error: 'Invalid setting key',
        message: 'Setting key must be between 3-50 characters',
        timestamp: new Date().toISOString(),
      });
    }
    next();
  },
  settingController.deleteSetting
);

module.exports = router;
