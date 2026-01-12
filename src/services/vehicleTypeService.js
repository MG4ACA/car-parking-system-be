const { VehicleType } = require('../models');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');
const { Op } = require('sequelize');

/**
 * Get all vehicle types with pagination
 */
const getVehicleTypes = async (filters = {}) => {
  const { page = 1, limit = 10, is_active, search } = filters;
  const offset = (page - 1) * limit;
  const where = {};

  if (is_active !== undefined) {
    where.is_active = is_active;
  }

  if (search) {
    where.name = { [Op.like]: `%${search}%` };
  }

  const { count, rows } = await VehicleType.findAndCountAll({
    where,
    limit,
    offset,
    order: [['name', 'ASC']],
  });

  return {
    vehicleTypes: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get vehicle type by ID
 */
const getVehicleTypeById = async (id) => {
  const vehicleType = await VehicleType.findByPk(id);

  if (!vehicleType) {
    throw new AppError('Vehicle type not found', 404, ERROR_CODES.NOT_FOUND);
  }

  return vehicleType;
};

/**
 * Create vehicle type (admin only)
 */
const createVehicleType = async (data) => {
  // Check if name already exists
  const existing = await VehicleType.findOne({ where: { name: data.name } });
  if (existing) {
    throw new AppError(
      'Vehicle type with this name already exists',
      409,
      ERROR_CODES.DUPLICATE_ENTRY
    );
  }

  const vehicleType = await VehicleType.create({
    name: data.name,
    hourly_rate: data.hourly_rate,
    is_active: data.is_active !== undefined ? data.is_active : true,
  });

  return vehicleType;
};

/**
 * Update vehicle type (admin only)
 */
const updateVehicleType = async (id, data) => {
  const vehicleType = await VehicleType.findByPk(id);

  if (!vehicleType) {
    throw new AppError('Vehicle type not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Check if name already exists (if being updated)
  if (data.name && data.name !== vehicleType.name) {
    const existing = await VehicleType.findOne({ where: { name: data.name } });
    if (existing) {
      throw new AppError(
        'Vehicle type with this name already exists',
        409,
        ERROR_CODES.DUPLICATE_ENTRY
      );
    }
  }

  await vehicleType.update(data);
  return vehicleType;
};

/**
 * Delete vehicle type (admin only) - soft delete
 */
const deleteVehicleType = async (id) => {
  const vehicleType = await VehicleType.findByPk(id);

  if (!vehicleType) {
    throw new AppError('Vehicle type not found', 404, ERROR_CODES.NOT_FOUND);
  }

  // Soft delete - set is_active to false
  await vehicleType.update({ is_active: false });

  return { message: 'Vehicle type deleted successfully' };
};

/**
 * Permanently delete vehicle type (admin only)
 */
const permanentlyDeleteVehicleType = async (id) => {
  const vehicleType = await VehicleType.findByPk(id);

  if (!vehicleType) {
    throw new AppError('Vehicle type not found', 404, ERROR_CODES.NOT_FOUND);
  }

  await vehicleType.destroy();

  return { message: 'Vehicle type permanently deleted' };
};

module.exports = {
  getVehicleTypes,
  getVehicleTypeById,
  createVehicleType,
  updateVehicleType,
  deleteVehicleType,
  permanentlyDeleteVehicleType,
};
