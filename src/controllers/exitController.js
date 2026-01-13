const exitService = require('../services/exitService');
const logger = require('../config/logger');
const { successResponse } = require('../utils/responseHelper');
const { ValidationError } = require('../utils/errorTypes');

/**
 * Exit Controller - Request handlers for parking exit operations
 */

/**
 * Search for active vehicle by plate number
 * GET /api/exits/search/:plateNumber
 */
exports.searchVehicle = async (req, res, next) => {
  try {
    const { plateNumber } = req.params;

    logger.info('Searching for vehicle:', { plateNumber, userId: req.user?.id });

    const session = await exitService.searchVehicleByPlate(plateNumber);

    if (!session) {
      return successResponse(res, null, 'No active session found for this vehicle', 200);
    }

    return successResponse(res, session, 'Vehicle found', 200);
  } catch (error) {
    logger.error('Failed to search vehicle:', error);
    next(error);
  }
};

/**
 * Preview exit calculation (without processing)
 * GET /api/exits/:sessionId/preview
 */
exports.previewExitCalculation = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    logger.info('Previewing exit calculation:', { sessionId, userId: req.user?.id });

    const preview = await exitService.previewExitCalculation(sessionId);

    return successResponse(res, preview, 'Exit calculation preview generated successfully', 200);
  } catch (error) {
    logger.error('Failed to preview exit calculation:', error);
    next(error);
  }
};

/**
 * Process vehicle exit
 * POST /api/exits
 */
exports.processExit = async (req, res, next) => {
  try {
    const exitData = req.body;
    const operatorId = req.user.id;

    logger.info('Processing vehicle exit:', { exitData, operatorId });

    const result = await exitService.processExit(exitData, operatorId);

    return successResponse(res, result, 'Vehicle exit processed successfully', 201);
  } catch (error) {
    logger.error('Failed to process vehicle exit:', error);
    next(error);
  }
};

/**
 * Update payment status
 * PATCH /api/exits/:sessionId/payment
 */
exports.updatePaymentStatus = async (req, res, next) => {
  try {
    const { sessionId } = req.params;
    const { payment_status } = req.body;
    const operatorId = req.user.id;

    logger.info('Updating payment status:', { sessionId, payment_status, operatorId });

    const session = await exitService.updatePaymentStatus(sessionId, payment_status, operatorId);

    return successResponse(res, session, 'Payment status updated successfully', 200);
  } catch (error) {
    logger.error('Failed to update payment status:', error);
    next(error);
  }
};

/**
 * Get completed sessions
 * GET /api/exits/completed
 */
exports.getCompletedSessions = async (req, res, next) => {
  try {
    const filters = req.query;

    logger.info('Fetching completed sessions:', { filters, userId: req.user?.id });

    const result = await exitService.getCompletedSessions(filters);

    return successResponse(res, result, 'Completed sessions retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch completed sessions:', error);
    next(error);
  }
};

/**
 * Get exit statistics
 * GET /api/exits/statistics
 */
exports.getExitStatistics = async (req, res, next) => {
  try {
    logger.info('Fetching exit statistics:', { userId: req.user?.id });

    const statistics = await exitService.getExitStatistics();

    return successResponse(res, statistics, 'Exit statistics retrieved successfully', 200);
  } catch (error) {
    logger.error('Failed to fetch exit statistics:', error);
    next(error);
  }
};

/**
 * Get exit receipt
 * GET /api/exits/:sessionId/receipt
 */
exports.getExitReceipt = async (req, res, next) => {
  try {
    const { sessionId } = req.params;

    logger.info('Generating exit receipt:', { sessionId, userId: req.user?.id });

    const receipt = await exitService.getExitReceipt(sessionId);

    return successResponse(res, receipt, 'Exit receipt generated successfully', 200);
  } catch (error) {
    logger.error('Failed to generate exit receipt:', error);
    next(error);
  }
};

module.exports = exports;
