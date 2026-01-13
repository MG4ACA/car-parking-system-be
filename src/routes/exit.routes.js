const express = require('express');
const router = express.Router();
const exitController = require('../controllers/exitController');
const { authenticate } = require('../middleware/auth');
const { requireRole } = require('../middleware/rbac');
const {
  validatePlateSearch,
  validateSessionId,
  validateProcessExit,
  validateUpdatePayment,
  validateCompletedSessionsQuery,
} = require('../validators/exitValidator');

/**
 * Exit Routes
 * Base path: /api/exits
 *
 * All routes require authentication
 * Access control:
 * - Operator, Admin: Can process exits, search vehicles, update payment
 * - Viewer: Can view completed sessions, statistics, receipts
 */

// Search for active vehicle by plate number
// GET /api/exits/search/:plateNumber
router.get(
  '/search/:plateNumber',
  authenticate,
  requireRole(['operator', 'admin']),
  validatePlateSearch,
  exitController.searchVehicle
);

// Get completed sessions with filters
// GET /api/exits/completed
router.get(
  '/completed',
  authenticate,
  requireRole(['viewer', 'operator', 'admin']),
  validateCompletedSessionsQuery,
  exitController.getCompletedSessions
);

// Get exit statistics
// GET /api/exits/statistics
router.get(
  '/statistics',
  authenticate,
  requireRole(['viewer', 'operator', 'admin']),
  exitController.getExitStatistics
);

// Preview exit calculation (without processing)
// GET /api/exits/:sessionId/preview
router.get(
  '/:sessionId/preview',
  authenticate,
  requireRole(['operator', 'admin']),
  validateSessionId,
  exitController.previewExitCalculation
);

// Get exit receipt
// GET /api/exits/:sessionId/receipt
router.get(
  '/:sessionId/receipt',
  authenticate,
  requireRole(['viewer', 'operator', 'admin']),
  validateSessionId,
  exitController.getExitReceipt
);

// Process vehicle exit
// POST /api/exits
router.post(
  '/',
  authenticate,
  requireRole(['operator', 'admin']),
  validateProcessExit,
  exitController.processExit
);

// Update payment status
// PATCH /api/exits/:sessionId/payment
router.patch(
  '/:sessionId/payment',
  authenticate,
  requireRole(['operator', 'admin']),
  validateUpdatePayment,
  exitController.updatePaymentStatus
);

module.exports = router;
