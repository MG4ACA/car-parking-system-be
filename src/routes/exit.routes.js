const express = require('express');
const router = express.Router();
const exitController = require('../controllers/exitController');
const { authenticate } = require('../middleware/auth');
const { authorize } = require('../middleware/rbac');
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
  authorize('operator', 'admin'),
  validatePlateSearch,
  exitController.searchVehicle
);

// Get completed sessions with filters
// GET /api/exits/completed
router.get(
  '/completed',
  authenticate,
  authorize('viewer', 'operator', 'admin'),
  validateCompletedSessionsQuery,
  exitController.getCompletedSessions
);

// Get exit statistics
// GET /api/exits/statistics
router.get(
  '/statistics',
  authenticate,
  authorize('viewer', 'operator', 'admin'),
  exitController.getExitStatistics
);

// Preview exit calculation (without processing)
// GET /api/exits/:sessionId/preview
router.get(
  '/:sessionId/preview',
  authenticate,
  authorize('operator', 'admin'),
  validateSessionId,
  exitController.previewExitCalculation
);

// Get exit receipt
// GET /api/exits/:sessionId/receipt
router.get(
  '/:sessionId/receipt',
  authenticate,
  authorize('viewer', 'operator', 'admin'),
  validateSessionId,
  exitController.getExitReceipt
);

// Process vehicle exit
// POST /api/exits
router.post(
  '/',
  authenticate,
  authorize('operator', 'admin'),
  validateProcessExit,
  exitController.processExit
);

// Update payment status
// PATCH /api/exits/:sessionId/payment
router.patch(
  '/:sessionId/payment',
  authenticate,
  authorize('operator', 'admin'),
  validateUpdatePayment,
  exitController.updatePaymentStatus
);

module.exports = router;
