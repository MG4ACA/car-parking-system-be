const { ParkingSession, ParkingZone, VehicleType, ParkingStation, User } = require('../models');
const logger = require('../config/logger');
const { ValidationError, NotFoundError } = require('../utils/errorTypes');
const activityLogService = require('./activityLogService');
const priceCalculationService = require('./priceCalculationService');
const { Op } = require('sequelize');

/**
 * Exit Service - Business logic for parking exit operations
 */

/**
 * Search for active parking session by plate number
 * @param {String} plateNumber - Vehicle plate number
 * @returns {Promise<Object|null>} - Active parking session or null
 */
exports.searchVehicleByPlate = async (plateNumber) => {
  try {
    logger.info('Searching for active session:', { plateNumber });

    const session = await ParkingSession.findOne({
      where: {
        vehicle_plate_number: plateNumber.toUpperCase(),
        status: 'active',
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
          attributes: ['id', 'name', 'capacity', 'current_occupancy'],
        },
        {
          model: ParkingStation,
          as: 'entryStation',
          attributes: ['id', 'name', 'type'],
        },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username', 'email'],
        },
      ],
    });

    if (!session) {
      logger.info('No active session found for plate:', { plateNumber });
      return null;
    }

    logger.info('Active session found:', {
      sessionId: session.id,
      plateNumber: session.vehicle_plate_number,
      entryTime: session.entry_time,
    });

    return session;
  } catch (error) {
    logger.error('Failed to search vehicle by plate:', error);
    throw error;
  }
};

/**
 * Preview exit calculation (without saving)
 * @param {Number} sessionId - Parking session ID
 * @returns {Promise<Object>} - Preview calculation
 */
exports.previewExitCalculation = async (sessionId) => {
  try {
    logger.info('Previewing exit calculation:', { sessionId });

    // Get session
    const session = await ParkingSession.findByPk(sessionId, {
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
      ],
    });

    if (!session) {
      throw new NotFoundError('Parking session not found');
    }

    if (session.status !== 'active') {
      throw new ValidationError('Session is not active');
    }

    // Calculate fee
    const exitTime = new Date();
    const calculation = await priceCalculationService.calculateParkingFee({
      entryTime: session.entry_time,
      exitTime,
      vehicleTypeId: session.vehicle_type_id,
      hourlyRate: parseFloat(session.vehicleType.hourly_rate),
    });

    const formatted = priceCalculationService.formatCalculationDetails(calculation);

    return {
      session: {
        id: session.id,
        vehicle_plate_number: session.vehicle_plate_number,
        entry_time: session.entry_time,
        vehicleType: session.vehicleType.name,
        zone: session.zone.name,
        entryStation: session.entryStation.name,
      },
      exitTime,
      calculation: {
        ...calculation,
        formatted,
      },
    };
  } catch (error) {
    logger.error('Failed to preview exit calculation:', error);
    throw error;
  }
};

/**
 * Process vehicle exit
 * @param {Object} exitData - Exit data
 * @param {Number} operatorId - ID of operator processing exit
 * @returns {Promise<Object>} - Processed exit session
 */
exports.processExit = async (exitData, operatorId) => {
  const { session_id, exit_station_id, exit_image_path, payment_status, notes } = exitData;

  try {
    logger.info('Processing vehicle exit:', { session_id, exit_station_id });

    // Get session
    const session = await ParkingSession.findByPk(session_id, {
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
      ],
    });

    if (!session) {
      throw new NotFoundError('Parking session not found');
    }

    if (session.status !== 'active') {
      throw new ValidationError('Session is not active');
    }

    // Validate exit station
    const exitStation = await ParkingStation.findOne({
      where: {
        id: exit_station_id,
        is_active: true,
        type: 'exit',
      },
    });

    if (!exitStation) {
      throw new NotFoundError('Exit station not found, inactive, or not an exit station');
    }

    // Calculate parking fee
    const exitTime = new Date();
    const calculation = await priceCalculationService.calculateParkingFee({
      entryTime: session.entry_time,
      exitTime,
      vehicleTypeId: session.vehicle_type_id,
      hourlyRate: parseFloat(session.vehicleType.hourly_rate),
    });

    // Update session
    await session.update({
      exit_station_id,
      exit_image_path: exit_image_path || null,
      exit_time: exitTime,
      exit_operator_id: operatorId,
      duration_minutes: calculation.durationMinutes,
      calculated_amount: calculation.calculatedAmount,
      payment_status: payment_status || 'unpaid',
      status: 'completed',
      notes: notes ? `${session.notes || ''}\n${notes}`.trim() : session.notes,
    });

    // Update zone occupancy (decrement)
    await session.zone.decrement('current_occupancy');

    // Log activity
    await activityLogService.logActivity({
      user_id: operatorId,
      action: 'PROCESS_EXIT',
      entity_type: 'ParkingSession',
      entity_id: session.id,
      details: {
        vehicle_plate_number: session.vehicle_plate_number,
        vehicle_type: session.vehicleType.name,
        zone: session.zone.name,
        exit_station: exitStation.name,
        duration_minutes: calculation.durationMinutes,
        calculated_amount: calculation.calculatedAmount,
        payment_status: payment_status || 'unpaid',
      },
    });

    logger.info('Vehicle exit processed successfully:', {
      session_id: session.id,
      vehicle_plate_number: session.vehicle_plate_number,
      calculated_amount: calculation.calculatedAmount,
    });

    // Fetch complete session data
    const completeSession = await ParkingSession.findByPk(session.id, {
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

    return {
      session: completeSession,
      calculation: {
        ...calculation,
        formatted: priceCalculationService.formatCalculationDetails(calculation),
      },
    };
  } catch (error) {
    logger.error('Failed to process vehicle exit:', error);
    throw error;
  }
};

/**
 * Update payment status
 * @param {Number} sessionId - Parking session ID
 * @param {String} paymentStatus - Payment status ('paid' or 'unpaid')
 * @param {Number} operatorId - ID of operator updating payment
 * @returns {Promise<Object>} - Updated session
 */
exports.updatePaymentStatus = async (sessionId, paymentStatus, operatorId) => {
  try {
    logger.info('Updating payment status:', { sessionId, paymentStatus });

    const session = await ParkingSession.findByPk(sessionId);

    if (!session) {
      throw new NotFoundError('Parking session not found');
    }

    if (session.status !== 'completed') {
      throw new ValidationError('Can only update payment status for completed sessions');
    }

    const oldStatus = session.payment_status;

    await session.update({
      payment_status: paymentStatus,
    });

    // Log activity
    await activityLogService.logActivity({
      user_id: operatorId,
      action: 'UPDATE_PAYMENT_STATUS',
      entity_type: 'ParkingSession',
      entity_id: session.id,
      details: {
        vehicle_plate_number: session.vehicle_plate_number,
        old_status: oldStatus,
        new_status: paymentStatus,
        calculated_amount: session.calculated_amount,
      },
    });

    logger.info('Payment status updated successfully:', {
      session_id: session.id,
      old_status: oldStatus,
      new_status: paymentStatus,
    });

    return session;
  } catch (error) {
    logger.error('Failed to update payment status:', error);
    throw error;
  }
};

/**
 * Get completed sessions
 * @param {Object} filters - Filter options
 * @returns {Promise<Object>} - Completed sessions
 */
exports.getCompletedSessions = async (filters = {}) => {
  try {
    const {
      zone_id,
      vehicle_type_id,
      payment_status,
      search,
      start_date,
      end_date,
      limit = 50,
      offset = 0,
    } = filters;

    const whereClause = { status: 'completed' };

    if (zone_id) {
      whereClause.zone_id = zone_id;
    }

    if (vehicle_type_id) {
      whereClause.vehicle_type_id = vehicle_type_id;
    }

    if (payment_status) {
      whereClause.payment_status = payment_status;
    }

    if (search) {
      whereClause.vehicle_plate_number = {
        [Op.like]: `%${search.toUpperCase()}%`,
      };
    }

    if (start_date || end_date) {
      whereClause.exit_time = {};
      if (start_date) {
        whereClause.exit_time[Op.gte] = new Date(start_date);
      }
      if (end_date) {
        whereClause.exit_time[Op.lte] = new Date(end_date);
      }
    }

    const sessions = await ParkingSession.findAndCountAll({
      where: whereClause,
      include: [
        { model: VehicleType, as: 'vehicleType' },
        { model: ParkingZone, as: 'zone' },
        { model: ParkingStation, as: 'entryStation' },
        { model: ParkingStation, as: 'exitStation' },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username'],
        },
        {
          model: User,
          as: 'exitOperator',
          attributes: ['id', 'username'],
        },
      ],
      order: [['exit_time', 'DESC']],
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
    logger.error('Failed to fetch completed sessions:', error);
    throw error;
  }
};

/**
 * Get exit statistics
 * @returns {Promise<Object>} - Exit statistics
 */
exports.getExitStatistics = async () => {
  try {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Today's exits
    const todayExits = await ParkingSession.count({
      where: {
        status: 'completed',
        exit_time: {
          [Op.gte]: today,
        },
      },
    });

    // Today's revenue
    const todayRevenue = await ParkingSession.sum('calculated_amount', {
      where: {
        status: 'completed',
        exit_time: {
          [Op.gte]: today,
        },
      },
    });

    // Unpaid sessions count
    const unpaidCount = await ParkingSession.count({
      where: {
        status: 'completed',
        payment_status: 'unpaid',
      },
    });

    // Unpaid total amount
    const unpaidAmount = await ParkingSession.sum('calculated_amount', {
      where: {
        status: 'completed',
        payment_status: 'unpaid',
      },
    });

    return {
      todayExits,
      todayRevenue: parseFloat(todayRevenue || 0).toFixed(2),
      unpaidCount,
      unpaidAmount: parseFloat(unpaidAmount || 0).toFixed(2),
    };
  } catch (error) {
    logger.error('Failed to fetch exit statistics:', error);
    throw error;
  }
};

/**
 * Get exit receipt data
 * @param {Number} sessionId - Parking session ID
 * @returns {Promise<Object>} - Receipt data
 */
exports.getExitReceipt = async (sessionId) => {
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
          attributes: ['id', 'username'],
        },
        {
          model: User,
          as: 'exitOperator',
          attributes: ['id', 'username'],
        },
      ],
    });

    if (!session) {
      throw new NotFoundError('Parking session not found');
    }

    if (session.status !== 'completed') {
      throw new ValidationError('Receipt is only available for completed sessions');
    }

    // Format calculation details
    const calculation = {
      durationMinutes: session.duration_minutes,
      chargeableDuration: session.duration_minutes,
      hours: Math.ceil(session.duration_minutes / 60),
      hourlyRate: parseFloat(session.vehicleType.hourly_rate),
      calculatedAmount: parseFloat(session.calculated_amount),
    };

    const formatted = priceCalculationService.formatCalculationDetails(calculation);

    return {
      receiptNumber: `EXIT-${session.id}-${Date.now()}`,
      sessionId: session.id,
      vehiclePlateNumber: session.vehicle_plate_number,
      vehicleType: session.vehicleType.name,
      zone: session.zone.name,
      entryStation: session.entryStation.name,
      exitStation: session.exitStation.name,
      entryTime: session.entry_time,
      exitTime: session.exit_time,
      entryOperator: session.entryOperator.username,
      exitOperator: session.exitOperator.username,
      duration: formatted.duration,
      charging: formatted.charging,
      paymentStatus: session.payment_status,
      notes: formatted.notes,
      entryImagePath: session.entry_image_path,
      exitImagePath: session.exit_image_path,
    };
  } catch (error) {
    logger.error('Failed to get exit receipt:', error);
    throw error;
  }
};

module.exports = exports;
