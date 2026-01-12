# Phase 3 Backend - Architecture & File Structure

## System Architecture

```
HTTP Request
    ↓
Express Router (*.routes.js)
    ↓
Middleware Stack:
├─ Authentication (authenticate)
├─ Authorization (requireAdmin)
├─ Validation (validate/validateQuery/validateParams)
    ↓
Controller (*.controller.js)
    ↓
Service (*.service.js)
    ↓
Database Models
    ↓
MySQL Database
    ↓
Response (success/error via responseHelper.js)
```

---

## File Dependency Tree

### Vehicle Types Module

```
vehicleType.routes.js
├── imports vehicleTypeController
├── imports auth middleware
├── imports vehicleTypeValidator
└── defines 6 GET/POST/PUT/DELETE endpoints

vehicleTypeController.js
├── imports vehicleTypeService
├── defines 6 handlers:
│   ├─ getVehicleTypes()
│   ├─ getVehicleTypeById()
│   ├─ createVehicleType()
│   ├─ updateVehicleType()
│   ├─ deleteVehicleType()
│   └─ permanentlyDeleteVehicleType()
└── error handling → errorHandler middleware

vehicleTypeService.js
├── imports VehicleType model
├── imports Sequelize operators
├── defines 7 functions:
│   ├─ getVehicleTypes(page, limit, search)
│   ├─ getVehicleTypeById(id)
│   ├─ checkNameExists(name, excludeId)
│   ├─ createVehicleType(data)
│   ├─ updateVehicleType(id, data)
│   ├─ deleteVehicleType(id) [soft]
│   └─ permanentlyDeleteVehicleType(id) [hard]
└── throws AppError on failures

vehicleTypeValidator.js
├── createVehicleTypeSchema
│   └─ Validates: name (3-50), hourly_rate (0.01-10000)
├── updateVehicleTypeSchema
│   └─ Partial schema (optional fields)
└── vehicleTypeIdSchema
    └─ Validates: id (positive integer)
```

### Parking Zones Module

```
zone.routes.js
├── imports zoneController
├── imports zoneValidator
└── defines 6 endpoints with RBAC

zoneController.js
├── imports zoneService
├── defines 6 handlers with try-catch-next pattern
└── error handling → errorHandler

zoneService.js
├── imports ParkingZone model
├── imports ParkingSession model
├── defines 7 functions:
│   ├─ getZones(page, limit, search)
│   ├─ getZoneById(id)
│   ├─ checkNameExists(name, excludeId)
│   ├─ createZone(data)
│   ├─ updateZone(id, data) [validates capacity ≥ occupancy]
│   ├─ deleteZone(id) [soft]
│   ├─ permanentlyDeleteZone(id) [hard, checks active sessions]
│   └─ updateZoneOccupancy(zoneId, change)
└── throws AppError on violations

zoneValidator.js
├── createZoneSchema
│   └─ Validates: name (3-50), capacity (1-5000), description
├── updateZoneSchema
│   └─ Partial schema
├── zoneIdSchema
│   └─ Validates: id
└── zoneQuerySchema
    └─ Validates: page, limit, search
```

### Parking Stations Module

```
station.routes.js
├── imports stationController
├── imports stationValidator
└── defines 6 endpoints

stationController.js
├── imports stationService
├── defines 6 handlers
└── error propagation

stationService.js
├── imports ParkingStation, ParkingZone models
├── defines 7 functions:
│   ├─ getStations(page, limit, search)
│   ├─ getStationById(id) [includes zone data]
│   ├─ createStation(data) [validates zone_id, type]
│   ├─ updateStation(id, data)
│   ├─ deleteStation(id) [soft, checks zone active sessions]
│   ├─ permanentlyDeleteStation(id) [hard]
│   └─ checkStationTypeExists(type)
└── zone validation before FK assignment

stationValidator.js
├── createStationSchema
│   └─ Validates: name (3-100), type (entry/exit), zone_id
├── updateStationSchema
│   └─ Partial schema
├── stationIdSchema
│   └─ Validates: id
└── stationQuerySchema
    └─ Validates: pagination + search
```

### System Settings Module

```
setting.routes.js
├── imports settingController
├── imports settingValidator
└── defines 5 endpoints [no permanent delete]

settingController.js
├── imports settingService
├── defines 5 handlers
│   ├─ getSettings()
│   ├─ getSettingByKey()
│   ├─ createSetting()
│   ├─ updateSetting()
│   └─ deleteSetting()
└── passes req.user.id to service

settingService.js
├── imports SystemSetting model
├── defines 6 functions:
│   ├─ getSettings(page, limit, search)
│   ├─ getSettingByKey(key)
│   ├─ createSetting(key, value, description, userId)
│   ├─ updateSetting(key, value, description, userId)
│   ├─ deleteSetting(key)
│   └─ getAllSettingsAsObject() [returns {key: value}]
└── tracks updated_by user ID

settingValidator.js
├── createSettingSchema
│   └─ Validates: key (3-50), value (0-500), description
├── updateSettingSchema
│   └─ Partial schema
├── settingKeySchema
│   └─ Validates: key format
└── getSettingsQuerySchema
    └─ Validates: pagination + search
```

### Rate Management Module

```
rate.routes.js
├── imports rateController
├── imports rateValidator
├── Route order: GET / → GET /history → GET /:id → PUT /:id
└── prevents route collision with /history before :id

rateController.js
├── imports rateService
├── defines 4 handlers:
│   ├─ getRate(vehicleTypeId)
│   ├─ getAllRates()
│   ├─ updateRate(vehicleTypeId, newRate)
│   └─ getRateHistory(page, limit, filters)
└── error handling

rateService.js
├── imports VehicleType, RateHistory models
├── defines 4 functions:
│   ├─ getRate(vehicleTypeId)
│   ├─ getAllRates()
│   ├─ updateRate(vehicleTypeId, newRate, userId)
│   │   └─ Auto-creates RateHistory if rate changed
│   └─ getRateHistory(page, limit, filters)
│       └─ Supports vehicle_type_id, date range filters
└── validates rate range (0.01-10000)

rateValidator.js
├── updateRateSchema
│   └─ Validates: hourly_rate (0.01-10000)
├── vehicleTypeIdSchema
│   └─ Validates: vehicleTypeId
└── rateHistoryQuerySchema
    └─ Validates: pagination + vehicle_type_id + date range
```

---

## Database Schema Relationships

```
vehicle_types
├─ has many parking_sessions (vehicle_type_id FK)
└─ has many rate_history (vehicle_type_id FK)

parking_zones
├─ has many parking_stations (zone_id FK)
└─ has many parking_sessions (zone_id FK)

parking_stations
├─ belongs to parking_zones (zone_id FK)
└─ has many parking_sessions (station_id FK)

parking_sessions
├─ belongs to vehicle_types (vehicle_type_id FK)
├─ belongs to parking_zones (zone_id FK)
└─ belongs to parking_stations (station_id FK)

system_settings
└─ key-value store (no foreign keys)

rate_history
├─ belongs to vehicle_types (vehicle_type_id FK)
└─ belongs to users (changed_by FK)

users
├─ has many activity_logs (user_id FK)
└─ has many rate_history (changed_by FK)
```

---

## Request/Response Flow Examples

### Creating a Vehicle Type (POST /api/vehicle-types)

```
CLIENT REQUEST
{
  "name": "Electric Car",
  "hourly_rate": 28.50
}
        ↓
AUTHENTICATION
├─ authenticate middleware checks JWT token
├─ Extracts user from token
└─ Passes req.user to next middleware
        ↓
AUTHORIZATION
├─ requireAdmin checks req.user.role === 'admin'
└─ Allows or rejects request
        ↓
VALIDATION
├─ validate(createVehicleTypeSchema) middleware
├─ Validates request body
└─ Passes to controller if valid
        ↓
CONTROLLER (vehicleTypeController.createVehicleType)
├─ try {
├─   Calls vehicleTypeService.createVehicleType()
├─ } catch(error) {
├─   Calls next(error) → errorHandler middleware
├─ }
        ↓
SERVICE (vehicleTypeService.createVehicleType)
├─ Checks duplicate name with checkNameExists()
├─ Creates record via VehicleType.create()
└─ Returns created object
        ↓
DATABASE
├─ INSERT INTO vehicle_types (name, hourly_rate, is_active)
└─ Returns inserted row
        ↓
CLIENT RESPONSE
{
  "success": true,
  "data": {
    "id": 7,
    "name": "Electric Car",
    "hourly_rate": "28.50",
    "is_active": true,
    "created_at": "2026-01-13T...",
    "updated_at": "2026-01-13T..."
  },
  "message": "Vehicle type created successfully",
  "timestamp": "2026-01-13T..."
}
```

### Updating a Rate (PUT /api/rates/1)

```
CLIENT REQUEST
{
  "hourly_rate": 26.00
}
        ↓
ROUTE HANDLER
├─ Route: PUT /:vehicleTypeId
├─ Middleware chain: authenticate → requireAdmin → validate
└─ Reaches rateController.updateRate
        ↓
CONTROLLER (rateController.updateRate)
├─ Calls rateService.updateRate(vehicleTypeId, newRate, adminId)
        ↓
SERVICE (rateService.updateRate)
├─ Gets old rate via getRate()
├─ If oldRate !== newRate:
│  └─ Creates RateHistory record:
│      {
│        vehicle_type_id: 1,
│        old_rate: 25.00,
│        new_rate: 26.00,
│        changed_by: adminId,
│        timestamp: now
│      }
├─ Updates VehicleType.hourly_rate
└─ Returns updated rate
        ↓
DATABASE
├─ INSERT INTO rate_history (...)
├─ UPDATE vehicle_types SET hourly_rate = 26.00 WHERE id = 1
        ↓
CLIENT RESPONSE
{
  "success": true,
  "data": {
    "vehicle_type_id": 1,
    "hourly_rate": "26.00",
    "rate_history_created": true,
    "previous_rate": "25.00"
  },
  "message": "Rate updated successfully",
  "timestamp": "..."
}
```

---

## Error Handling Flow

```
SERVICE THROWS AppError
        ↓
CONTROLLER catch(error)
├─ Calls next(error)
        ↓
errorHandler MIDDLEWARE
├─ Checks error instanceof AppError
├─ Extracts: statusCode, message, code
├─ Formats response:
│  {
│    "success": false,
│    "error": "Vehicle type not found",
│    "message": "Vehicle type with ID 999 not found",
│    "code": "RESOURCE_NOT_FOUND",
│    "timestamp": "..."
│  }
        ↓
CLIENT RESPONSE
HTTP/1.1 404 Not Found
Content-Type: application/json
```

---

## Validation Pipeline

```
REQUEST BODY / QUERY / PARAMS
        ↓
VALIDATOR (Joi Schema)
├─ Type checking (string, number, integer, etc.)
├─ Format validation (email, date, URL, etc.)
├─ Length validation (min, max)
├─ Range validation (min value, max value)
├─ Enum validation (allowed values)
├─ Custom validation (regex patterns, custom functions)
        ↓
VALIDATION RESULT
├─ If VALID: Pass to controller
├─ If INVALID: Return 400 with detailed errors
│  {
│    "success": false,
│    "error": "Validation failed",
│    "message": "One or more fields failed validation",
│    "details": [
│      {
│        "field": "hourly_rate",
│        "message": "Hourly rate must be at least 0.01"
│      },
│      {
│        "field": "name",
│        "message": "name must be a string"
│      }
│    ]
│  }
```

---

## Authorization Levels

### Phase 3 Endpoints Access Control

```
ENDPOINT GROUP          | PUBLIC | AUTHENTICATED | ADMIN ONLY
─────────────────────────────────────────────────────────────
GET /vehicle-types              ✓          ✓          -
POST /vehicle-types             -          -          ✓
PUT /vehicle-types/:id          -          -          ✓
DELETE /vehicle-types/:id       -          -          ✓
GET /zones                      ✓          ✓          -
POST /zones                     -          -          ✓
PUT /zones/:id                  -          -          ✓
DELETE /zones/:id               -          -          ✓
GET /stations                   ✓          ✓          -
POST /stations                  -          -          ✓
PUT /stations/:id               -          -          ✓
DELETE /stations/:id            -          -          ✓
GET /settings                   ✓          ✓          -
POST /settings                  -          -          ✓
PUT /settings/:key              -          -          ✓
DELETE /settings/:key           -          -          ✓
GET /rates                      ✓          ✓          -
GET /rates/:vehicleTypeId       ✓          ✓          -
PUT /rates/:vehicleTypeId       -          -          ✓
GET /rates/history              ✓          ✓          -
```

---

## Middleware Execution Order

### For Admin Endpoints (POST/PUT/DELETE)

```
1. Router matching
2. Authentication middleware (authenticate)
   └─ Verifies JWT token
   └─ Extracts user from token
   └─ Sets req.user
   └─ Returns 401 if invalid
3. Authorization middleware (requireAdmin)
   └─ Checks req.user.role === 'admin'
   └─ Returns 403 if not admin
4. Validation middleware (validate/validateParams/validateQuery)
   └─ Validates request data
   └─ Returns 400 if invalid
5. Request handler (controller function)
   └─ Processes request
   └─ Calls service layer
6. Response or Error
   └─ 2xx: Success response
   └─ 4xx/5xx: Error response via errorHandler
```

### For Public Endpoints (GET)

```
1. Router matching
2. Validation middleware (validateQuery)
   └─ Validates pagination/filters
   └─ Returns 400 if invalid
3. Request handler (controller function)
   └─ Processes request
   └─ Calls service layer
4. Response
   └─ 200: Success with data
   └─ 4xx/5xx: Error response
```

---

## Performance Considerations

### Pagination Implementation

```
SERVICE FUNCTION
├─ Accepts: page (default 1), limit (default 10, max 100)
├─ Calculates: offset = (page - 1) * limit
├─ Query: VehicleType.findAndCountAll({ offset, limit })
├─ Returns:
│  {
│    rows: [...],
│    count: 42,
│    totalPages: 5,
│    currentPage: 1,
│    hasMore: true
│  }
└─ FRONTEND: Uses hasMore for infinite scroll OR totalPages for pagination
```

### Search/Filter Implementation

```
QUERY PARAMETERS
├─ search: Searches in name field (case-insensitive LIKE)
├─ vehicle_type_id: Filters by specific type
├─ start_date: Filters records after date
├─ end_date: Filters records before date
        ↓
SERVICE
├─ Builds WHERE clause dynamically
├─ Uses Sequelize.Op.like for search
├─ Uses date comparison for range
        ↓
DATABASE
├─ Uses indexed columns (name, created_at, etc.)
└─ Returns filtered + paginated results
```

---

**Phase 3 Architecture Complete! 🏗️**

All components properly integrated, validated, and ready for production deployment.
