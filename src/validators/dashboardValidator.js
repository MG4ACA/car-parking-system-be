const Joi = require('joi');

/**
 * Dashboard Validator - Joi schemas for dashboard endpoints
 */

/**
 * Schema for validating active vehicles query parameters
 */
const getActiveVehiclesSchema = Joi.object({
  zone_id: Joi.number().integer().positive().optional(),
  vehicle_type_id: Joi.number().integer().positive().optional(),
  search: Joi.string().trim().max(100).optional(),
  sort_by: Joi.string()
    .valid('entry_time', 'duration', 'vehicle_plate_number', 'zone')
    .default('entry_time'),
  sort_order: Joi.string().valid('asc', 'desc').default('desc'),
  limit: Joi.number().integer().min(1).max(100).default(50),
  offset: Joi.number().integer().min(0).default(0),
});

/**
 * Schema for validating recent activities query parameters
 */
const getRecentActivitiesSchema = Joi.object({
  limit: Joi.number().integer().min(1).max(100).default(20),
  activity_type: Joi.string().valid('entry', 'exit', 'all').default('all'),
});

/**
 * Schema for validating revenue summary query parameters
 */
const getRevenueSummarySchema = Joi.object({
  period: Joi.string().valid('today', 'week', 'month').default('today'),
});

/**
 * Validate middleware factory
 */
const validate = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.query, {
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

    // Replace req.query with validated and transformed values
    req.query = value;
    next();
  };
};

module.exports = {
  validateGetActiveVehicles: validate(getActiveVehiclesSchema),
  validateGetRecentActivities: validate(getRecentActivitiesSchema),
  validateGetRevenueSummary: validate(getRevenueSummarySchema),
};
