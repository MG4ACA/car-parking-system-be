const Joi = require('joi');

/**
 * Exit Validator - Joi validation schemas for exit operations
 */

/**
 * Validate plate number search parameter
 */
const validatePlateSearch = (req, res, next) => {
  const schema = Joi.object({
    plateNumber: Joi.string().min(2).max(20).required().messages({
      'string.base': 'Plate number must be a string',
      'string.empty': 'Plate number is required',
      'string.min': 'Plate number must be at least 2 characters',
      'string.max': 'Plate number cannot exceed 20 characters',
      'any.required': 'Plate number is required',
    }),
  });

  const { error } = schema.validate(req.params);

  if (error) {
    const errors = error.details.map((detail) => detail.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      error: errors.join(', '),
    });
  }

  next();
};

/**
 * Validate session ID parameter
 */
const validateSessionId = (req, res, next) => {
  const schema = Joi.object({
    sessionId: Joi.number().integer().positive().required().messages({
      'number.base': 'Session ID must be a number',
      'number.integer': 'Session ID must be an integer',
      'number.positive': 'Session ID must be positive',
      'any.required': 'Session ID is required',
    }),
  });

  const { error } = schema.validate(req.params);

  if (error) {
    const errors = error.details.map((detail) => detail.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      error: errors.join(', '),
    });
  }

  next();
};

/**
 * Validate process exit request body
 */
const validateProcessExit = (req, res, next) => {
  const schema = Joi.object({
    session_id: Joi.number().integer().positive().required().messages({
      'number.base': 'Session ID must be a number',
      'number.integer': 'Session ID must be an integer',
      'number.positive': 'Session ID must be positive',
      'any.required': 'Session ID is required',
    }),
    exit_station_id: Joi.number().integer().positive().required().messages({
      'number.base': 'Exit station ID must be a number',
      'number.integer': 'Exit station ID must be an integer',
      'number.positive': 'Exit station ID must be positive',
      'any.required': 'Exit station ID is required',
    }),
    exit_image_path: Joi.string().max(255).allow(null, '').messages({
      'string.base': 'Exit image path must be a string',
      'string.max': 'Exit image path cannot exceed 255 characters',
    }),
    payment_status: Joi.string().valid('paid', 'unpaid').messages({
      'string.base': 'Payment status must be a string',
      'any.only': 'Payment status must be either "paid" or "unpaid"',
    }),
    notes: Joi.string().max(1000).allow(null, '').messages({
      'string.base': 'Notes must be a string',
      'string.max': 'Notes cannot exceed 1000 characters',
    }),
  });

  const { error } = schema.validate(req.body);

  if (error) {
    const errors = error.details.map((detail) => detail.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      error: errors.join(', '),
    });
  }

  next();
};

/**
 * Validate payment status update
 */
const validateUpdatePayment = (req, res, next) => {
  const paramsSchema = Joi.object({
    sessionId: Joi.number().integer().positive().required().messages({
      'number.base': 'Session ID must be a number',
      'number.integer': 'Session ID must be an integer',
      'number.positive': 'Session ID must be positive',
      'any.required': 'Session ID is required',
    }),
  });

  const bodySchema = Joi.object({
    payment_status: Joi.string().valid('paid', 'unpaid').required().messages({
      'string.base': 'Payment status must be a string',
      'any.only': 'Payment status must be either "paid" or "unpaid"',
      'any.required': 'Payment status is required',
    }),
  });

  const paramsError = paramsSchema.validate(req.params).error;
  const bodyError = bodySchema.validate(req.body).error;

  const errors = [];

  if (paramsError) {
    errors.push(...paramsError.details.map((detail) => detail.message));
  }

  if (bodyError) {
    errors.push(...bodyError.details.map((detail) => detail.message));
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      error: errors.join(', '),
    });
  }

  next();
};

/**
 * Validate completed sessions query parameters
 */
const validateCompletedSessionsQuery = (req, res, next) => {
  const schema = Joi.object({
    zone_id: Joi.number().integer().positive().messages({
      'number.base': 'Zone ID must be a number',
      'number.integer': 'Zone ID must be an integer',
      'number.positive': 'Zone ID must be positive',
    }),
    vehicle_type_id: Joi.number().integer().positive().messages({
      'number.base': 'Vehicle type ID must be a number',
      'number.integer': 'Vehicle type ID must be an integer',
      'number.positive': 'Vehicle type ID must be positive',
    }),
    payment_status: Joi.string().valid('paid', 'unpaid').messages({
      'string.base': 'Payment status must be a string',
      'any.only': 'Payment status must be either "paid" or "unpaid"',
    }),
    search: Joi.string().min(2).messages({
      'string.base': 'Search must be a string',
      'string.min': 'Search must be at least 2 characters',
    }),
    start_date: Joi.date().iso().messages({
      'date.base': 'Start date must be a valid date',
      'date.format': 'Start date must be in ISO 8601 format',
    }),
    end_date: Joi.date().iso().min(Joi.ref('start_date')).messages({
      'date.base': 'End date must be a valid date',
      'date.format': 'End date must be in ISO 8601 format',
      'date.min': 'End date must be after start date',
    }),
    limit: Joi.number().integer().min(1).max(100).default(50).messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit cannot exceed 100',
    }),
    offset: Joi.number().integer().min(0).default(0).messages({
      'number.base': 'Offset must be a number',
      'number.integer': 'Offset must be an integer',
      'number.min': 'Offset cannot be negative',
    }),
  });

  const { error } = schema.validate(req.query);

  if (error) {
    const errors = error.details.map((detail) => detail.message);
    return res.status(400).json({
      success: false,
      message: 'Validation Error',
      error: errors.join(', '),
    });
  }

  next();
};

module.exports = {
  validatePlateSearch,
  validateSessionId,
  validateProcessExit,
  validateUpdatePayment,
  validateCompletedSessionsQuery,
};
