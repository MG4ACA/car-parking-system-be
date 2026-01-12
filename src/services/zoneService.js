const { ParkingZone, ParkingSession } = require('../models');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');
const { Op } = require('sequelize');

/**
 * Get all parking zones with pagination
 */
const getZones = async (filters = {}) => {
  const { page = 1, limit = 10, is_active, search } = filters;
  const offset = (page - 1) * limit;
  const where = {};

  if (is_active !== undefined) {
    where.is_active = is_active;
  }

  if (search) {
    where.name = { [Op.like]: `%${search}%` };
  }

  const { count, rows } = await ParkingZone.findAndCountAll({
    where,
    limit,
    offset,
    order: [['name', 'ASC']],
  });

  return {
    zones: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get zone by ID
 */
const getZoneById = async (id) => {
  const zone = await ParkingZone.findByPk(id);

  if (!zone) {
    throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
  }

  return zone;
};

/**
 * Create parking zone (admin only)
 */
const createZone = async (data) => {
  // Check if name already exists
  const existing = await ParkingZone.findOne({ where: { name: data.name } });
  if (existing) {
    throw new AppError('Zone with this name already exists', 409, ERROR_CODES.DUPLICATE_ENTRY);
  }

  const zone = await ParkingZone.create({
    name: data.name,
    capacity: data.capacity,
    current_occupancy: data.current_occupancy || 0,
    is_active: data.is_active !== undefined ? data.is_active : true,
  });

  return zone;
};

/**
 * Update parking zone (admin only)
 */
const updateZone = async (id, data) => {
  const zone = await ParkingZone.findByPk(id);

  if (!zone) {
    throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Validate capacity update: new capacity must be >= current occupancy
  if (data.capacity && data.capacity < zone.current_occupancy) {
    throw new AppError(
      `Cannot reduce capacity below current occupancy (${zone.current_occupancy})`,
      400,
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  // Check if name already exists (if being updated)
  if (data.name && data.name !== zone.name) {
    const existing = await ParkingZone.findOne({ where: { name: data.name } });
    if (existing) {
      throw new AppError('Zone with this name already exists', 409, ERROR_CODES.DUPLICATE_ENTRY);
    }
  }

  await zone.update(data);
  return zone;
};

/**
 * Delete parking zone (soft delete) - set is_active to false
 */
const deleteZone = async (id) => {
  const zone = await ParkingZone.findByPk(id);

  if (!zone) {
    throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Soft delete
  await zone.update({ is_active: false });

  return { message: 'Parking zone deleted successfully' };
};

/**
 * Permanently delete parking zone (hard delete) - only if no active sessions
 */
const permanentlyDeleteZone = async (id) => {
  const zone = await ParkingZone.findByPk(id);

  if (!zone) {
    throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Check if zone has active parking sessions
  const activeSessions = await ParkingSession.count({
    where: {
      zone_id: id,
      status: 'active',
    },
  });

  if (activeSessions > 0) {
    throw new AppError(
      `Cannot delete zone with ${activeSessions} active parking session(s)`,
      400,
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  await zone.destroy();

  return { message: 'Parking zone permanently deleted' };
};

/**
 * Update zone occupancy
 */
const updateZoneOccupancy = async (zoneId, change) => {
  const zone = await ParkingZone.findByPk(zoneId);

  if (!zone) {
    throw new AppError('Parking zone not found', 404, ERROR_CODES.NOT_FOUND);
  }

  const newOccupancy = zone.current_occupancy + change;

  // Validate occupancy doesn't exceed capacity
  if (newOccupancy > zone.capacity) {
    throw new AppError(
      `Zone capacity exceeded. Available: ${zone.capacity - zone.current_occupancy}`,
      400,
      ERROR_CODES.VALIDATION_ERROR
    );
  }

  // Validate occupancy doesn't go negative
  if (newOccupancy < 0) {
    throw new AppError('Invalid occupancy update', 400, ERROR_CODES.VALIDATION_ERROR);
  }

  await zone.update({ current_occupancy: newOccupancy });
  return zone;
};

module.exports = {
  getZones,
  getZoneById,
  createZone,
  updateZone,
  deleteZone,
  permanentlyDeleteZone,
  updateZoneOccupancy,
};
