# Phase 2 API Testing Guide

## Setup

1. Ensure database is running and migrations are complete
2. Start the backend server: `npm run dev`
3. Use Postman, Thunder Client, or curl for testing

## Authentication Endpoints

### 1. Login
```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "admin@example.com",
  "password": "admin123"
}
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "user": {
      "id": 1,
      "username": "admin",
      "email": "admin@example.com",
      "role": "admin",
      "assigned_station_id": null,
      "is_active": true
    },
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Login successful",
  "timestamp": "2024-01-13T10:30:00.000Z"
}
```

**Rate Limit Test**: Try 6 login attempts within 15 minutes
```json
{
  "success": false,
  "error": "Too many login attempts, please try again after 15 minutes"
}
```

### 2. Refresh Token
```http
POST http://localhost:3000/api/auth/refresh
Content-Type: application/json

{
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
  },
  "message": "Token refreshed successfully"
}
```

### 3. Get Profile
```http
GET http://localhost:3000/api/auth/profile
Authorization: Bearer <accessToken>
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": 1,
    "username": "admin",
    "email": "admin@example.com",
    "role": "admin",
    "assigned_station_id": null,
    "is_active": true,
    "created_at": "2024-01-13T10:00:00.000Z"
  },
  "message": "User profile retrieved successfully"
}
```

### 4. Change Password (User Self-Service)
```http
POST http://localhost:3000/api/auth/change-password
Authorization: Bearer <accessToken>
Content-Type: application/json

{
  "currentPassword": "admin123",
  "newPassword": "newpassword123",
  "confirmPassword": "newpassword123"
}
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": null,
  "message": "Password changed successfully"
}
```

### 5. Reset User Password (Admin Only)
```http
POST http://localhost:3000/api/auth/reset-password/2
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{
  "newPassword": "resetpassword123",
  "confirmPassword": "resetpassword123"
}
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": null,
  "message": "User password reset successfully"
}
```

### 6. Logout
```http
POST http://localhost:3000/api/auth/logout
Authorization: Bearer <accessToken>
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": null,
  "message": "Logged out successfully"
}
```

## User Management Endpoints

### 1. Create User (Admin Only)
```http
POST http://localhost:3000/api/users
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{
  "username": "operator1",
  "email": "operator1@example.com",
  "password": "password123",
  "role": "operator",
  "assigned_station_id": 1,
  "is_active": true
}
```

**Expected Response (201)**:
```json
{
  "success": true,
  "data": {
    "id": 2,
    "username": "operator1",
    "email": "operator1@example.com",
    "role": "operator",
    "assigned_station_id": 1,
    "is_active": true,
    "created_at": "2024-01-13T10:45:00.000Z",
    "updated_at": "2024-01-13T10:45:00.000Z"
  },
  "message": "User created successfully"
}
```

**Non-Admin Attempt (403)**:
```json
{
  "success": false,
  "error": "Forbidden: Admin access required"
}
```

### 2. Get All Users (with Pagination)
```http
GET http://localhost:3000/api/users?page=1&limit=10&role=operator&search=operator
Authorization: Bearer <adminAccessToken>
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "users": [
      {
        "id": 2,
        "username": "operator1",
        "email": "operator1@example.com",
        "role": "operator",
        "assigned_station_id": 1,
        "is_active": true,
        "assignedStation": {
          "id": 1,
          "name": "Main Entrance",
          "location": "Building A"
        }
      }
    ],
    "pagination": {
      "total": 1,
      "page": 1,
      "limit": 10,
      "totalPages": 1
    }
  },
  "message": "Users retrieved successfully"
}
```

### 3. Get User by ID
```http
GET http://localhost:3000/api/users/2
Authorization: Bearer <adminAccessToken>
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": 2,
    "username": "operator1",
    "email": "operator1@example.com",
    "role": "operator",
    "assigned_station_id": 1,
    "is_active": true,
    "assignedStation": {
      "id": 1,
      "name": "Main Entrance",
      "location": "Building A"
    }
  },
  "message": "User retrieved successfully"
}
```

### 4. Update User
```http
PUT http://localhost:3000/api/users/2
Authorization: Bearer <adminAccessToken>
Content-Type: application/json

{
  "email": "newemail@example.com",
  "assigned_station_id": 2,
  "is_active": false
}
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "id": 2,
    "username": "operator1",
    "email": "newemail@example.com",
    "role": "operator",
    "assigned_station_id": 2,
    "is_active": false,
    "updated_at": "2024-01-13T11:00:00.000Z"
  },
  "message": "User updated successfully"
}
```

### 5. Delete User (Soft Delete)
```http
DELETE http://localhost:3000/api/users/2
Authorization: Bearer <adminAccessToken>
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "message": "User deleted successfully"
  },
  "message": "User deleted successfully"
}
```

### 6. Permanently Delete User
```http
DELETE http://localhost:3000/api/users/2/permanent
Authorization: Bearer <adminAccessToken>
```

**Expected Response (200)**:
```json
{
  "success": true,
  "data": {
    "message": "User permanently deleted"
  },
  "message": "User permanently deleted"
}
```

## Error Responses

### 401 Unauthorized
```json
{
  "success": false,
  "error": "No token provided",
  "message": "Authentication required",
  "timestamp": "2024-01-13T10:30:00.000Z"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "error": "Forbidden: Admin access required",
  "message": "You do not have permission to perform this action",
  "timestamp": "2024-01-13T10:30:00.000Z"
}
```

### 404 Not Found
```json
{
  "success": false,
  "error": "User not found",
  "message": "The requested resource was not found",
  "timestamp": "2024-01-13T10:30:00.000Z"
}
```

### 409 Conflict
```json
{
  "success": false,
  "error": "Email already exists",
  "message": "A user with this email already exists",
  "timestamp": "2024-01-13T10:30:00.000Z"
}
```

### 422 Validation Error
```json
{
  "success": false,
  "error": "Validation failed",
  "message": "Email is required",
  "timestamp": "2024-01-13T10:30:00.000Z"
}
```

### 429 Rate Limit Exceeded
```json
{
  "success": false,
  "error": "Too many login attempts, please try again after 15 minutes",
  "timestamp": "2024-01-13T10:30:00.000Z"
}
```

## Testing Checklist

### Authentication Flow
- [ ] Login with valid credentials
- [ ] Login with invalid credentials (should fail)
- [ ] Login with inactive user (should fail)
- [ ] Rate limiting on login (5 attempts)
- [ ] Refresh access token with valid refresh token
- [ ] Refresh with expired refresh token (should fail)
- [ ] Get user profile with valid token
- [ ] Get user profile with invalid token (should fail)
- [ ] Change password with correct current password
- [ ] Change password with incorrect current password (should fail)
- [ ] Rate limiting on password change (5 attempts)
- [ ] Admin reset user password
- [ ] Non-admin reset user password (should fail)
- [ ] Logout successfully

### User Management Flow
- [ ] Admin creates new user
- [ ] Non-admin creates user (should fail)
- [ ] Create user with duplicate email (should fail)
- [ ] Create user with duplicate username (should fail)
- [ ] Admin gets all users with pagination
- [ ] Operator gets users (limited view)
- [ ] Admin gets user by ID
- [ ] User gets own profile by ID
- [ ] User gets other user's profile (should fail)
- [ ] Admin updates any user
- [ ] User updates own profile (limited fields)
- [ ] User updates other user's profile (should fail)
- [ ] User changes own role (should fail)
- [ ] Admin deletes user
- [ ] Admin deletes self (should fail)
- [ ] Non-admin deletes user (should fail)
- [ ] Admin permanently deletes user

### Activity Logging
- [ ] Login event logged
- [ ] Failed login logged
- [ ] Password change logged
- [ ] User creation logged
- [ ] User update logged
- [ ] User deletion logged

## Postman Collection Import

You can import this as a Postman collection for easier testing:

```json
{
  "info": {
    "name": "Car Parking System - Phase 2 Auth & Users",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:3000",
      "type": "string"
    },
    {
      "key": "accessToken",
      "value": "",
      "type": "string"
    },
    {
      "key": "refreshToken",
      "value": "",
      "type": "string"
    }
  ]
}
```

## Notes

1. Always use the `Authorization: Bearer <token>` header for protected routes
2. The refresh token is also set as an httpOnly cookie
3. All timestamps are in ISO 8601 format (UTC)
4. Rate limiting counters reset after the time window expires
5. Activity logs are automatically created for all authentication and user management operations
