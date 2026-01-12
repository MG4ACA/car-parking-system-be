const jwt = require('jsonwebtoken');
const jwtConfig = require('../config/jwt');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');
const { User } = require('../models');

/**
 * Authentication middleware - Verify JWT token
 */
const authenticate = async (req, res, next) => {
  try {
    // Get token from header
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new AppError('No token provided', 401, ERROR_CODES.UNAUTHORIZED);
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    // Verify token
    const decoded = jwt.verify(token, jwtConfig.secret);

    // Get user from database to ensure they still exist and are active
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password_hash'] },
    });

    if (!user) {
      throw new AppError('User not found', 401, ERROR_CODES.UNAUTHORIZED);
    }

    if (!user.is_active) {
      throw new AppError('Account is deactivated', 403, ERROR_CODES.FORBIDDEN);
    }

    // Attach user to request object
    req.user = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      assigned_station_id: user.assigned_station_id,
    };

    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return next(new AppError('Invalid token', 401, ERROR_CODES.UNAUTHORIZED));
    }
    if (error.name === 'TokenExpiredError') {
      return next(new AppError('Token expired', 401, ERROR_CODES.UNAUTHORIZED));
    }
    next(error);
  }
};

/**
 * Optional authentication - Don't fail if no token, but set user if valid token
 */
const optionalAuthenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next();
    }

    const token = authHeader.substring(7);
    const decoded = jwt.verify(token, jwtConfig.secret);

    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password_hash'] },
    });

    if (user && user.is_active) {
      req.user = {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        assigned_station_id: user.assigned_station_id,
      };
    }

    next();
  } catch (error) {
    // Silently fail for optional auth
    next();
  }
};

module.exports = {
  authenticate,
  optionalAuthenticate,
};
