import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { prisma } from '../config/database.js';

export interface ValidatedMediaFile {
  originalName: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
  storageUrl: string;
  width?: number;
  height?: number;
  durationSeconds?: number;
}

export class SocialMediaService {
  private static readonly UPLOAD_DIR = path.resolve(process.cwd(), 'uploads', 'social');
  private static readonly MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10MB
  private static readonly MAX_VIDEO_SIZE = 100 * 1024 * 1024; // 100MB

  /**
   * Validates MIME type by checking the magic byte signatures at the head of the buffer.
   */
  public static detectMimeTypeFromMagicBytes(buffer: Buffer): string | null {
    if (!buffer || buffer.length < 12) return null;

    // JPEG: FF D8 FF
    if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
      return 'image/jpeg';
    }

    // PNG: 89 50 4E 47 0D 0A 1A 0A
    if (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    ) {
      return 'image/png';
    }

    // WebP: RIFF .... WEBP
    if (
      buffer.toString('ascii', 0, 4) === 'RIFF' &&
      buffer.toString('ascii', 8, 12) === 'WEBP'
    ) {
      return 'image/webp';
    }

    // MP4: .... ftyp
    if (buffer.length >= 8 && buffer.toString('ascii', 4, 8) === 'ftyp') {
      return 'video/mp4';
    }

    return null;
  }

  /**
   * Validates file size and magic-byte signature, saves to upload dir, and registers asset in PostgreSQL.
   */
  public static async processAndStoreMedia(params: {
    buffer: Buffer;
    originalName: string;
    organizationId: string;
    brandId?: string;
  }): Promise<ValidatedMediaFile> {
    const { buffer, originalName, organizationId, brandId } = params;

    const detectedMime = this.detectMimeTypeFromMagicBytes(buffer);
    if (!detectedMime) {
      throw new Error(
        'INVALID_MEDIA_TYPE: File does not match allowed magic-byte signatures (JPEG, PNG, WebP, MP4)'
      );
    }

    const isVideo = detectedMime.startsWith('video/');
    const maxSize = isVideo ? this.MAX_VIDEO_SIZE : this.MAX_IMAGE_SIZE;

    if (buffer.length > maxSize) {
      throw new Error(
        `FILE_TOO_LARGE: File size of ${(buffer.length / (1024 * 1024)).toFixed(
          2
        )}MB exceeds maximum allowed limit (${isVideo ? '100MB for video' : '10MB for image'})`
      );
    }

    // Ensure upload directory exists
    if (!fs.existsSync(this.UPLOAD_DIR)) {
      fs.mkdirSync(this.UPLOAD_DIR, { recursive: true });
    }

    const fileExt = detectedMime === 'image/jpeg' ? '.jpg' : detectedMime === 'image/png' ? '.png' : detectedMime === 'image/webp' ? '.webp' : '.mp4';
    const uniqueFilename = `${crypto.randomBytes(16).toString('hex')}_${Date.now()}${fileExt}`;
    const destinationPath = path.join(this.UPLOAD_DIR, uniqueFilename);

    await fs.promises.writeFile(destinationPath, buffer);

    const storageUrl = `/uploads/social/${uniqueFilename}`;

    // Register asset in PostgreSQL
    await prisma.socialMediaAsset.create({
      data: {
        organizationId,
        brandId: brandId || null,
        filename: uniqueFilename,
        originalName,
        mimeType: detectedMime,
        sizeBytes: buffer.length,
        storageUrl,
      },
    });

    return {
      originalName,
      filename: uniqueFilename,
      mimeType: detectedMime,
      sizeBytes: buffer.length,
      storageUrl,
    };
  }

  /**
   * Validates platform-specific content rules: character counts, media constraints, etc.
   */
  public static validatePlatformRules(params: {
    platform: string;
    content: string;
    mediaUrls?: string[];
  }): { valid: boolean; error?: string } {
    const { platform, content, mediaUrls = [] } = params;

    switch (platform.toUpperCase()) {
      case 'TWITTER':
        if (content.length > 280) {
          return {
            valid: false,
            error: `TWITTER_CHAR_LIMIT_EXCEEDED: Post length of ${content.length} characters exceeds Twitter 280-character limit.`,
          };
        }
        if (mediaUrls.length > 4) {
          return {
            valid: false,
            error: 'TWITTER_MEDIA_LIMIT: Twitter supports a maximum of 4 images or 1 video.',
          };
        }
        break;

      case 'LINKEDIN':
        if (content.length > 3000) {
          return {
            valid: false,
            error: `LINKEDIN_CHAR_LIMIT_EXCEEDED: Post length of ${content.length} characters exceeds LinkedIn 3,000-character limit.`,
          };
        }
        break;

      case 'INSTAGRAM':
        if (content.length > 2200) {
          return {
            valid: false,
            error: `INSTAGRAM_CHAR_LIMIT_EXCEEDED: Caption length of ${content.length} characters exceeds Instagram 2,200-character limit.`,
          };
        }
        if (mediaUrls.length === 0) {
          return {
            valid: false,
            error: 'INSTAGRAM_MEDIA_REQUIRED: Instagram does not allow text-only posts. At least 1 image or video URL is required.',
          };
        }
        break;

      case 'META':
      case 'FACEBOOK':
        if (content.length > 63206) {
          return {
            valid: false,
            error: 'META_CHAR_LIMIT_EXCEEDED: Content exceeds Meta Facebook post limit of 63,206 characters.',
          };
        }
        break;

      case 'YOUTUBE':
        if (mediaUrls.length === 0) {
          return {
            valid: false,
            error: 'YOUTUBE_VIDEO_REQUIRED: YouTube publishing requires a video media asset.',
          };
        }
        break;
    }

    return { valid: true };
  }
}
