# Phase 4 Backend - Testing Commands

This file contains ready-to-use commands for testing all Phase 4 endpoints.

---

## Prerequisites

### 1. Get JWT Token

First, login to get your JWT access token:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"admin\",\"password\":\"admin123\"}"
```

**Copy the `accessToken` from the response and replace `YOUR_TOKEN` in commands below.**

---

### 2. Create Test Image

Create a test image file (any small image will work):

```bash
# Windows (PowerShell)
echo "Test image content" > test-vehicle.jpg

# Linux/Mac
echo "Test image content" > test-vehicle.jpg
```

Or use any real vehicle image you have.

---

## Test Commands

### 1. Check OCR Status

Verify OCR service is running (should show MOCK mode):

```bash
curl -X GET http://localhost:5000/api/images/ocr-status \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "OCR status retrieved successfully",
  "data": {
    "mode": "MOCK",
    "googleVisionConfigured": false,
    "confidenceThreshold": 0.7
  }
}
```

---

### 2. Check Cleanup Status

Verify cleanup scheduler is running:

```bash
curl -X GET http://localhost:5000/api/images/cleanup-status \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Cleanup status retrieved successfully",
  "data": {
    "isRunning": false,
    "lastRunTime": null,
    "nextRunTime": "2026-01-14T02:00:00.000Z",
    "retentionDays": 30,
    "schedulerActive": true
  }
}
```

---

### 3. Upload Single Image WITHOUT OCR

```bash
curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test-vehicle.jpg" \
  -F "type=entry" \
  -F "performOCR=false"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "imagePath": "entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg",
    "type": "entry",
    "originalName": "test-vehicle.jpg",
    "size": 23,
    "uploadedAt": "2026-01-13T10:30:00.000Z"
  }
}
```

---

### 4. Upload Single Image WITH OCR

```bash
curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test-vehicle.jpg" \
  -F "type=entry" \
  -F "performOCR=true"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Image uploaded successfully",
  "data": {
    "imagePath": "entry/2026-01-13/661f9511-f3ac-52e5-b827-557766551111.jpg",
    "type": "entry",
    "originalName": "test-vehicle.jpg",
    "size": 23,
    "uploadedAt": "2026-01-13T10:35:00.000Z",
    "ocr": {
      "plateNumber": "ABC-1234",
      "confidence": 0.95,
      "rawText": "ABC-1234",
      "manualEntryRequired": false
    }
  }
}
```

---

### 5. Upload Multiple Images

```bash
curl -X POST http://localhost:5000/api/images/upload-multiple \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "files=@test-vehicle.jpg" \
  -F "files=@test-vehicle.jpg" \
  -F "files=@test-vehicle.jpg" \
  -F "type=exit" \
  -F "performOCR=true"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Images upload completed",
  "data": {
    "totalFiles": 3,
    "successCount": 3,
    "failCount": 0,
    "type": "exit",
    "results": [
      {
        "originalName": "test-vehicle.jpg",
        "success": true,
        "imagePath": "exit/2026-01-13/uuid1.jpg",
        "size": 23
      },
      {
        "originalName": "test-vehicle.jpg",
        "success": true,
        "imagePath": "exit/2026-01-13/uuid2.jpg",
        "size": 23
      },
      {
        "originalName": "test-vehicle.jpg",
        "success": true,
        "imagePath": "exit/2026-01-13/uuid3.jpg",
        "size": 23
      }
    ],
    "imagePaths": [
      "exit/2026-01-13/uuid1.jpg",
      "exit/2026-01-13/uuid2.jpg",
      "exit/2026-01-13/uuid3.jpg"
    ],
    "uploadedAt": "2026-01-13T10:40:00.000Z",
    "ocr": {
      "plateNumber": "XYZ-5678",
      "confidence": 0.92,
      "detections": [
        {
          "plateNumber": "XYZ-5678",
          "confidence": 0.92
        },
        {
          "plateNumber": "DEF-9012",
          "confidence": 0.88
        },
        {
          "plateNumber": "GHI-3456",
          "confidence": 0.85
        }
      ],
      "manualEntryRequired": false
    }
  }
}
```

---

### 6. Get Storage Statistics

```bash
curl -X GET http://localhost:5000/api/images/stats \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Storage statistics retrieved successfully",
  "data": {
    "entry": {
      "totalImages": 2,
      "totalSize": 46,
      "totalSizeHuman": "46 B"
    },
    "exit": {
      "totalImages": 3,
      "totalSize": 69,
      "totalSizeHuman": "69 B"
    },
    "archive": {
      "totalImages": 0,
      "totalSize": 0,
      "totalSizeHuman": "0 B"
    },
    "total": {
      "totalImages": 5,
      "totalSize": 115,
      "totalSizeHuman": "115 B"
    }
  }
}
```

---

### 7. Retrieve Image

**Note:** Replace the path with actual path from upload response.

```bash
curl -X GET "http://localhost:5000/api/images/entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  --output downloaded-image.jpg
```

**Expected:** Image file saved as `downloaded-image.jpg`

---

### 8. Cleanup - Dry Run

Preview what would be cleaned without actually deleting:

```bash
curl -X POST http://localhost:5000/api/images/cleanup \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"dryRun\":true}"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Cleanup process completed",
  "data": {
    "success": true,
    "message": "Dry run completed",
    "imagesProcessed": 0,
    "imagesArchived": 0,
    "imagesFailed": 0,
    "duration": 125,
    "isDryRun": true
  }
}
```

---

### 9. Cleanup - Actual

Actually clean up old images:

```bash
curl -X POST http://localhost:5000/api/images/cleanup \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"dryRun\":false}"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Cleanup process completed",
  "data": {
    "success": true,
    "message": "Cleanup completed successfully",
    "imagesProcessed": 0,
    "imagesArchived": 0,
    "imagesFailed": 0,
    "duration": 150,
    "isDryRun": false
  }
}
```

---

### 10. Clean Orphaned Images

Remove images that are not referenced in the database:

```bash
curl -X POST http://localhost:5000/api/images/cleanup-orphaned \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Orphaned images cleanup completed",
  "data": {
    "success": true,
    "message": "Orphaned images cleanup completed",
    "totalImages": 5,
    "referencedImages": 0,
    "orphanedDeleted": 5,
    "failed": 0
  }
}
```

---

### 11. Clean Images by Date

Clean all images from a specific date:

```bash
curl -X POST http://localhost:5000/api/images/cleanup-by-date \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"date\":\"2026-01-13\",\"type\":\"entry\"}"
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Date-specific cleanup completed",
  "data": {
    "success": true,
    "message": "Cleanup completed for 2026-01-13",
    "date": "2026-01-13",
    "type": "entry",
    "imagesArchived": 2,
    "imagesFailed": 0
  }
}
```

---

### 12. Archive Image

Move specific image to archive:

**Note:** Replace with actual image path.

```bash
curl -X POST http://localhost:5000/api/images/archive \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"imagePath\":\"entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg\"}"
```

**Expected Response:**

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

### 13. Delete Image

Permanently delete an image:

**Note:** Replace with actual image path.

```bash
curl -X DELETE "http://localhost:5000/api/images/entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected Response:**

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

## Error Testing

### 1. Upload Without Token (401)

```bash
curl -X POST http://localhost:5000/api/images/upload \
  -F "file=@test-vehicle.jpg" \
  -F "type=entry"
```

**Expected:** 401 Unauthorized

---

### 2. Upload Invalid Type (400)

```bash
curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test-vehicle.jpg" \
  -F "type=invalid"
```

**Expected:** 400 Bad Request - "Invalid image type"

---

### 3. Upload No File (400)

```bash
curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "type=entry"
```

**Expected:** 400 Bad Request - "No image file provided"

---

### 4. Get Non-existent Image (404)

```bash
curl -X GET "http://localhost:5000/api/images/entry/2026-01-13/nonexistent.jpg" \
  -H "Authorization: Bearer YOUR_TOKEN"
```

**Expected:** 404 Not Found

---

### 5. Delete as Operator (403)

Login as operator first, then try to delete:

```bash
curl -X DELETE "http://localhost:5000/api/images/entry/2026-01-13/some-uuid.jpg" \
  -H "Authorization: Bearer OPERATOR_TOKEN"
```

**Expected:** 403 Forbidden - "Insufficient permissions"

---

## Verification Commands

### Check Upload Directory

```bash
# Windows
dir uploads\entry\2026-01-13\
dir uploads\exit\2026-01-13\

# Linux/Mac
ls -lh uploads/entry/2026-01-13/
ls -lh uploads/exit/2026-01-13/
```

---

### Check Archive Directory

```bash
# Windows
dir uploads\archive\entry\2026-01-13\

# Linux/Mac
ls -lh uploads/archive/entry/2026-01-13/
```

---

### Check Server Logs

```bash
# Windows
type backend\logs\app.log | findstr "OCR"
type backend\logs\app.log | findstr "cleanup"

# Linux/Mac
tail -f backend/logs/app.log
grep "OCR" backend/logs/app.log
grep "cleanup" backend/logs/app.log
```

---

## Full Test Workflow

Run these commands in order for complete testing:

```bash
# 1. Get token
TOKEN=$(curl -s -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}' \
  | grep -o '"accessToken":"[^"]*' | cut -d'"' -f4)

echo "Token: $TOKEN"

# 2. Check OCR status
curl -X GET http://localhost:5000/api/images/ocr-status \
  -H "Authorization: Bearer $TOKEN"

# 3. Check cleanup status
curl -X GET http://localhost:5000/api/images/cleanup-status \
  -H "Authorization: Bearer $TOKEN"

# 4. Upload image with OCR
curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@test-vehicle.jpg" \
  -F "type=entry" \
  -F "performOCR=true"

# 5. Get storage stats
curl -X GET http://localhost:5000/api/images/stats \
  -H "Authorization: Bearer $TOKEN"

# 6. Test cleanup (dry run)
curl -X POST http://localhost:5000/api/images/cleanup \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dryRun":true}'

echo "✅ All tests completed!"
```

---

## PowerShell Version (Windows)

```powershell
# 1. Get token
$response = Invoke-RestMethod -Uri "http://localhost:5000/api/auth/login" `
  -Method POST `
  -ContentType "application/json" `
  -Body '{"username":"admin","password":"admin123"}'

$token = $response.data.accessToken
Write-Host "Token: $token"

# 2. Check OCR status
Invoke-RestMethod -Uri "http://localhost:5000/api/images/ocr-status" `
  -Method GET `
  -Headers @{Authorization="Bearer $token"}

# 3. Upload image
$form = @{
  file = Get-Item -Path "test-vehicle.jpg"
  type = "entry"
  performOCR = "true"
}

Invoke-RestMethod -Uri "http://localhost:5000/api/images/upload" `
  -Method POST `
  -Headers @{Authorization="Bearer $token"} `
  -Form $form

# 4. Get storage stats
Invoke-RestMethod -Uri "http://localhost:5000/api/images/stats" `
  -Method GET `
  -Headers @{Authorization="Bearer $token"}

Write-Host "✅ All tests completed!"
```

---

## Expected File Structure After Testing

```
backend/
├── uploads/
│   ├── entry/
│   │   └── 2026-01-13/
│   │       ├── 550e8400-e29b-41d4-a716-446655440000.jpg
│   │       └── 661f9511-f3ac-52e5-b827-557766551111.jpg
│   ├── exit/
│   │   └── 2026-01-13/
│   │       ├── 772fa622-g4bd-63f6-c938-668877662222.jpg
│   │       ├── 883gb733-h5ce-74g7-d049-779988773333.jpg
│   │       └── 994hc844-i6df-85h8-e15a-88aa99884444.jpg
│   └── archive/
│       └── (empty initially)
└── logs/
    └── app.log (contains upload/OCR logs)
```

---

## Troubleshooting

### Issue: "ECONNREFUSED"

**Solution:** Make sure server is running:

```bash
cd backend
npm run dev
```

---

### Issue: "No image file provided"

**Solution:** Use `-F` (form-data) not `-d` (JSON):

```bash
# ✅ Correct
curl -F "file=@image.jpg"

# ❌ Wrong
curl -d '{"file":"@image.jpg"}'
```

---

### Issue: "Unauthorized"

**Solution:** Get a fresh token:

```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

---

### Issue: Images not found in directory

**Solution:** Check UPLOAD_DIR in .env:

```env
UPLOAD_DIR=./uploads
```

And verify the path is relative to backend directory.

---

## Success Indicators

✅ **Server Logs:**

```
[info] Image cleanup scheduler initialized (retention: 30 days, runs daily at 2 AM)
[info] Uploading entry image: test-vehicle.jpg
[info] OCR result: plateNumber=ABC-1234, confidence=0.95
[info] Image uploaded successfully: entry/2026-01-13/550e8400-...jpg
```

✅ **Upload Response:**

```json
{
  "success": true,
  "data": {
    "imagePath": "entry/2026-01-13/...",
    "ocr": {
      "plateNumber": "ABC-1234",
      "confidence": 0.95,
      "manualEntryRequired": false
    }
  }
}
```

✅ **File System:**

- Compressed images in uploads/entry/YYYY-MM-DD/
- UUID-based filenames
- File sizes reduced (if using real images)

---

## Performance Testing

Test upload performance:

```bash
time curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -F "file=@test-vehicle.jpg" \
  -F "type=entry" \
  -F "performOCR=true"
```

**Expected:**

- Without OCR: < 1 second
- With OCR (mock): ~1.5 seconds
- With OCR (Google): 2-3 seconds

---

**All Phase 4 endpoints are ready for testing! 🎉**

For detailed API documentation, see [PHASE_4_API_ENDPOINTS.md](./PHASE_4_API_ENDPOINTS.md)
