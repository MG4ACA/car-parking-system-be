const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');
const jwtConfig = require('../config/jwt');
const activityLogService = require('./activityLogService');

/**
 * Generate access token
 */
const generateAccessToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
    },
    jwtConfig.secret,
    { expiresIn: jwtConfig.expiresIn }
  );
};

/**
 * Generate refresh token
 */
const generateRefreshToken = (user) => {
  return jwt.sign(
    {
      id: user.id,
      type: 'refresh',
    },
    jwtConfig.refreshSecret,
    { expiresIn: jwtConfig.refreshExpiresIn }
  );
};

/**
 * Login user
 */
const login = async (email, password, ipAddress = null) => {
  // Find user by email
  const user = await User.findOne({ where: { email } });

  if (!user) {
    throw new AppError('Invalid email or password', 401, ERROR_CODES.UNAUTHORIZED);
  }

  // Check if user is active
  if (!user.is_active) {
    throw new AppError('Account is deactivated', 403, ERROR_CODES.FORBIDDEN);
  }

  // Verify password
  const isPasswordValid = await bcrypt.compare(password, user.password_hash);

  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401, ERROR_CODES.UNAUTHORIZED);
  }

  // Generate tokens
  const accessToken = generateAccessToken(user);
  const refreshToken = generateRefreshToken(user);

  // Log successful login
  await activityLogService.logLogin(user.id, { ipAddress });

  // Return user data without password
  const userData = {
    id: user.id,
    username: user.username,
    email: user.email,
    role: user.role,
    assigned_station_id: user.assigned_station_id,
    is_active: user.is_active,
  };

  return {
    user: userData,
    accessToken,
    refreshToken,
  };
};

/**
 * Refresh access token
 */
const refreshAccessToken = async (refreshToken) => {
  try {
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, jwtConfig.refreshSecret);

    if (decoded.type !== 'refresh') {
      throw new AppError('Invalid token type', 401, ERROR_CODES.UNAUTHORIZED);
    }

    // Find user
    const user = await User.findByPk(decoded.id);

    if (!user || !user.is_active) {
      throw new AppError('User not found or inactive', 401, ERROR_CODES.UNAUTHORIZED);
    }

    // Generate new access token
    const accessToken = generateAccessToken(user);

    // Generate new refresh token (token rotation for security)
    const newRefreshToken = generateRefreshToken(user);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      throw new AppError('Invalid or expired refresh token', 401, ERROR_CODES.UNAUTHORIZED);
    }
    throw error;
  }
};

/**
 * Change user password
 */
const changePassword = async (userId, currentPassword, newPassword) => {
  const user = await User.findByPk(userId);

  if (!user) {
    throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Verify current password
  const isPasswordValid = await bcrypt.compare(currentPassword, user.password_hash);

  if (!isPasswordValid) {
    throw new AppError('Current password is incorrect', 401, ERROR_CODES.UNAUTHORIZED);
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // Update password
  await user.update({ password_hash: hashedPassword });

  // Log password change
  await activityLogService.logPasswordChange(userId, userId);

  return { message: 'Password changed successfully' };
};

/**
 * Admin reset user password
 */
const resetUserPassword = async (adminId, targetUserId, newPassword) => {
  const user = await User.findByPk(targetUserId);

  if (!user) {
    throw new AppError('User not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Hash new password
  const hashedPassword = await bcrypt.hash(newPassword, 10);

  // Update password
  await user.update({ password_hash: hashedPassword });

  // Log password reset by admin
  await activityLogService.logPasswordChange(targetUserId, adminId);

  return { message: 'Password reset successfully' };
};

/**
 * Verify token
 */
const verifyToken = async (token) => {
  try {
    const decoded = jwt.verify(token, jwtConfig.secret);
    return decoded;
  } catch (error) {
    throw new AppError('Invalid or expired token', 401, ERROR_CODES.UNAUTHORIZED);
  }
};

module.exports = {
  login,
  refreshAccessToken,
  changePassword,
  resetUserPassword,
  verifyToken,
  generateAccessToken,
  generateRefreshToken,
};
