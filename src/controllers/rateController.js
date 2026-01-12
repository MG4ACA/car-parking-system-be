const rateService = require('../services/rateService');
const { successResponse } = require('../utils/responseHelper');

/**
 * Get current rate for vehicle type
 */
const getRate = async (req, res, next) => {
  try {
    const rate = await rateService.getRate(parseInt(req.params.vehicleTypeId));
    return successResponse(res, rate, 'Vehicle type rate retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Update rate for vehicle type (admin only)
 */
const updateRate = async (req, res, next) => {
  try {
    const result = await rateService.updateRate(
      parseInt(req.params.vehicleTypeId),
      req.body.hourly_rate,
      req.user.id
    );
    return successResponse(res, result, 'Vehicle type rate updated successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get all current rates
 */
const getAllRates = async (req, res, next) => {
  try {
    const rates = await rateService.getAllRates();
    return successResponse(res, rates, 'All rates retrieved successfully');
  } catch (error) {
    next(error);
  }
};

/**
 * Get rate history with pagination
 */
const getRateHistory = async (req, res, next) => {
  try {
    const result = await rateService.getRateHistory(req.query);
    return successResponse(res, result, 'Rate history retrieved successfully');
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getRate,
  updateRate,
  getAllRates,
  getRateHistory,
};
