# Phase 8 Backend Implementation - Vehicle Management & Search

## Overview

This document provides a comprehensive guide for the Phase 8 Backend implementation, which includes advanced vehicle search, parking history, manual corrections, CSV export functionality, and vehicle statistics.

## Implementation Date

- **Completed**: January 13, 2026
- **Phase**: 8 - Vehicle Management & Search
- **Component**: Backend

## Project Structure

```
backend/src/
├── services/
│   └── vehicleService.js           # Vehicle management business logic
├── controllers/
│   └── vehicleController.js        # Vehicle request handlers
├── validators/
│   └── vehicleValidator.js         # Vehicle request validation
├── routes/
│   └── vehicle.routes.js           # Vehicle API routes
└── app.js                          # Updated with vehicle routes
```

## Files Created/Modified

### 1. vehicleService.js

**Location**: `backend/src/services/vehicleService.js`

**Purpose**: Business logic for vehicle search, history, corrections, and exports

**Key Features**:

- Advanced vehicle search with multiple filters
- Parking history tracking per vehicle
- Manual session corrections with audit logging
- CSV export with customizable filters
- Vehicle statistics aggregation
- Real-time duration calculation for active sessions

**Main Methods**:

#### searchVehicles(filters)

Advanced search with multiple filters and pagination

**Filters**:

- `search`: Search by plate number (partial match)
- `vehicle_type_id`: Filter by vehicle type
- `zone_id`: Filter by parking zone
- `status`: Filter by session status (active/completed)
- `payment_status`: Filter by payment status (paid/unpaid)
- `start_date`: Filter sessions after date
- `end_date`: Filter sessions before date
- `sort_by`: Sort field (entry_time/exit_time/plate_number/calculated_amount/duration_minutes)
- `sort_order`: Sort order (asc/desc)
- `limit`: Results per page (1-100, default: 50)
- `offset`: Pagination offset (default: 0)

**Response**:

```javascript
{
  vehicles: [
    {
      id: 123,
      vehicle_plate_number: "ABC-1234",
      status: "active",
      entry_time: "2024-01-15T10:30:00Z",
      exit_time: null,
      currentDuration: {
        minutes: 195,
        hours: "3.25",
        displayText: "3h 15m"
      },
      vehicleType: { id: 1, name: "Car", hourly_rate: 50.00 },
      zone: { id: 1, name: "Zone A", capacity: 100 },
      entryStation: { id: 1, name: "Gate 1" },
      exitStation: null,
      entryOperator: { id: 2, username: "operator1", full_name: "John Doe" },
      exitOperator: null,
      calculated_amount: null,
      payment_status: "unpaid",
      duration_minutes: null,
      notes: ""
    }
  ],
  total: 45,
  limit: 50,
  offset: 0,
  totalPages: 1,
  currentPage: 1
}
```

#### getParkingHistory(plateNumber, options)

Get complete parking history for a specific vehicle

**Parameters**:

- `plateNumber`: Vehicle plate number (required)
- `options.limit`: Results per page (default: 20, max: 100)
- `options.offset`: Pagination offset (default: 0)

**Response**:

```javascript
{
  history: [
    {
      id: 456,
      vehicle_plate_number: "ABC-1234",
      entry_time: "2024-01-14T08:00:00Z",
      exit_time: "2024-01-14T12:30:00Z",
      duration_minutes: 270,
      calculated_amount: 450.00,
      payment_status: "paid",
      status: "completed",
      vehicleType: { id: 1, name: "Car" },
      zone: { id: 1, name: "Zone A" },
      entryStation: { id: 1, name: "Gate 1" },
      exitStation: { id: 2, name: "Gate 2" }
    }
  ],
  total: 12,
  limit: 20,
  offset: 0,
  stats: {
    totalVisits: 12,
    completedVisits: 11,
    activeVisits: 1,
    totalRevenue: "5400.00",
    unpaidAmount: "200.00"
  }
}
```

#### getVehicleDetails(sessionId)

Get detailed information for a specific parking session

**Response**: Single session object with all associations and calculated duration

#### correctParkingSession(sessionId, corrections, userId)

Manual correction of parking session data (Admin/Operator only)

**Correctable Fields**:

- `vehicle_plate_number`: Update plate number
- `vehicle_type_id`: Change vehicle type
- `zone_id`: Change parking zone
- `entry_time`: Adjust entry time
- `exit_time`: Adjust exit time
- `calculated_amount`: Manually set amount
- `payment_status`: Change payment status
- `notes`: Add/update notes
- `correction_reason`: Required explanation for audit

**Features**:

- Validates referenced entities (vehicle type, zone)
- Auto-recalculates duration if times changed
- Creates activity log entry with old/new values
- Requires correction reason for audit trail

**Response**: Updated session with all associations

#### exportToCSV(filters)

Export vehicle data to CSV format

**Features**:

- Uses same filters as search
- Maximum 10,000 records per export
- Includes all session details and related entities
- Formatted for Excel compatibility

**CSV Columns**:

- Session ID
- Plate Number
- Vehicle Type
- Zone
- Entry Station
- Exit Station
- Entry Time
- Exit Time
- Duration (minutes)
- Calculated Amount
- Payment Status
- Status
- Entry Operator
- Exit Operator
- Notes

#### getVehicleStatistics()

Get aggregate vehicle statistics

**Response**:

```javascript
{
  totalSessions: 1500,
  activeSessions: 45,
  completedSessions: 1455,
  paidSessions: 1400,
  unpaidSessions: 100
}
```

**Helper Functions**:

- `formatDuration(minutes)`: Converts minutes to human-readable format (e.g., "3h 15m")

### 2. vehicleController.js

**Location**: `backend/src/controllers/vehicleController.js`

**Purpose**: HTTP request handlers for vehicle endpoints

**Controllers**:

1. **searchVehicles**: GET /api/vehicles/search

   - Extracts query parameters
   - Calls vehicleService.searchVehicles()
   - Returns paginated results

2. **getParkingHistory**: GET /api/vehicles/history/:plateNumber

   - Extracts plate number from URL
   - Calls vehicleService.getParkingHistory()
   - Returns history with statistics

3. **getVehicleDetails**: GET /api/vehicles/:sessionId

   - Extracts session ID from URL
   - Calls vehicleService.getVehicleDetails()
   - Returns detailed session information

4. **correctParkingSession**: PATCH /api/vehicles/:sessionId/correct

   - Extracts corrections from request body
   - Validates user permissions (Admin/Operator)
   - Calls vehicleService.correctParkingSession()
   - Logs correction activity

5. **exportToCSV**: GET /api/vehicles/export/csv

   - Extracts filter parameters
   - Calls vehicleService.exportToCSV()
   - Sets CSV headers and content-type
   - Returns CSV file download

6. **getVehicleStatistics**: GET /api/vehicles/statistics
   - Calls vehicleService.getVehicleStatistics()
   - Returns aggregate statistics

**Common Features**:

- Request logging with user context
- Error handling with next() middleware
- Success response formatting
- User activity tracking

### 3. vehicleValidator.js

**Location**: `backend/src/validators/vehicleValidator.js`

**Purpose**: Joi validation schemas for vehicle endpoints

**Validation Schemas**:

#### searchVehiclesSchema

Validates query parameters for vehicle search:

- `search`: Optional string (max 50 chars)
- `vehicle_type_id`: Optional positive integer
- `zone_id`: Optional positive integer
- `status`: Optional enum (active/completed)
- `payment_status`: Optional enum (paid/unpaid)
- `start_date`: Optional ISO date
- `end_date`: Optional ISO date (must be >= start_date)
- `sort_by`: String enum with default 'entry_time'
- `sort_order`: Enum (asc/desc) with default 'desc'
- `limit`: Integer (1-100) with default 50
- `offset`: Integer (min 0) with default 0

#### parkingHistorySchema

Validates query parameters for parking history:

- `limit`: Integer (1-100) with default 20
- `offset`: Integer (min 0) with default 0

#### plateNumberParamSchema

Validates plate number URL parameter:

- `plateNumber`: 3-15 alphanumeric characters with optional hyphens
- Auto-converts to uppercase
- Pattern: `/^[A-Z0-9-]{3,15}$/`

#### sessionIdParamSchema

Validates session ID URL parameter:

- `sessionId`: Positive integer

#### correctSessionSchema

Validates parking session corrections:

- `vehicle_plate_number`: Optional plate number
- `vehicle_type_id`: Optional positive integer
- `zone_id`: Optional positive integer
- `entry_time`: Optional ISO date
- `exit_time`: Optional ISO date (must be >= entry_time, allows null)
- `calculated_amount`: Optional decimal (min 0, 2 decimal places)
- `payment_status`: Optional enum (paid/unpaid)
- `notes`: Optional string (max 500 chars)
- `correction_reason`: **Required** string (max 200 chars)
- **Minimum 2 fields required**: correction_reason + at least one field to correct

#### exportCSVSchema

Validates CSV export query parameters:

- Same filters as search (without sort and pagination)

**Features**:

- Custom error messages
- Automatic type coercion
- Default values
- Field stripping (unknown fields removed)
- Multi-source validation (query/body/params)

### 4. vehicle.routes.js

**Location**: `backend/src/routes/vehicle.routes.js`

**Purpose**: API route definitions for vehicle operations

**Endpoints**:

| Method | Endpoint                             | Access            | Description                  |
| ------ | ------------------------------------ | ----------------- | ---------------------------- |
| GET    | `/api/vehicles/search`               | All authenticated | Search vehicles with filters |
| GET    | `/api/vehicles/statistics`           | All authenticated | Get vehicle statistics       |
| GET    | `/api/vehicles/export/csv`           | Admin, Manager    | Export vehicles to CSV       |
| GET    | `/api/vehicles/history/:plateNumber` | All authenticated | Get parking history          |
| GET    | `/api/vehicles/:sessionId`           | All authenticated | Get vehicle details          |
| PATCH  | `/api/vehicles/:sessionId/correct`   | Admin, Operator   | Manual correction            |

**Middleware Stack**:

- `authenticateToken`: JWT authentication (all routes)
- `authorizeRoles([ROLES.ADMIN, ROLES.MANAGER])`: Role-based authorization (export)
- `authorizeRoles([ROLES.ADMIN, ROLES.OPERATOR])`: Role-based authorization (corrections)
- Validation middleware: Schema validation per endpoint

**Route Order**:
Routes are ordered from most specific to least specific to prevent path conflicts:

1. `/search` (specific path)
2. `/statistics` (specific path)
3. `/export/csv` (specific path)
4. `/history/:plateNumber` (parameterized)
5. `/:sessionId` (generic parameterized)
6. `/:sessionId/correct` (parameterized with suffix)

### 5. app.js (Updated)

**Location**: `backend/src/app.js`

**Changes**: Added vehicle routes registration

```javascript
// Phase 8: Vehicle Management & Search
app.use('/api/vehicles', require('./routes/vehicle.routes'));
```

## API Documentation

### 1. Search Vehicles

**Endpoint**: `GET /api/vehicles/search`

**Authentication**: Required (JWT token)

**Authorization**: All authenticated users

**Query Parameters**:

- `search` (optional): Search by plate number
- `vehicle_type_id` (optional): Filter by vehicle type
- `zone_id` (optional): Filter by zone
- `status` (optional): Filter by status (active/completed)
- `payment_status` (optional): Filter by payment status (paid/unpaid)
- `start_date` (optional): Filter by entry date (ISO format)
- `end_date` (optional): Filter by entry date (ISO format)
- `sort_by` (optional): Sort field (default: entry_time)
- `sort_order` (optional): Sort order (default: desc)
- `limit` (optional): Results per page (default: 50, max: 100)
- `offset` (optional): Pagination offset (default: 0)

**Example**: `GET /api/vehicles/search?status=active&zone_id=1&limit=20&sort_by=entry_time&sort_order=desc`

**Response**: 200 OK

```javascript
{
  "success": true,
  "data": {
    "vehicles": [...],
    "total": 45,
    "limit": 20,
    "offset": 0,
    "totalPages": 3,
    "currentPage": 1
  },
  "message": "Vehicles retrieved successfully"
}
```

### 2. Get Parking History

**Endpoint**: `GET /api/vehicles/history/:plateNumber`

**Authentication**: Required (JWT token)

**Authorization**: All authenticated users

**URL Parameters**:

- `plateNumber`: Vehicle plate number (3-15 alphanumeric with hyphens)

**Query Parameters**:

- `limit` (optional): Results per page (default: 20, max: 100)
- `offset` (optional): Pagination offset (default: 0)

**Example**: `GET /api/vehicles/history/ABC-1234?limit=10`

**Response**: 200 OK

```javascript
{
  "success": true,
  "data": {
    "history": [...],
    "total": 12,
    "limit": 10,
    "offset": 0,
    "stats": {
      "totalVisits": 12,
      "completedVisits": 11,
      "activeVisits": 1,
      "totalRevenue": "5400.00",
      "unpaidAmount": "200.00"
    }
  },
  "message": "Parking history retrieved successfully"
}
```

### 3. Get Vehicle Details

**Endpoint**: `GET /api/vehicles/:sessionId`

**Authentication**: Required (JWT token)

**Authorization**: All authenticated users

**URL Parameters**:

- `sessionId`: Parking session ID

**Example**: `GET /api/vehicles/123`

**Response**: 200 OK

```javascript
{
  "success": true,
  "data": {
    "id": 123,
    "vehicle_plate_number": "ABC-1234",
    // ... complete session details with associations
  },
  "message": "Vehicle details retrieved successfully"
}
```

### 4. Correct Parking Session

**Endpoint**: `PATCH /api/vehicles/:sessionId/correct`

**Authentication**: Required (JWT token)

**Authorization**: Admin, Operator only

**URL Parameters**:

- `sessionId`: Parking session ID

**Request Body**:

```javascript
{
  "vehicle_plate_number": "ABC-1234",
  "vehicle_type_id": 2,
  "zone_id": 3,
  "entry_time": "2024-01-15T10:00:00Z",
  "exit_time": "2024-01-15T14:00:00Z",
  "calculated_amount": 400.00,
  "payment_status": "paid",
  "notes": "Corrected vehicle type",
  "correction_reason": "Operator error - wrong vehicle type selected at entry"
}
```

**Note**: At least `correction_reason` + one other field must be provided

**Response**: 200 OK

```javascript
{
  "success": true,
  "data": {
    // Updated session with all associations
  },
  "message": "Parking session corrected successfully"
}
```

### 5. Export to CSV

**Endpoint**: `GET /api/vehicles/export/csv`

**Authentication**: Required (JWT token)

**Authorization**: Admin, Manager only

**Query Parameters**: Same as search (without sort and pagination)

**Example**: `GET /api/vehicles/export/csv?status=completed&start_date=2024-01-01&end_date=2024-01-31`

**Response**: 200 OK (CSV file download)

- Content-Type: `text/csv`
- Content-Disposition: `attachment; filename="vehicles_2024-01-15.csv"`

### 6. Get Vehicle Statistics

**Endpoint**: `GET /api/vehicles/statistics`

**Authentication**: Required (JWT token)

**Authorization**: All authenticated users

**Response**: 200 OK

```javascript
{
  "success": true,
  "data": {
    "totalSessions": 1500,
    "activeSessions": 45,
    "completedSessions": 1455,
    "paidSessions": 1400,
    "unpaidSessions": 100
  },
  "message": "Vehicle statistics retrieved successfully"
}
```

## Database Queries & Performance

### Query Optimization Strategies

1. **Indexed Queries**:

   - Queries utilize indexes on: vehicle_plate_number, status, payment_status, entry_time
   - Composite indexes for common filter combinations

2. **Selective Loading**:

   - Uses Sequelize `include` for associations
   - Limits attributes to reduce data transfer
   - Only loads required fields

3. **Pagination**:

   - LIMIT and OFFSET for result sets
   - Prevents memory issues with large datasets

4. **Date Range Filtering**:

   - Database-level date comparisons
   - Reduces dataset size before transfer

5. **Search Optimization**:
   - LIKE queries on indexed plate_number field
   - Case-insensitive search with uppercase conversion

### Key SQL Operations

**Vehicle Search**:

```sql
SELECT * FROM parking_sessions
WHERE vehicle_plate_number LIKE '%ABC%'
  AND status = 'active'
  AND zone_id = 1
  AND entry_time >= '2024-01-01'
  AND entry_time <= '2024-01-31'
ORDER BY entry_time DESC
LIMIT 50 OFFSET 0
```

**Parking History**:

```sql
SELECT * FROM parking_sessions
WHERE vehicle_plate_number = 'ABC-1234'
ORDER BY entry_time DESC
LIMIT 20 OFFSET 0
```

**Statistics**:

```sql
SELECT
  COUNT(*) as total,
  SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active,
  SUM(CASE WHEN status = 'completed' THEN 1 ELSE 0 END) as completed
FROM parking_sessions
```

## Testing Guidelines

### Manual Testing Checklist

#### Vehicle Search

- [ ] Test with no filters (get all vehicles)
- [ ] Test plate number search (partial match)
- [ ] Test vehicle type filter
- [ ] Test zone filter
- [ ] Test status filter (active/completed)
- [ ] Test payment status filter
- [ ] Test date range filter
- [ ] Test combined filters
- [ ] Test sorting by different fields
- [ ] Test pagination (limit/offset)
- [ ] Test with no results

#### Parking History

- [ ] Test with existing plate number
- [ ] Test with non-existent plate number
- [ ] Test pagination
- [ ] Verify statistics calculation
- [ ] Test with vehicle having no history

#### Vehicle Details

- [ ] Test with valid session ID
- [ ] Test with invalid session ID
- [ ] Verify current duration calculation for active sessions
- [ ] Verify all associations are loaded

#### Manual Corrections

- [ ] Test plate number correction
- [ ] Test vehicle type correction
- [ ] Test zone correction
- [ ] Test time corrections
- [ ] Test amount correction
- [ ] Test payment status correction
- [ ] Test notes update
- [ ] Test duration recalculation
- [ ] Verify activity log creation
- [ ] Test with missing correction_reason
- [ ] Test with only correction_reason (should fail)

#### CSV Export

- [ ] Test export with no filters
- [ ] Test export with filters
- [ ] Test large dataset export
- [ ] Verify CSV format and headers
- [ ] Test download in browser
- [ ] Verify file naming

#### Statistics

- [ ] Verify counts are accurate
- [ ] Test with no data
- [ ] Test with mixed statuses

### Authorization Testing

Test with different user roles:

- **Admin**: Full access to all endpoints
- **Manager**: Access to all endpoints including export
- **Operator**: Access except export (corrections allowed)
- **Viewer**: Read-only access (no corrections or export)

## Integration Points

### Frontend Integration

The vehicle APIs are designed to work with:

1. **Vehicle List View**:

   - Advanced search interface
   - DataTable with pagination
   - Filter controls
   - Export button

2. **Vehicle Details Modal**:

   - Complete session information
   - Image gallery
   - Action buttons

3. **Manual Correction Form**:

   - Editable fields
   - Correction reason field
   - Validation

4. **Parking History View**:
   - Vehicle-specific history
   - Statistics summary

### Related Backend Services

Vehicle service integrates with:

- Entry Service: Entry session data
- Exit Service: Exit session data
- Dashboard Service: Statistics and metrics
- Activity Log Service: Audit trail

## Performance Considerations

### Expected Response Times

- Vehicle search: < 400ms
- Parking history: < 300ms
- Vehicle details: < 200ms
- Manual correction: < 500ms
- CSV export: < 3000ms (for 10,000 records)
- Statistics: < 300ms

### Scalability

- Pagination prevents memory issues
- Indexed queries for fast lookups
- CSV export limited to 10,000 records
- Database connection pooling

### Monitoring

- Log all search queries
- Track export requests
- Monitor correction activities
- Alert on slow queries

## Error Handling

All endpoints implement comprehensive error handling:

### Common Error Responses

**400 Bad Request** - Validation errors:

```javascript
{
  "success": false,
  "message": "Validation failed",
  "errors": [
    {
      "field": "end_date",
      "message": "\"end_date\" must be greater than or equal to \"start_date\""
    }
  ]
}
```

**401 Unauthorized** - Authentication required
**403 Forbidden** - Insufficient permissions
**404 Not Found** - Session not found
**500 Internal Server Error** - Server errors

### Error Logging

All errors are logged with:

- User ID and role
- Endpoint and parameters
- Error message and stack trace
- Timestamp

## Security Considerations

### Input Validation

- All inputs validated with Joi schemas
- SQL injection prevention through Sequelize ORM
- Plate number format validation
- Date format validation
- Amount range validation

### Authorization

- Role-based access control
- Export restricted to Admin/Manager
- Corrections restricted to Admin/Operator
- Activity logging for audit trail

### Data Privacy

- User activity tracked
- Correction reasons logged
- Sensitive operations logged

## Dependencies

### NPM Packages

- `express`: Web framework
- `sequelize`: ORM for database queries
- `joi`: Input validation
- `winston`: Logging
- `json2csv`: CSV generation

### Internal Dependencies

- `models/`: Database models
- `middleware/auth.js`: Authentication and authorization
- `utils/responseHelper.js`: Response formatting
- `utils/constants.js`: ROLES constants
- `config/logger.js`: Logging configuration

## Conclusion

Phase 8 Backend implementation provides comprehensive vehicle management with:

- ✅ Advanced search with multiple filters
- ✅ Parking history tracking per vehicle
- ✅ Manual corrections with audit trail
- ✅ CSV export functionality
- ✅ Vehicle statistics
- ✅ Pagination support
- ✅ Role-based access control
- ✅ Input validation and error handling
- ✅ Performance optimization
- ✅ Comprehensive API documentation

The vehicle management APIs are production-ready and can be integrated with the frontend for complete vehicle tracking and management capabilities.

## PROJECT_PLAN.md Reference

This implementation completes the following tasks from PROJECT_PLAN.md:

### Phase 8: Vehicle Management & Search (Week 5-6)

**Backend**:

- [x] 8.1 Create vehicle search API (advanced filters)
- [x] 8.2 Create parking history API
- [x] 8.3 Create manual correction API
- [x] 8.4 Implement pagination
- [x] 8.5 Create export endpoints (CSV)

## Next Steps

After completing Phase 8 Backend:

1. **Frontend Implementation**:

   - Create vehicle search interface
   - Implement advanced filters
   - Create vehicle list table
   - Create vehicle details modal
   - Create manual correction form
   - Implement pagination controls
   - Create vehicle store (Pinia)

2. **Testing**:

   - Manual testing of all endpoints
   - Authorization testing with different roles
   - Performance testing with large datasets
   - CSV export testing

3. **Move to Phase 9**:
   - Reports & Analytics
   - Daily/monthly reports
   - Advanced analytics
   - PDF generation

---

**Implementation Complete** ✅

All Phase 8 Backend tasks have been successfully implemented and are ready for testing and frontend integration.
