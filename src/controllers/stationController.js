const stationService = require('../services/stationService');
const { successResponse } = require('../utils/responseHelper');

/**
 * Get all parking stations
 */
const getStations = async (req, res, next) => {
  try {
    const result = await stationService.getStations(req.query);
    return successResponse(res, result, 'Parking stations retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get parking station by ID
 */
const getStationById = async (req, res, next) => {
  try {
    const station = await stationService.getStationById(parseInt(req.params.id));
    return successResponse(res, station, 'Parking station retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Create parking station (admin only)
 */
const createStation = async (req, res, next) => {
  try {
    const station = await stationService.createStation(req.body);
    return successResponse(res, station, 'Parking station created successfully', 201);
  } catch (error) {
    next(error);
  }
};

/**
 * Update parking station (admin only)
 */
const updateStation = async (req, res, next) => {
  try {
    const station = await stationService.updateStation(parseInt(req.params.id), req.body);
    return successResponse(res, station, 'Parking station updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Delete parking station (soft delete)
 */
const deleteStation = async (req, res, next) => {
  try {
    const result = await stationService.deleteStation(parseInt(req.params.id));
    return successResponse(res, result, 'Parking station deleted successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Permanently delete parking station
 */
const permanentlyDeleteStation = async (req, res, next) => {
  try {
    const result = await stationService.permanentlyDeleteStation(parseInt(req.params.id));
    return successResponse(res, result, 'Parking station permanently deleted');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getStations,
  getStationById,
  createStation,
  updateStation,
  deleteStation,
  permanentlyDeleteStation,
};
