module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      username: {
        type: DataTypes.STRING(50),
        allowNull: false,
        unique: true,
      },
      email: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      password_hash: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM('admin', 'operator', 'viewer'),
        allowNull: false,
        defaultValue: 'viewer',
      },
      assigned_station_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      is_active: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: 'users',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: 'updated_at',
    }
  );

  User.associate = (models) => {
    User.belongsTo(models.ParkingStation, {
      foreignKey: 'assigned_station_id',
      as: 'assignedStation',
    });
    User.hasMany(models.ParkingSession, {
      foreignKey: 'entry_operator_id',
      as: 'entrySessions',
    });
    User.hasMany(models.ParkingSession, {
      foreignKey: 'exit_operator_id',
      as: 'exitSessions',
    });
    User.hasMany(models.ActivityLog, {
      foreignKey: 'user_id',
      as: 'activityLogs',
    });
    User.hasMany(models.RateHistory, {
      foreignKey: 'changed_by',
      as: 'rateChanges',
    });
  };

  return User;
};
