/**
 * THE ALERTER — Offline Image Processing & Compression Service
 * 
 * Prepares photos captured from camera or chosen from gallery for reliable
 * transmission across peer-to-peer Bluetooth Low Energy mesh:
 * - Validates safe MIME types (JPEG, PNG, WebP)
 * - Restricts input file size to prevent memory exhaustion
 * - Scales high-res camera captures (e.g., 4000x3000 -> max 800px)
 * - Compresses to lightweight JPEG for rapid BLE chunking
 * - Computes Adler-32 checksum for end-to-end payload verification
 */

import { PhotoAttachment } from '../types/messaging';
import { computeAdler32 } from './bluetoothTransport';

export const IMAGE_CONSTRAINTS = {
  MAX_RAW_SIZE_BYTES: 15 * 1024 * 1024, // 15MB max raw file input
  MAX_DIMENSION_PX: 800,                 // Max dimension for offline BLE transfer
  COMPRESSION_QUALITY: 0.75,            // Optimal quality vs byte-size balance
  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'],
};

export interface ProcessedImageResult {
  attachment: PhotoAttachment;
  originalSize: number;
  compressedSize: number;
}

export class ImageCompressionService {
  /**
   * Reads and compresses a File or Blob into an offline PhotoAttachment object
   */
  public static async processImageFile(file: File | Blob, originalFilename?: string): Promise<ProcessedImageResult> {
    const mime = file.type || 'image/jpeg';
    if (!IMAGE_CONSTRAINTS.ALLOWED_MIME_TYPES.includes(mime)) {
      throw new Error(`Unsupported image format (${mime}). Please choose a JPEG, PNG, or WebP photo.`);
    }

    if (file.size > IMAGE_CONSTRAINTS.MAX_RAW_SIZE_BYTES) {
      throw new Error(`Photo is too large (${(file.size / (1024 * 1024)).toFixed(1)}MB). Max allowed size is 15MB.`);
    }

    // 1. Read file into Image element
    const dataUrlRaw = await this.readAsDataURL(file);
    const img = await this.loadImageElement(dataUrlRaw);

    // 2. Compute proportional scaling
    let width = img.naturalWidth || img.width;
    let height = img.naturalHeight || img.height;

    if (width > IMAGE_CONSTRAINTS.MAX_DIMENSION_PX || height > IMAGE_CONSTRAINTS.MAX_DIMENSION_PX) {
      if (width > height) {
        height = Math.round((height * IMAGE_CONSTRAINTS.MAX_DIMENSION_PX) / width);
        width = IMAGE_CONSTRAINTS.MAX_DIMENSION_PX;
      } else {
        width = Math.round((width * IMAGE_CONSTRAINTS.MAX_DIMENSION_PX) / height);
        height = IMAGE_CONSTRAINTS.MAX_DIMENSION_PX;
      }
    }

    // 3. Render into canvas and compress
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable for image rendering.');
    }

    // Draw with smooth bicubic interpolation
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    // Export as optimized JPEG
    const targetMime = 'image/jpeg';
    const compressedDataUrl = canvas.toDataURL(targetMime, IMAGE_CONSTRAINTS.COMPRESSION_QUALITY);

    // 4. Calculate bytes & Adler-32 Checksum
    const binaryString = atob(compressedDataUrl.split(',')[1]);
    const bytes = new Uint8Array(binaryString.length);
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }
    const checksum = computeAdler32(bytes);

    const filename = originalFilename || ('name' in file ? (file as File).name : 'photo_' + Date.now() + '.jpg');
    const attachmentId = 'att-' + Date.now().toString(36) + '-' + Math.random().toString(36).substring(2, 6);

    const attachment: PhotoAttachment = {
      id: attachmentId,
      filename,
      mimeType: targetMime,
      sizeBytes: bytes.length,
      dataUrl: compressedDataUrl,
      width,
      height,
      transferProgress: 0,
      status: 'pending',
      checksum,
    };

    return {
      attachment,
      originalSize: file.size,
      compressedSize: bytes.length,
    };
  }

  private static readAsDataURL(file: File | Blob): Promise<string> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = () => reject(new Error('Failed to read image file data.'));
      reader.readAsDataURL(file);
    });
  }

  private static loadImageElement(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('Failed to decode image contents.'));
      img.src = src;
    });
  }
}
