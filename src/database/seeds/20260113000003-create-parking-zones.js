'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('parking_zones', [
      {
        name: 'Zone A',
        capacity: 50,
        current_occupancy: 0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Zone B',
        capacity: 40,
        current_occupancy: 0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Zone C',
        capacity: 30,
        current_occupancy: 0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('parking_zones', null, {});
  },
};
