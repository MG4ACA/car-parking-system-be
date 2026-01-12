const settingService = require('../services/settingService');
const { successResponse } = require('../utils/responseHelper');

/**
 * Get all system settings
 */
const getSettings = async (req, res, next) => {
  try {
    const result = await settingService.getSettings(req.query);
    return successResponse(res, result, 'System settings retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get setting by key
 */
const getSettingByKey = async (req, res, next) => {
  try {
    const setting = await settingService.getSettingByKey(req.params.key);
    return successResponse(res, setting, 'Setting retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Create system setting (admin only)
 */
const createSetting = async (req, res, next) => {
  try {
    const setting = await settingService.createSetting(req.body, req.user.id);
    return successResponse(res, setting, 'Setting created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update system setting (admin only)
 */
const updateSetting = async (req, res, next) => {
  try {
    const setting = await settingService.updateSetting(req.params.key, req.body, req.user.id);
    return successResponse(res, setting, 'Setting updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Delete system setting (admin only)
 */
const deleteSetting = async (req, res, next) => {
  try {
    const result = await settingService.deleteSetting(req.params.key);
    return successResponse(res, result, 'Setting deleted successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getSettings,
  getSettingByKey,
  createSetting,
  updateSetting,
  deleteSetting,
};
