import { BadRequestException, Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, randomBytes } from 'crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'fs/promises';
import { extname, join, resolve } from 'path';
import {
  DisabledMediaObjectStorage,
  MEDIA_OBJECT_STORAGE,
  type MediaObjectStorage,
} from './media-object-storage';
import { inspectMp4Clip, Mp4ClipError } from './mp4-clip';

export interface UploadedImageFile {
  originalname: string;
  mimetype: string;
  size: number;
  buffer: Buffer;
}

export interface StoredLocalImage {
  filename: string;
  path: string;
  url: string;
  mimetype: string;
  size: number;
}

export interface StoredVideoClip extends StoredLocalImage {
  /** Read from the file itself; the room waits this long for the clip. */
  durationMs: number;
}

/** The largest clip an upload accepts. */
export const MAX_VIDEO_CLIP_BYTES = 10 * 1024 * 1024;

interface SaveLocalImageOptions {
  directory: string[];
  filenamePrefix: string;
}

export interface SaveContentAddressedImageOptions {
  directory: string[];
  /**
   * The filename is `<prefix>-<sha256><extension>`. Restricted to the prefixes
   * the delete guard protects, so a stored shared file can never be deleted.
   */
  filenamePrefix: ContentAddressedPrefix;
  extension: '.jpg' | '.png' | '.webp' | '.mp3' | '.wav';
  mimetype: 'image/jpeg' | 'image/png' | 'image/webp' | 'audio/mpeg' | 'audio/wav';
  /**
   * Refuse to store when the object-storage mirror is off. A host with an
   * ephemeral disk would otherwise hand back a URL that dies on restart.
   */
  requireObjectStorage: boolean;
}

export interface StoredContentAddressedImage extends StoredLocalImage {
  sha256: string;
  objectKey: string;
  /** True when identical bytes were already on local disk. */
  reusedLocalFile: boolean;
  mirrored: boolean;
}

export type ContentAddressedStorageCode =
  | 'STORAGE_NOT_DURABLE'
  | 'STORAGE_LOCAL_WRITE_FAILED'
  | 'STORAGE_MIRROR_WRITE_FAILED'
  | 'STORAGE_INVALID_REQUEST';

export class ContentAddressedStorageError extends Error {
  constructor(
    readonly code: ContentAddressedStorageCode,
    message: string,
  ) {
    super(`${code}: ${message}`);
    this.name = 'ContentAddressedStorageError';
  }
}

/**
 * The only filename prefixes content-addressed storage may issue. The delete
 * guard below protects exactly these, so a `<name>-<sha256>` file written by
 * anything else stays deletable by its own record's cleanup.
 */
export const CONTENT_ADDRESSED_PREFIXES = ['engine'] as const;
export type ContentAddressedPrefix =
  (typeof CONTENT_ADDRESSED_PREFIXES)[number];

/**
 * Content-addressed files are shared: identical bytes from two candidates are
 * one file. No per-record cleanup may delete them, because another record may
 * still point at the same URL. The match is the whole filename — a registered
 * prefix, a hyphen, exactly 64 lower-case hex digits and a supported
 * extension — so no legacy timestamped or UUID name can satisfy it.
 */
const CONTENT_ADDRESSED_FILENAME = new RegExp(
  `(^|[\\\\/])(${CONTENT_ADDRESSED_PREFIXES.join('|')})-[0-9a-f]{64}\\.(jpg|png|webp|mp3|wav)$`,
);

export const isContentAddressedMediaPath = (path: string): boolean =>
  CONTENT_ADDRESSED_FILENAME.test(path);

/** Kept for callers compiled against the former image-only helper. */
export const isContentAddressedImagePath = isContentAddressedMediaPath;

/** The content type of a stored asset, by the extension it was saved under. */
const STORED_MIMETYPES: Record<string, string> = {
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.webm': 'audio/webm',
  '.mp4': 'video/mp4',
};

const mimetypeOf = (relativePath: string): string =>
  STORED_MIMETYPES[extname(relativePath).toLowerCase()] ??
  'application/octet-stream';

@Injectable()
export class LocalImageStorageService {
  private static readonly MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;
  private static readonly ALLOWED_EXTENSIONS = [
    '.jpg',
    '.jpeg',
    '.png',
    '.webp',
  ];
  private static readonly ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/jpg',
    'image/png',
    'image/webp',
  ];

  private static readonly MAX_AUDIO_SIZE_BYTES = 10 * 1024 * 1024;
  private static readonly AUDIO_MIME_BY_EXTENSION: Record<string, string[]> = {
    '.mp3': ['audio/mpeg', 'audio/mp3'],
    '.m4a': ['audio/mp4', 'audio/x-m4a', 'audio/m4a', 'audio/aac'],
    '.wav': ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave'],
    '.ogg': ['audio/ogg', 'application/ogg'],
    '.webm': ['audio/webm', 'video/webm'],
  };

  constructor(
    private readonly configService: ConfigService,
    // Nest always injects this; the default only serves direct construction in
    // unit tests that exercise validation and never touch the mirror.
    @Inject(MEDIA_OBJECT_STORAGE)
    private readonly objectStorage: MediaObjectStorage = new DisabledMediaObjectStorage(),
  ) {}

  async save(
    file: UploadedImageFile,
    options: SaveLocalImageOptions,
  ): Promise<StoredLocalImage> {
    this.validate(file);
    return this.store(file, options);
  }

  /**
   * A short reference clip for an audio question (e.g. «تقليد الصوت»). Stored
   * and mirrored exactly like an image, so its `/uploads/...` URL resolves the
   * same way for players and for the server-side judge.
   */
  async saveAudio(
    file: UploadedImageFile,
    options: SaveLocalImageOptions,
  ): Promise<StoredLocalImage> {
    this.validateAudio(file);
    return this.store(file, options);
  }

  /**
   * A question's short clip. Judged by its bytes alone; the stored name and
   * type are ours, so what is served is always an `.mp4` as `video/mp4`.
   */
  async saveVideo(
    file: UploadedImageFile,
    options: SaveLocalImageOptions,
  ): Promise<StoredVideoClip> {
    const { durationMs } = this.validateVideo(file);
    const stored = await this.store(
      {
        originalname: 'clip.mp4',
        mimetype: 'video/mp4',
        size: file.buffer.length,
        buffer: file.buffer,
      },
      options,
    );
    return { ...stored, durationMs };
  }

  private async store(
    file: UploadedImageFile,
    options: SaveLocalImageOptions,
  ): Promise<StoredLocalImage> {
    const uploadsRoot = this.getUploadsRoot();
    const relativeDir = join(...options.directory);
    const absoluteDir = join(uploadsRoot, relativeDir);
    await mkdir(absoluteDir, { recursive: true });

    const extension = extname(file.originalname).toLowerCase();
    const filename = `${options.filenamePrefix}-${Date.now()}-${randomBytes(
      6,
    ).toString('hex')}${extension}`;
    const relativePath = join('uploads', relativeDir, filename).replace(
      /\\/g,
      '/',
    );
    const absolutePath = join(absoluteDir, filename);

    await writeFile(absolutePath, file.buffer);

    // Mirror before returning: the caller persists this URL, so an object that
    // only exists on an ephemeral disk would become a broken reference the
    // first time the host restarts.
    const objectKey = `${relativeDir}/${filename}`.replace(/\\/g, '/');
    await this.objectStorage.put(objectKey, file.buffer, file.mimetype);

    return {
      filename,
      path: relativePath,
      url: `/${relativePath}`,
      mimetype: file.mimetype,
      size: file.size,
    };
  }

  /**
   * Stores bytes under a name derived from their SHA-256, so a retry or a
   * second candidate with the same image lands on the same file and the same
   * object key. Existing `save` callers keep their timestamped names.
   *
   * Durability is part of success: the object-storage put must succeed before
   * this returns, so a caller can never record a URL for bytes that only exist
   * on a disk that may vanish. On failure nothing is deleted; the local copy is
   * harmless, unreferenced, and reused by the retry.
   */
  async saveContentAddressed(
    bytes: Buffer,
    options: SaveContentAddressedImageOptions,
  ): Promise<StoredContentAddressedImage> {
    if (
      !(CONTENT_ADDRESSED_PREFIXES as readonly string[]).includes(
        options.filenamePrefix,
      )
    ) {
      throw new ContentAddressedStorageError(
        'STORAGE_INVALID_REQUEST',
        `filenamePrefix must be one of: ${CONTENT_ADDRESSED_PREFIXES.join(', ')}`,
      );
    }
    if (
      !options.directory.length ||
      options.directory.some(
        (segment) => !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(segment),
      )
    ) {
      throw new ContentAddressedStorageError(
        'STORAGE_INVALID_REQUEST',
        'directory segments must be lower-case slugs',
      );
    }
    if (!bytes?.length) {
      throw new ContentAddressedStorageError(
        'STORAGE_INVALID_REQUEST',
        'cannot store an empty file',
      );
    }
    if (options.requireObjectStorage && !this.objectStorage.enabled) {
      throw new ContentAddressedStorageError(
        'STORAGE_NOT_DURABLE',
        'object storage is not configured; refusing a non-durable asset',
      );
    }

    const sha256 = createHash('sha256').update(bytes).digest('hex');
    const filename = `${options.filenamePrefix}-${sha256}${options.extension}`;
    const relativeDir = options.directory.join('/');
    const absoluteDir = join(this.getUploadsRoot(), ...options.directory);
    const absolutePath = join(absoluteDir, filename);
    const objectKey = `${relativeDir}/${filename}`;

    let reusedLocalFile = false;
    try {
      await mkdir(absoluteDir, { recursive: true });
      const existing = await readFile(absolutePath).catch(() => null);
      if (
        existing &&
        createHash('sha256').update(existing).digest('hex') === sha256
      ) {
        reusedLocalFile = true;
      } else {
        // Write-then-rename, so a crash mid-write never leaves a partial file
        // under the final name, and a corrupt leftover is replaced whole.
        const temporary = `${absolutePath}.${randomBytes(6).toString('hex')}.tmp`;
        try {
          await writeFile(temporary, bytes, { flag: 'wx' });
          await rename(temporary, absolutePath);
        } catch (error) {
          await rm(temporary, { force: true }).catch(() => undefined);
          throw error;
        }
      }
    } catch (error) {
      throw new ContentAddressedStorageError(
        'STORAGE_LOCAL_WRITE_FAILED',
        error instanceof Error ? error.message : String(error),
      );
    }

    // Always put, even when the local file existed: the earlier attempt may
    // have written locally and then failed to mirror. Same key, same bytes.
    if (this.objectStorage.enabled) {
      try {
        await this.objectStorage.put(objectKey, bytes, options.mimetype);
      } catch (error) {
        throw new ContentAddressedStorageError(
          'STORAGE_MIRROR_WRITE_FAILED',
          error instanceof Error ? error.message : String(error),
        );
      }
    }

    const relativePath = `uploads/${objectKey}`;
    return {
      filename,
      path: relativePath,
      url: `/${relativePath}`,
      mimetype: options.mimetype,
      size: bytes.length,
      sha256,
      objectKey,
      reusedLocalFile,
      mirrored: this.objectStorage.enabled,
    };
  }

  async delete(file?: Pick<StoredLocalImage, 'path'>): Promise<void> {
    if (!file?.path) return;
    // Shared, content-addressed files outlive any one record that uses them.
    if (isContentAddressedMediaPath(file.path)) return;

    const uploadsRoot = this.getUploadsRoot();
    const relativePath = file.path.replace(/^\/?uploads[\\/]/, '');
    const absolutePath = join(uploadsRoot, relativePath);

    await rm(absolutePath, { force: true }).catch(() => undefined);
    await this.objectStorage.remove(relativePath);
  }

  validateAudio(file: UploadedImageFile): void {
    const extension = extname(file.originalname).toLowerCase();
    const allowed = LocalImageStorageService.AUDIO_MIME_BY_EXTENSION[extension];
    if (!allowed) {
      throw new BadRequestException(
        'Audio must be an mp3, m4a, wav, ogg, or webm file',
      );
    }
    if (!allowed.includes(file.mimetype)) {
      throw new BadRequestException('Audio file type does not match its extension');
    }
    if (file.size > LocalImageStorageService.MAX_AUDIO_SIZE_BYTES) {
      throw new BadRequestException('Audio must be 10MB or smaller');
    }
  }

  validateVideo(file: UploadedImageFile): { durationMs: number } {
    if (file.buffer.length > MAX_VIDEO_CLIP_BYTES) {
      throw new BadRequestException({
        code: 'CLIP_TOO_LARGE',
        message: 'The clip must be 10MB or smaller',
      });
    }
    try {
      return inspectMp4Clip(file.buffer);
    } catch (error) {
      if (!(error instanceof Mp4ClipError)) throw error;
      throw new BadRequestException({
        code: error.code,
        message: error.message,
      });
    }
  }

  validate(file: UploadedImageFile): void {
    const extension = extname(file.originalname).toLowerCase();

    if (!LocalImageStorageService.ALLOWED_EXTENSIONS.includes(extension)) {
      throw new BadRequestException(
        'Banner must be a jpg, jpeg, png, or webp image',
      );
    }

    if (!LocalImageStorageService.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException('Banner must be an image file');
    }

    if (file.size > LocalImageStorageService.MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('Banner image must be 5MB or smaller');
    }
  }

  /**
   * The bytes of an asset this service stored, found by its public `url`.
   *
   * Needed because a drawing cannot reference a picture by address. A
   * rasteriser resolves no network and no relative path: an
   * `<image href="https://…">` or `<image href="/uploads/…">` rasterises to
   * nothing at all, silently, with no error raised — so a composed board
   * built from URLs renders blank where its pictures should be. Only bytes
   * inlined into the drawing come out visible.
   *
   * This instance's disk first, then the bucket. A picture ingested on one
   * machine — an import run from a laptop, or a previous deploy of this
   * service — is not on the disk serving the request, so the bucket is what
   * makes the bytes reachable at all. Null when neither holds it; the caller
   * decides whether a missing picture leaves the drawing in its no-picture
   * form or fails the composition.
   */
  async readByUrl(
    url: string,
  ): Promise<{ bytes: Buffer; mimetype: string } | null> {
    const trimmed = (url ?? '').trim();
    if (!trimmed.startsWith('/uploads/')) return null;
    const relative = trimmed.slice('/uploads/'.length);
    // No traversal, no absolute escape: every segment is a plain name.
    if (
      !relative ||
      relative.split('/').some((segment) => !/^[A-Za-z0-9._-]+$/.test(segment))
    ) {
      return null;
    }
    const root = this.getUploadsRoot();
    const absolute = join(root, ...relative.split('/'));
    // Belt and braces: the segment test already forbids "..", and this
    // confirms the resolved path never leaves the uploads root.
    if (!resolve(absolute).startsWith(resolve(root))) return null;
    const bytes = await readFile(absolute).catch(() => null);
    if (bytes?.length) return { bytes, mimetype: mimetypeOf(relative) };
    if (!this.objectStorage.enabled) return null;
    const mirrored = await this.objectStorage.get(relative);
    if (!mirrored?.bytes?.length) return null;
    return { bytes: mirrored.bytes, mimetype: mimetypeOf(relative) };
  }

  private getUploadsRoot(): string {
    return (
      this.configService.get<string>('UPLOADS_DIR') ??
      join(process.cwd(), 'uploads')
    );
  }
}
