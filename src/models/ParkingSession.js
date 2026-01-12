module.exports = (sequelize, DataTypes) => {
  const ParkingSession = sequelize.define(
    'ParkingSession',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      vehicle_plate_number: {
        type: DataTypes.STRING(20),
        allowNull: false,
      },
      vehicle_type_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      zone_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      entry_station_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      exit_station_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      entry_image_path: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      exit_image_path: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      entry_time: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
      exit_time: {
        type: DataTypes.DATE,
        allowNull: true,
      },
      duration_minutes: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      calculated_amount: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: true,
      },
      payment_status: {
        type: DataTypes.ENUM('paid', 'unpaid'),
        allowNull: false,
        defaultValue: 'unpaid',
      },
      status: {
        type: DataTypes.ENUM('active', 'completed'),
        allowNull: false,
        defaultValue: 'active',
      },
      entry_operator_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      exit_operator_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true,
      },
    },
    {
      tableName: 'parking_sessions',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  ParkingSession.associate = (models) => {
    ParkingSession.belongsTo(models.VehicleType, {
      foreignKey: 'vehicle_type_id',
      as: 'vehicleType',
    });
    ParkingSession.belongsTo(models.ParkingZone, {
      foreignKey: 'zone_id',
      as: 'zone',
    });
    ParkingSession.belongsTo(models.ParkingStation, {
      foreignKey: 'entry_station_id',
      as: 'entryStation',
    });
    ParkingSession.belongsTo(models.ParkingStation, {
      foreignKey: 'exit_station_id',
      as: 'exitStation',
    });
    ParkingSession.belongsTo(models.User, {
      foreignKey: 'entry_operator_id',
      as: 'entryOperator',
    });
    ParkingSession.belongsTo(models.User, {
      foreignKey: 'exit_operator_id',
      as: 'exitOperator',
    });
    ParkingSession.hasMany(models.Alert, {
      foreignKey: 'parking_session_id',
      as: 'alerts',
    });
  };

  return ParkingSession;
};
