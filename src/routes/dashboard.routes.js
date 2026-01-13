const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
  validateGetActiveVehicles,
  validateGetRecentActivities,
  validateGetRevenueSummary,
} = require('../validators/dashboardValidator');
const { ROLES } = require('../utils/constants');

/**
 * Dashboard Routes - API endpoints for dashboard operations
 * Base path: /api/dashboard
 */

/**
 * GET /api/dashboard/statistics
 * Get comprehensive dashboard statistics
 * Access: All authenticated users
 */
router.get('/statistics', authenticateToken, dashboardController.getDashboardStatistics);

/**
 * GET /api/dashboard/active-vehicles
 * Get list of active vehicles with pagination and filtering
 * Query params: zone_id, vehicle_type_id, search, sort_by, sort_order, limit, offset
 * Access: All authenticated users
 */
router.get(
  '/active-vehicles',
  authenticateToken,
  validateGetActiveVehicles,
  dashboardController.getActiveVehicles
);

/**
 * GET /api/dashboard/recent-activities
 * Get recent activities (entries and exits) from last 24 hours
 * Query params: limit, activity_type (entry/exit/all)
 * Access: All authenticated users
 */
router.get(
  '/recent-activities',
  authenticateToken,
  validateGetRecentActivities,
  dashboardController.getRecentActivities
);

/**
 * GET /api/dashboard/zone-occupancy
 * Get real-time zone occupancy details
 * Access: All authenticated users
 */
router.get('/zone-occupancy', authenticateToken, dashboardController.getZoneOccupancy);

/**
 * GET /api/dashboard/revenue-summary
 * Get revenue summary with breakdown
 * Query params: period (today/week/month)
 * Access: Admin and Manager only
 */
router.get(
  '/revenue-summary',
  authenticateToken,
  authorizeRoles([ROLES.ADMIN, ROLES.MANAGER]),
  validateGetRevenueSummary,
  dashboardController.getRevenueSummary
);

/**
 * GET /api/dashboard/performance-metrics
 * Get system performance metrics
 * Access: Admin and Manager only
 */
router.get(
  '/performance-metrics',
  authenticateToken,
  authorizeRoles([ROLES.ADMIN, ROLES.MANAGER]),
  dashboardController.getPerformanceMetrics
);

module.exports = router;
