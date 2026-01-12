const userService = require('../services/userService');
const { successResponse } = require('../utils/responseHelper');

/**
 * Create a new user (admin only)
 */
const createUser = async (req, res, next) => {
  try {
    const userData = req.body;
    const createdBy = req.user.id;

    const user = await userService.createUser(userData, createdBy);

    return successResponse(res, user, 'User created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Get all users with pagination and filters
 */
const getUsers = async (req, res, next) => {
  try {
    const filters = req.query;

    const result = await userService.getUsers(filters);

    return successResponse(res, result, 'Users retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get user by ID
 */
const getUserById = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);

    const user = await userService.getUserById(userId);

    return successResponse(res, user, 'User retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Update user
 */
const updateUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    const updateData = req.body;
    const updatedBy = req.user.id;

    const user = await userService.updateUser(userId, updateData, updatedBy);

    return successResponse(res, user, 'User updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Delete user (soft delete)
 */
const deleteUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    const deletedBy = req.user.id;

    const result = await userService.deleteUser(userId, deletedBy);

    return successResponse(res, result, 'User deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Permanently delete user (hard delete)
 */
const permanentlyDeleteUser = async (req, res, next) => {
  try {
    const userId = parseInt(req.params.id);
    const deletedBy = req.user.id;

    const result = await userService.permanentlyDeleteUser(userId, deletedBy);

    return successResponse(res, result, 'User permanently deleted');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  permanentlyDeleteUser,
};
