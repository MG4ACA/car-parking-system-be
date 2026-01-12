const zoneService = require('../services/zoneService');
const { successResponse } = require('../utils/responseHelper');

/**
 * Get all parking zones
 */
const getZones = async (req, res, next) => {
  try {
    const result = await zoneService.getZones(req.query);
    return successResponse(res, result, 'Parking zones retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get parking zone by ID
 */
const getZoneById = async (req, res, next) => {
  try {
    const zone = await zoneService.getZoneById(parseInt(req.params.id));
    return successResponse(res, zone, 'Parking zone retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Create parking zone (admin only)
 */
const createZone = async (req, res, next) => {
  try {
    const zone = await zoneService.createZone(req.body);
    return successResponse(res, zone, 'Parking zone created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update parking zone (admin only)
 */
const updateZone = async (req, res, next) => {
  try {
    const zone = await zoneService.updateZone(parseInt(req.params.id), req.body);
    return successResponse(res, zone, 'Parking zone updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Delete parking zone (soft delete)
 */
const deleteZone = async (req, res, next) => {
  try {
    const result = await zoneService.deleteZone(parseInt(req.params.id));
    return successResponse(res, result, 'Parking zone deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Permanently delete parking zone
 */
const permanentlyDeleteZone = async (req, res, next) => {
  try {
    const result = await zoneService.permanentlyDeleteZone(parseInt(req.params.id));
    return successResponse(res, result, 'Parking zone permanently deleted');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getZones,
  getZoneById,
  createZone,
  updateZone,
  deleteZone,
  permanentlyDeleteZone,
};
