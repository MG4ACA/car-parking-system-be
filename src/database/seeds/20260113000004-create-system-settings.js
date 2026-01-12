'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('system_settings', [
      {
        key: 'grace_period_minutes',
        value: '15',
        description: 'Grace period in minutes before charging starts',
        updated_at: new Date(),
        updated_by: null,
      },
      {
        key: 'minimum_charge_hours',
        value: '1',
        description: 'Minimum number of hours to charge',
        updated_at: new Date(),
        updated_by: null,
      },
      {
        key: 'overstay_threshold_hours',
        value: '24',
        description: 'Hours after which vehicle is considered overstaying',
        updated_at: new Date(),
        updated_by: null,
      },
      {
        key: 'image_retention_days',
        value: '30',
        description: 'Number of days to retain vehicle images',
        updated_at: new Date(),
        updated_by: null,
      },
      {
        key: 'low_capacity_threshold_percent',
        value: '80',
        description: 'Percentage threshold for low capacity warning',
        updated_at: new Date(),
        updated_by: null,
      },
      {
        key: 'currency_symbol',
        value: 'LKR',
        description: 'Currency symbol for billing',
        updated_at: new Date(),
        updated_by: null,
      },
      {
        key: 'company_name',
        value: 'Car Parking System',
        description: 'Company or parking facility name',
        updated_at: new Date(),
        updated_by: null,
      },
    ]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('system_settings', null, {});
  },
};
