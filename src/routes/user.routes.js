const express = require('express');
const userController = require('../controllers/userController');
const { authenticate } = require('../middleware/auth');
const { requireAdmin, canModifyUser, canViewUser } = require('../middleware/rbac');
const { validate, validateQuery, validateParams } = require('../middleware/validation');
const {
  createUserSchema,
  updateUserSchema,
  userIdSchema,
  getUsersQuerySchema,
} = require('../validators/userValidator');

const router = express.Router();

/**
 * @route   POST /api/users
 * @desc    Create a new user (admin only)
 * @access  Private (Admin)
 */
router.post('/', authenticate, requireAdmin, validate(createUserSchema), userController.createUser);

/**
 * @route   GET /api/users
 * @desc    Get all users with pagination and filters
 * @access  Private (Admin, Operator - limited view)
 */
router.get(
  '/',
  authenticate,
  canViewUser,
  validateQuery(getUsersQuerySchema),
  userController.getUsers
);

/**
 * @route   GET /api/users/:id
 * @desc    Get user by ID
 * @access  Private (Admin, own profile)
 */
router.get(
  '/:id',
  authenticate,
  canViewUser,
  validateParams(userIdSchema),
  userController.getUserById
);

/**
 * @route   PUT /api/users/:id
 * @desc    Update user
 * @access  Private (Admin, own profile - limited)
 */
router.put(
  '/:id',
  authenticate,
  canModifyUser,
  validateParams(userIdSchema),
  validate(updateUserSchema),
  userController.updateUser
);

/**
 * @route   DELETE /api/users/:id
 * @desc    Delete user (soft delete)
 * @access  Private (Admin)
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(userIdSchema),
  userController.deleteUser
);

/**
 * @route   DELETE /api/users/:id/permanent
 * @desc    Permanently delete user (hard delete)
 * @access  Private (Admin)
 */
router.delete(
  '/:id/permanent',
  authenticate,
  requireAdmin,
  validateParams(userIdSchema),
  userController.permanentlyDeleteUser
);

module.exports = router;
