const {
  ParkingSession,
  ParkingZone,
  VehicleType,
  ParkingStation,
  User,
  ActivityLog,
} = require('../models');
const logger = require('../config/logger');
const { Op } = require('sequelize');
const { sequelize } = require('../models');

/**
 * Dashboard Service - Business logic for dashboard data and statistics
 */

/**
 * Get comprehensive dashboard statistics
 * @returns {Promise<Object>} - Dashboard statistics
 */
exports.getDashboardStatistics = async () => {
  try {
    logger.info('Fetching dashboard statistics');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [
      totalActiveVehicles,
      todayEntries,
      todayExits,
      todayRevenue,
      unpaidCount,
      unpaidAmount,
      zoneOccupancy,
    ] = await Promise.all([
      // Total active vehicles
      ParkingSession.count({
        where: { status: 'active' },
      }),

      // Today's entries
      ParkingSession.count({
        where: {
          entry_time: {
            [Op.gte]: today,
          },
        },
      }),

      // Today's exits
      ParkingSession.count({
        where: {
          status: 'completed',
          exit_time: {
            [Op.gte]: today,
          },
        },
      }),

      // Today's revenue
      ParkingSession.sum('calculated_amount', {
        where: {
          status: 'completed',
          exit_time: {
            [Op.gte]: today,
          },
        },
      }),

      // Unpaid sessions count
      ParkingSession.count({
        where: {
          status: 'completed',
          payment_status: 'unpaid',
        },
      }),

      // Unpaid total amount
      ParkingSession.sum('calculated_amount', {
        where: {
          status: 'completed',
          payment_status: 'unpaid',
        },
      }),

      // Zone occupancy summary
      ParkingZone.findAll({
        where: { is_active: true },
        attributes: ['id', 'name', 'capacity', 'current_occupancy'],
        order: [['name', 'ASC']],
      }),
    ]);

    // Calculate total capacity and availability
    const totalCapacity = zoneOccupancy.reduce((sum, zone) => sum + zone.capacity, 0);
    const totalOccupied = zoneOccupancy.reduce((sum, zone) => sum + zone.current_occupancy, 0);
    const totalAvailable = totalCapacity - totalOccupied;

    const statistics = {
      summary: {
        activeVehicles: totalActiveVehicles,
        todayEntries,
        todayExits,
        todayRevenue: parseFloat(todayRevenue || 0).toFixed(2),
        unpaidSessions: unpaidCount,
        unpaidAmount: parseFloat(unpaidAmount || 0).toFixed(2),
      },
      capacity: {
        total: totalCapacity,
        occupied: totalOccupied,
        available: totalAvailable,
        occupancyPercentage:
          totalCapacity > 0 ? ((totalOccupied / totalCapacity) * 100).toFixed(2) : '0.00',
      },
      zones: zoneOccupancy.map((zone) => ({
        id: zone.id,
        name: zone.name,
        capacity: zone.capacity,
        occupied: zone.current_occupancy,
        available: zone.capacity - zone.current_occupancy,
        occupancyPercentage: ((zone.current_occupancy / zone.capacity) * 100).toFixed(2),
      })),
    };

    logger.info('Dashboard statistics fetched successfully');
    return statistics;
  } catch (error) {
    logger.error('Failed to fetch dashboard statistics:', error);
    throw error;
  }
};

/**
 * Get active vehicles (currently parked)
 * @param {Object} filters - Filter options
 * @returns {Promise<Object>} - Active vehicles list
 */
exports.getActiveVehicles = async (filters = {}) => {
  try {
    const {
      zone_id,
      vehicle_type_id,
      search,
      sort_by = 'entry_time',
      sort_order = 'DESC',
      limit = 50,
      offset = 0,
    } = filters;

    logger.info('Fetching active vehicles:', { filters });

    const whereClause = { status: 'active' };

    if (zone_id) {
      whereClause.zone_id = zone_id;
    }

    if (vehicle_type_id) {
      whereClause.vehicle_type_id = vehicle_type_id;
    }

    if (search) {
      whereClause.vehicle_plate_number = {
        [Op.like]: `%${search.toUpperCase()}%`,
      };
    }

    // Validate sort column
    const allowedSortColumns = ['entry_time', 'vehicle_plate_number', 'duration'];
    const sortColumn = allowedSortColumns.includes(sort_by) ? sort_by : 'entry_time';
    const sortDirection = sort_order.toUpperCase() === 'ASC' ? 'ASC' : 'DESC';

    const vehicles = await ParkingSession.findAndCountAll({
      where: whereClause,
      include: [
        {
          model: VehicleType,
          as: 'vehicleType',
          attributes: ['id', 'name', 'hourly_rate'],
        },
        {
          model: ParkingZone,
          as: 'zone',
          attributes: ['id', 'name'],
        },
        {
          model: ParkingStation,
          as: 'entryStation',
          attributes: ['id', 'name'],
        },
        {
          model: User,
          as: 'entryOperator',
          attributes: ['id', 'username'],
        },
      ],
      order: [[sortColumn === 'duration' ? 'entry_time' : sortColumn, sortDirection]],
      limit: parseInt(limit),
      offset: parseInt(offset),
    });

    // Calculate parking duration for each vehicle
    const now = new Date();
    const vehiclesWithDuration = vehicles.rows.map((vehicle) => {
      const entryTime = new Date(vehicle.entry_time);
      const durationMs = now - entryTime;
      const durationMinutes = Math.floor(durationMs / (1000 * 60));

      return {
        ...vehicle.toJSON(),
        currentDuration: {
          minutes: durationMinutes,
          hours: (durationMinutes / 60).toFixed(2),
          displayText: formatDuration(durationMinutes),
        },
      };
    });

    return {
      vehicles: vehiclesWithDuration,
      total: vehicles.count,
      limit: parseInt(limit),
      offset: parseInt(offset),
    };
  } catch (error) {
    logger.error('Failed to fetch active vehicles:', error);
    throw error;
  }
};

/**
 * Get recent activities (entries and exits)
 * @param {Object} filters - Filter options
 * @returns {Promise<Array>} - Recent activities
 */
exports.getRecentActivities = async (filters = {}) => {
  try {
    const { limit = 20, activity_type } = filters;

    logger.info('Fetching recent activities:', { filters });

    // Get recent entries
    let entries = [];
    if (!activity_type || activity_type === 'entry') {
      const recentEntries = await ParkingSession.findAll({
        where: {
          entry_time: {
            [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
          },
        },
        include: [
          { model: VehicleType, as: 'vehicleType', attributes: ['name'] },
          { model: ParkingZone, as: 'zone', attributes: ['name'] },
          { model: ParkingStation, as: 'entryStation', attributes: ['name'] },
          { model: User, as: 'entryOperator', attributes: ['username'] },
        ],
        order: [['entry_time', 'DESC']],
        limit: parseInt(limit),
      });

      entries = recentEntries.map((session) => ({
        id: session.id,
        type: 'entry',
        vehicle_plate_number: session.vehicle_plate_number,
        vehicle_type: session.vehicleType.name,
        zone: session.zone.name,
        station: session.entryStation.name,
        operator: session.entryOperator.username,
        timestamp: session.entry_time,
        status: session.status,
      }));
    }

    // Get recent exits
    let exits = [];
    if (!activity_type || activity_type === 'exit') {
      const recentExits = await ParkingSession.findAll({
        where: {
          status: 'completed',
          exit_time: {
            [Op.gte]: new Date(Date.now() - 24 * 60 * 60 * 1000), // Last 24 hours
          },
        },
        include: [
          { model: VehicleType, as: 'vehicleType', attributes: ['name'] },
          { model: ParkingZone, as: 'zone', attributes: ['name'] },
          { model: ParkingStation, as: 'exitStation', attributes: ['name'] },
          { model: User, as: 'exitOperator', attributes: ['username'] },
        ],
        order: [['exit_time', 'DESC']],
        limit: parseInt(limit),
      });

      exits = recentExits.map((session) => ({
        id: session.id,
        type: 'exit',
        vehicle_plate_number: session.vehicle_plate_number,
        vehicle_type: session.vehicleType.name,
        zone: session.zone.name,
        station: session.exitStation.name,
        operator: session.exitOperator.username,
        timestamp: session.exit_time,
        duration_minutes: session.duration_minutes,
        calculated_amount: parseFloat(session.calculated_amount).toFixed(2),
        payment_status: session.payment_status,
      }));
    }

    // Combine and sort by timestamp
    const activities = [...entries, ...exits]
      .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
      .slice(0, parseInt(limit));

    return activities;
  } catch (error) {
    logger.error('Failed to fetch recent activities:', error);
    throw error;
  }
};

/**
 * Get zone occupancy details
 * @returns {Promise<Array>} - Zone occupancy data
 */
exports.getZoneOccupancy = async () => {
  try {
    logger.info('Fetching zone occupancy');

    const zones = await ParkingZone.findAll({
      where: { is_active: true },
      attributes: ['id', 'name', 'capacity', 'current_occupancy'],
      order: [['name', 'ASC']],
    });

    const occupancy = zones.map((zone) => {
      const occupied = zone.current_occupancy;
      const available = zone.capacity - occupied;
      const percentage = ((occupied / zone.capacity) * 100).toFixed(2);

      return {
        id: zone.id,
        name: zone.name,
        capacity: zone.capacity,
        occupied,
        available,
        occupancyPercentage: percentage,
        status: getOccupancyStatus(percentage),
      };
    });

    return occupancy;
  } catch (error) {
    logger.error('Failed to fetch zone occupancy:', error);
    throw error;
  }
};

/**
 * Get revenue summary
 * @param {Object} filters - Filter options
 * @returns {Promise<Object>} - Revenue summary
 */
exports.getRevenueSummary = async (filters = {}) => {
  try {
    const { period = 'today' } = filters;

    logger.info('Fetching revenue summary:', { period });

    const dateRanges = getDateRange(period);

    const [totalRevenue, paidRevenue, unpaidRevenue, sessionsByType, sessionsByZone] =
      await Promise.all([
        // Total revenue
        ParkingSession.sum('calculated_amount', {
          where: {
            status: 'completed',
            exit_time: {
              [Op.between]: [dateRanges.start, dateRanges.end],
            },
          },
        }),

        // Paid revenue
        ParkingSession.sum('calculated_amount', {
          where: {
            status: 'completed',
            payment_status: 'paid',
            exit_time: {
              [Op.between]: [dateRanges.start, dateRanges.end],
            },
          },
        }),

        // Unpaid revenue
        ParkingSession.sum('calculated_amount', {
          where: {
            status: 'completed',
            payment_status: 'unpaid',
            exit_time: {
              [Op.between]: [dateRanges.start, dateRanges.end],
            },
          },
        }),

        // Revenue by vehicle type
        ParkingSession.findAll({
          attributes: [
            'vehicle_type_id',
            [sequelize.fn('SUM', sequelize.col('calculated_amount')), 'total_revenue'],
            [sequelize.fn('COUNT', sequelize.col('ParkingSession.id')), 'session_count'],
          ],
          where: {
            status: 'completed',
            exit_time: {
              [Op.between]: [dateRanges.start, dateRanges.end],
            },
          },
          include: [
            {
              model: VehicleType,
              as: 'vehicleType',
              attributes: ['name'],
            },
          ],
          group: ['vehicle_type_id', 'vehicleType.id'],
        }),

        // Revenue by zone
        ParkingSession.findAll({
          attributes: [
            'zone_id',
            [sequelize.fn('SUM', sequelize.col('calculated_amount')), 'total_revenue'],
            [sequelize.fn('COUNT', sequelize.col('ParkingSession.id')), 'session_count'],
          ],
          where: {
            status: 'completed',
            exit_time: {
              [Op.between]: [dateRanges.start, dateRanges.end],
            },
          },
          include: [
            {
              model: ParkingZone,
              as: 'zone',
              attributes: ['name'],
            },
          ],
          group: ['zone_id', 'zone.id'],
        }),
      ]);

    const summary = {
      period,
      dateRange: {
        start: dateRanges.start,
        end: dateRanges.end,
      },
      total: {
        revenue: parseFloat(totalRevenue || 0).toFixed(2),
        paidRevenue: parseFloat(paidRevenue || 0).toFixed(2),
        unpaidRevenue: parseFloat(unpaidRevenue || 0).toFixed(2),
      },
      byVehicleType: sessionsByType.map((item) => ({
        vehicleType: item.vehicleType.name,
        revenue: parseFloat(item.dataValues.total_revenue || 0).toFixed(2),
        sessions: parseInt(item.dataValues.session_count || 0),
      })),
      byZone: sessionsByZone.map((item) => ({
        zone: item.zone.name,
        revenue: parseFloat(item.dataValues.total_revenue || 0).toFixed(2),
        sessions: parseInt(item.dataValues.session_count || 0),
      })),
    };

    return summary;
  } catch (error) {
    logger.error('Failed to fetch revenue summary:', error);
    throw error;
  }
};

/**
 * Get system performance metrics
 * @returns {Promise<Object>} - Performance metrics
 */
exports.getPerformanceMetrics = async () => {
  try {
    logger.info('Fetching performance metrics');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [avgDuration, avgRevenue, peakHours] = await Promise.all([
      // Average parking duration (today)
      ParkingSession.findAll({
        attributes: [[sequelize.fn('AVG', sequelize.col('duration_minutes')), 'avg_duration']],
        where: {
          status: 'completed',
          exit_time: {
            [Op.gte]: today,
          },
        },
      }),

      // Average revenue per session (today)
      ParkingSession.findAll({
        attributes: [[sequelize.fn('AVG', sequelize.col('calculated_amount')), 'avg_revenue']],
        where: {
          status: 'completed',
          exit_time: {
            [Op.gte]: today,
          },
        },
      }),

      // Peak hours (entries by hour today)
      ParkingSession.findAll({
        attributes: [
          [sequelize.fn('HOUR', sequelize.col('entry_time')), 'hour'],
          [sequelize.fn('COUNT', sequelize.col('id')), 'entry_count'],
        ],
        where: {
          entry_time: {
            [Op.gte]: today,
          },
        },
        group: [sequelize.fn('HOUR', sequelize.col('entry_time'))],
        order: [[sequelize.fn('COUNT', sequelize.col('id')), 'DESC']],
        limit: 5,
      }),
    ]);

    const metrics = {
      averageParkingDuration: {
        minutes: Math.round(avgDuration[0]?.dataValues.avg_duration || 0),
        hours: ((avgDuration[0]?.dataValues.avg_duration || 0) / 60).toFixed(2),
      },
      averageRevenuePerSession: parseFloat(avgRevenue[0]?.dataValues.avg_revenue || 0).toFixed(2),
      peakHours: peakHours.map((item) => ({
        hour: `${item.dataValues.hour}:00`,
        entries: parseInt(item.dataValues.entry_count),
      })),
    };

    return metrics;
  } catch (error) {
    logger.error('Failed to fetch performance metrics:', error);
    throw error;
  }
};

/**
 * Helper: Format duration to human-readable string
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

  return `${hours}h ${mins}m`;
};

/**
 * Helper: Determine occupancy status based on percentage
 * @param {Number} percentage - Occupancy percentage
 * @returns {String} - Status (low/medium/high/full)
 */
const getOccupancyStatus = (percentage) => {
  const percent = parseFloat(percentage);
  if (percent >= 100) return 'full';
  if (percent >= 80) return 'high';
  if (percent >= 50) return 'medium';
  return 'low';
};

/**
 * Helper: Get date range based on period
 * @param {String} period - Period (today/week/month)
 * @returns {Object} - Start and end dates
 */
const getDateRange = (period) => {
  const now = new Date();
  let start, end;

  switch (period) {
    case 'today':
      start = new Date(now.setHours(0, 0, 0, 0));
      end = new Date(now.setHours(23, 59, 59, 999));
      break;

    case 'week':
      start = new Date(now.setDate(now.getDate() - now.getDay()));
      start.setHours(0, 0, 0, 0);
      end = new Date();
      break;

    case 'month':
      start = new Date(now.getFullYear(), now.getMonth(), 1);
      end = new Date();
      break;

    default:
      start = new Date(now.setHours(0, 0, 0, 0));
      end = new Date(now.setHours(23, 59, 59, 999));
  }

  return { start, end };
};

module.exports = exports;
