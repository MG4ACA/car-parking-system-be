const Joi = require('joi');

/**
 * Create vehicle type validation schema
 */
const createVehicleTypeSchema = Joi.object({
  name: Joi.string().required().min(3).max(50).messages({
    'string.min': 'Vehicle type name must be at least 3 characters',
    'string.max': 'Vehicle type name cannot exceed 50 characters',
    'any.required': 'Vehicle type name is required',
  }),
  hourly_rate: Joi.number().precision(2).min(0.01).max(10000).required().messages({
    'number.min': 'Hourly rate must be at least 0.01',
    'number.max': 'Hourly rate cannot exceed 10000',
    'number.base': 'Hourly rate must be a valid number',
    'any.required': 'Hourly rate is required',
  }),
  is_active: Joi.boolean().default(true),
});

/**
 * Update vehicle type validation schema
 */
const updateVehicleTypeSchema = Joi.object({
  name: Joi.string().min(3).max(50).optional().messages({
    'string.min': 'Vehicle type name must be at least 3 characters',
    'string.max': 'Vehicle type name cannot exceed 50 characters',
  }),
  hourly_rate: Joi.number().precision(2).min(0.01).max(10000).optional().messages({
    'number.min': 'Hourly rate must be at least 0.01',
    'number.max': 'Hourly rate cannot exceed 10000',
    'number.base': 'Hourly rate must be a valid number',
  }),
  is_active: Joi.boolean().optional(),
}).min(1);

/**
 * Vehicle type ID validation
 */
const vehicleTypeIdSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'number.base': 'Vehicle type ID must be a number',
    'number.positive': 'Vehicle type ID must be positive',
    'any.required': 'Vehicle type ID is required',
  }),
});

module.exports = {
  createVehicleTypeSchema,
  updateVehicleTypeSchema,
  vehicleTypeIdSchema,
};
