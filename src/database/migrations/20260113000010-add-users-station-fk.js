'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    // Add foreign key constraint for users.assigned_station_id
    await queryInterface.addConstraint('users', {
      fields: ['assigned_station_id'],
      type: 'foreign key',
      name: 'fk_users_assigned_station',
      references: {
        table: 'parking_stations',
        field: 'id',
      },
      onUpdate: 'CASCADE',
      onDelete: 'SET NULL',
    });
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.removeConstraint('users', 'fk_users_assigned_station');
  },
};
