const vehicleService = require('../services/vehicleService');
const logger = require('../config/logger');
const { successResponse } = require('../utils/responseHelper');

/**
 * Vehicle Controller - Request handlers for vehicle management operations
 */

/**
 * Search vehicles with advanced filters
 * GET /api/vehicles/search
 */
exports.searchVehicles = async (req, res, next) => {
  try {
    const filters = {
      search: req.query.search,
      vehicle_type_id: req.query.vehicle_type_id,
      zone_id: req.query.zone_id,
      status: req.query.status,
      payment_status: req.query.payment_status,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
      sort_by: req.query.sort_by || 'entry_time',
      sort_order: req.query.sort_order || 'desc',
      limit: req.query.limit || 50,
      offset: req.query.offset || 0,
    };

    logger.info('Searching vehicles:', { filters, userId: req.user?.id });

    const result = await vehicleService.searchVehicles(filters);

    return successResponse(res, result, 'Vehicles retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to search vehicles:', error);
    next(error);
  }
};

/**
 * Get parking history for a specific vehicle
 * GET /api/vehicles/history/:plateNumber
 */
exports.getParkingHistory = async (req, res, next) => {
  try {
    const { plateNumber } = req.params;
    const options = {
      limit: req.query.limit || 20,
      offset: req.query.offset || 0,
    };

    logger.info('Fetching parking history:', {
      plateNumber,
      options,
      userId: req.user?.id,
    });

    const result = await vehicleService.getParkingHistory(plateNumber, options);

    return successResponse(res, result, 'Parking history retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch parking history:', error);
    next(error);
  }
};

/**
 * Get vehicle details by session ID
 * GET /api/vehicles/:sessionId
 */
exports.getVehicleDetails = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    logger.info('Fetching vehicle details:', { sessionId, userId: req.user?.id });

    const vehicle = await vehicleService.getVehicleDetails(sessionId);

    return successResponse(res, vehicle, 'Vehicle details retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch vehicle details:', error);
    next(error);
  }
};

/**
 * Manual correction for parking session
 * PATCH /api/vehicles/:sessionId/correct
 */
exports.correctParkingSession = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const corrections = req.body;
    const userId = req.user.id;

    logger.info('Correcting parking session:', {
      sessionId,
      corrections,
      userId,
    });

    const updatedSession = await vehicleService.correctParkingSession(
      sessionId,
      corrections,
      userId
    );

    return successResponse(res, updatedSession, 'Parking session corrected successfully', 200);
  } catch (error) {
    logger.error('Failed to correct parking session:', error);
    next(error);
  }
};

/**
 * Export vehicle data to CSV
 * GET /api/vehicles/export/csv
 */
exports.exportToCSV = async (req, res, next) => {
  try {
    const filters = {
      search: req.query.search,
      vehicle_type_id: req.query.vehicle_type_id,
      zone_id: req.query.zone_id,
      status: req.query.status,
      payment_status: req.query.payment_status,
      start_date: req.query.start_date,
      end_date: req.query.end_date,
    };

    logger.info('Exporting vehicles to CSV:', { filters, userId: req.user?.id });

    const csv = await vehicleService.exportToCSV(filters);

    // Set CSV headers
    const filename = `vehicles_${new Date().toISOString().split('T')[0]}.csv`;
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

    return res.status(200).send(csv);
  } catch (error) {
    logger.error('Failed to export to CSV:', error);
    next(error);
  }
};

/**
 * Get vehicle statistics
 * GET /api/vehicles/statistics
 */
exports.getVehicleStatistics = async (req, res, next) => {
  try {
    logger.info('Fetching vehicle statistics:', { userId: req.user?.id });

    const statistics = await vehicleService.getVehicleStatistics();

    return successResponse(res, statistics, 'Vehicle statistics retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch vehicle statistics:', error);
    next(error);
  }
};

module.exports = exports;
