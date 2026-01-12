'use strict';

module.exports = {
  up: async (queryInterface, Sequelize) => {
    await queryInterface.createTable('parking_sessions', {
      id: {
        type: Sequelize.INTEGER,
        primaryKey: true,
        autoIncrement: true,
        allowNull: false,
      },
      vehicle_plate_number: {
        type: Sequelize.STRING(20),
        allowNull: false,
      },
      vehicle_type_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'vehicle_types',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      zone_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'parking_zones',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      entry_station_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'parking_stations',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      exit_station_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'parking_stations',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      entry_image_path: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      exit_image_path: {
        type: Sequelize.STRING(255),
        allowNull: true,
      },
      entry_time: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      exit_time: {
        type: Sequelize.DATE,
        allowNull: true,
      },
      duration_minutes: {
        type: Sequelize.INTEGER,
        allowNull: true,
      },
      calculated_amount: {
        type: Sequelize.DECIMAL(10, 2),
        allowNull: true,
      },
      payment_status: {
        type: Sequelize.ENUM('paid', 'unpaid'),
        allowNull: false,
        defaultValue: 'unpaid',
      },
      status: {
        type: Sequelize.ENUM('active', 'completed'),
        allowNull: false,
        defaultValue: 'active',
      },
      entry_operator_id: {
        type: Sequelize.INTEGER,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      exit_operator_id: {
        type: Sequelize.INTEGER,
        allowNull: true,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      notes: {
        type: Sequelize.TEXT,
        allowNull: true,
      },
      created_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updated_at: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP'),
      },
    });

    // Add indexes
    await queryInterface.addIndex('parking_sessions', ['vehicle_plate_number']);
    await queryInterface.addIndex('parking_sessions', ['status']);
    await queryInterface.addIndex('parking_sessions', ['payment_status']);
    await queryInterface.addIndex('parking_sessions', ['entry_time']);
    await queryInterface.addIndex('parking_sessions', ['exit_time']);
    await queryInterface.addIndex('parking_sessions', ['zone_id']);
    await queryInterface.addIndex('parking_sessions', ['vehicle_type_id']);
  },

  down: async (queryInterface, Sequelize) => {
    await queryInterface.dropTable('parking_sessions');
  },
};
