# Phase 4 Backend - API Endpoints Summary

## Base URL

```
http://localhost:5000/api/images
```

## Authentication

All endpoints require JWT authentication via Bearer token in Authorization header:

```
Authorization: Bearer YOUR_JWT_TOKEN
```

---

## Endpoints Overview

| #   | Method | Endpoint                 | Access            | Description                             |
| --- | ------ | ------------------------ | ----------------- | --------------------------------------- |
| 1   | POST   | `/upload`                | Operator, Admin   | Upload single image with optional OCR   |
| 2   | POST   | `/upload-multiple`       | Operator, Admin   | Upload multiple images (max 5) with OCR |
| 3   | GET    | `/:type/:date/:filename` | All authenticated | Retrieve image file                     |
| 4   | DELETE | `/:type/:date/:filename` | Admin             | Delete specific image                   |
| 5   | GET    | `/stats`                 | Admin             | Get storage statistics                  |
| 6   | POST   | `/cleanup`               | Admin             | Trigger manual cleanup                  |
| 7   | POST   | `/cleanup-orphaned`      | Admin             | Remove orphaned images                  |
| 8   | POST   | `/cleanup-by-date`       | Admin             | Clean images from specific date         |
| 9   | GET    | `/cleanup-status`        | Admin             | Get cleanup scheduler status            |
| 10  | GET    | `/ocr-status`            | Admin             | Get OCR service mode                    |
| 11  | POST   | `/archive`               | Admin             | Archive specific image                  |

---

## 1. Upload Single Image

**Endpoint:** `POST /api/images/upload`  
**Access:** Operator, Admin  
**Content-Type:** multipart/form-data

### Request

```bash
curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "file=@vehicle.jpg" \
  -F "type=entry" \
  -F "performOCR=true"
```

### Request Body

| Field      | Type    | Required | Values       | Description           |
| ---------- | ------- | -------- | ------------ | --------------------- |
| file       | File    | Yes      | JPG/PNG/HEIC | Image file (max 10MB) |
| type       | String  | Yes      | entry / exit | Image type            |
| performOCR | Boolean | No       | true / false | Enable OCR detection  |

### Success Response (201)

```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "imagePath": "entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg",
    "type": "entry",
    "originalName": "vehicle.jpg",
    "size": 2457600,
    "uploadedAt": "2026-01-13T10:30:00.000Z",
    "ocr": {
      "plateNumber": "ABC-1234",
      "confidence": 0.95,
      "rawText": "ABC-1234",
      "manualEntryRequired": false
    }
  }
}
```

### Error Responses

- **400:** No image file provided
- **400:** Invalid image type
- **400:** File too large (>10MB)
- **400:** Invalid file type (not JPG/PNG/HEIC)
- **401:** Unauthorized (no/invalid token)
- **403:** Forbidden (insufficient permissions)

---

## 2. Upload Multiple Images

**Endpoint:** `POST /api/images/upload-multiple`  
**Access:** Operator, Admin  
**Content-Type:** multipart/form-data

### Request

```bash
curl -X POST http://localhost:5000/api/images/upload-multiple \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "files=@front.jpg" \
  -F "files=@side.jpg" \
  -F "files=@rear.jpg" \
  -F "type=entry" \
  -F "performOCR=true"
```

### Request Body

| Field      | Type    | Required | Values       | Description                             |
| ---------- | ------- | -------- | ------------ | --------------------------------------- |
| files      | File[]  | Yes      | JPG/PNG/HEIC | Multiple image files (max 5, 10MB each) |
| type       | String  | Yes      | entry / exit | Image type                              |
| performOCR | Boolean | No       | true / false | Enable OCR on all images                |

### Success Response (201)

```json
{
  "success": true,
  "message": "Images upload completed",
  "data": {
    "totalFiles": 3,
    "successCount": 3,
    "failCount": 0,
    "type": "entry",
    "results": [
      {
        "originalName": "front.jpg",
        "success": true,
        "imagePath": "entry/2026-01-13/uuid1.jpg",
        "size": 2457600
      },
      {
        "originalName": "side.jpg",
        "success": true,
        "imagePath": "entry/2026-01-13/uuid2.jpg",
        "size": 1835000
      },
      {
        "originalName": "rear.jpg",
        "success": true,
        "imagePath": "entry/2026-01-13/uuid3.jpg",
        "size": 2100000
      }
    ],
    "imagePaths": [
      "entry/2026-01-13/uuid1.jpg",
      "entry/2026-01-13/uuid2.jpg",
      "entry/2026-01-13/uuid3.jpg"
    ],
    "uploadedAt": "2026-01-13T10:35:00.000Z",
    "ocr": {
      "plateNumber": "XYZ-5678",
      "confidence": 0.92,
      "detections": [
        {
          "plateNumber": "XYZ-5678",
          "confidence": 0.92,
          "rawText": "XYZ-5678"
        },
        {
          "plateNumber": "XYZ-5678",
          "confidence": 0.88,
          "rawText": "XYZ 5678"
        },
        {
          "plateNumber": "XYZ-5678",
          "confidence": 0.85,
          "rawText": "XYZ5678"
        }
      ],
      "manualEntryRequired": false
    }
  }
}
```

---

## 3. Get Image File

**Endpoint:** `GET /api/images/:type/:date/:filename`  
**Access:** All authenticated users

### Request

```bash
curl -X GET "http://localhost:5000/api/images/entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output downloaded-image.jpg
```

### URL Parameters

| Parameter | Type   | Values                 | Description                  |
| --------- | ------ | ---------------------- | ---------------------------- |
| type      | String | entry / exit / archive | Image type                   |
| date      | String | YYYY-MM-DD             | Date when image was uploaded |
| filename  | String | UUID.jpg               | Image filename (UUID format) |

### Success Response (200)

- **Content-Type:** image/jpeg
- **Body:** Binary image data

### Error Responses

- **400:** Invalid image type
- **400:** Invalid date format
- **400:** Invalid filename format
- **404:** Image not found
- **401:** Unauthorized

---

## 4. Delete Image

**Endpoint:** `DELETE /api/images/:type/:date/:filename`  
**Access:** Admin only

### Request

```bash
curl -X DELETE "http://localhost:5000/api/images/entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### URL Parameters

Same as "Get Image File"

### Success Response (200)

```json
{
  "success": true,
  "message": "Image deleted successfully",
  "data": {
    "imagePath": "entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg"
  }
}
```

---

## 5. Get Storage Statistics

**Endpoint:** `GET /api/images/stats`  
**Access:** Admin only

### Request

```bash
curl -X GET http://localhost:5000/api/images/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Success Response (200)

```json
{
  "success": true,
  "message": "Storage statistics retrieved successfully",
  "data": {
    "entry": {
      "totalImages": 1523,
      "totalSize": 4567890123,
      "totalSizeHuman": "4.25 GB"
    },
    "exit": {
      "totalImages": 1489,
      "totalSize": 4234567890,
      "totalSizeHuman": "3.94 GB"
    },
    "archive": {
      "totalImages": 345,
      "totalSize": 987654321,
      "totalSizeHuman": "941.90 MB"
    },
    "total": {
      "totalImages": 3357,
      "totalSize": 9790112334,
      "totalSizeHuman": "9.12 GB"
    }
  }
}
```

---

## 6. Trigger Manual Cleanup

**Endpoint:** `POST /api/images/cleanup`  
**Access:** Admin only  
**Content-Type:** application/json

### Request

```bash
# Dry run (preview only)
curl -X POST http://localhost:5000/api/images/cleanup \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dryRun": true}'

# Actual cleanup
curl -X POST http://localhost:5000/api/images/cleanup \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dryRun": false}'
```

### Request Body

| Field  | Type    | Required | Default | Description                                 |
| ------ | ------- | -------- | ------- | ------------------------------------------- |
| dryRun | Boolean | No       | false   | If true, only reports what would be deleted |

### Success Response (200)

```json
{
  "success": true,
  "message": "Cleanup process completed",
  "data": {
    "success": true,
    "message": "Cleanup completed successfully",
    "imagesProcessed": 45,
    "imagesArchived": 43,
    "imagesFailed": 2,
    "duration": 5432,
    "isDryRun": false,
    "failedImages": [
      {
        "path": "entry/2025-12-01/uuid1.jpg",
        "error": "File not found"
      },
      {
        "path": "exit/2025-12-01/uuid2.jpg",
        "error": "Permission denied"
      }
    ]
  }
}
```

---

## 7. Clean Orphaned Images

**Endpoint:** `POST /api/images/cleanup-orphaned`  
**Access:** Admin only

### Request

```bash
curl -X POST http://localhost:5000/api/images/cleanup-orphaned \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Success Response (200)

```json
{
  "success": true,
  "message": "Orphaned images cleanup completed",
  "data": {
    "success": true,
    "message": "Orphaned images cleanup completed",
    "totalImages": 1523,
    "referencedImages": 1498,
    "orphanedDeleted": 25,
    "failed": 0
  }
}
```

---

## 8. Clean Images by Date

**Endpoint:** `POST /api/images/cleanup-by-date`  
**Access:** Admin only  
**Content-Type:** application/json

### Request

```bash
# Clean specific type
curl -X POST http://localhost:5000/api/images/cleanup-by-date \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"date": "2025-12-01", "type": "entry"}'

# Clean all types
curl -X POST http://localhost:5000/api/images/cleanup-by-date \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"date": "2025-12-01"}'
```

### Request Body

| Field | Type   | Required | Values       | Description                    |
| ----- | ------ | -------- | ------------ | ------------------------------ |
| date  | String | Yes      | YYYY-MM-DD   | Date to clean                  |
| type  | String | No       | entry / exit | Specific type or omit for both |

### Success Response (200)

```json
{
  "success": true,
  "message": "Date-specific cleanup completed",
  "data": {
    "success": true,
    "message": "Cleanup completed for 2025-12-01",
    "date": "2025-12-01",
    "type": "entry",
    "imagesArchived": 12,
    "imagesFailed": 0
  }
}
```

---

## 9. Get Cleanup Status

**Endpoint:** `GET /api/images/cleanup-status`  
**Access:** Admin only

### Request

```bash
curl -X GET http://localhost:5000/api/images/cleanup-status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Success Response (200)

```json
{
  "success": true,
  "message": "Cleanup status retrieved successfully",
  "data": {
    "isRunning": false,
    "lastRunTime": "2026-01-13T02:00:00.000Z",
    "nextRunTime": "2026-01-14T02:00:00.000Z",
    "retentionDays": 30,
    "schedulerActive": true
  }
}
```

---

## 10. Get OCR Status

**Endpoint:** `GET /api/images/ocr-status`  
**Access:** Admin only

### Request

```bash
curl -X GET http://localhost:5000/api/images/ocr-status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Success Response (200)

```json
{
  "success": true,
  "message": "OCR status retrieved successfully",
  "data": {
    "mode": "MOCK",
    "googleVisionConfigured": false,
    "confidenceThreshold": 0.7,
    "availablePatterns": ["ABC-1234", "AB-1234"]
  }
}
```

**With Google Vision:**

```json
{
  "success": true,
  "message": "OCR status retrieved successfully",
  "data": {
    "mode": "GOOGLE_VISION",
    "googleVisionConfigured": true,
    "projectId": "your-project-id",
    "confidenceThreshold": 0.7,
    "availablePatterns": ["ABC-1234", "AB-1234"]
  }
}
```

---

## 11. Archive Image

**Endpoint:** `POST /api/images/archive`  
**Access:** Admin only  
**Content-Type:** application/json

### Request

```bash
curl -X POST http://localhost:5000/api/images/archive \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"imagePath": "entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg"}'
```

### Request Body

| Field     | Type   | Required | Description                       |
| --------- | ------ | -------- | --------------------------------- |
| imagePath | String | Yes      | Relative path of image to archive |

### Success Response (200)

```json
{
  "success": true,
  "message": "Image archived successfully",
  "data": {
    "originalPath": "entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg",
    "archivedPath": "archive/entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg"
  }
}
```

---

## Common Error Responses

### 400 Bad Request

```json
{
  "success": false,
  "message": "Validation Error",
  "error": "Invalid image type. Must be entry or exit"
}
```

### 401 Unauthorized

```json
{
  "success": false,
  "message": "Authentication Error",
  "error": "No token provided"
}
```

### 403 Forbidden

```json
{
  "success": false,
  "message": "Authorization Error",
  "error": "Insufficient permissions. Required: admin"
}
```

### 404 Not Found

```json
{
  "success": false,
  "message": "Not Found",
  "error": "Image not found"
}
```

### 500 Internal Server Error

```json
{
  "success": false,
  "message": "Internal Server Error",
  "error": "Failed to process image"
}
```

---

## Postman Collection

Import this JSON to test all endpoints:

```json
{
  "info": {
    "name": "Phase 4 - Image Processing API",
    "schema": "https://schema.getpostman.com/json/collection/v2.1.0/collection.json"
  },
  "item": [
    {
      "name": "Upload Single Image",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{token}}"
          }
        ],
        "body": {
          "mode": "formdata",
          "formdata": [
            {
              "key": "file",
              "type": "file",
              "src": "vehicle.jpg"
            },
            {
              "key": "type",
              "value": "entry",
              "type": "text"
            },
            {
              "key": "performOCR",
              "value": "true",
              "type": "text"
            }
          ]
        },
        "url": {
          "raw": "{{baseUrl}}/api/images/upload",
          "host": ["{{baseUrl}}"],
          "path": ["api", "images", "upload"]
        }
      }
    },
    {
      "name": "Get Storage Stats",
      "request": {
        "method": "GET",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{token}}"
          }
        ],
        "url": {
          "raw": "{{baseUrl}}/api/images/stats",
          "host": ["{{baseUrl}}"],
          "path": ["api", "images", "stats"]
        }
      }
    },
    {
      "name": "Trigger Cleanup (Dry Run)",
      "request": {
        "method": "POST",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{token}}"
          },
          {
            "key": "Content-Type",
            "value": "application/json"
          }
        ],
        "body": {
          "mode": "raw",
          "raw": "{\n  \"dryRun\": true\n}"
        },
        "url": {
          "raw": "{{baseUrl}}/api/images/cleanup",
          "host": ["{{baseUrl}}"],
          "path": ["api", "images", "cleanup"]
        }
      }
    },
    {
      "name": "Get OCR Status",
      "request": {
        "method": "GET",
        "header": [
          {
            "key": "Authorization",
            "value": "Bearer {{token}}"
          }
        ],
        "url": {
          "raw": "{{baseUrl}}/api/images/ocr-status",
          "host": ["{{baseUrl}}"],
          "path": ["api", "images", "ocr-status"]
        }
      }
    }
  ],
  "variable": [
    {
      "key": "baseUrl",
      "value": "http://localhost:5000"
    },
    {
      "key": "token",
      "value": "YOUR_JWT_TOKEN_HERE"
    }
  ]
}
```

---

## Testing Workflow

1. **Login to get JWT token:**

   ```bash
   curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"admin","password":"admin123"}'
   ```

2. **Check OCR status:**

   ```bash
   curl -X GET http://localhost:5000/api/images/ocr-status \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

3. **Upload test image:**

   ```bash
   curl -X POST http://localhost:5000/api/images/upload \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -F "file=@test.jpg" \
     -F "type=entry" \
     -F "performOCR=true"
   ```

4. **Check storage stats:**

   ```bash
   curl -X GET http://localhost:5000/api/images/stats \
     -H "Authorization: Bearer YOUR_TOKEN"
   ```

5. **Test cleanup (dry run):**
   ```bash
   curl -X POST http://localhost:5000/api/images/cleanup \
     -H "Authorization: Bearer YOUR_TOKEN" \
     -H "Content-Type: application/json" \
     -d '{"dryRun": true}'
   ```

---

## Rate Limiting

All endpoints respect global rate limits:

- **Window:** 15 minutes
- **Max Requests:** 100 per IP

Upload endpoints have additional limits:

- **Single Upload:** Max 10MB per file
- **Multiple Upload:** Max 5 files, 10MB each

---

## Notes

1. **Image Paths:**

   - Format: `type/YYYY-MM-DD/uuid.jpg`
   - Example: `entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg`

2. **OCR Confidence:**

   - Threshold: 70%
   - Below 70%: `manualEntryRequired: true`
   - Above 70%: Auto-fill license plate

3. **Cleanup:**

   - Automatic: Daily at 2:00 AM
   - Manual: Anytime via API
   - Retention: 30 days (configurable)

4. **Storage:**
   - Compression: 80% JPEG quality
   - Max Resolution: 1920x1080
   - Format: Progressive JPEG

---

**Last Updated:** January 13, 2026  
**Phase:** 4 - Image Processing & Vehicle Recognition  
**Total Endpoints:** 11
