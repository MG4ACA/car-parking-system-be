'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.bulkInsert('vehicle_types', [
      {
        name: 'Motorcycle/Bike',
        hourly_rate: 50.0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Three-wheel',
        hourly_rate: 75.0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Car (Standard)',
        hourly_rate: 100.0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'SUV/Large Vehicle/Van',
        hourly_rate: 150.0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Truck/Commercial',
        hourly_rate: 200.0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        name: 'Others',
        hourly_rate: 100.0,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('vehicle_types', null, {});
  },
};
