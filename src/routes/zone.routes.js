const express = require('express');
const zoneController = require('../controllers/zoneController');
const { authenticate } = require('../middleware/auth');
const { requireAdmin } = require('../middleware/rbac');
const { validate, validateQuery, validateParams } = require('../middleware/validation');
const {
  createZoneSchema,
  updateZoneSchema,
  zoneIdSchema,
  zoneQuerySchema,
} = require('../validators/zoneValidator');

const router = express.Router();

/**
 * @route   GET /api/zones
 * @desc    Get all parking zones (paginated)
 * @access  Public - operators/viewers can view
 */
router.get('/', validateQuery(zoneQuerySchema), zoneController.getZones);

/**
 * @route   GET /api/zones/:id
 * @desc    Get parking zone by ID
 * @access  Public
 */
router.get('/:id', validateParams(zoneIdSchema), zoneController.getZoneById);

/**
 * @route   POST /api/zones
 * @desc    Create new parking zone
 * @access  Private (Admin only)
 */
router.post('/', authenticate, requireAdmin, validate(createZoneSchema), zoneController.createZone);

/**
 * @route   PUT /api/zones/:id
 * @desc    Update parking zone
 * @access  Private (Admin only)
 */
router.put(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(zoneIdSchema),
  validate(updateZoneSchema),
  zoneController.updateZone
);

/**
 * @route   DELETE /api/zones/:id
 * @desc    Delete parking zone (soft delete)
 * @access  Private (Admin only)
 */
router.delete(
  '/:id',
  authenticate,
  requireAdmin,
  validateParams(zoneIdSchema),
  zoneController.deleteZone
);

/**
 * @route   DELETE /api/zones/:id/permanent
 * @desc    Permanently delete parking zone
 * @access  Private (Admin only)
 */
router.delete(
  '/:id/permanent',
  authenticate,
  requireAdmin,
  validateParams(zoneIdSchema),
  zoneController.permanentlyDeleteZone
);

module.exports = router;
