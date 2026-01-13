const Joi = require('joi');
const { validate } = require('../middleware/errorHandler');

/**
 * Entry Validators - Request validation schemas for entry operations
 */

/**
 * Validate create entry request
 */
exports.validateCreateEntry = validate({
  body: Joi.object({
    vehicle_plate_number: Joi.string().trim().min(2).max(20).required().messages({
      'string.base': 'Vehicle plate number must be a string',
      'string.empty': 'Vehicle plate number is required',
      'string.min': 'Vehicle plate number must be at least 2 characters',
      'string.max': 'Vehicle plate number must not exceed 20 characters',
      'any.required': 'Vehicle plate number is required',
    }),
    vehicle_type_id: Joi.number().integer().positive().required().messages({
      'number.base': 'Vehicle type ID must be a number',
      'number.integer': 'Vehicle type ID must be an integer',
      'number.positive': 'Vehicle type ID must be positive',
      'any.required': 'Vehicle type ID is required',
    }),
    zone_id: Joi.number().integer().positive().required().messages({
      'number.base': 'Zone ID must be a number',
      'number.integer': 'Zone ID must be an integer',
      'number.positive': 'Zone ID must be positive',
      'any.required': 'Zone ID is required',
    }),
    entry_station_id: Joi.number().integer().positive().required().messages({
      'number.base': 'Entry station ID must be a number',
      'number.integer': 'Entry station ID must be an integer',
      'number.positive': 'Entry station ID must be positive',
      'any.required': 'Entry station ID is required',
    }),
    entry_image_path: Joi.string().trim().max(255).optional().allow(null, '').messages({
      'string.base': 'Entry image path must be a string',
      'string.max': 'Entry image path must not exceed 255 characters',
    }),
    notes: Joi.string().trim().max(1000).optional().allow(null, '').messages({
      'string.base': 'Notes must be a string',
      'string.max': 'Notes must not exceed 1000 characters',
    }),
  }),
});

/**
 * Validate session ID parameter
 */
exports.validateSessionId = validate({
  params: Joi.object({
    id: Joi.number().integer().positive().required().messages({
      'number.base': 'Session ID must be a number',
      'number.integer': 'Session ID must be an integer',
      'number.positive': 'Session ID must be positive',
      'any.required': 'Session ID is required',
    }),
  }),
});

/**
 * Validate plate number search
 */
exports.validatePlateSearch = validate({
  params: Joi.object({
    plateNumber: Joi.string().trim().min(2).max(20).required().messages({
      'string.base': 'Plate number must be a string',
      'string.empty': 'Plate number is required',
      'string.min': 'Plate number must be at least 2 characters',
      'string.max': 'Plate number must not exceed 20 characters',
      'any.required': 'Plate number is required',
    }),
  }),
});

/**
 * Validate update notes request
 */
exports.validateUpdateNotes = validate({
  params: Joi.object({
    id: Joi.number().integer().positive().required().messages({
      'number.base': 'Session ID must be a number',
      'number.integer': 'Session ID must be an integer',
      'number.positive': 'Session ID must be positive',
      'any.required': 'Session ID is required',
    }),
  }),
  body: Joi.object({
    notes: Joi.string().trim().max(1000).required().messages({
      'string.base': 'Notes must be a string',
      'string.empty': 'Notes cannot be empty',
      'string.max': 'Notes must not exceed 1000 characters',
      'any.required': 'Notes are required',
    }),
  }),
});

/**
 * Validate cancel entry request
 */
exports.validateCancelEntry = validate({
  params: Joi.object({
    id: Joi.number().integer().positive().required().messages({
      'number.base': 'Session ID must be a number',
      'number.integer': 'Session ID must be an integer',
      'number.positive': 'Session ID must be positive',
      'any.required': 'Session ID is required',
    }),
  }),
  body: Joi.object({
    reason: Joi.string().trim().min(5).max(500).required().messages({
      'string.base': 'Reason must be a string',
      'string.empty': 'Cancellation reason is required',
      'string.min': 'Reason must be at least 5 characters',
      'string.max': 'Reason must not exceed 500 characters',
      'any.required': 'Cancellation reason is required',
    }),
  }),
});

/**
 * Validate active sessions query
 */
exports.validateActiveSessionsQuery = validate({
  query: Joi.object({
    zone_id: Joi.number().integer().positive().optional().messages({
      'number.base': 'Zone ID must be a number',
      'number.integer': 'Zone ID must be an integer',
      'number.positive': 'Zone ID must be positive',
    }),
    vehicle_type_id: Joi.number().integer().positive().optional().messages({
      'number.base': 'Vehicle type ID must be a number',
      'number.integer': 'Vehicle type ID must be an integer',
      'number.positive': 'Vehicle type ID must be positive',
    }),
    search: Joi.string().trim().min(2).max(20).optional().messages({
      'string.base': 'Search must be a string',
      'string.min': 'Search must be at least 2 characters',
      'string.max': 'Search must not exceed 20 characters',
    }),
    limit: Joi.number().integer().min(1).max(100).optional().default(50).messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit must not exceed 100',
    }),
    offset: Joi.number().integer().min(0).optional().default(0).messages({
      'number.base': 'Offset must be a number',
      'number.integer': 'Offset must be an integer',
      'number.min': 'Offset must be at least 0',
    }),
  }),
});

/**
 * Validate recent entries query
 */
exports.validateRecentEntriesQuery = validate({
  query: Joi.object({
    limit: Joi.number().integer().min(1).max(50).optional().default(10).messages({
      'number.base': 'Limit must be a number',
      'number.integer': 'Limit must be an integer',
      'number.min': 'Limit must be at least 1',
      'number.max': 'Limit must not exceed 50',
    }),
  }),
});
