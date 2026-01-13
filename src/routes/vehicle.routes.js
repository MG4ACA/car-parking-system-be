const express = require('express');
const router = express.Router();
const vehicleController = require('../controllers/vehicleController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const {
  validateSearchVehicles,
  validateParkingHistory,
  validatePlateNumberParam,
  validateSessionIdParam,
  validateCorrectSession,
  validateExportCSV,
} = require('../validators/vehicleValidator');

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
router.get('/search', authenticate, validateSearchVehicles, vehicleController.searchVehicles);

/**
 * GET /api/vehicles/statistics
 * Get vehicle statistics
 * Access: All authenticated users
 */
router.get('/statistics', authenticate, vehicleController.getVehicleStatistics);

/**
 * GET /api/vehicles/export/csv
 * Export vehicle data to CSV
 * Query params: search, vehicle_type_id, zone_id, status, payment_status, start_date, end_date
 * Access: Admin only
 */
router.get(
  '/export/csv',
  authenticate,
  requireRole(['admin']),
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
  authenticate,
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
  authenticate,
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
  authenticate,
  requireRole(['admin', 'operator']),
  validateSessionIdParam,
  validateCorrectSession,
  vehicleController.correctParkingSession
);

module.exports = router;
