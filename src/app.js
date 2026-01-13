require('dotenv').config();
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const compression = require('compression');
const morgan = require('morgan');
const cookieParser = require('cookie-parser');
const logger = require('./config/logger');
const { errorHandler, notFoundHandler } = require('./middleware/errorHandler');

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet()); // Security headers

// Parse CORS origins from environment variable (comma-separated)
const corsOrigins = process.env.CORS_ORIGIN
  ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
  : ['http://localhost:5173'];

app.use(
  cors({
    origin: corsOrigins,
    credentials: true,
  })
);
app.use(compression()); // Compress responses
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser()); // Parse cookies

// Logging
if (process.env.NODE_ENV !== 'test') {
  app.use(
    morgan('combined', {
      stream: { write: (message) => logger.info(message.trim()) },
    })
  );
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// API Routes
// Phase 2: Authentication & User Management
app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/users', require('./routes/user.routes'));

// Phase 3: Core System Setup
app.use('/api/vehicle-types', require('./routes/vehicleType.routes'));
app.use('/api/zones', require('./routes/zone.routes'));
app.use('/api/stations', require('./routes/station.routes'));
app.use('/api/settings', require('./routes/setting.routes'));
app.use('/api/rates', require('./routes/rate.routes'));

// Phase 4: Image Processing & Vehicle Recognition
app.use('/api/images', require('./routes/image.routes'));

// Phase 5: Entry Station
app.use('/api/entries', require('./routes/entry.routes'));

// Phase 6: Exit Station & Billing
app.use('/api/exits', require('./routes/exit.routes'));

// Phase 7: Dashboard & Real-time Updates
app.use('/api/dashboard', require('./routes/dashboard.routes'));

// Phase 8: Vehicle Management & Search
app.use('/api/vehicles', require('./routes/vehicle.routes'));

// 404 Handler
app.use(notFoundHandler);

// Error Handler (must be last)
app.use(errorHandler);

module.exports = app;
