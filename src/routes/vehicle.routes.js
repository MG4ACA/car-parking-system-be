const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const { authenticateToken, authorizeRoles } = require('../middleware/auth');
const {
  validateSearchVehicles,
  validateParkingHistory,
  validatePlateNumberParam,
  validateSessionIdParam,
  validateCorrectSession,
  validateExportCSV,
} = require('../validators/vehicleValidator');
const { ROLES } = require('../utils/constants');

/**
 * Vehicle Routes - API endpoints for vehicle management operations
 * Base path: /api/vehicles
 */

/**
 * GET /api/vehicles/search
 * Search vehicles with advanced filters
 * Query params: search, vehicle_type_id, zone_id, status, payment_status, start_date, end_date, sort_by, sort_order, limit, offset
 * Access: All authenticated users
 */
router.get('/search', authenticateToken, validateSearchVehicles, vehicleController.searchVehicles);

/**
 * GET /api/vehicles/statistics
 * Get vehicle statistics
 * Access: All authenticated users
 */
router.get('/statistics', authenticateToken, vehicleController.getVehicleStatistics);

/**
 * GET /api/vehicles/export/csv
 * Export vehicle data to CSV
 * Query params: search, vehicle_type_id, zone_id, status, payment_status, start_date, end_date
 * Access: Admin and Manager only
 */
router.get(
  '/export/csv',
  authenticateToken,
  authorizeRoles([ROLES.ADMIN, ROLES.MANAGER]),
  validateExportCSV,
  vehicleController.exportToCSV
);

/**
 * GET /api/vehicles/history/:plateNumber
 * Get parking history for a specific vehicle
 * Query params: limit, offset
 * Access: All authenticated users
 */
router.get(
  '/history/:plateNumber',
  authenticateToken,
  validatePlateNumberParam,
  validateParkingHistory,
  vehicleController.getParkingHistory
);

/**
 * GET /api/vehicles/:sessionId
 * Get vehicle details by session ID
 * Access: All authenticated users
 */
router.get(
  '/:sessionId',
  authenticateToken,
  validateSessionIdParam,
  vehicleController.getVehicleDetails
);

/**
 * PATCH /api/vehicles/:sessionId/correct
 * Manual correction for parking session
 * Body: vehicle_plate_number, vehicle_type_id, zone_id, entry_time, exit_time, calculated_amount, payment_status, notes, correction_reason
 * Access: Admin and Operator only
 */
router.patch(
  '/:sessionId/correct',
  authenticateToken,
  authorizeRoles([ROLES.ADMIN, ROLES.OPERATOR]),
  validateSessionIdParam,
  validateCorrectSession,
  vehicleController.correctParkingSession
);

module.exports = router;
