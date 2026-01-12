const authService = require('../services/authService');
const activityLogService = require('../services/activityLogService');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const { ValidationError, AuthenticationError } = require('../utils/errorTypes');

/**
 * Handle user login
 */
const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;
    const ipAddress = req.ip;
    const userAgent = req.get('user-agent');

    // Authenticate user
    const result = await authService.login(email, password);

    // Log successful login
    await activityLogService.logLogin(result.user.id, ipAddress, userAgent, true);

    // Set refresh token in httpOnly cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return successResponse(
      res,
      {
        user: {
          id: result.user.id,
          username: result.user.username,
          email: result.user.email,
          role: result.user.role,
          assigned_station_id: result.user.assigned_station_id,
          is_active: result.user.is_active,
        },
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Login successful'
    );
  } catch (error) {
    // Log failed login attempt
    if (error instanceof AuthenticationError) {
      const ipAddress = req.ip;
      const userAgent = req.get('user-agent');
      // Try to get user ID if available (optional)
      await activityLogService.createLog({
        action: 'LOGIN',
        description: `Failed login attempt for email: ${req.body.email}`,
        ip_address: ipAddress,
        user_agent: userAgent,
      });
    }
    next(error);
  }
};

/**
 * Handle token refresh
 */
const refreshToken = async (req, res, next) => {
  try {
    const { refreshToken: token } = req.body;

    // Also check cookie if not in body
    const refreshTokenValue = token || req.cookies.refreshToken;

    if (!refreshTokenValue) {
      throw new ValidationError('Refresh token is required');
    }

    // Get new access token
    const result = await authService.refreshAccessToken(refreshTokenValue);

    // Set new refresh token in httpOnly cookie
    res.cookie('refreshToken', result.refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    });

    return successResponse(
      res,
      {
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Token refreshed successfully'
    );
  } catch (error) {
    next(error);
  }
};

/**
 * Handle password change (user self-service)
 */
const changePassword = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const { currentPassword, newPassword } = req.body;
    const ipAddress = req.ip;

    await authService.changePassword(userId, currentPassword, newPassword);

    // Log password change
    await activityLogService.logPasswordChange(userId, ipAddress);

    return successResponse(res, null, 'Password changed successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Handle password reset by admin
 */
const resetUserPassword = async (req, res, next) => {
  try {
    const targetUserId = parseInt(req.params.id);
    const adminId = req.user.id;
    const { newPassword } = req.body;
    const ipAddress = req.ip;

    await authService.resetUserPassword(targetUserId, newPassword, adminId);

    // Log password reset by admin
    await activityLogService.createLog({
      user_id: adminId,
      action: 'PASSWORD_RESET',
      description: `Admin reset password for user ID: ${targetUserId}`,
      ip_address: ipAddress,
    });

    return successResponse(res, null, 'User password reset successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Handle user logout
 */
const logout = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const ipAddress = req.ip;

    // Log logout
    await activityLogService.logLogout(userId, ipAddress);

    // Clear refresh token cookie
    res.clearCookie('refreshToken');

    return successResponse(res, null, 'Logged out successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get current user profile
 */
const getProfile = async (req, res, next) => {
  try {
    const user = req.user;

    return successResponse(
      res,
      {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        assigned_station_id: user.assigned_station_id,
        is_active: user.is_active,
        created_at: user.created_at,
      },
      'User profile retrieved successfully'
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  login,
  refreshToken,
  changePassword,
  resetUserPassword,
  logout,
  getProfile,
};
