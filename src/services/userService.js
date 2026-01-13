const bcrypt = require('bcryptjs');
const { User, ParkingStation } = require('../models');
const { ValidationError, NotFoundError, ConflictError } = require('../utils/errorTypes');
const { Op } = require('sequelize');
const activityLogService = require('./activityLogService');

/**
 * Create a new user (admin only)
 */
const createUser = async (userData, createdBy) => {
  // Check if email already exists
  const existingEmail = await User.findOne({ where: { email: userData.email } });
  if (existingEmail) {
    throw new ConflictError('Email already exists');
  }

  // Check if username already exists
  const existingUsername = await User.findOne({ where: { username: userData.username } });
  if (existingUsername) {
    throw new ConflictError('Username already exists');
  }

  // Validate station if provided
  if (userData.assigned_station_id) {
    const station = await ParkingStation.findByPk(userData.assigned_station_id);
    if (!station) {
      throw new NotFoundError('Assigned parking station not found');
    }
  }

  // Hash password
  const hashedPassword = await bcrypt.hash(userData.password, 10);

  // Create user
  const user = await User.create({
    username: userData.username,
    email: userData.email,
    password: hashedPassword,
    role: userData.role,
    assigned_station_id: userData.assigned_station_id || null,
    is_active: userData.is_active !== undefined ? userData.is_active : true,
  });

  // Log user creation
  await activityLogService.logUserCreation(createdBy, user.id);

  // Return user without password
  const { password, ...userWithoutPassword } = user.toJSON();
  return userWithoutPassword;
};

/**
 * Get paginated list of users with filters
 */
const getUsers = async (filters = {}) => {
  // Parse query parameters as integers
  const page = parseInt(filters.page) || 1;
  const limit = Math.min(parseInt(filters.limit) || 10, 100); // Cap at 100
  const { role, is_active, search } = filters;

  const offset = (page - 1) * limit;
  const where = {};

  // Apply filters
  if (role) {
    where.role = role;
  }

  if (is_active !== undefined && is_active !== null) {
    // Convert string to boolean if needed
    where.is_active = is_active === 'true' || is_active === true;
  }

  if (search) {
    where[Op.or] = [
      { username: { [Op.like]: `%${search}%` } },
      { email: { [Op.like]: `%${search}%` } },
    ];
  }

  // Get users with pagination
  const { count, rows } = await User.findAndCountAll({
    where,
    limit,
    offset,
    attributes: { exclude: ['password'] },
    include: [
      {
        model: ParkingStation,
        as: 'assignedStation',
        attributes: ['id', 'name', 'type', 'zone_id'],
      },
    ],
    order: [['created_at', 'DESC']],
  });

  return {
    users: rows,
    pagination: {
      total: count,
      page: page,
      limit: limit,
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get user by ID
 */
const getUserById = async (userId) => {
  const user = await User.findByPk(userId, {
    attributes: { exclude: ['password'] },
    include: [
      {
        model: ParkingStation,
        as: 'assignedStation',
        attributes: ['id', 'name', 'type', 'zone_id'],
      },
    ],
  });

  if (!user) {
    throw new NotFoundError('User not found');
  }

  return user;
};

/**
 * Update user
 */
const updateUser = async (userId, updateData, updatedBy) => {
  const user = await User.findByPk(userId);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Check email uniqueness if email is being updated
  if (updateData.email && updateData.email !== user.email) {
    const existingEmail = await User.findOne({
      where: { email: updateData.email, id: { [Op.ne]: userId } },
    });
    if (existingEmail) {
      throw new ConflictError('Email already exists');
    }
  }

  // Check username uniqueness if username is being updated
  if (updateData.username && updateData.username !== user.username) {
    const existingUsername = await User.findOne({
      where: { username: updateData.username, id: { [Op.ne]: userId } },
    });
    if (existingUsername) {
      throw new ConflictError('Username already exists');
    }
  }

  // Validate station if provided
  if (updateData.assigned_station_id) {
    const station = await ParkingStation.findByPk(updateData.assigned_station_id);
    if (!station) {
      throw new NotFoundError('Assigned parking station not found');
    }
  }

  // Update user
  await user.update(updateData);

  // Log user update
  await activityLogService.logUserUpdate(updatedBy, userId);

  // Return updated user without password
  const { password, ...userWithoutPassword } = user.toJSON();
  return userWithoutPassword;
};

/**
 * Delete user (soft delete - set is_active to false)
 */
const deleteUser = async (userId, deletedBy) => {
  const user = await User.findByPk(userId);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Prevent deleting yourself
  if (userId === deletedBy) {
    throw new ValidationError('You cannot delete your own account');
  }

  // Soft delete - set is_active to false
  await user.update({ is_active: false });

  // Log user deletion
  await activityLogService.logUserDeletion(deletedBy, userId);

  return { message: 'User deleted successfully' };
};

/**
 * Permanently delete user (hard delete)
 */
const permanentlyDeleteUser = async (userId, deletedBy) => {
  const user = await User.findByPk(userId);

  if (!user) {
    throw new NotFoundError('User not found');
  }

  // Prevent deleting yourself
  if (userId === deletedBy) {
    throw new ValidationError('You cannot delete your own account');
  }

  // Log user deletion before deleting
  await activityLogService.logUserDeletion(deletedBy, userId);

  // Hard delete
  await user.destroy();

  return { message: 'User permanently deleted' };
};

module.exports = {
  createUser,
  getUsers,
  getUserById,
  updateUser,
  deleteUser,
  permanentlyDeleteUser,
};
