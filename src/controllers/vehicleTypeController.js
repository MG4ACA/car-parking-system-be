const vehicleTypeService = require('../services/vehicleTypeService');
const { successResponse } = require('../utils/responseHelper');

/**
 * Get all vehicle types
 */
const getVehicleTypes = async (req, res, next) => {
  try {
    const result = await vehicleTypeService.getVehicleTypes(req.query);
    return successResponse(res, result, 'Vehicle types retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get vehicle type by ID
 */
const getVehicleTypeById = async (req, res, next) => {
  try {
    const vehicleType = await vehicleTypeService.getVehicleTypeById(parseInt(req.params.id));
    return successResponse(res, vehicleType, 'Vehicle type retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Create vehicle type (admin only)
 */
const createVehicleType = async (req, res, next) => {
  try {
    const vehicleType = await vehicleTypeService.createVehicleType(req.body);
    return successResponse(res, vehicleType, 'Vehicle type created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update vehicle type (admin only)
 */
const updateVehicleType = async (req, res, next) => {
  try {
    const vehicleType = await vehicleTypeService.updateVehicleType(
      parseInt(req.params.id),
      req.body
    );
    return successResponse(res, vehicleType, 'Vehicle type updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Delete vehicle type (soft delete)
 */
const deleteVehicleType = async (req, res, next) => {
  try {
    const result = await vehicleTypeService.deleteVehicleType(parseInt(req.params.id));
    return successResponse(res, result, 'Vehicle type deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Permanently delete vehicle type
 */
const permanentlyDeleteVehicleType = async (req, res, next) => {
  try {
    const result = await vehicleTypeService.permanentlyDeleteVehicleType(parseInt(req.params.id));
    return successResponse(res, result, 'Vehicle type permanently deleted');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getVehicleTypes,
  getVehicleTypeById,
  createVehicleType,
  updateVehicleType,
  deleteVehicleType,
  permanentlyDeleteVehicleType,
};
