const express = require('express');
const router = express.Router();
const dashboardController = require('../controllers/dashboardController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const {
  validateGetActiveVehicles,
  validateGetRecentActivities,
  validateGetRevenueSummary,
} = require('../validators/dashboardValidator');

/**
 * Dashboard Routes - API endpoints for dashboard operations
 * Base path: /api/dashboard
 */

/**
 * GET /api/dashboard/stats
 * Get comprehensive dashboard statistics (alias for /statistics)
 * Access: All authenticated users
 */
router.get('/stats', authenticate, dashboardController.getDashboardStatistics);

/**
 * GET /api/dashboard/statistics
 * Get comprehensive dashboard statistics
 * Access: All authenticated users
 */
router.get('/statistics', authenticate, dashboardController.getDashboardStatistics);

/**
 * GET /api/dashboard/active-vehicles
 * Get list of active vehicles with pagination and filtering
 * Query params: zone_id, vehicle_type_id, search, sort_by, sort_order, limit, offset
 * Access: All authenticated users
 */
router.get(
  '/active-vehicles',
  authenticate,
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
  authenticate,
  validateGetRecentActivities,
  dashboardController.getRecentActivities
);

/**
 * GET /api/dashboard/recent-sessions
 * Get recent parking sessions (alias for /recent-activities)
 * Query params: limit
 * Access: All authenticated users
 */
router.get('/recent-sessions', authenticate, dashboardController.getRecentActivities);

/**
 * GET /api/dashboard/zone-occupancy
 * Get real-time zone occupancy details
 * Access: All authenticated users
 */
router.get('/zone-occupancy', authenticate, dashboardController.getZoneOccupancy);

/**
 * GET /api/dashboard/revenue-summary
 * Get revenue summary with breakdown
 * Query params: period (today/week/month)
 * Access: Admin only
 */
router.get(
  '/revenue-summary',
  authenticate,
  requireRole(['admin']),
  validateGetRevenueSummary,
  dashboardController.getRevenueSummary
);

/**
 * GET /api/dashboard/performance-metrics
 * Get system performance metrics
 * Access: Admin only
 */
router.get(
  '/performance-metrics',
  authenticate,
  requireRole(['admin']),
  dashboardController.getPerformanceMetrics
);

module.exports = router;
