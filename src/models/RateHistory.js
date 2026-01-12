module.exports = (sequelize, DataTypes) => {
  const RateHistory = sequelize.define(
    'RateHistory',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      vehicle_type_id: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      old_rate: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      new_rate: {
        type: DataTypes.DECIMAL(10, 2),
        allowNull: false,
      },
      changed_by: {
        type: DataTypes.INTEGER,
        allowNull: false,
      },
      changed_at: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'rate_history',
      underscored: true,
      timestamps: false,
    }
  );

  RateHistory.associate = (models) => {
    RateHistory.belongsTo(models.VehicleType, {
      foreignKey: 'vehicle_type_id',
      as: 'vehicleType',
    });
    RateHistory.belongsTo(models.User, {
      foreignKey: 'changed_by',
      as: 'changedByUser',
    });
  };

  return RateHistory;
};
