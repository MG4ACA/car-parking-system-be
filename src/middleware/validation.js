const { errorResponse } = require('../utils/responseHelper');

/**
 * Validation middleware factory
 * @param {Object} config - Validation config with body, params, or query schemas
 * @returns {Function} Express middleware
 */
const validate = (config) => {
  return (req, res, next) => {
    const errors = [];

    // Validate body if schema provided
    if (config.body) {
      const { error } = config.body.validate(req.body, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        errors.push(
          ...error.details.map((detail) => ({
            field: detail.path.join('.'),
            message: detail.message.replace(/"/g, ''),
          }))
        );
      }
    }

    // Validate params if schema provided
    if (config.params) {
      const { error } = config.params.validate(req.params, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        errors.push(
          ...error.details.map((detail) => ({
            field: detail.path.join('.'),
            message: detail.message.replace(/"/g, ''),
          }))
        );
      }
    }

    // Validate query if schema provided
    if (config.query) {
      const { error } = config.query.validate(req.query, {
        abortEarly: false,
        stripUnknown: true,
      });

      if (error) {
        errors.push(
          ...error.details.map((detail) => ({
            field: detail.path.join('.'),
            message: detail.message.replace(/"/g, ''),
          }))
        );
      }
    }

    if (errors.length > 0) {
      return errorResponse(res, 'Validation failed', 400, 'VALIDATION_ERROR', errors);
    }

    next();
  };
};

/**
 * Validate query parameters (legacy - for single schema)
 */
const validateQuery = (schema) => {
  return (req, res, next) => {
    // Skip validation if no schema is provided
    if (!schema) {
      return next();
    }

    const { error } = schema.validate(req.query, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, ''),
      }));

      return errorResponse(res, 'Query validation failed', 400, 'VALIDATION_ERROR', details);
    }

    next();
  };
};

/**
 * Validate URL parameters (legacy - for single schema)
 */
const validateParams = (schema) => {
  return (req, res, next) => {
    // Skip validation if no schema is provided
    if (!schema) {
      return next();
    }

    const { error } = schema.validate(req.params, {
      abortEarly: false,
      stripUnknown: true,
    });

    if (error) {
      const details = error.details.map((detail) => ({
        field: detail.path.join('.'),
        message: detail.message.replace(/"/g, ''),
      }));

      return errorResponse(res, 'Parameter validation failed', 400, 'VALIDATION_ERROR', details);
    }

    next();
  };
};

module.exports = {
  validate,
  validateQuery,
  validateParams,
};
