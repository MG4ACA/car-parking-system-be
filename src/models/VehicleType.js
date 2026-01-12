module.exports = (sequelize, DataTypes) => {
  const VehicleType = sequelize.define(
    'VehicleType',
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
      hourly_rate: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
        defaultValue: 0.0,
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
      tableName: 'vehicle_types',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  VehicleType.associate = (models) => {
    VehicleType.hasMany(models.ParkingSession, {
      foreignKey: 'vehicle_type_id',
      as: 'parkingSessions',
    });
    VehicleType.hasMany(models.RateHistory, {
      foreignKey: 'vehicle_type_id',
      as: 'rateHistory',
    });
  };

  return VehicleType;
};
