const express = require('express');
const vehicleTypeController = require('../controllers/vehicleTypeController');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/rbac');
const { validate, validateQuery, validateParams } = require('../middleware/validation');
const {
  createVehicleTypeSchema,
  updateVehicleTypeSchema,
  vehicleTypeIdSchema,
} = require('../validators/vehicleTypeValidator');

const router = express.Router();

/**
 * @route   GET /api/vehicle-types
 * @desc    Get all vehicle types (paginated)
 * @access  Public - operators/viewers can view
 */
router.get('/', validateQuery(null), vehicleTypeController.getVehicleTypes);

/**
 * @route   GET /api/vehicle-types/:id
 * @desc    Get vehicle type by ID
 * @access  Public
 */
router.get('/:id', validateParams(vehicleTypeIdSchema), vehicleTypeController.getVehicleTypeById);

/**
 * @route   POST /api/vehicle-types
 * @desc    Create new vehicle type
 * @access  Private (Admin only)
 */
router.post(
  '/',
  authenticate,
  requireAdmin,
  validate(createVehicleTypeSchema),
  vehicleTypeController.createVehicleType
);

/**
 * @route   PUT /api/vehicle-types/:id
 * @desc    Update vehicle type
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(vehicleTypeIdSchema),
  validate(updateVehicleTypeSchema),
  vehicleTypeController.updateVehicleType
);

/**
 * @route   DELETE /api/vehicle-types/:id
 * @desc    Delete vehicle type (soft delete)
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(vehicleTypeIdSchema),
  vehicleTypeController.deleteVehicleType
);

/**
 * @route   DELETE /api/vehicle-types/:id/permanent
 * @desc    Permanently delete vehicle type
 * @access  Private (Admin only)
 */
router.delete(
  '/:id/permanent',
  authenticate,
  requireAdmin,
  validateParams(vehicleTypeIdSchema),
  vehicleTypeController.permanentlyDeleteVehicleType
);

module.exports = router;
