const mysql = require('mysql2/promise');
require('dotenv').config();

const createDatabase = async () => {
  const connection = await mysql.createConnection({
    host: process.env.DB_HOST || 'localhost',
    port: process.env.DB_PORT || 3306,
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD || 'root',
  });

  try {
    const dbName = process.env.DB_NAME || 'parking_system';

    console.log(`Checking if database '${dbName}' exists...`);

    // Create database if it doesn't exist
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );

    console.log(`✓ Database '${dbName}' is ready!`);

    // Verify database was created
    const [databases] = await connection.query('SHOW DATABASES');
    const dbExists = databases.some((db) => db.Database === dbName);

    if (dbExists) {
      console.log(`✓ Database '${dbName}' verified successfully!`);
    } else {
      console.error(`✗ Failed to create database '${dbName}'`);
      process.exit(1);
    }
  } catch (error) {
    console.error('Error creating database:', error.message);
    process.exit(1);
  } finally {
    await connection.end();
  }
};

createDatabase();
