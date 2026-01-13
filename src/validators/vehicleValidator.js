const Joi = require('joi');

/**
 * Vehicle Validator - Joi schemas for vehicle management endpoints
 */

/**
 * Schema for validating vehicle search query parameters
 */
const searchVehiclesSchema = Joi.object({
  search: Joi.string().trim().max(50).optional(),
  vehicle_type_id: Joi.number().integer().positive().optional(),
  zone_id: Joi.number().integer().positive().optional(),
  status: Joi.string().valid('active', 'completed').optional(),
  payment_status: Joi.string().valid('paid', 'unpaid').optional(),
  start_date: Joi.date().iso().optional(),
  end_date: Joi.date().iso().min(Joi.ref('start_date')).optional(),
  sort_by: Joi.string()
    .valid('entry_time', 'exit_time', 'plate_number', 'calculated_amount', 'duration_minutes')
    .default('entry_time'),
  sort_order: Joi.string().valid('asc', 'desc').default('desc'),
  limit: Joi.number().integer().min(1).max(100).default(50),
  offset: Joi.number().integer().min(0).default(0),
});

/**
 * Schema for validating parking history query parameters
 */
const parkingHistorySchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  offset: Joi.number().integer().min(0).default(0),
});

/**
 * Schema for validating plate number parameter
 */
const plateNumberParamSchema = Joi.object({
  plateNumber: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]{3,15}$/)
    .required()
    .messages({
      'string.pattern.base':
        'Plate number must be 3-15 alphanumeric characters with optional hyphens',
    }),
});

/**
 * Schema for validating session ID parameter
 */
const sessionIdParamSchema = Joi.object({
  sessionId: Joi.number().integer().positive().required(),
});

/**
 * Schema for validating parking session corrections
 */
const correctSessionSchema = Joi.object({
  vehicle_plate_number: Joi.string()
    .trim()
    .uppercase()
    .pattern(/^[A-Z0-9-]{3,15}$/)
    .optional()
    .messages({
      'string.pattern.base':
        'Plate number must be 3-15 alphanumeric characters with optional hyphens',
    }),
  vehicle_type_id: Joi.number().integer().positive().optional(),
  zone_id: Joi.number().integer().positive().optional(),
  entry_time: Joi.date().iso().optional(),
  exit_time: Joi.date().iso().min(Joi.ref('entry_time')).allow(null).optional(),
  calculated_amount: Joi.number().min(0).precision(2).optional(),
  payment_status: Joi.string().valid('paid', 'unpaid').optional(),
  notes: Joi.string().trim().max(500).allow('').optional(),
  correction_reason: Joi.string().trim().max(200).required().messages({
    'any.required': 'Correction reason is required',
    'string.max': 'Correction reason must not exceed 200 characters',
  }),
}).min(2); // At least correction_reason + one field to correct

/**
 * Schema for validating CSV export query parameters
 */
const exportCSVSchema = Joi.object({
  search: Joi.string().trim().max(50).optional(),
  vehicle_type_id: Joi.number().integer().positive().optional(),
  zone_id: Joi.number().integer().positive().optional(),
  status: Joi.string().valid('active', 'completed').optional(),
  payment_status: Joi.string().valid('paid', 'unpaid').optional(),
  start_date: Joi.date().iso().optional(),
  end_date: Joi.date().iso().min(Joi.ref('start_date')).optional(),
});

/**
 * Validate middleware factory
 */
const validate = (schema, source = 'query') => {
  return (req, res, next) => {
    const dataToValidate =
      source === 'body' ? req.body : source === 'params' ? req.params : req.query;

    const { error, value } = schema.validate(dataToValidate, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const errors = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message,
      }));

      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors,
      });
    }

    // Replace the source with validated values
    if (source === 'body') {
      req.body = value;
    } else if (source === 'params') {
      req.params = value;
    } else {
      req.query = value;
    }

    next();
  };
};

module.exports = {
  validateSearchVehicles: validate(searchVehiclesSchema, 'query'),
  validateParkingHistory: validate(parkingHistorySchema, 'query'),
  validatePlateNumberParam: validate(plateNumberParamSchema, 'params'),
  validateSessionIdParam: validate(sessionIdParamSchema, 'params'),
  validateCorrectSession: validate(correctSessionSchema, 'body'),
  validateExportCSV: validate(exportCSVSchema, 'query'),
};
