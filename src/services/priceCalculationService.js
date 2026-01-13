const { SystemSetting, VehicleType } = require('../models');
const logger = require('../config/logger');
const { ValidationError } = require('../utils/errorTypes');

/**
 * Price Calculation Service
 * Handles parking fee calculation with grace period, minimum charge, and rounding logic
 */

/**
 * Get system setting value by key
 * @param {String} key - Setting key
 * @param {Any} defaultValue - Default value if setting not found
 * @returns {Promise<Any>} - Setting value
 */
const getSystemSetting = async (key, defaultValue) => {
  try {
    const setting = await SystemSetting.findOne({ where: { key } });
    if (!setting) {
      logger.warn(`System setting "${key}" not found, using default: ${defaultValue}`);
      return defaultValue;
    }
    return setting.value;
  } catch (error) {
    logger.error(`Failed to fetch system setting "${key}":`, error);
    return defaultValue;
  }
};

/**
 * Calculate parking duration in minutes
 * @param {Date} entryTime - Entry timestamp
 * @param {Date} exitTime - Exit timestamp
 * @returns {Number} - Duration in minutes
 */
const calculateDuration = (entryTime, exitTime) => {
  const entry = new Date(entryTime);
  const exit = new Date(exitTime);

  if (exit < entry) {
    throw new ValidationError('Exit time cannot be before entry time');
  }

  const durationMs = exit - entry;
  const durationMinutes = Math.floor(durationMs / (1000 * 60));

  return durationMinutes;
};

/**
 * Apply grace period logic
 * If duration is within grace period, return 0 charge
 * @param {Number} durationMinutes - Duration in minutes
 * @param {Number} gracePeriodMinutes - Grace period in minutes
 * @returns {Number} - Adjusted duration (0 if within grace period)
 */
const applyGracePeriod = (durationMinutes, gracePeriodMinutes) => {
  if (durationMinutes <= gracePeriodMinutes) {
    logger.info('Duration within grace period', {
      duration: durationMinutes,
      gracePeriod: gracePeriodMinutes,
    });
    return 0;
  }
  return durationMinutes;
};

/**
 * Convert minutes to hours and round to nearest hour
 * @param {Number} minutes - Duration in minutes
 * @returns {Number} - Duration in hours (rounded up)
 */
const roundToNearestHour = (minutes) => {
  if (minutes === 0) return 0;

  // Round up to nearest hour (any partial hour counts as full hour)
  const hours = Math.ceil(minutes / 60);
  return hours;
};

/**
 * Apply minimum charge logic
 * @param {Number} hours - Calculated hours
 * @param {Number} minimumHours - Minimum billable hours
 * @returns {Number} - Adjusted hours
 */
const applyMinimumCharge = (hours, minimumHours) => {
  if (hours === 0) return 0;

  if (hours < minimumHours) {
    logger.info('Applying minimum charge', {
      calculatedHours: hours,
      minimumHours: minimumHours,
    });
    return minimumHours;
  }
  return hours;
};

/**
 * Calculate parking fee
 * @param {Object} params - Calculation parameters
 * @param {Date} params.entryTime - Entry timestamp
 * @param {Date} params.exitTime - Exit timestamp
 * @param {Number} params.vehicleTypeId - Vehicle type ID
 * @param {Number} params.hourlyRate - Hourly rate (optional, will fetch from DB if not provided)
 * @returns {Promise<Object>} - Calculation result
 */
exports.calculateParkingFee = async (params) => {
  try {
    const { entryTime, exitTime, vehicleTypeId, hourlyRate } = params;

    logger.info('Calculating parking fee:', {
      vehicleTypeId,
      entryTime,
      exitTime,
    });

    // Get hourly rate
    let rate = hourlyRate;
    if (!rate) {
      const vehicleType = await VehicleType.findByPk(vehicleTypeId);
      if (!vehicleType) {
        throw new ValidationError('Vehicle type not found');
      }
      rate = parseFloat(vehicleType.hourly_rate);
    }

    // Get system settings
    const gracePeriodMinutes = parseInt(await getSystemSetting('grace_period_minutes', 15));
    const minimumHours = parseFloat(await getSystemSetting('minimum_charge_hours', 1));

    // Calculate duration
    const durationMinutes = calculateDuration(entryTime, exitTime);

    // Apply grace period
    const chargeableDuration = applyGracePeriod(durationMinutes, gracePeriodMinutes);

    // If within grace period, return zero charge
    if (chargeableDuration === 0) {
      return {
        durationMinutes,
        chargeableDuration: 0,
        hours: 0,
        hourlyRate: rate,
        calculatedAmount: 0,
        gracePeriodApplied: true,
        minimumChargeApplied: false,
      };
    }

    // Round to nearest hour
    let hours = roundToNearestHour(chargeableDuration);

    // Apply minimum charge
    const originalHours = hours;
    hours = applyMinimumCharge(hours, minimumHours);
    const minimumChargeApplied = originalHours < minimumHours && originalHours > 0;

    // Calculate amount
    const calculatedAmount = parseFloat((hours * rate).toFixed(2));

    const result = {
      durationMinutes,
      chargeableDuration,
      hours,
      hourlyRate: rate,
      calculatedAmount,
      gracePeriodApplied: false,
      minimumChargeApplied,
      gracePeriodMinutes,
      minimumHours,
    };

    logger.info('Parking fee calculated:', result);

    return result;
  } catch (error) {
    logger.error('Failed to calculate parking fee:', error);
    throw error;
  }
};

/**
 * Format calculation details for receipt
 * @param {Object} calculation - Calculation result from calculateParkingFee
 * @returns {Object} - Formatted details
 */
exports.formatCalculationDetails = (calculation) => {
  const details = {
    duration: {
      minutes: calculation.durationMinutes,
      hours: (calculation.durationMinutes / 60).toFixed(2),
      displayText: formatDuration(calculation.durationMinutes),
    },
    charging: {
      hourlyRate: calculation.hourlyRate,
      billedHours: calculation.hours,
      amount: calculation.calculatedAmount,
    },
    notes: [],
  };

  if (calculation.gracePeriodApplied) {
    details.notes.push(
      `Grace period applied (${calculation.gracePeriodMinutes} minutes) - No charge`
    );
  }

  if (calculation.minimumChargeApplied) {
    details.notes.push(
      `Minimum charge applied (${calculation.minimumHours} hour${
        calculation.minimumHours > 1 ? 's' : ''
      })`
    );
  }

  return details;
};

/**
 * Format duration to human-readable string
 * @param {Number} minutes - Duration in minutes
 * @returns {String} - Formatted duration
 */
const formatDuration = (minutes) => {
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;

  if (hours === 0) {
    return `${mins} minute${mins !== 1 ? 's' : ''}`;
  }

  if (mins === 0) {
    return `${hours} hour${hours !== 1 ? 's' : ''}`;
  }

  return `${hours} hour${hours !== 1 ? 's' : ''} ${mins} minute${mins !== 1 ? 's' : ''}`;
};

/**
 * Get current pricing settings
 * @returns {Promise<Object>} - Pricing settings
 */
exports.getPricingSettings = async () => {
  try {
    const gracePeriodMinutes = parseInt(await getSystemSetting('grace_period_minutes', 15));
    const minimumHours = parseFloat(await getSystemSetting('minimum_charge_hours', 1));

    return {
      gracePeriodMinutes,
      minimumHours,
      roundingRule: 'Round up to nearest hour',
    };
  } catch (error) {
    logger.error('Failed to fetch pricing settings:', error);
    throw error;
  }
};

/**
 * Preview parking fee calculation (without saving)
 * @param {Object} params - Calculation parameters
 * @returns {Promise<Object>} - Preview result
 */
exports.previewParkingFee = async (params) => {
  const calculation = await exports.calculateParkingFee(params);
  const formatted = exports.formatCalculationDetails(calculation);

  return {
    ...calculation,
    formatted,
  };
};

module.exports = exports;
