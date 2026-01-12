module.exports = (sequelize, DataTypes) => {
  const Alert = sequelize.define(
    'Alert',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      parking_session_id: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
      alert_type: {
        type: DataTypes.ENUM('overstay', 'full', 'low_capacity'),
        allowNull: false,
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      is_read: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: false,
      },
    },
    {
      tableName: 'alerts',
      underscored: true,
      timestamps: true,
      createdAt: 'created_at',
      updatedAt: false,
    }
  );

  Alert.associate = (models) => {
    Alert.belongsTo(models.ParkingSession, {
      foreignKey: 'parking_session_id',
      as: 'parkingSession',
    });
  };

  return Alert;
};
