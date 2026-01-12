module.exports = (sequelize, DataTypes) => {
  const SystemSetting = sequelize.define(
    'SystemSetting',
    {
      id: {
        type: DataTypes.INTEGER,
        primaryKey: true,
        autoIncrement: true,
      },
      key: {
        type: DataTypes.STRING(100),
        allowNull: false,
        unique: true,
      },
      value: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      description: {
        type: DataTypes.STRING(255),
        allowNull: true,
      },
      updated_by: {
        type: DataTypes.INTEGER,
        allowNull: true,
      },
    },
    {
      tableName: 'system_settings',
      underscored: true,
      timestamps: true,
      createdAt: false,
      updatedAt: 'updated_at',
    }
  );

  SystemSetting.associate = (models) => {
    SystemSetting.belongsTo(models.User, {
      foreignKey: 'updated_by',
      as: 'updatedByUser',
    });
  };

  return SystemSetting;
};
