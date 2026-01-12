const express = require('express');
const rateController = require('../controllers/rateController');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/rbac');
const { validate, validateQuery, validateParams } = require('../middleware/validation');
const {
  updateRateSchema,
  vehicleTypeIdSchema,
  rateHistoryQuerySchema,
} = require('../validators/rateValidator');

const router = express.Router();

/**
 * @route   GET /api/rates
 * @desc    Get all current vehicle type rates
 * @access  Public
 */
router.get('/', rateController.getAllRates);

/**
 * @route   GET /api/rates/history
 * @desc    Get rate history with pagination
 * @access  Public
 */
router.get('/history', validateQuery(rateHistoryQuerySchema), rateController.getRateHistory);

/**
 * @route   GET /api/rates/:vehicleTypeId
 * @desc    Get current rate for vehicle type
 * @access  Public
 */
router.get('/:vehicleTypeId', validateParams(vehicleTypeIdSchema), rateController.getRate);

/**
 * @route   PUT /api/rates/:vehicleTypeId
 * @desc    Update rate for vehicle type
 * @access  Private (Admin only)
 */
router.put(
  '/:vehicleTypeId',
  authenticate,
  requireAdmin,
  validateParams(vehicleTypeIdSchema),
  validate(updateRateSchema),
  rateController.updateRate
);

module.exports = router;
