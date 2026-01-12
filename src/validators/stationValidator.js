const Joi = require('joi');

/**
 * Create parking station validation schema
 */
const createStationSchema = Joi.object({
  name: Joi.string().required().min(2).max(100).messages({
    'string.min': 'Station name must be at least 2 characters',
    'string.max': 'Station name cannot exceed 100 characters',
    'any.required': 'Station name is required',
  }),
  type: Joi.string().valid('entry', 'exit').required().messages({
    'any.only': 'Station type must be either "entry" or "exit"',
    'any.required': 'Station type is required',
  }),
  zone_id: Joi.number().integer().positive().required().messages({
    'number.base': 'Zone ID must be a number',
    'number.positive': 'Zone ID must be positive',
    'any.required': 'Zone ID is required',
  }),
  is_active: Joi.boolean().default(true),
});

/**
 * Update parking station validation schema
 */
const updateStationSchema = Joi.object({
  name: Joi.string().min(2).max(100).optional().messages({
    'string.min': 'Station name must be at least 2 characters',
    'string.max': 'Station name cannot exceed 100 characters',
  }),
  type: Joi.string().valid('entry', 'exit').optional().messages({
    'any.only': 'Station type must be either "entry" or "exit"',
  }),
  zone_id: Joi.number().integer().positive().optional().messages({
    'number.base': 'Zone ID must be a number',
    'number.positive': 'Zone ID must be positive',
  }),
  is_active: Joi.boolean().optional(),
}).min(1);

/**
 * Station ID validation
 */
const stationIdSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'number.base': 'Station ID must be a number',
    'number.positive': 'Station ID must be positive',
    'any.required': 'Station ID is required',
  }),
});

/**
 * Station query filters validation
 */
const stationQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  zone_id: Joi.number().integer().positive().optional(),
  type: Joi.string().valid('entry', 'exit').optional(),
  is_active: Joi.boolean().optional(),
  search: Joi.string().max(100).optional(),
});

module.exports = {
  createStationSchema,
  updateStationSchema,
  stationIdSchema,
  stationQuerySchema,
};
