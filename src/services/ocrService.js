const vision = require('@google-cloud/vision');
const logger = require('../config/logger');
const { AppError } = require('../utils/errorTypes');

/**
 * OCR Service - License Plate Recognition using Google Vision API
 * Includes mock fallback for testing without credentials
 */
class OCRService {
  constructor() {
    this.useMockMode =
      !process.env.GOOGLE_APPLICATION_CREDENTIALS || process.env.USE_MOCK_OCR === 'true';
    this.minConfidence = 0.7; // 70% minimum confidence threshold

    // Initialize Google Vision client only if credentials are available
    if (!this.useMockMode) {
      try {
        this.client = new vision.ImageAnnotatorClient({
          keyFilename: process.env.GOOGLE_APPLICATION_CREDENTIALS,
        });
        logger.info('Google Vision API initialized successfully');
      } catch (error) {
        logger.warn('Failed to initialize Google Vision API, using mock mode', error);
        this.useMockMode = true;
      }
    } else {
      logger.info('OCR Service running in MOCK MODE (no Google credentials configured)');
    }
  }

  /**
   * Detect license plate from image
   * @param {String} imagePath - Absolute path to image file
   * @returns {Promise<Object>} - OCR result with plate number and confidence
   */
  async detectLicensePlate(imagePath) {
    try {
      if (this.useMockMode) {
        return await this.mockDetectLicensePlate(imagePath);
      }

      return await this.googleVisionDetect(imagePath);
    } catch (error) {
      logger.error('OCR detection failed:', error);
      throw new AppError(
        'License plate detection failed',
        500,
        'OCR_DETECTION_ERROR',
        error.message
      );
    }
  }

  /**
   * Google Vision API detection
   * @param {String} imagePath - Absolute path to image file
   * @returns {Promise<Object>}
   */
  async googleVisionDetect(imagePath) {
    try {
      // Perform text detection
      const [result] = await this.client.textDetection(imagePath);
      const detections = result.textAnnotations;

      if (!detections || detections.length === 0) {
        logger.info('No text detected in image');
        return {
          success: false,
          plateNumber: '',
          confidence: 0,
          requiresManualEntry: true,
          message: 'No text detected in image',
          rawText: '',
        };
      }

      // First annotation is the full text detected
      const fullText = detections[0].description;

      // Extract potential license plate using regex patterns
      const plateNumber = this.extractPlateNumber(fullText);

      // Calculate confidence based on detection
      const confidence = this.calculateConfidence(detections[0]);

      const requiresManualEntry = confidence < this.minConfidence || !plateNumber;

      logger.info('Google Vision OCR result:', {
        plateNumber,
        confidence,
        requiresManualEntry,
        rawText: fullText,
      });

      return {
        success: true,
        plateNumber: plateNumber || '',
        confidence,
        requiresManualEntry,
        message: requiresManualEntry
          ? 'Low confidence detection - manual verification required'
          : 'License plate detected successfully',
        rawText: fullText,
      };
    } catch (error) {
      logger.error('Google Vision API error:', error);
      throw new AppError(
        'Google Vision API request failed',
        500,
        'VISION_API_ERROR',
        error.message
      );
    }
  }

  /**
   * Mock detection for testing without Google credentials
   * @param {String} imagePath - Absolute path to image file
   * @returns {Promise<Object>}
   */
  async mockDetectLicensePlate(imagePath) {
    // Simulate API delay
    await new Promise((resolve) => setTimeout(resolve, 500));

    // Generate mock plate numbers based on filename for consistent testing
    const filename = imagePath.split(/[/\\]/).pop();
    const hash = filename.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);

    const mockPlates = ['ABC-1234', 'XYZ-5678', 'LMN-9012', 'PQR-3456', 'DEF-7890', 'GHI-2468'];

    const mockConfidences = [0.95, 0.88, 0.72, 0.65, 0.45, 0.92];

    const index = hash % mockPlates.length;
    const plateNumber = mockPlates[index];
    const confidence = mockConfidences[index];
    const requiresManualEntry = confidence < this.minConfidence;

    logger.info('Mock OCR result:', {
      plateNumber,
      confidence,
      requiresManualEntry,
    });

    return {
      success: true,
      plateNumber: requiresManualEntry ? '' : plateNumber,
      confidence,
      requiresManualEntry,
      message: requiresManualEntry
        ? 'Low confidence detection - manual verification required (MOCK MODE)'
        : 'License plate detected successfully (MOCK MODE)',
      rawText: `MOCK TEXT: ${plateNumber} - Some additional text`,
      isMock: true,
    };
  }

  /**
   * Extract license plate number from detected text
   * @param {String} text - Detected text
   * @returns {String} - Extracted plate number
   */
  extractPlateNumber(text) {
    if (!text) return '';

    // Remove whitespace and convert to uppercase
    const cleanText = text.replace(/\s+/g, '').toUpperCase();

    // Common license plate patterns (customize based on your region)
    const patterns = [
      /([A-Z]{3}-?\d{4})/g, // ABC-1234 or ABC1234
      /([A-Z]{2}-?\d{4})/g, // AB-1234 or AB1234
      /([A-Z]{3}\d{3})/g, // ABC123
      /(\d{2}-?[A-Z]{2}-?\d{4})/g, // 12-AB-1234
      /([A-Z]{1,3}\d{1,4})/g, // Generic alphanumeric
    ];

    for (const pattern of patterns) {
      const matches = cleanText.match(pattern);
      if (matches && matches.length > 0) {
        // Return the first match, add hyphen if not present
        let plate = matches[0];
        if (!plate.includes('-') && plate.length >= 6) {
          // Add hyphen between letters and numbers
          plate = plate.replace(/([A-Z]+)(\d+)/, '$1-$2');
        }
        return plate;
      }
    }

    // If no pattern matches, return cleaned text (up to 10 chars)
    return cleanText.substring(0, 10);
  }

  /**
   * Calculate confidence score
   * @param {Object} detection - Google Vision detection object
   * @returns {Number} - Confidence score (0-1)
   */
  calculateConfidence(detection) {
    // Use bounding polygon vertices to calculate confidence
    // More stable/rectangular shapes indicate higher confidence
    if (!detection.boundingPoly || !detection.boundingPoly.vertices) {
      return 0.5; // Default medium confidence
    }

    // For simplicity, return a high confidence for detected text
    // In production, you might want to use detection.confidence or calculate based on geometry
    return 0.85;
  }

  /**
   * Process multiple images and return best result
   * @param {Array<String>} imagePaths - Array of image paths
   * @returns {Promise<Object>}
   */
  async detectFromMultipleImages(imagePaths) {
    try {
      const results = await Promise.all(
        imagePaths.map((imagePath) => this.detectLicensePlate(imagePath))
      );

      // Find result with highest confidence
      const bestResult = results.reduce((best, current) => {
        return current.confidence > best.confidence ? current : best;
      });

      return bestResult;
    } catch (error) {
      logger.error('Multiple image detection failed:', error);
      throw new AppError(
        'Failed to detect license plate from multiple images',
        500,
        'MULTI_OCR_ERROR',
        error.message
      );
    }
  }

  /**
   * Validate detected plate number format
   * @param {String} plateNumber - Detected plate number
   * @returns {Boolean}
   */
  validatePlateFormat(plateNumber) {
    if (!plateNumber || plateNumber.length < 4) {
      return false;
    }

    // Basic validation - customize based on your region's plate format
    const validPattern = /^[A-Z0-9-]{4,10}$/;
    return validPattern.test(plateNumber);
  }

  /**
   * Get OCR service status
   * @returns {Object}
   */
  getStatus() {
    return {
      mode: this.useMockMode ? 'MOCK' : 'GOOGLE_VISION',
      minConfidence: this.minConfidence,
      ready: true,
      message: this.useMockMode
        ? 'Running in mock mode - configure Google credentials for production'
        : 'Google Vision API ready',
    };
  }
}

module.exports = new OCRService();
