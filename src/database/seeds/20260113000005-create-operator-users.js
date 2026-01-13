'use strict';
const bcrypt = require('bcryptjs');

module.exports = {
  up: async (queryInterface, Sequelize) => {
    const hashedPassword = await bcrypt.hash('operator123', 10);

    await queryInterface.bulkInsert('users', [
      {
        username: 'operator1',
        email: 'operator1@parking.com',
        password_hash: hashedPassword,
        role: 'operator',
        assigned_station_id: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        username: 'operator2',
        email: 'operator2@parking.com',
        password_hash: hashedPassword,
        role: 'operator',
        assigned_station_id: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
      {
        username: 'operator3',
        email: 'operator3@parking.com',
        password_hash: hashedPassword,
        role: 'operator',
        assigned_station_id: null,
        is_active: true,
        created_at: new Date(),
        updated_at: new Date(),
      },
    ]);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.bulkDelete('users', { role: 'operator' }, {});
  },
};
