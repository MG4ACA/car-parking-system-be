module.exports = (sequelize, DataTypes) => {
  const ParkingStation = sequelize.define(
    'ParkingStation',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
      },
      type: {
        type: DataTypes.ENUM('entry', 'exit'),
        allowNull: false,
      },
      zone_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: 'parking_stations',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  ParkingStation.associate = (models) => {
    ParkingStation.belongsTo(models.ParkingZone, {
      foreignKey: 'zone_id',
      as: 'zone',
    });
    ParkingStation.hasMany(models.User, {
      foreignKey: 'assigned_station_id',
      as: 'assignedUsers',
    });
    ParkingStation.hasMany(models.ParkingSession, {
      foreignKey: 'entry_station_id',
      as: 'entrySessions',
    });
    ParkingStation.hasMany(models.ParkingSession, {
      foreignKey: 'exit_station_id',
      as: 'exitSessions',
    });
  };

  return ParkingStation;
};
