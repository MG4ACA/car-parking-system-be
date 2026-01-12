const { SystemSetting, User } = require('../models');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');
const { Op } = require('sequelize');

/**
 * Get all system settings with pagination
 */
const getSettings = async (filters = {}) => {
  const { page = 1, limit = 10, search } = filters;
  const offset = (page - 1) * limit;
  const where = {};

  if (search) {
    where[Op.or] = [
      { key: { [Op.like]: `%${search}%` } },
      { description: { [Op.like]: `%${search}%` } },
    ];
  }

  const { count, rows } = await SystemSetting.findAndCountAll({
    where,
    limit,
    offset,
    order: [['key', 'ASC']],
    include: [
      {
        model: User,
        as: 'updatedByUser',
        attributes: ['id', 'username', 'email'],
      },
    ],
  });

  return {
    settings: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get setting by key
 */
const getSettingByKey = async (key) => {
  const setting = await SystemSetting.findOne({ where: { key } });

  if (!setting) {
    throw new AppError(`Setting "${key}" not found`, 404, ERROR_CODES.NOT_FOUND);
  }

  return setting;
};

/**
 * Create system setting (admin only)
 */
const createSetting = async (data, userId) => {
  // Check if key already exists
  const existing = await SystemSetting.findOne({ where: { key: data.key } });
  if (existing) {
    throw new AppError('Setting with this key already exists', 409, ERROR_CODES.DUPLICATE_ENTRY);
  }

  const setting = await SystemSetting.create({
    key: data.key,
    value: data.value,
    description: data.description || '',
    updated_by: userId,
  });

  return setting;
};

/**
 * Update system setting (admin only)
 */
const updateSetting = async (key, data, userId) => {
  const setting = await SystemSetting.findOne({ where: { key } });

  if (!setting) {
    throw new AppError(`Setting "${key}" not found`, 404, ERROR_CODES.NOT_FOUND);
  }

  await setting.update({
    value: data.value,
    description: data.description !== undefined ? data.description : setting.description,
    updated_by: userId,
  });

  return setting;
};

/**
 * Delete system setting (admin only)
 */
const deleteSetting = async (key) => {
  const setting = await SystemSetting.findOne({ where: { key } });

  if (!setting) {
    throw new AppError(`Setting "${key}" not found`, 404, ERROR_CODES.NOT_FOUND);
  }

  await setting.destroy();

  return { message: 'Setting deleted successfully' };
};

/**
 * Get all settings as object (for easy access)
 */
const getAllSettingsAsObject = async () => {
  const settings = await SystemSetting.findAll();
  const settingsObj = {};

  settings.forEach((setting) => {
    settingsObj[setting.key] = setting.value;
  });

  return settingsObj;
};

module.exports = {
  getSettings,
  getSettingByKey,
  createSetting,
  updateSetting,
  deleteSetting,
  getAllSettingsAsObject,
};
