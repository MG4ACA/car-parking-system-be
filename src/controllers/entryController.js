const entryService = require('../services/entryService');
const logger = require('../config/logger');
const { successResponse, errorResponse } = require('../utils/responseHelper');
const { ValidationError } = require('../utils/errorTypes');

/**
 * Entry Controller - Handles parking entry operations
 */

/**
 * Create new parking entry
 * @route POST /api/entries
 * @access Operator, Admin
 */
exports.createEntry = async (req, res, next) => {
  try {
    const entryData = req.body;
    const operatorId = req.user.id;

    logger.info('Creating parking entry:', {
      vehicle_plate_number: entryData.vehicle_plate_number,
      operator_id: operatorId,
    });

    const session = await entryService.createEntry(entryData, operatorId);

    return successResponse(res, session, 'Parking entry created successfully', 201);
  } catch (error) {
    logger.error('Failed to create parking entry:', error);
    next(error);
  }
};

/**
 * Get active parking sessions
 * @route GET /api/entries/active
 * @access Operator, Admin
 */
exports.getActiveSessions = async (req, res, next) => {
  try {
    const filters = {
      zone_id: req.query.zone_id,
      vehicle_type_id: req.query.vehicle_type_id,
      search: req.query.search,
      limit: req.query.limit || 50,
      offset: req.query.offset || 0,
    };

    const result = await entryService.getActiveSessions(filters);

    return successResponse(res, result, 'Active sessions retrieved successfully');
  } catch (error) {
    logger.error('Failed to fetch active sessions:', error);
    next(error);
  }
};

/**
 * Get parking session by ID
 * @route GET /api/entries/:id
 * @access Operator, Admin
 */
exports.getSessionById = async (req, res, next) => {
  try {
    const { id } = req.params;

    const session = await entryService.getSessionById(id);

    return successResponse(res, session, 'Session retrieved successfully');
  } catch (error) {
    logger.error('Failed to fetch session:', error);
    next(error);
  }
};

/**
 * Search vehicle by plate number
 * @route GET /api/entries/search/:plateNumber
 * @access Operator, Admin
 */
exports.searchByPlateNumber = async (req, res, next) => {
  try {
    const { plateNumber } = req.params;

    if (!plateNumber || plateNumber.length < 2) {
      throw new ValidationError('Plate number must be at least 2 characters');
    }

    const session = await entryService.searchByPlateNumber(plateNumber);

    if (!session) {
      return successResponse(res, null, 'No active session found for this vehicle');
    }

    return successResponse(res, session, 'Vehicle found');
  } catch (error) {
    logger.error('Failed to search vehicle:', error);
    next(error);
  }
};

/**
 * Update parking session notes
 * @route PATCH /api/entries/:id/notes
 * @access Operator, Admin
 */
exports.updateSessionNotes = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { notes } = req.body;
    const operatorId = req.user.id;

    const session = await entryService.updateSessionNotes(id, notes, operatorId);

    return successResponse(res, session, 'Session notes updated successfully');
  } catch (error) {
    logger.error('Failed to update session notes:', error);
    next(error);
  }
};

/**
 * Get entry statistics
 * @route GET /api/entries/statistics
 * @access Operator, Admin
 */
exports.getEntryStatistics = async (req, res, next) => {
  try {
    const statistics = await entryService.getEntryStatistics();

    return successResponse(res, statistics, 'Entry statistics retrieved successfully');
  } catch (error) {
    logger.error('Failed to fetch entry statistics:', error);
    next(error);
  }
};

/**
 * Cancel parking entry
 * @route POST /api/entries/:id/cancel
 * @access Admin
 */
exports.cancelEntry = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason } = req.body;
    const operatorId = req.user.id;

    if (!reason || reason.trim().length === 0) {
      throw new ValidationError('Cancellation reason is required');
    }

    const session = await entryService.cancelEntry(id, operatorId, reason);

    return successResponse(res, session, 'Parking entry cancelled successfully');
  } catch (error) {
    logger.error('Failed to cancel entry:', error);
    next(error);
  }
};

/**
 * Get recent entries
 * @route GET /api/entries/recent
 * @access Operator, Admin
 */
exports.getRecentEntries = async (req, res, next) => {
  try {
    const limit = req.query.limit || 10;

    const entries = await entryService.getRecentEntries(limit);

    return successResponse(res, entries, 'Recent entries retrieved successfully');
  } catch (error) {
    logger.error('Failed to fetch recent entries:', error);
    next(error);
  }
};

/**
 * Generate entry receipt
 * @route GET /api/entries/:id/receipt
 * @access Operator, Admin
 */
exports.getEntryReceipt = async (req, res, next) => {
  try {
    const { id } = req.params;

    const session = await entryService.getSessionById(id);

    // Generate receipt data
    const receiptData = {
      receiptNumber: `ENTRY-${session.id}-${Date.now()}`,
      sessionId: session.id,
      vehiclePlateNumber: session.vehicle_plate_number,
      vehicleType: session.vehicleType.name,
      zone: session.zone.name,
      entryStation: session.entryStation.name,
      entryTime: session.entry_time,
      operator: session.entryOperator.username,
      entryImagePath: session.entry_image_path,
    };

    return successResponse(res, receiptData, 'Entry receipt generated successfully');
  } catch (error) {
    logger.error('Failed to generate entry receipt:', error);
    next(error);
  }
};
