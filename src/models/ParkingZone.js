module.exports = (sequelize, DataTypes) => {
  const ParkingZone = sequelize.define(
    'ParkingZone',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      name: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      capacity: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },
      current_occupancy: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 0,
        validate: {
          min: 0,
        },
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: 'parking_zones',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  ParkingZone.associate = (models) => {
    ParkingZone.hasMany(models.ParkingStation, {
      foreignKey: 'zone_id',
      as: 'stations',
    });
    ParkingZone.hasMany(models.ParkingSession, {
      foreignKey: 'zone_id',
      as: 'parkingSessions',
    });
  };

  return ParkingZone;
};
