const { ParkingSession, ParkingZone, VehicleType, ParkingStation, User } = require('../models');
const logger = require('../config/logger');
const { ValidationError, NotFoundError, ConflictError } = require('../utils/errorTypes');
const activityLogService = require('./activityLogService');
const { Op } = require('sequelize');

/**
 * Entry Service - Business logic for parking entry operations
 */

/**
 * Create new parking session (vehicle entry)
 * @param {Object} entryData - Entry data
 * @param {Number} operatorId - ID of operator creating entry
 * @returns {Promise<Object>} - Created parking session
 */
exports.createEntry = async (entryData, operatorId) => {
  const {
    vehicle_plate_number,
    vehicle_type_id,
    zone_id,
    entry_station_id,
    entry_image_path,
    notes,
  } = entryData;

  try {
    logger.info('Creating parking entry:', { vehicle_plate_number, zone_id });

    // Validate vehicle type exists and is active
    const vehicleType = await VehicleType.findOne({
      where: { id: vehicle_type_id, is_active: true },
    });

    if (!vehicleType) {
      throw new NotFoundError('Vehicle type not found or inactive');
    }

    // Validate zone exists and is active
    const zone = await ParkingZone.findOne({
      where: { id: zone_id, is_active: true },
    });

    if (!zone) {
      throw new NotFoundError('Parking zone not found or inactive');
    }

    // Validate entry station exists, is active, and is of type 'entry'
    const station = await ParkingStation.findOne({
      where: {
        id: entry_station_id,
        is_active: true,
        type: 'entry',
      },
    });

    if (!station) {
      throw new NotFoundError('Entry station not found, inactive, or not an entry station');
    }

    // Check for duplicate active entries (same plate number, active status)
    const duplicateEntry = await ParkingSession.findOne({
      where: {
        vehicle_plate_number: vehicle_plate_number.toUpperCase(),
        status: 'active',
      },
    });

    if (duplicateEntry) {
      throw new ConflictError(
        `Vehicle ${vehicle_plate_number} already has an active parking session (Entry ID: ${duplicateEntry.id})`
      );
    }

    // Check zone capacity
    if (zone.current_occupancy >= zone.capacity) {
      logger.warn('Zone at full capacity:', {
        zone_id,
        capacity: zone.capacity,
        occupancy: zone.current_occupancy,
      });
      throw new ValidationError('Parking zone is at full capacity');
    }

    // Create parking session
    const session = await ParkingSession.create({
      vehicle_plate_number: vehicle_plate_number.toUpperCase(),
      vehicle_type_id,
      zone_id,
      entry_station_id,
      entry_image_path: entry_image_path || null,
      entry_time: new Date(),
      entry_operator_id: operatorId,
      status: 'active',
      payment_status: 'unpaid',
      notes: notes || null,
    });

    // Update zone occupancy
    await zone.increment('current_occupancy');

    // Log activity
    await activityLogService.logActivity({
      user_id: operatorId,
      action: 'CREATE_ENTRY',
      entity_type: 'ParkingSession',
      entity_id: session.id,
      details: {
        vehicle_plate_number: session.vehicle_plate_number,
        vehicle_type: vehicleType.name,
        zone: zone.name,
        station: station.name,
      },
    });

    logger.info('Parking entry created successfully:', {
      session_id: session.id,
      vehicle_plate_number: session.vehicle_plate_number,
    });

    // Fetch complete session data with associations
    const completeSession = await ParkingSession.findByPk(session.id, {
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'email'],
        },
      ],
    });

    return completeSession;
  } catch (error) {
    logger.error('Failed to create parking entry:', error);
    throw error;
  }
};

/**
 * Get active parking sessions
 * @param {Object} filters - Filter options
 * @returns {Promise<Array>} - Active sessions
 */
exports.getActiveSessions = async (filters = {}) => {
  try {
    const { zone_id, vehicle_type_id, search, limit = 50, offset = 0 } = filters;

    const whereClause = { status: 'active' };

    if (zone_id) {
      whereClause.zone_id = zone_id;
    }

    if (vehicle_type_id) {
      whereClause.vehicle_type_id = vehicle_type_id;
    }

    if (search) {
      whereClause.vehicle_plate_number = {
        [Op.like]: `%${search.toUpperCase()}%`,
      };
    }

    const sessions = await ParkingSession.findAndCountAll({
      where: whereClause,
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'email'],
        },
      ],
      order: [['entry_time', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    return {
      sessions: sessions.rows,
      total: sessions.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    };
  } catch (error) {
    logger.error('Failed to fetch active sessions:', error);
    throw error;
  }
};

/**
 * Get parking session by ID
 * @param {Number} sessionId - Session ID
 * @returns {Promise<Object>} - Parking session
 */
exports.getSessionById = async (sessionId) => {
  try {
    const session = await ParkingSession.findByPk(sessionId, {
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
        { model: ParkingStation, as: 'exitStation' },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'email'],
        },
        {
          model: User,
          as: 'exitOperator',
          attributes: ['id', 'username', 'email'],
        },
      ],
    });

    if (!session) {
      throw new NotFoundError('Parking session not found');
    }

    return session;
  } catch (error) {
    logger.error('Failed to fetch session:', error);
    throw error;
  }
};

/**
 * Search vehicle by plate number
 * @param {String} plateNumber - Vehicle plate number
 * @returns {Promise<Object>} - Session if found
 */
exports.searchByPlateNumber = async (plateNumber) => {
  try {
    const session = await ParkingSession.findOne({
      where: {
        vehicle_plate_number: plateNumber.toUpperCase(),
        status: 'active',
      },
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'email'],
        },
      ],
    });

    return session; // Returns null if not found
  } catch (error) {
    logger.error('Failed to search vehicle:', error);
    throw error;
  }
};

/**
 * Update parking session notes
 * @param {Number} sessionId - Session ID
 * @param {String} notes - Updated notes
 * @param {Number} operatorId - Operator ID
 * @returns {Promise<Object>} - Updated session
 */
exports.updateSessionNotes = async (sessionId, notes, operatorId) => {
  try {
    const session = await ParkingSession.findByPk(sessionId);

    if (!session) {
      throw new NotFoundError('Parking session not found');
    }

    await session.update({ notes });

    await activityLogService.logActivity({
      user_id: operatorId,
      action: 'UPDATE_SESSION_NOTES',
      entity_type: 'ParkingSession',
      entity_id: session.id,
      details: {
        vehicle_plate_number: session.vehicle_plate_number,
        notes,
      },
    });

    logger.info('Session notes updated:', { session_id: sessionId });

    return session;
  } catch (error) {
    logger.error('Failed to update session notes:', error);
    throw error;
  }
};

/**
 * Get entry statistics
 * @returns {Promise<Object>} - Entry statistics
 */
exports.getEntryStatistics = async () => {
  try {
    const [totalActive, todayEntries, zoneOccupancy] = await Promise.all([
      // Total active sessions
      ParkingSession.count({
        where: { status: 'active' },
      }),

      // Today's entries
      ParkingSession.count({
        where: {
          entry_time: {
            [Op.gte]: new Date(new Date().setHours(0, 0, 0, 0)),
          },
        },
      }),

      // Zone occupancy
      ParkingZone.findAll({
        where: { is_active: true },
        attributes: ['id', 'name', 'capacity', 'current_occupancy'],
      }),
    ]);

    return {
      totalActive,
      todayEntries,
      zones: zoneOccupancy.map((zone) => ({
        id: zone.id,
        name: zone.name,
        capacity: zone.capacity,
        occupied: zone.current_occupancy,
        available: zone.capacity - zone.current_occupancy,
        occupancyPercentage: ((zone.current_occupancy / zone.capacity) * 100).toFixed(2),
      })),
    };
  } catch (error) {
    logger.error('Failed to fetch entry statistics:', error);
    throw error;
  }
};

/**
 * Cancel parking session (before exit)
 * @param {Number} sessionId - Session ID
 * @param {Number} operatorId - Operator ID
 * @param {String} reason - Cancellation reason
 * @returns {Promise<Object>} - Cancelled session
 */
exports.cancelEntry = async (sessionId, operatorId, reason) => {
  try {
    const session = await ParkingSession.findByPk(sessionId);

    if (!session) {
      throw new NotFoundError('Parking session not found');
    }

    if (session.status !== 'active') {
      throw new ValidationError('Only active sessions can be cancelled');
    }

    // Update session status
    await session.update({
      status: 'completed',
      notes: `CANCELLED: ${reason}. ${session.notes || ''}`,
    });

    // Decrease zone occupancy
    const zone = await ParkingZone.findByPk(session.zone_id);
    if (zone && zone.current_occupancy > 0) {
      await zone.decrement('current_occupancy');
    }

    // Log activity
    await activityLogService.logActivity({
      user_id: operatorId,
      action: 'CANCEL_ENTRY',
      entity_type: 'ParkingSession',
      entity_id: session.id,
      details: {
        vehicle_plate_number: session.vehicle_plate_number,
        reason,
      },
    });

    logger.info('Parking entry cancelled:', {
      session_id: sessionId,
      reason,
    });

    return session;
  } catch (error) {
    logger.error('Failed to cancel entry:', error);
    throw error;
  }
};

/**
 * Get recent entries
 * @param {Number} limit - Number of entries to fetch
 * @returns {Promise<Array>} - Recent entries
 */
exports.getRecentEntries = async (limit = 10) => {
  try {
    const entries = await ParkingSession.findAll({
      where: {
        entry_time: {
          [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
        },
      },
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username'],
        },
      ],
      order: [['entry_time', 'DESC']],
      limit: parseInt(limit),
    });

    return entries;
  } catch (error) {
    logger.error('Failed to fetch recent entries:', error);
    throw error;
  }
};
