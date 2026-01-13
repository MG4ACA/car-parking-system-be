const { ActivityLog } = require('../models');
const logger = require('../config/logger');

/**
 * Create an activity log entry
 */
const createLog = async (userId, action, entityType = null, entityId = null, details = null) => {
  try {
    await ActivityLog.create({
      user_id: userId,
      action,
      entity_type: entityType,
      entity_id: entityId,
      details,
    });
  } catch (error) {
    logger.error('Failed to create activity log:', error);
    // Don't throw error - logging failure shouldn't break the main operation
  }
};

/**
 * Log user login
 */
const logLogin = async (userId, details = {}) => {
  return createLog(userId, 'USER_LOGIN', 'user', userId, {
    timestamp: new Date().toISOString(),
    ...details,
  });
};

/**
 * Log user logout
 */
const logLogout = async (userId) => {
  return createLog(userId, 'USER_LOGOUT', 'user', userId, {
    timestamp: new Date().toISOString(),
  });
};

/**
 * Log password change
 */
const logPasswordChange = async (userId, changedBy) => {
  return createLog(changedBy, 'PASSWORD_CHANGE', 'user', userId, {
    targetUser: userId,
    changedBy: changedBy,
    timestamp: new Date().toISOString(),
  });
};

/**
 * Log user creation
 */
const logUserCreation = async (createdBy, newUserId, newUserData) => {
  return createLog(createdBy, 'USER_CREATE', 'user', newUserId, {
    username: newUserData.username,
    email: newUserData.email,
    role: newUserData.role,
  });
};

/**
 * Log user update
 */
const logUserUpdate = async (updatedBy, userId, changes) => {
  return createLog(updatedBy, 'USER_UPDATE', 'user', userId, {
    changes,
  });
};

/**
 * Log user deletion
 */
const logUserDeletion = async (deletedBy, userId, userData) => {
  return createLog(deletedBy, 'USER_DELETE', 'user', userId, {
    username: userData.username,
    email: userData.email,
  });
};

/**
 * Get activity logs with pagination
 */
const getActivityLogs = async (filters = {}, page = 1, limit = 50) => {
  const offset = (page - 1) * limit;
  const where = {};

  if (filters.userId) {
    where.user_id = filters.userId;
  }

  if (filters.action) {
    where.action = filters.action;
  }

  if (filters.entityType) {
    where.entity_type = filters.entityType;
  }

  const { rows: logs, count: totalItems } = await ActivityLog.findAndCountAll({
    where,
    limit,
    offset,
    order: [['created_at', 'DESC']],
    include: [
      {
        association: 'user',
        attributes: ['id', 'username', 'email', 'role'],
      },
    ],
  });

  return {
    logs,
    pagination: {
      currentPage: parseInt(page),
      totalPages: Math.ceil(totalItems / limit),
      totalItems,
      itemsPerPage: parseInt(limit),
    },
  };
};

/**
 * Generic activity logging (for entry, exit, etc.)
 */
const logActivity = async (activityData) => {
  const { user_id, action, entity_type, entity_id, details } = activityData;
  return createLog(
    user_id,
    action,
    entity_type,
    entity_id,
    typeof details === 'object' ? JSON.stringify(details) : details
  );
};

module.exports = {
  createLog,
  logLogin,
  logLogout,
  logPasswordChange,
  logUserCreation,
  logUserUpdate,
  logUserDeletion,
  getActivityLogs,
  logActivity,
};
