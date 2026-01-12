# Phase 3 Testing Guide

## Quick Test Checklist

Before testing, ensure:

- Backend is running: `npm run dev` in `/backend` folder
- Database is synchronized: Migrations have run successfully
- Authentication token from Phase 2 login is available
- Postman/Thunder Client is configured with Authorization header

---

## Authentication Setup (Required for Admin Endpoints)

### 1. Get Admin Token

```
POST http://localhost:5000/api/auth/login
Content-Type: application/json

{
  "email": "admin@parking.com",
  "password": "admin123"
}
```

**Response:**

```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGc...",
    "refreshToken": "eyJhbGc...",
    "user": {
      "id": 1,
      "email": "admin@parking.com",
      "role": "admin"
    }
  }
}
```

### 2. Set Authorization Header

In Postman/Thunder Client, add to every request:

```
Authorization: Bearer <accessToken>
```

---

## Test Scenarios (In Order)

### Phase 3.1: Vehicle Types APIs

#### Test 1.1: Get All Vehicle Types (No Auth Required)

```
GET http://localhost:5000/api/vehicle-types
```

Expected: 6 vehicle types (from seed migration)

#### Test 1.2: Get Specific Vehicle Type

```
GET http://localhost:5000/api/vehicle-types/1
```

Expected: Single vehicle type object

#### Test 1.3: Create Vehicle Type (Admin Only)

```
POST http://localhost:5000/api/vehicle-types
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "name": "Electric Vehicle",
  "hourly_rate": 15.50
}
```

Expected: 201 Created with new vehicle type

#### Test 1.4: Update Vehicle Type (Admin Only)

```
PUT http://localhost:5000/api/vehicle-types/1
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "name": "Updated Motorcycle",
  "hourly_rate": 12.00
}
```

Expected: 200 OK with updated vehicle type

#### Test 1.5: Soft Delete Vehicle Type (Admin Only)

```
DELETE http://localhost:5000/api/vehicle-types/1
Authorization: Bearer <adminToken>
```

Expected: 200 OK with soft delete confirmation

#### Test 1.6: Permanent Delete Vehicle Type (Admin Only)

```
DELETE http://localhost:5000/api/vehicle-types/1/permanent
Authorization: Bearer <adminToken>
```

Expected: 200 OK with permanent delete confirmation

---

### Phase 3.2: Parking Zones APIs

#### Test 2.1: Get All Parking Zones (No Auth Required)

```
GET http://localhost:5000/api/zones
```

Expected: Empty array or existing zones

#### Test 2.2: Get Specific Zone

```
GET http://localhost:5000/api/zones/1
```

Expected: Single zone object

#### Test 2.3: Create Parking Zone (Admin Only)

```
POST http://localhost:5000/api/zones
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "name": "Downtown Zone",
  "capacity": 100,
  "description": "Main parking zone in downtown area"
}
```

Expected: 201 Created with new zone

#### Test 2.4: Update Parking Zone (Admin Only)

```
PUT http://localhost:5000/api/zones/1
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "name": "Downtown Premium Zone",
  "capacity": 150
}
```

Expected: 200 OK with updated zone

#### Test 2.5: Soft Delete Zone

```
DELETE http://localhost:5000/api/zones/1
Authorization: Bearer <adminToken>
```

Expected: 200 OK

#### Test 2.6: Hard Delete Zone

```
DELETE http://localhost:5000/api/zones/1/permanent
Authorization: Bearer <adminToken>
```

Expected: 200 OK or error if active sessions exist

---

### Phase 3.3: Parking Stations APIs

#### Test 3.1: Get All Stations (No Auth Required)

```
GET http://localhost:5000/api/stations
```

Expected: Empty array or existing stations

#### Test 3.2: Create Parking Station (Admin Only)

```
POST http://localhost:5000/api/stations
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "name": "Entry Gate 1",
  "zone_id": 1,
  "type": "entry",
  "latitude": 40.7128,
  "longitude": -74.0060
}
```

Expected: 201 Created with new station

#### Test 3.3: Get Specific Station

```
GET http://localhost:5000/api/stations/1
```

Expected: Single station object with zone data

#### Test 3.4: Update Station (Admin Only)

```
PUT http://localhost:5000/api/stations/1
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "name": "Updated Entry Gate 1",
  "type": "exit"
}
```

Expected: 200 OK with updated station

#### Test 3.5: Soft Delete Station

```
DELETE http://localhost:5000/api/stations/1
Authorization: Bearer <adminToken>
```

Expected: 200 OK

---

### Phase 3.4: System Settings APIs

#### Test 4.1: Get All Settings (Public Access)

```
GET http://localhost:5000/api/settings
```

Expected: Empty array or existing settings

#### Test 4.2: Get Specific Setting

```
GET http://localhost:5000/api/settings/grace_period_minutes
```

Expected: Single setting or 404 if not found

#### Test 4.3: Create System Setting (Admin Only)

```
POST http://localhost:5000/api/settings
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "key": "grace_period_minutes",
  "value": "15",
  "description": "Grace period before parking charge begins"
}
```

Expected: 201 Created

#### Test 4.4: Update System Setting (Admin Only)

```
PUT http://localhost:5000/api/settings/grace_period_minutes
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "value": "20",
  "description": "Updated grace period"
}
```

Expected: 200 OK with updated setting

#### Test 4.5: Delete System Setting (Admin Only)

```
DELETE http://localhost:5000/api/settings/grace_period_minutes
Authorization: Bearer <adminToken>
```

Expected: 200 OK

---

### Phase 3.5: Rate Management APIs

#### Test 5.1: Get All Rates (Public Access)

```
GET http://localhost:5000/api/rates
```

Expected: All vehicle types with their rates

#### Test 5.2: Get Rate for Specific Vehicle Type

```
GET http://localhost:5000/api/rates/1
```

Expected: Single rate object for vehicle type ID 1

#### Test 5.3: Update Rate (Admin Only)

```
PUT http://localhost:5000/api/rates/1
Authorization: Bearer <adminToken>
Content-Type: application/json

{
  "hourly_rate": 12.50
}
```

Expected: 200 OK with updated rate + auto-created RateHistory

#### Test 5.4: Get Rate History (Public Access)

```
GET http://localhost:5000/api/rates/history?page=1&limit=10
```

Expected: Paginated list of rate changes

---

## Error Scenarios to Test

### Invalid Vehicle Type ID

```
GET http://localhost:5000/api/vehicle-types/999
```

Expected: 404 Not Found

### Missing Required Field

```
POST http://localhost:5000/api/vehicle-types
Authorization: Bearer <adminToken>

{
  "name": "Car"
  // Missing hourly_rate
}
```

Expected: 400 Validation Error

### Duplicate Vehicle Type Name

```
POST http://localhost:5000/api/vehicle-types
Authorization: Bearer <adminToken>

{
  "name": "Car",  // Already exists
  "hourly_rate": 30.00
}
```

Expected: 400 Duplicate error

### Unauthorized Access (No Auth Token)

```
POST http://localhost:5000/api/vehicle-types
{
  "name": "New Type",
  "hourly_rate": 20.00
}
```

Expected: 401 Unauthorized

### Non-Admin Access (Admin Only Endpoint)

```
POST http://localhost:5000/api/vehicle-types
Authorization: Bearer <userToken>  // Regular user token

{
  "name": "New Type",
  "hourly_rate": 20.00
}
```

Expected: 403 Forbidden

---

## Performance Verification

### Test Pagination

```
GET http://localhost:5000/api/vehicle-types?page=1&limit=5
```

### Test Sorting (if implemented)

```
GET http://localhost:5000/api/zones?sortBy=name&sortOrder=asc
```

### Test Search Filters

```
GET http://localhost:5000/api/settings?search=grace
```

---

## Database Verification

To verify data was created in database:

```sql
-- Check vehicle types
SELECT * FROM vehicle_types WHERE is_active = true;

-- Check zones
SELECT * FROM parking_zones WHERE is_active = true;

-- Check stations
SELECT * FROM parking_stations WHERE is_active = true;

-- Check settings
SELECT * FROM system_settings;

-- Check rate history
SELECT * FROM rate_history ORDER BY created_at DESC LIMIT 10;
```

---

## Common Issues & Solutions

### Issue: 404 on GET endpoints

**Solution:** Ensure data exists in database. Use POST to create data first.

### Issue: 401 Unauthorized

**Solution:** Get fresh admin token from login endpoint and add to Authorization header.

### Issue: 403 Forbidden

**Solution:** Ensure you're using admin token, not regular user token. Check role in token.

### Issue: 400 Validation Error

**Solution:** Check request body format matches schema. Review error details in response.

### Issue: Database locked error

**Solution:** Ensure previous transactions are committed. Restart server if needed.

---

## Success Criteria

✅ All 26 endpoints responding correctly
✅ Pagination working for list endpoints
✅ Validation errors returned for invalid input
✅ RBAC properly restricting admin endpoints
✅ RateHistory auto-created on rate updates
✅ Soft/hard delete functioning as expected
✅ Database data persisting correctly

---

**Phase 3 Testing: Ready to Begin! 🚀**
