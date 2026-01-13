const dashboardService = require('../services/dashboardService');
const logger = require('../config/logger');
const { successResponse } = require('../utils/responseHelper');

/**
 * Dashboard Controller - Request handlers for dashboard operations
 */

/**
 * Get comprehensive dashboard statistics
 * GET /api/dashboard/statistics
 */
exports.getDashboardStatistics = async (req, res, next) => {
  try {
    logger.info('Fetching dashboard statistics:', { userId: req.user?.id });

    const statistics = await dashboardService.getDashboardStatistics();

    return successResponse(res, statistics, 'Dashboard statistics retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch dashboard statistics:', error);
    next(error);
  }
};

/**
 * Get active vehicles (currently parked)
 * GET /api/dashboard/active-vehicles
 */
exports.getActiveVehicles = async (req, res, next) => {
  try {
    const filters = {
      zone_id: req.query.zone_id,
      vehicle_type_id: req.query.vehicle_type_id,
      search: req.query.search,
      sort_by: req.query.sort_by,
      sort_order: req.query.sort_order,
      limit: req.query.limit || 50,
      offset: req.query.offset || 0,
    };

    logger.info('Fetching active vehicles:', { filters, userId: req.user?.id });

    const result = await dashboardService.getActiveVehicles(filters);

    return successResponse(res, result, 'Active vehicles retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch active vehicles:', error);
    next(error);
  }
};

/**
 * Get recent activities (entries and exits)
 * GET /api/dashboard/recent-activities
 */
exports.getRecentActivities = async (req, res, next) => {
  try {
    const filters = {
      limit: req.query.limit || 20,
      activity_type: req.query.activity_type,
    };

    logger.info('Fetching recent activities:', { filters, userId: req.user?.id });

    const activities = await dashboardService.getRecentActivities(filters);

    return successResponse(res, activities, 'Recent activities retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch recent activities:', error);
    next(error);
  }
};

/**
 * Get zone occupancy details
 * GET /api/dashboard/zone-occupancy
 */
exports.getZoneOccupancy = async (req, res, next) => {
  try {
    logger.info('Fetching zone occupancy:', { userId: req.user?.id });

    const occupancy = await dashboardService.getZoneOccupancy();

    return successResponse(res, occupancy, 'Zone occupancy retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch zone occupancy:', error);
    next(error);
  }
};

/**
 * Get revenue summary
 * GET /api/dashboard/revenue-summary
 */
exports.getRevenueSummary = async (req, res, next) => {
  try {
    const filters = {
      period: req.query.period || 'today',
    };

    logger.info('Fetching revenue summary:', { filters, userId: req.user?.id });

    const summary = await dashboardService.getRevenueSummary(filters);

    return successResponse(res, summary, 'Revenue summary retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch revenue summary:', error);
    next(error);
  }
};

/**
 * Get system performance metrics
 * GET /api/dashboard/performance-metrics
 */
exports.getPerformanceMetrics = async (req, res, next) => {
  try {
    logger.info('Fetching performance metrics:', { userId: req.user?.id });

    const metrics = await dashboardService.getPerformanceMetrics();

    return successResponse(res, metrics, 'Performance metrics retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch performance metrics:', error);
    next(error);
  }
};

module.exports = exports;
