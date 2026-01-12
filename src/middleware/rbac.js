const { AppError, ERROR_CODES } = require('../utils/errorTypes');

/**
 * Role-based access control middleware
 * @param {Array} allowedRoles - Array of roles that are allowed to access the route
 */
const requireRole = (allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401, ERROR_CODES.UNAUTHORIZED));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'You do not have permission to perform this action',
          403,
          ERROR_CODES.FORBIDDEN
        )
      );
    }

    next();
  };
};

/**
 * Admin only middleware
 */
const requireAdmin = requireRole(['admin']);

/**
 * Admin or Operator middleware
 */
const requireAdminOrOperator = requireRole(['admin', 'operator']);

/**
 * Check if user can modify target user
 * Admins can modify anyone, users can only modify themselves
 */
const canModifyUser = (req, res, next) => {
  const targetUserId = parseInt(req.params.id);
  const currentUserId = req.user.id;
  const currentUserRole = req.user.role;

  // Admin can modify anyone
  if (currentUserRole === 'admin') {
    return next();
  }

  // Users can only modify themselves
  if (targetUserId !== currentUserId) {
    return next(new AppError('You can only modify your own account', 403, ERROR_CODES.FORBIDDEN));
  }

  next();
};

/**
 * Check if user can view target user
 * Admins can view anyone, users can only view themselves
 */
const canViewUser = (req, res, next) => {
  const targetUserId = parseInt(req.params.id);
  const currentUserId = req.user.id;
  const currentUserRole = req.user.role;

  // Admin can view anyone
  if (currentUserRole === 'admin') {
    return next();
  }

  // Users can only view themselves
  if (targetUserId !== currentUserId) {
    return next(new AppError('You can only view your own account', 403, ERROR_CODES.FORBIDDEN));
  }

  next();
};

module.exports = {
  requireRole,
  requireAdmin,
  requireAdminOrOperator,
  canModifyUser,
  canViewUser,
};
