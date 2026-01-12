const Joi = require('joi');

/**
 * Create user validation schema (admin only)
 */
const createUserSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(50).required().messages({
    'string.alphanum': 'Username must only contain alphanumeric characters',
    'string.min': 'Username must be at least 3 characters',
    'string.max': 'Username cannot exceed 50 characters',
    'any.required': 'Username is required',
  }),
  email: Joi.string().email().required().messages({
    'string.email': 'Please provide a valid email address',
    'any.required': 'Email is required',
  }),
  password: Joi.string().min(6).required().messages({
    'string.min': 'Password must be at least 6 characters',
    'any.required': 'Password is required',
  }),
  role: Joi.string().valid('admin', 'operator', 'viewer').required().messages({
    'any.only': 'Role must be one of: admin, operator, viewer',
    'any.required': 'Role is required',
  }),
  assigned_station_id: Joi.number().integer().allow(null).optional(),
  is_active: Joi.boolean().default(true),
});

/**
 * Update user validation schema
 */
const updateUserSchema = Joi.object({
  username: Joi.string().alphanum().min(3).max(50).optional().messages({
    'string.alphanum': 'Username must only contain alphanumeric characters',
    'string.min': 'Username must be at least 3 characters',
    'string.max': 'Username cannot exceed 50 characters',
  }),
  email: Joi.string().email().optional().messages({
    'string.email': 'Please provide a valid email address',
  }),
  role: Joi.string().valid('admin', 'operator', 'viewer').optional().messages({
    'any.only': 'Role must be one of: admin, operator, viewer',
  }),
  assigned_station_id: Joi.number().integer().allow(null).optional(),
  is_active: Joi.boolean().optional(),
}).min(1); // At least one field must be provided

/**
 * User ID parameter validation
 */
const userIdSchema = Joi.object({
  id: Joi.number().integer().positive().required().messages({
    'number.base': 'User ID must be a number',
    'number.positive': 'User ID must be positive',
    'any.required': 'User ID is required',
  }),
});

/**
 * Get users query validation
 */
const getUsersQuerySchema = Joi.object({
  page: Joi.number().integer().min(1).default(1),
  limit: Joi.number().integer().min(1).max(100).default(10),
  role: Joi.string().valid('admin', 'operator', 'viewer').optional(),
  is_active: Joi.boolean().optional(),
  search: Joi.string().max(100).optional(),
});

module.exports = {
  createUserSchema,
  updateUserSchema,
  userIdSchema,
  getUsersQuerySchema,
};
