import { extname } from 'path';
import { unzipSync } from 'fflate';
import {
  VEHICLE_PHOTO_ALLOWED_EXTENSIONS,
  VEHICLE_PHOTO_MAX_IMAGES,
  VEHICLE_PHOTO_MAX_SINGLE_RAW_BYTES,
  VEHICLE_PHOTO_MAX_TOTAL_UNCOMPRESSED_BYTES,
  VEHICLE_PHOTO_MAX_ZIP_BYTES,
} from './vehicle-photo';

export type VehiclePhotoZipErrorCode =
  | 'VEHICLE_ZIP_EMPTY'
  | 'VEHICLE_ZIP_TOO_LARGE'
  | 'VEHICLE_ZIP_INVALID'
  | 'VEHICLE_ZIP_PATH_TRAVERSAL'
  | 'VEHICLE_ZIP_TOO_MANY_IMAGES'
  | 'VEHICLE_ZIP_ENTRY_TOO_LARGE'
  | 'VEHICLE_ZIP_DECOMPRESSED_TOO_LARGE';

export class VehiclePhotoZipError extends Error {
  constructor(
    readonly code: VehiclePhotoZipErrorCode,
    message: string,
  ) {
    super(message);
    this.name = 'VehiclePhotoZipError';
  }
}

export interface ExtractedVehicleZipImage {
  filename: string;
  bytes: Buffer;
}

export interface VehicleZipExtractionResult {
  images: ExtractedVehicleZipImage[];
  skipped: Array<{ file: string; reason: string }>;
}

export interface VehicleZipLimits {
  maxZipBytes?: number;
  maxImages?: number;
  maxSingleRawBytes?: number;
  maxTotalUncompressedBytes?: number;
}

const ALLOWED_EXT_SET = new Set<string>(VEHICLE_PHOTO_ALLOWED_EXTENSIONS);

function assertSafeEntryPath(rawName: string): void {
  if (!rawName || rawName.includes('\0')) {
    throw new VehiclePhotoZipError(
      'VEHICLE_ZIP_PATH_TRAVERSAL',
      'ZIP contains an invalid entry path',
    );
  }
  if (
    rawName.startsWith('/') ||
    rawName.startsWith('\\') ||
    /^[a-zA-Z]:/.test(rawName)
  ) {
    throw new VehiclePhotoZipError(
      'VEHICLE_ZIP_PATH_TRAVERSAL',
      `ZIP entry "${rawName}" uses an absolute path`,
    );
  }
  const segments = rawName.split(/[\\/]+/);
  if (segments.some((segment) => segment === '..')) {
    throw new VehiclePhotoZipError(
      'VEHICLE_ZIP_PATH_TRAVERSAL',
      `ZIP entry "${rawName}" contains path traversal`,
    );
  }
}

function isIgnoredEntry(rawName: string): boolean {
  if (rawName.endsWith('/') || rawName.endsWith('\\')) return true;
  const segments = rawName.split(/[\\/]+/).filter(Boolean);
  if (segments.length === 0) return true;
  return segments.some(
    (segment) => segment === '__MACOSX' || segment.startsWith('.'),
  );
}

/**
 * Safely extracts jpg/jpeg/png/webp image entries from an uploaded ZIP archive.
 *
 * Validates archive size, path traversal, entry count, and uncompressed size
 * bounds before decompressing entries. Folders, `__MACOSX`, and dotfiles are
 * silently ignored; other non-image entries are reported in `skipped`.
 */
export function extractVehiclePhotoZip(
  zipBytes: Buffer,
  limits: VehicleZipLimits = {},
): VehicleZipExtractionResult {
  const maxZipBytes = limits.maxZipBytes ?? VEHICLE_PHOTO_MAX_ZIP_BYTES;
  const maxImages = limits.maxImages ?? VEHICLE_PHOTO_MAX_IMAGES;
  const maxSingleRawBytes =
    limits.maxSingleRawBytes ?? VEHICLE_PHOTO_MAX_SINGLE_RAW_BYTES;
  const maxTotalUncompressedBytes =
    limits.maxTotalUncompressedBytes ??
    VEHICLE_PHOTO_MAX_TOTAL_UNCOMPRESSED_BYTES;

  if (!zipBytes || zipBytes.length === 0) {
    throw new VehiclePhotoZipError('VEHICLE_ZIP_EMPTY', 'ZIP file is empty');
  }
  if (zipBytes.length > maxZipBytes) {
    throw new VehiclePhotoZipError(
      'VEHICLE_ZIP_TOO_LARGE',
      `ZIP file exceeds the ${Math.round(maxZipBytes / (1024 * 1024))} MB limit`,
    );
  }

  let imageCount = 0;
  let declaredTotalUncompressed = 0;
  const skipped: Array<{ file: string; reason: string }> = [];

  let unpacked: Record<string, Uint8Array>;
  try {
    unpacked = unzipSync(
      new Uint8Array(zipBytes.buffer, zipBytes.byteOffset, zipBytes.byteLength),
      {
        filter(info) {
          assertSafeEntryPath(info.name);
          if (isIgnoredEntry(info.name)) return false;

          const ext = extname(info.name).toLowerCase();
          if (!ALLOWED_EXT_SET.has(ext)) {
            skipped.push({
              file: info.name,
              reason:
                'Unsupported file format (only jpg, jpeg, png, webp allowed)',
            });
            return false;
          }

          imageCount += 1;
          if (imageCount > maxImages) {
            throw new VehiclePhotoZipError(
              'VEHICLE_ZIP_TOO_MANY_IMAGES',
              `ZIP contains more than ${maxImages} images`,
            );
          }

          if (
            typeof info.originalSize === 'number' &&
            info.originalSize > maxSingleRawBytes
          ) {
            throw new VehiclePhotoZipError(
              'VEHICLE_ZIP_ENTRY_TOO_LARGE',
              `ZIP entry "${info.name}" exceeds single-image size limit`,
            );
          }
          if (typeof info.originalSize === 'number') {
            declaredTotalUncompressed += info.originalSize;
            if (declaredTotalUncompressed > maxTotalUncompressedBytes) {
              throw new VehiclePhotoZipError(
                'VEHICLE_ZIP_DECOMPRESSED_TOO_LARGE',
                'ZIP decompressed content exceeds allowed total size',
              );
            }
          }
          return true;
        },
      },
    );
  } catch (error) {
    if (error instanceof VehiclePhotoZipError) throw error;
    throw new VehiclePhotoZipError(
      'VEHICLE_ZIP_INVALID',
      error instanceof Error ? error.message : 'Invalid ZIP archive',
    );
  }

  let actualTotalBytes = 0;
  const images: ExtractedVehicleZipImage[] = [];
  for (const [filename, raw] of Object.entries(unpacked)) {
    const bytes = Buffer.from(raw.buffer, raw.byteOffset, raw.byteLength);
    if (bytes.length > maxSingleRawBytes) {
      throw new VehiclePhotoZipError(
        'VEHICLE_ZIP_ENTRY_TOO_LARGE',
        `ZIP entry "${filename}" exceeds single-image size limit`,
      );
    }
    actualTotalBytes += bytes.length;
    if (actualTotalBytes > maxTotalUncompressedBytes) {
      throw new VehiclePhotoZipError(
        'VEHICLE_ZIP_DECOMPRESSED_TOO_LARGE',
        'ZIP decompressed content exceeds allowed total size',
      );
    }
    images.push({ filename, bytes });
  }

  return { images, skipped };
}
