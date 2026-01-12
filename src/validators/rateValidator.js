const Joi = require('joi');

/**
 * Update vehicle type rate validation schema
 */
const updateRateSchema = Joi.object({
  hourly_rate: Joi.number().precision(2).min(0.01).max(10000).required().messages({
    'number.min': 'Hourly rate must be at least 0.01',
    'number.max': 'Hourly rate cannot exceed 10000',
    'number.base': 'Hourly rate must be a valid number',
    'any.required': 'Hourly rate is required',
  }),
});

/**
 * Vehicle type ID validation for rate endpoints
 */
const vehicleTypeIdSchema = Joi.object({
  vehicleTypeId: Joi.number().integer().positive().required().messages({
    'number.base': 'Vehicle type ID must be a number',
    'number.positive': 'Vehicle type ID must be positive',
    'any.required': 'Vehicle type ID is required',
  }),
});

/**
 * Rate history query validation
 */
const rateHistoryQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  vehicle_type_id: Joi.number().integer().positive().optional(),
  start_date: Joi.date().iso().optional(),
  end_date: Joi.date().iso().optional(),
});

module.exports = {
  updateRateSchema,
  vehicleTypeIdSchema,
  rateHistoryQuerySchema,
};
