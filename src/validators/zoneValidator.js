const Joi = require('joi');

/**
 * Create parking zone validation schema
 */
const createZoneSchema = Joi.object({
  name: Joi.string().required().min(2).max(50).messages({
    'string.min': 'Zone name must be at least 2 characters',
    'string.max': 'Zone name cannot exceed 50 characters',
    'any.required': 'Zone name is required',
  }),
  capacity: Joi.number().integer().min(1).max(5000).required().messages({
    'number.min': 'Capacity must be at least 1',
    'number.max': 'Capacity cannot exceed 5000',
    'number.integer': 'Capacity must be a whole number',
    'any.required': 'Capacity is required',
  }),
  current_occupancy: Joi.number().integer().min(0).default(0).messages({
    'number.min': 'Current occupancy cannot be negative',
    'number.integer': 'Current occupancy must be a whole number',
  }),
  is_active: Joi.boolean().default(true),
});

/**
 * Update parking zone validation schema
 */
const updateZoneSchema = Joi.object({
  name: Joi.string().min(2).max(50).optional().messages({
    'string.min': 'Zone name must be at least 2 characters',
    'string.max': 'Zone name cannot exceed 50 characters',
  }),
  capacity: Joi.number().integer().min(1).max(5000).optional().messages({
    'number.min': 'Capacity must be at least 1',
    'number.max': 'Capacity cannot exceed 5000',
    'number.integer': 'Capacity must be a whole number',
  }),
  is_active: Joi.boolean().optional(),
}).min(1);

/**
 * Zone ID validation
 */
const zoneIdSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'number.base': 'Zone ID must be a number',
    'number.positive': 'Zone ID must be positive',
    'any.required': 'Zone ID is required',
  }),
});

/**
 * Zone query filters validation
 */
const zoneQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  is_active: Joi.boolean().optional(),
  search: Joi.string().max(50).optional(),
});

module.exports = {
  createZoneSchema,
  updateZoneSchema,
  zoneIdSchema,
  zoneQuerySchema,
};
