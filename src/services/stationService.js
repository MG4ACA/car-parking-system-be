const { ParkingStation, ParkingZone, ParkingSession } = require('../models');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');
const { Op } = require('sequelize');

/**
 * Get all parking stations with pagination
 */
const getStations = async (filters = {}) => {
  const { page = 1, limit = 10, zone_id, type, is_active, search } = filters;
  const offset = (page - 1) * limit;
  const where = {};

  if (zone_id) {
    where.zone_id = zone_id;
  }

  if (type) {
    where.type = type;
  }

  if (is_active !== undefined) {
    where.is_active = is_active;
  }

  if (search) {
    where.name = { [Op.like]: `%${search}%` };
  }

  const { count, rows } = await ParkingStation.findAndCountAll({
    where,
    limit,
    offset,
    order: [['name', 'ASC']],
    include: [
      {
        model: ParkingZone,
        as: 'zone',
        attributes: ['id', 'name', 'capacity', 'current_occupancy'],
      },
    ],
  });

  return {
    stations: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get station by ID
 */
const getStationById = async (id) => {
  const station = await ParkingStation.findByPk(id, {
    include: [
      {
        model: ParkingZone,
        as: 'zone',
        attributes: ['id', 'name', 'capacity', 'current_occupancy'],
      },
    ],
  });

  if (!station) {
    throw new AppError('Parking station not found', 404, ERROR_CODES.NOT_FOUND);
  }

  return station;
};

/**
 * Create parking station (admin only)
 */
const createStation = async (data) => {
  // Validate zone exists and is active
  const zone = await ParkingZone.findByPk(data.zone_id);

  if (!zone) {
    throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
  }

  if (!zone.is_active) {
    throw new AppError('Cannot assign inactive zone to station', 400, ERROR_CODES.VALIDATION_ERROR);
  }

  // Check if name already exists
  const existing = await ParkingStation.findOne({ where: { name: data.name } });
  if (existing) {
    throw new AppError('Station with this name already exists', 409, ERROR_CODES.DUPLICATE_ENTRY);
  }

  const station = await ParkingStation.create({
    name: data.name,
    type: data.type,
    zone_id: data.zone_id,
    is_active: data.is_active !== undefined ? data.is_active : true,
  });

  return station;
};

/**
 * Update parking station (admin only)
 */
const updateStation = async (id, data) => {
  const station = await ParkingStation.findByPk(id);

  if (!station) {
    throw new AppError('Parking station not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Validate zone if being updated
  if (data.zone_id && data.zone_id !== station.zone_id) {
    const zone = await ParkingZone.findByPk(data.zone_id);

    if (!zone) {
      throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
    }

    if (!zone.is_active) {
      throw new AppError(
        'Cannot assign inactive zone to station',
        400,
        ERROR_CODES.VALIDATION_ERROR
      );
    }
  }

  // Check if name already exists (if being updated)
  if (data.name && data.name !== station.name) {
    const existing = await ParkingStation.findOne({ where: { name: data.name } });
    if (existing) {
      throw new AppError('Station with this name already exists', 409, ERROR_CODES.DUPLICATE_ENTRY);
    }
  }

  await station.update(data);
  return station;
};

/**
 * Delete parking station (soft delete) - set is_active to false
 */
const deleteStation = async (id) => {
  const station = await ParkingStation.findByPk(id);

  if (!station) {
    throw new AppError('Parking station not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Check if station's zone has active sessions
  const activeSessions = await ParkingSession.count({
    where: {
      zone_id: station.zone_id,
      status: 'active',
    },
  });

  if (activeSessions > 0) {
    throw new AppError(
      `Cannot delete station. Zone has ${activeSessions} active parking session(s)`,
      400,
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  // Soft delete
  await station.update({ is_active: false });

  return { message: 'Parking station deleted successfully' };
};

/**
 * Permanently delete parking station (hard delete) - only if no active sessions
 */
const permanentlyDeleteStation = async (id) => {
  const station = await ParkingStation.findByPk(id);

  if (!station) {
    throw new AppError('Parking station not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Check if station's zone has active sessions
  const activeSessions = await ParkingSession.count({
    where: {
      zone_id: station.zone_id,
      status: 'active',
    },
  });

  if (activeSessions > 0) {
    throw new AppError(
      `Cannot permanently delete station. Zone has ${activeSessions} active parking session(s)`,
      400,
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  await station.destroy();

  return { message: 'Parking station permanently deleted' };
};

module.exports = {
  getStations,
  getStationById,
  createStation,
  updateStation,
  deleteStation,
  permanentlyDeleteStation,
};
