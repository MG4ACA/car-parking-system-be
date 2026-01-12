const { Sequelize } = require('sequelize');
const config = require('../config/database');

const env = process.env.NODE_ENV || 'development';
const dbConfig = config[env];

const sequelize = new Sequelize(
  dbConfig.database,
  dbConfig.username,
  dbConfig.password,
  {
    host: dbConfig.host,
    port: dbConfig.port,
    dialect: dbConfig.dialect,
    logging: dbConfig.logging,
    pool: dbConfig.pool,
    dialectOptions: dbConfig.dialectOptions
  }
);

const db = {};

// Import models
// db.User = require('./User')(sequelize, Sequelize.DataTypes);
// db.ParkingZone = require('./ParkingZone')(sequelize, Sequelize.DataTypes);
// db.VehicleType = require('./VehicleType')(sequelize, Sequelize.DataTypes);
// db.ParkingStation = require('./ParkingStation')(sequelize, Sequelize.DataTypes);
// db.ParkingSession = require('./ParkingSession')(sequelize, Sequelize.DataTypes);
// db.SystemSetting = require('./SystemSetting')(sequelize, Sequelize.DataTypes);
// db.RateHistory = require('./RateHistory')(sequelize, Sequelize.DataTypes);
// db.Alert = require('./Alert')(sequelize, Sequelize.DataTypes);
// db.ActivityLog = require('./ActivityLog')(sequelize, Sequelize.DataTypes);

// Set up associations
// Object.keys(db).forEach(modelName => {
//   if (db[modelName].associate) {
//     db[modelName].associate(db);
//   }
// });

db.sequelize = sequelize;
db.Sequelize = Sequelize;

module.exports = db;
