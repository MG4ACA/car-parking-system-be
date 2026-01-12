const Joi = require('joi');

/**
 * Create system setting validation schema
 */
const createSettingSchema = Joi.object({
  key: Joi.string().required().min(3).max(50).messages({
    'string.min': 'Setting key must be at least 3 characters',
    'string.max': 'Setting key cannot exceed 50 characters',
    'any.required': 'Setting key is required',
  }),
  value: Joi.string().required().max(500).messages({
    'string.max': 'Setting value cannot exceed 500 characters',
    'any.required': 'Setting value is required',
  }),
  description: Joi.string().max(250).optional().messages({
    'string.max': 'Description cannot exceed 250 characters',
  }),
});

/**
 * Update system setting validation schema
 */
const updateSettingSchema = Joi.object({
  value: Joi.string().required().max(500).messages({
    'string.max': 'Setting value cannot exceed 500 characters',
    'any.required': 'Setting value is required',
  }),
  description: Joi.string().max(250).optional().messages({
    'string.max': 'Description cannot exceed 250 characters',
  }),
});

/**
 * Setting key validation
 */
const settingKeySchema = Joi.object({
  key: Joi.string().required().min(3).max(50).messages({
    'string.min': 'Setting key must be at least 3 characters',
    'string.max': 'Setting key cannot exceed 50 characters',
    'any.required': 'Setting key is required',
  }),
});

/**
 * Get settings query validation
 */
const getSettingsQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  search: Joi.string().max(50).optional(),
});

module.exports = {
  createSettingSchema,
  updateSettingSchema,
  settingKeySchema,
  getSettingsQuerySchema,
};
