'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    /**
     * Seed 6 default vehicle types
     * These are the standard vehicle categories for the parking system
     */
    await queryInterface.bulkInsert(
      'VehicleTypes',
      [
        {
          name: 'Motorcycle',
          hourly_rate: 10.0,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          name: 'Three-wheel',
          hourly_rate: 15.0,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          name: 'Car',
          hourly_rate: 25.0,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          name: 'SUV',
          hourly_rate: 35.0,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          name: 'Truck',
          hourly_rate: 50.0,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
        {
          name: 'Others',
          hourly_rate: 20.0,
          is_active: true,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      {}
    );
  },

  async down(queryInterface, Sequelize) {
    /**
     * Remove all vehicle types
     */
    await queryInterface.bulkDelete('VehicleTypes', null, {});
  },
};
