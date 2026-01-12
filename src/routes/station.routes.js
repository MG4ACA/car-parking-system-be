const express = require('express');
const stationController = require('../controllers/stationController');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/rbac');
const { validate, validateQuery, validateParams } = require('../middleware/validation');
const {
  createStationSchema,
  updateStationSchema,
  stationIdSchema,
  stationQuerySchema,
} = require('../validators/stationValidator');

const router = express.Router();

/**
 * @route   GET /api/stations
 * @desc    Get all parking stations (paginated)
 * @access  Public - operators/viewers can view
 */
router.get('/', validateQuery(stationQuerySchema), stationController.getStations);

/**
 * @route   GET /api/stations/:id
 * @desc    Get parking station by ID
 * @access  Public
 */
router.get('/:id', validateParams(stationIdSchema), stationController.getStationById);

/**
 * @route   POST /api/stations
 * @desc    Create new parking station
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createStationSchema),
  stationController.createStation
);

/**
 * @route   PUT /api/stations/:id
 * @desc    Update parking station
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(stationIdSchema),
  validate(updateStationSchema),
  stationController.updateStation
);

/**
 * @route   DELETE /api/stations/:id
 * @desc    Delete parking station (soft delete)
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(stationIdSchema),
  stationController.deleteStation
);

/**
 * @route   DELETE /api/stations/:id/permanent
 * @desc    Permanently delete parking station
 * @access  Private (Admin only)
 */
router.delete(
  '/:id/permanent',
  authenticate,
  requireAdmin,
  validateParams(stationIdSchema),
  stationController.permanentlyDeleteStation
);

module.exports = router;
