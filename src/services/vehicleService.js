const {
  ParkingSession,
  VehicleType,
  ParkingZone,
  ParkingStation,
  User,
  ActivityLog,
} = require('../models');
const { Op } = require('sequelize');
const logger = require('../config/logger');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');
const { Parser } = require('json2csv');

/**
 * Vehicle Service - Business logic for vehicle management and search
 */

/**
 * Search vehicles with advanced filters
 * @param {Object} filters - Search filters
 * @returns {Promise<Object>} Paginated vehicle results
 */
exports.searchVehicles = async (filters = {}) => {
  try {
    const {
      search,
      vehicle_type_id,
      zone_id,
      status,
      payment_status,
      start_date,
      end_date,
      sort_by = 'entry_time',
      sort_order = 'desc',
      limit = 50,
      offset = 0,
    } = filters;

    const whereClause = {};

    // Search by plate number
    if (search) {
      whereClause.vehicle_plate_number = {
        [Op.like]: `%${search.toUpperCase()}%`,
      };
    }

    // Filter by vehicle type
    if (vehicle_type_id) {
      whereClause.vehicle_type_id = vehicle_type_id;
    }

    // Filter by zone
    if (zone_id) {
      whereClause.zone_id = zone_id;
    }

    // Filter by status (active/completed)
    if (status) {
      whereClause.status = status;
    }

    // Filter by payment status (paid/unpaid)
    if (payment_status) {
      whereClause.payment_status = payment_status;
    }

    // Filter by date range
    if (start_date || end_date) {
      whereClause.entry_time = {};
      if (start_date) {
        whereClause.entry_time[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        // Include the entire end date
        const endDateObj = new Date(end_date);
        endDateObj.setHours(23, 59, 59, 999);
        whereClause.entry_time[Op.lte] = endDateObj;
      }
    }

    // Determine sort field
    const sortField = sort_by === 'plate_number' ? 'vehicle_plate_number' : sort_by;
    const order = [[sortField, sort_order.toUpperCase()]];

    logger.info('Searching vehicles:', { filters, whereClause });

    const result = await ParkingSession.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: VehicleType,
          as: 'vehicleType',
          attributes: ['id', 'name', 'hourly_rate'],
        },
        {
          model: ParkingZone,
          as: 'zone',
          attributes: ['id', 'name', 'capacity'],
        },
        {
          model: ParkingStation,
          as: 'entryStation',
          attributes: ['id', 'name'],
        },
        {
          model: ParkingStation,
          as: 'exitStation',
          attributes: ['id', 'name'],
        },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'full_name'],
        },
        {
          model: User,
          as: 'exitOperator',
          attributes: ['id', 'username', 'full_name'],
        },
      ],
      order,
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    // Calculate current duration for active sessions
    const vehicles = result.rows.map((session) => {
      const sessionData = session.toJSON();

      if (sessionData.status === 'active' && sessionData.entry_time) {
        const now = new Date();
        const entryTime = new Date(sessionData.entry_time);
        const durationMinutes = Math.floor((now - entryTime) / (1000 * 60));

        sessionData.currentDuration = {
          minutes: durationMinutes,
          hours: (durationMinutes / 60).toFixed(2),
          displayText: formatDuration(durationMinutes),
        };
      }

      return sessionData;
    });

    return {
      vehicles,
      total: result.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
      totalPages: Math.ceil(result.count / limit),
      currentPage: Math.floor(offset / limit) + 1,
    };
  } catch (error) {
    logger.error('Failed to search vehicles:', error);
    throw error;
  }
};

/**
 * Get parking history for a specific vehicle
 * @param {string} plateNumber - Vehicle plate number
 * @param {Object} options - Query options
 * @returns {Promise<Array>} Parking history
 */
exports.getParkingHistory = async (plateNumber, options = {}) => {
  try {
    const { limit = 20, offset = 0 } = options;

    logger.info('Fetching parking history:', { plateNumber });

    const result = await ParkingSession.findAndCountAll({
      where: {
        vehicle_plate_number: plateNumber.toUpperCase(),
      },
      include: [
        {
          model: VehicleType,
          as: 'vehicleType',
          attributes: ['id', 'name', 'hourly_rate'],
        },
        {
          model: ParkingZone,
          as: 'zone',
          attributes: ['id', 'name'],
        },
        {
          model: ParkingStation,
          as: 'entryStation',
          attributes: ['id', 'name'],
        },
        {
          model: ParkingStation,
          as: 'exitStation',
          attributes: ['id', 'name'],
        },
      ],
      order: [['entry_time', 'DESC']],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    // Calculate statistics
    const stats = {
      totalVisits: result.count,
      completedVisits: result.rows.filter((s) => s.status === 'completed').length,
      activeVisits: result.rows.filter((s) => s.status === 'active').length,
      totalRevenue: result.rows
        .filter((s) => s.status === 'completed' && s.calculated_amount)
        .reduce((sum, s) => sum + parseFloat(s.calculated_amount), 0)
        .toFixed(2),
      unpaidAmount: result.rows
        .filter((s) => s.payment_status === 'unpaid' && s.calculated_amount)
        .reduce((sum, s) => sum + parseFloat(s.calculated_amount), 0)
        .toFixed(2),
    };

    return {
      history: result.rows,
      total: result.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
      stats,
    };
  } catch (error) {
    logger.error('Failed to fetch parking history:', error);
    throw error;
  }
};

/**
 * Get vehicle details by session ID
 * @param {number} sessionId - Parking session ID
 * @returns {Promise<Object>} Vehicle details
 */
exports.getVehicleDetails = async (sessionId) => {
  try {
    logger.info('Fetching vehicle details:', { sessionId });

    const session = await ParkingSession.findByPk(sessionId, {
      include: [
        {
          model: VehicleType,
          as: 'vehicleType',
        },
        {
          model: ParkingZone,
          as: 'zone',
        },
        {
          model: ParkingStation,
          as: 'entryStation',
        },
        {
          model: ParkingStation,
          as: 'exitStation',
        },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'full_name', 'email'],
        },
        {
          model: User,
          as: 'exitOperator',
          attributes: ['id', 'username', 'full_name', 'email'],
        },
      ],
    });

    if (!session) {
      throw new AppError('Parking session not found', 404, ERROR_CODES.NOT_FOUND);
    }

    const sessionData = session.toJSON();

    // Calculate current duration for active sessions
    if (sessionData.status === 'active' && sessionData.entry_time) {
      const now = new Date();
      const entryTime = new Date(sessionData.entry_time);
      const durationMinutes = Math.floor((now - entryTime) / (1000 * 60));

      sessionData.currentDuration = {
        minutes: durationMinutes,
        hours: (durationMinutes / 60).toFixed(2),
        displayText: formatDuration(durationMinutes),
      };
    }

    return sessionData;
  } catch (error) {
    logger.error('Failed to fetch vehicle details:', error);
    throw error;
  }
};

/**
 * Manual correction for parking session
 * @param {number} sessionId - Parking session ID
 * @param {Object} corrections - Correction data
 * @param {number} userId - User making the correction
 * @returns {Promise<Object>} Updated session
 */
exports.correctParkingSession = async (sessionId, corrections, userId) => {
  try {
    logger.info('Correcting parking session:', { sessionId, corrections, userId });

    const session = await ParkingSession.findByPk(sessionId);

    if (!session) {
      throw new AppError('Parking session not found', 404, ERROR_CODES.NOT_FOUND);
    }

    // Store old values for activity log
    const oldValues = {
      vehicle_plate_number: session.vehicle_plate_number,
      vehicle_type_id: session.vehicle_type_id,
      zone_id: session.zone_id,
      entry_time: session.entry_time,
      exit_time: session.exit_time,
      calculated_amount: session.calculated_amount,
      payment_status: session.payment_status,
      notes: session.notes,
    };

    // Apply corrections
    if (corrections.vehicle_plate_number !== undefined) {
      session.vehicle_plate_number = corrections.vehicle_plate_number.toUpperCase();
    }

    if (corrections.vehicle_type_id !== undefined) {
      // Validate vehicle type exists
      const vehicleType = await VehicleType.findByPk(corrections.vehicle_type_id);
      if (!vehicleType) {
        throw new AppError('Vehicle type not found', 404, ERROR_CODES.NOT_FOUND);
      }
      session.vehicle_type_id = corrections.vehicle_type_id;
    }

    if (corrections.zone_id !== undefined) {
      // Validate zone exists
      const zone = await ParkingZone.findByPk(corrections.zone_id);
      if (!zone) {
        throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
      }
      session.zone_id = corrections.zone_id;
    }

    if (corrections.entry_time !== undefined) {
      session.entry_time = new Date(corrections.entry_time);
    }

    if (corrections.exit_time !== undefined) {
      session.exit_time = corrections.exit_time ? new Date(corrections.exit_time) : null;
    }

    if (corrections.calculated_amount !== undefined) {
      session.calculated_amount = corrections.calculated_amount;
    }

    if (corrections.payment_status !== undefined) {
      session.payment_status = corrections.payment_status;
    }

    if (corrections.notes !== undefined) {
      session.notes = corrections.notes;
    }

    // Recalculate duration if times changed
    if (session.entry_time && session.exit_time) {
      const entryTime = new Date(session.entry_time);
      const exitTime = new Date(session.exit_time);
      session.duration_minutes = Math.floor((exitTime - entryTime) / (1000 * 60));
    }

    await session.save();

    // Log the correction activity
    await ActivityLog.create({
      user_id: userId,
      action: 'manual_correction',
      entity_type: 'ParkingSession',
      entity_id: session.id,
      details: {
        old_values: oldValues,
        new_values: corrections,
        reason: corrections.correction_reason || 'Manual correction by admin/operator',
      },
    });

    logger.info('Parking session corrected successfully:', {
      session_id: session.id,
      corrected_by: userId,
    });

    // Fetch updated session with associations
    const updatedSession = await ParkingSession.findByPk(sessionId, {
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
        { model: ParkingStation, as: 'exitStation' },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'full_name'],
        },
        {
          model: User,
          as: 'exitOperator',
          attributes: ['id', 'username', 'full_name'],
        },
      ],
    });

    return updatedSession;
  } catch (error) {
    logger.error('Failed to correct parking session:', error);
    throw error;
  }
};

/**
 * Export vehicle data to CSV
 * @param {Object} filters - Export filters (same as search)
 * @returns {Promise<string>} CSV string
 */
exports.exportToCSV = async (filters = {}) => {
  try {
    logger.info('Exporting vehicles to CSV:', { filters });

    // Get all matching records (no pagination)
    const { vehicles } = await exports.searchVehicles({
      ...filters,
      limit: 10000, // Maximum export limit
      offset: 0,
    });

    // Prepare data for CSV
    const csvData = vehicles.map((vehicle) => ({
      'Session ID': vehicle.id,
      'Plate Number': vehicle.vehicle_plate_number,
      'Vehicle Type': vehicle.vehicleType?.name || 'N/A',
      Zone: vehicle.zone?.name || 'N/A',
      'Entry Station': vehicle.entryStation?.name || 'N/A',
      'Exit Station': vehicle.exitStation?.name || 'N/A',
      'Entry Time': vehicle.entry_time,
      'Exit Time': vehicle.exit_time || 'N/A',
      'Duration (minutes)': vehicle.duration_minutes || 'N/A',
      'Calculated Amount': vehicle.calculated_amount || 'N/A',
      'Payment Status': vehicle.payment_status,
      Status: vehicle.status,
      'Entry Operator':
        vehicle.entryOperator?.full_name || vehicle.entryOperator?.username || 'N/A',
      'Exit Operator': vehicle.exitOperator?.full_name || vehicle.exitOperator?.username || 'N/A',
      Notes: vehicle.notes || '',
    }));

    // Convert to CSV
    const json2csvParser = new Parser({
      fields: [
        'Session ID',
        'Plate Number',
        'Vehicle Type',
        'Zone',
        'Entry Station',
        'Exit Station',
        'Entry Time',
        'Exit Time',
        'Duration (minutes)',
        'Calculated Amount',
        'Payment Status',
        'Status',
        'Entry Operator',
        'Exit Operator',
        'Notes',
      ],
    });

    const csv = json2csvParser.parse(csvData);

    logger.info('CSV export successful:', { recordCount: vehicles.length });

    return csv;
  } catch (error) {
    logger.error('Failed to export to CSV:', error);
    throw error;
  }
};

/**
 * Get vehicle statistics
 * @returns {Promise<Object>} Vehicle statistics
 */
exports.getVehicleStatistics = async () => {
  try {
    logger.info('Fetching vehicle statistics');

    const [totalSessions, activeSessions, completedSessions, paidSessions, unpaidSessions] =
      await Promise.all([
        ParkingSession.count(),
        ParkingSession.count({ where: { status: 'active' } }),
        ParkingSession.count({ where: { status: 'completed' } }),
        ParkingSession.count({ where: { payment_status: 'paid' } }),
        ParkingSession.count({ where: { payment_status: 'unpaid' } }),
      ]);

    return {
      totalSessions,
      activeSessions,
      completedSessions,
      paidSessions,
      unpaidSessions,
    };
  } catch (error) {
    logger.error('Failed to fetch vehicle statistics:', error);
    throw error;
  }
};

/**
 * Helper function to format duration
 * @param {number} minutes - Duration in minutes
 * @returns {string} Formatted duration (e.g., "3h 15m")
 */
function formatDuration(minutes) {
  if (!minutes || minutes < 0) return '0m';

  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) {
    return `${mins}m`;
  }

  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
}

module.exports = exports;
