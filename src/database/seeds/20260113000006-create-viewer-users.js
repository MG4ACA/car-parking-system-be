'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const hashedPassword = await bcrypt.hash('viewer123', 10);

    await queryInterface.bulkInsert('users', [
      {
        username: 'viewer1',
        email: 'viewer1@parking.com',
        password_hash: hashedPassword,
        role: 'viewer',
        assigned_station_id: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        username: 'viewer2',
        email: 'viewer2@parking.com',
        password_hash: hashedPassword,
        role: 'viewer',
        assigned_station_id: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('users', { role: 'viewer' }, {});
  },
};
