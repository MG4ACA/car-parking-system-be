const Joi = require('joi');
const { validate } = require('../middleware/errorHandler');

/**
 * Image Validators - Request validation schemas for image operations
 */

/**
 * Validate image upload request
 */
exports.validateImageUpload = validate({
  body: Joi.object({
    type: Joi.string().valid('entry', 'exit').required().messages({
      'string.base': 'Type must be a string',
      'any.only': 'Type must be either entry or exit',
      'any.required': 'Type is required',
    }),
    performOCR: Joi.boolean().optional().default(false).messages({
      'boolean.base': 'performOCR must be a boolean',
    }),
  }),
});

/**
 * Validate multiple images upload request
 */
exports.validateMultipleImagesUpload = validate({
  body: Joi.object({
    type: Joi.string().valid('entry', 'exit').required().messages({
      'string.base': 'Type must be a string',
      'any.only': 'Type must be either entry or exit',
      'any.required': 'Type is required',
    }),
    performOCR: Joi.boolean().optional().default(false).messages({
      'boolean.base': 'performOCR must be a boolean',
    }),
  }),
});

/**
 * Validate image path parameters
 */
exports.validateImagePath = validate({
  params: Joi.object({
    type: Joi.string().valid('entry', 'exit', 'archive').required().messages({
      'string.base': 'Type must be a string',
      'any.only': 'Type must be entry, exit, or archive',
      'any.required': 'Type is required',
    }),
    date: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required()
      .messages({
        'string.base': 'Date must be a string',
        'string.pattern.base': 'Date must be in YYYY-MM-DD format',
        'any.required': 'Date is required',
      }),
    filename: Joi.string()
      .pattern(/^[a-f0-9-]+\.(jpg|jpeg|png)$/i)
      .required()
      .messages({
        'string.base': 'Filename must be a string',
        'string.pattern.base': 'Invalid filename format',
        'any.required': 'Filename is required',
      }),
  }),
});

/**
 * Validate cleanup request
 */
exports.validateCleanup = validate({
  body: Joi.object({
    dryRun: Joi.boolean().optional().default(false).messages({
      'boolean.base': 'dryRun must be a boolean',
    }),
  }),
});

/**
 * Validate cleanup by date request
 */
exports.validateCleanupByDate = validate({
  body: Joi.object({
    date: Joi.string()
      .pattern(/^\d{4}-\d{2}-\d{2}$/)
      .required()
      .messages({
        'string.base': 'Date must be a string',
        'string.pattern.base': 'Date must be in YYYY-MM-DD format',
        'any.required': 'Date is required',
      }),
    type: Joi.string().valid('entry', 'exit').optional().messages({
      'string.base': 'Type must be a string',
      'any.only': 'Type must be either entry or exit',
    }),
  }),
});

/**
 * Validate archive image request
 */
exports.validateArchiveImage = validate({
  body: Joi.object({
    imagePath: Joi.string().required().messages({
      'string.base': 'Image path must be a string',
      'any.required': 'Image path is required',
    }),
  }),
});

/**
 * Validate OCR request
 */
exports.validateOCRRequest = validate({
  body: Joi.object({
    imagePath: Joi.string().required().messages({
      'string.base': 'Image path must be a string',
      'any.required': 'Image path is required',
    }),
  }),
});
