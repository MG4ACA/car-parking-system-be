const { VehicleType, RateHistory } = require('../models');
const { AppError, ERROR_CODES } = require('../utils/errorTypes');

/**
 * Get rate for vehicle type
 */
const getRate = async (vehicleTypeId) => {
  const vehicleType = await VehicleType.findByPk(vehicleTypeId);

  if (!vehicleType) {
    throw new AppError('Vehicle type not found', 404, ERROR_CODES.NOT_FOUND);
  }

  return {
    vehicle_type_id: vehicleType.id,
    name: vehicleType.name,
    hourly_rate: vehicleType.hourly_rate,
  };
};

/**
 * Update rate for vehicle type (admin only)
 * Creates RateHistory entry automatically
 */
const updateRate = async (vehicleTypeId, newRate, adminId) => {
  const vehicleType = await VehicleType.findByPk(vehicleTypeId);

  if (!vehicleType) {
    throw new AppError('Vehicle type not found', 404, ERROR_CODES.NOT_FOUND);
  }

  const oldRate = vehicleType.hourly_rate;

  // Only create history if rate actually changed
  if (oldRate !== newRate) {
    // Create rate history entry
    await RateHistory.create({
      vehicle_type_id: vehicleTypeId,
      old_rate: oldRate,
      new_rate: newRate,
      changed_by: adminId,
      changed_at: new Date(),
    });

    // Update vehicle type rate
    await vehicleType.update({ hourly_rate: newRate });
  }

  return {
    vehicle_type_id: vehicleType.id,
    name: vehicleType.name,
    old_rate: oldRate,
    new_rate: newRate,
    changed: oldRate !== newRate,
  };
};

/**
 * Get rate history with pagination
 */
const getRateHistory = async (filters = {}) => {
  const { page = 1, limit = 10, vehicle_type_id, start_date, end_date } = filters;
  const offset = (page - 1) * limit;
  const where = {};

  if (vehicle_type_id) {
    where.vehicle_type_id = vehicle_type_id;
  }

  if (start_date || end_date) {
    where.changed_at = {};
    if (start_date) {
      where.changed_at[require('sequelize').Op.gte] = new Date(start_date);
    }
    if (end_date) {
      where.changed_at[require('sequelize').Op.lte] = new Date(end_date);
    }
  }

  const { count, rows } = await RateHistory.findAndCountAll({
    where,
    limit,
    offset,
    order: [['changed_at', 'DESC']],
    include: [
      {
        model: VehicleType,
        as: 'vehicleType',
        attributes: ['id', 'name'],
      },
      {
        model: require('../models').User,
        as: 'changedByUser',
        attributes: ['id', 'username', 'email'],
      },
    ],
  });

  return {
    rateHistory: rows,
    pagination: {
      total: count,
      page: parseInt(page),
      limit: parseInt(limit),
      totalPages: Math.ceil(count / limit),
    },
  };
};

/**
 * Get all current rates
 */
const getAllRates = async () => {
  const vehicleTypes = await VehicleType.findAll({
    where: { is_active: true },
    attributes: ['id', 'name', 'hourly_rate'],
    order: [['name', 'ASC']],
  });

  return vehicleTypes;
};

module.exports = {
  getRate,
  updateRate,
  getRateHistory,
  getAllRates,
};
