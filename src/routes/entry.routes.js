const express = require('express');
const router = express.Router();
const entryController = require('../controllers/entryController');
const { authenticate, authorize } = require('../middleware/authMiddleware');
const {
  validateCreateEntry,
  validateSessionId,
  validatePlateSearch,
  validateUpdateNotes,
  validateCancelEntry,
  validateActiveSessionsQuery,
  validateRecentEntriesQuery,
} = require('../validators/entryValidator');

/**
 * Entry Routes
 * Base path: /api/entries
 */

/**
 * @route   POST /api/entries
 * @desc    Create new parking entry
 * @access  Operator, Admin
 */
router.post(
  '/',
  authenticate,
  authorize('operator', 'admin'),
  validateCreateEntry,
  entryController.createEntry
);

/**
 * @route   GET /api/entries/active
 * @desc    Get active parking sessions with filters
 * @access  Operator, Admin
 */
router.get(
  '/active',
  authenticate,
  authorize('operator', 'admin', 'viewer'),
  validateActiveSessionsQuery,
  entryController.getActiveSessions
);

/**
 * @route   GET /api/entries/statistics
 * @desc    Get entry statistics (total active, today's entries, zone occupancy)
 * @access  Operator, Admin, Viewer
 */
router.get(
  '/statistics',
  authenticate,
  authorize('operator', 'admin', 'viewer'),
  entryController.getEntryStatistics
);

/**
 * @route   GET /api/entries/recent
 * @desc    Get recent entries (last 24 hours)
 * @access  Operator, Admin, Viewer
 */
router.get(
  '/recent',
  authenticate,
  authorize('operator', 'admin', 'viewer'),
  validateRecentEntriesQuery,
  entryController.getRecentEntries
);

/**
 * @route   GET /api/entries/search/:plateNumber
 * @desc    Search vehicle by plate number
 * @access  Operator, Admin
 */
router.get(
  '/search/:plateNumber',
  authenticate,
  authorize('operator', 'admin'),
  validatePlateSearch,
  entryController.searchByPlateNumber
);

/**
 * @route   GET /api/entries/:id
 * @desc    Get parking session by ID
 * @access  Operator, Admin, Viewer
 */
router.get(
  '/:id',
  authenticate,
  authorize('operator', 'admin', 'viewer'),
  validateSessionId,
  entryController.getSessionById
);

/**
 * @route   GET /api/entries/:id/receipt
 * @desc    Get entry receipt data
 * @access  Operator, Admin
 */
router.get(
  '/:id/receipt',
  authenticate,
  authorize('operator', 'admin'),
  validateSessionId,
  entryController.getEntryReceipt
);

/**
 * @route   PATCH /api/entries/:id/notes
 * @desc    Update parking session notes
 * @access  Operator, Admin
 */
router.patch(
  '/:id/notes',
  authenticate,
  authorize('operator', 'admin'),
  validateUpdateNotes,
  entryController.updateSessionNotes
);

/**
 * @route   POST /api/entries/:id/cancel
 * @desc    Cancel parking entry (admin only)
 * @access  Admin
 */
router.post(
  '/:id/cancel',
  authenticate,
  authorize('admin'),
  validateCancelEntry,
  entryController.cancelEntry
);

module.exports = router;
