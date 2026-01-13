# Phase 4 Backend - Quick Start Guide

## 🚀 Quick Installation & Testing

### 1. Verify Environment Variables

Check your `.env` file has these Phase 4 variables:

```env
# Image Storage
UPLOAD_DIR=./uploads
MAX_FILE_SIZE=10485760  # 10MB
IMAGE_RETENTION_DAYS=30

# Google Vision API (Optional - uses mock mode if not set)
GOOGLE_CLOUD_PROJECT_ID=your_project_id
GOOGLE_APPLICATION_CREDENTIALS=./config/google-credentials.json
```

---

### 2. Start the Server

```bash
cd backend
npm run dev
```

You should see:

```
[info] Image cleanup scheduler initialized (retention: 30 days, runs daily at 2 AM)
[info] Server running on port 5000 in development mode
```

---

### 3. Check OCR Service Mode

```bash
curl -X GET http://localhost:5000/api/images/ocr-status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "mode": "MOCK",
    "googleVisionConfigured": false,
    "confidenceThreshold": 0.7
  }
}
```

✅ **Mock mode is perfect for development!**

---

### 4. Test Image Upload

#### Single Image Upload:

```bash
curl -X POST http://localhost:5000/api/images/upload \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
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
    "imagePath": "entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg",
    "type": "entry",
    "originalName": "test-vehicle.jpg",
    "size": 2457600,
    "uploadedAt": "2026-01-13T10:30:00.000Z",
    "ocr": {
      "plateNumber": "ABC-1234",
      "confidence": 0.95,
      "manualEntryRequired": false
    }
  }
}
```

---

#### Multiple Images Upload:

```bash
curl -X POST http://localhost:5000/api/images/upload-multiple \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -F "files=@front.jpg" \
  -F "files=@side.jpg" \
  -F "type=entry" \
  -F "performOCR=true"
```

---

### 5. Verify Image Storage

Check that the image was saved:

```bash
# Windows
dir uploads\entry\2026-01-13\

# Linux/Mac
ls uploads/entry/2026-01-13/
```

You should see compressed JPG files with UUID names.

---

### 6. Test Image Retrieval

```bash
curl -X GET "http://localhost:5000/api/images/entry/2026-01-13/550e8400-e29b-41d4-a716-446655440000.jpg" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  --output downloaded-image.jpg
```

Open `downloaded-image.jpg` to verify it's correct.

---

### 7. Check Storage Statistics

```bash
curl -X GET http://localhost:5000/api/images/stats \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
  "data": {
    "entry": {
      "totalImages": 5,
      "totalSize": 12345678,
      "totalSizeHuman": "11.77 MB"
    },
    "exit": {
      "totalImages": 0,
      "totalSize": 0,
      "totalSizeHuman": "0 B"
    },
    "total": {
      "totalImages": 5,
      "totalSize": 12345678,
      "totalSizeHuman": "11.77 MB"
    }
  }
}
```

---

### 8. Test Cleanup (Dry Run)

```bash
curl -X POST http://localhost:5000/api/images/cleanup \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dryRun": true}'
```

**Expected Response:**

```json
{
  "success": true,
  "message": "Cleanup process completed",
  "data": {
    "message": "Dry run completed",
    "imagesProcessed": 0,
    "imagesArchived": 0,
    "isDryRun": true
  }
}
```

---

### 9. Check Cleanup Scheduler Status

```bash
curl -X GET http://localhost:5000/api/images/cleanup-status \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

**Expected Response:**

```json
{
  "success": true,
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

## 🎯 Mock OCR Behavior

In mock mode, license plates are determined by filename hash:

| Filename Pattern | Plate Number | Confidence | Manual Entry?   |
| ---------------- | ------------ | ---------- | --------------- |
| Hash mod 6 = 0   | ABC-1234     | 95%        | No              |
| Hash mod 6 = 1   | XYZ-5678     | 92%        | No              |
| Hash mod 6 = 2   | DEF-9012     | 88%        | No              |
| Hash mod 6 = 3   | GHI-3456     | 85%        | No              |
| Hash mod 6 = 4   | JKL-7890     | 65%        | **Yes** (< 70%) |
| Hash mod 6 = 5   | MNO-2468     | 60%        | **Yes** (< 70%) |

---

## 🔧 Troubleshooting

### Issue: "No image file provided"

**Solution:** Ensure you're using `-F` (form-data) not `-d` (JSON):

```bash
# ✅ Correct
-F "file=@image.jpg"

# ❌ Wrong
-d '{"file": "@image.jpg"}'
```

---

### Issue: "File too large"

**Solution:** Reduce image size or increase `MAX_FILE_SIZE` in `.env`:

```env
MAX_FILE_SIZE=20971520  # 20MB
```

---

### Issue: "Invalid image type"

**Solution:** Ensure file is JPG, PNG, or HEIC:

```bash
file test-vehicle.jpg
# Should output: JPEG image data
```

---

### Issue: Cleanup not running

**Solution:** Check server logs for initialization:

```
[info] Image cleanup scheduler initialized
```

If missing, verify `server.js` has:

```javascript
const cleanupService = require('./src/services/cleanupService');
cleanupService.initializeScheduler();
```

---

## 📊 Expected File Structure After Testing

```
backend/
├── uploads/
│   ├── entry/
│   │   └── 2026-01-13/
│   │       ├── 550e8400-e29b-41d4-a716-446655440000.jpg
│   │       ├── 661f9511-f3ac-52e5-b827-557766551111.jpg
│   │       └── 772fa622-g4bd-63f6-c938-668877662222.jpg
│   └── exit/
│       └── (empty initially)
└── logs/
    └── app.log (contains upload/OCR logs)
```

---

## ✅ Verification Checklist

- [ ] Server starts without errors
- [ ] Cleanup scheduler initializes
- [ ] OCR service reports MOCK mode
- [ ] Single image upload works
- [ ] Multiple images upload works
- [ ] OCR detects license plates
- [ ] Images are compressed (check file size)
- [ ] Storage stats are accurate
- [ ] Cleanup dry run works
- [ ] Image retrieval works
- [ ] JWT authentication is enforced

---

## 🎉 Success Criteria

You should see:

1. **Server Log:**

   ```
   [info] Image cleanup scheduler initialized (retention: 30 days, runs daily at 2 AM)
   [info] Server running on port 5000 in development mode
   ```

2. **Upload Response:**

   ```json
   {
     "success": true,
     "data": {
       "imagePath": "entry/2026-01-13/...",
       "ocr": {
         "plateNumber": "ABC-1234",
         "confidence": 0.95
       }
     }
   }
   ```

3. **File System:**
   - Compressed JPG images in `uploads/entry/YYYY-MM-DD/`
   - File sizes reduced by 60-80%

---

## 🚀 Next: Enable Real Google Vision API (Optional)

See [PHASE_4_BACKEND_IMPLEMENTATION.md](./PHASE_4_BACKEND_IMPLEMENTATION.md#google-vision-api-setup-optional) for:

- Creating Google Cloud project
- Enabling Vision API
- Downloading credentials
- Configuring environment

**Mock mode works perfectly for development, so this is optional!**

---

## 📝 API Endpoints Summary

| Endpoint                            | Method | Access    | Purpose                |
| ----------------------------------- | ------ | --------- | ---------------------- |
| `/api/images/upload`                | POST   | Operator+ | Upload single image    |
| `/api/images/upload-multiple`       | POST   | Operator+ | Upload multiple images |
| `/api/images/:type/:date/:filename` | GET    | All auth  | Retrieve image         |
| `/api/images/stats`                 | GET    | Admin     | Storage stats          |
| `/api/images/cleanup`               | POST   | Admin     | Manual cleanup         |
| `/api/images/cleanup-status`        | GET    | Admin     | Scheduler status       |
| `/api/images/ocr-status`            | GET    | Admin     | OCR mode               |
| `/api/images/archive`               | POST   | Admin     | Archive image          |
| `/api/images/:type/:date/:filename` | DELETE | Admin     | Delete image           |

---

## 💡 Tips

1. **Testing without real images:**

   - Create dummy files: `echo "test" > test.jpg`
   - Any file works for testing (will be validated)

2. **Getting JWT token:**

   ```bash
   curl -X POST http://localhost:5000/api/auth/login \
     -H "Content-Type: application/json" \
     -d '{"username":"admin","password":"admin123"}'
   ```

   Copy the `accessToken` from response.

3. **Checking logs:**

   ```bash
   # Real-time logs
   tail -f backend/logs/app.log

   # Filter OCR logs
   grep "OCR" backend/logs/app.log
   ```

4. **Testing cleanup schedule:**
   - Wait until 2:00 AM for automatic run
   - Or use manual trigger: `POST /api/images/cleanup`

---

**Phase 4 Backend is complete and ready! 🎉**

For detailed documentation, see [PHASE_4_BACKEND_IMPLEMENTATION.md](./PHASE_4_BACKEND_IMPLEMENTATION.md)
