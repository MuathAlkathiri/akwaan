import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ContentAddressedStorageError,
  LocalImageStorageService,
} from '../../../common/uploads/local-image-storage.service';
import {
  CandidateMediaAsset,
  CandidateMediaProvenance,
  CandidateMediaRights,
} from '../domain/candidate-media-plan';
import {
  ENGINE_IMAGE_DIRECTORY,
  ENGINE_IMAGE_FILENAME_PREFIX,
  ENGINE_MEDIA_REQUIRE_OBJECT_STORAGE,
} from './engine-image-ingestion.service';

export const ENGINE_AUDIO_MAX_BYTES = 5 * 1024 * 1024;

export type EngineAudioIngestionResult =
  | {
      status: 'resolved';
      asset: Required<Pick<CandidateMediaAsset, 'url' | 'mimetype' | 'sha256'>>;
      provenance: CandidateMediaProvenance;
      rights: CandidateMediaRights;
      storage: {
        objectKey: string;
        mirrored: boolean;
        reusedLocalFile: boolean;
      };
    }
  | { status: 'failed'; failureReason: string; detail: string };

/**
 * Accepts only MP3 bytes. File names and client MIME headers are untrusted;
 * the first MPEG audio frame must follow an optional valid ID3v2 tag.
 */
export function isMp3Bytes(bytes: Buffer): boolean {
  if (!bytes || bytes.length < 256) return false;
  let offset = 0;
  if (bytes.subarray(0, 3).toString('ascii') === 'ID3') {
    if (bytes.length < 14 || bytes[3] === 0xff || bytes[4] === 0xff) {
      return false;
    }
    const sizeBytes = [bytes[6], bytes[7], bytes[8], bytes[9]];
    if (sizeBytes.some((byte) => byte > 0x7f)) return false;
    const tagSize = sizeBytes.reduce((size, byte) => size * 128 + byte, 0);
    offset = 10 + tagSize + (bytes[5] & 0x10 ? 10 : 0);
  }
  // ID3 padding is legal. Keep the search bounded so an arbitrary payload
  // with a stray frame-like sequence does not become an accepted audio file.
  const end = Math.min(bytes.length - 8, offset + 1024);
  const mpeg1Bitrates = [
    0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320,
  ];
  const mpeg2Bitrates = [
    0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160,
  ];
  const sampleRates: Record<number, number[]> = {
    3: [44100, 48000, 32000],
    2: [22050, 24000, 16000],
    0: [11025, 12000, 8000],
  };
  for (let at = offset; at <= end; at += 1) {
    if (bytes[at] !== 0xff || (bytes[at + 1] & 0xe0) !== 0xe0) continue;
    const version = (bytes[at + 1] >> 3) & 0x03;
    const layer = (bytes[at + 1] >> 1) & 0x03;
    const bitrate = (bytes[at + 2] >> 4) & 0x0f;
    const sampleRate = (bytes[at + 2] >> 2) & 0x03;
    if (
      version === 1 ||
      layer !== 1 ||
      bitrate < 1 ||
      bitrate > 14 ||
      sampleRate === 3
    )
      continue;
    const padding = (bytes[at + 2] >> 1) & 1;
    const kbps =
      version === 3 ? mpeg1Bitrates[bitrate] : mpeg2Bitrates[bitrate];
    const frameSize =
      Math.floor(
        ((version === 3 ? 144 : 72) * kbps * 1000) /
          sampleRates[version][sampleRate],
      ) + padding;
    const next = at + frameSize;
    if (
      next + 4 <= bytes.length &&
      bytes[next] === 0xff &&
      (bytes[next + 1] & 0xfe) === (bytes[at + 1] & 0xfe) &&
      ((bytes[next + 2] >> 2) & 0x03) === sampleRate
    )
      return true;
  }
  return false;
}

/**
 * A RIFF/WAVE file holding uncompressed PCM. The review page sends a wiki clip
 * this way (D-130): the browser decodes the wiki's Ogg and writes plain PCM,
 * which every phone's browser plays.
 */
export function isPcmWavBytes(bytes: Buffer): boolean {
  if (!bytes || bytes.length < 44) return false;
  if (bytes.subarray(0, 4).toString('ascii') !== 'RIFF') return false;
  if (bytes.subarray(8, 12).toString('ascii') !== 'WAVE') return false;
  let offset = 12;
  while (offset + 8 <= bytes.length) {
    const id = bytes.subarray(offset, offset + 4).toString('ascii');
    const size = bytes.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      if (size < 16 || offset + 8 + 16 > bytes.length) return false;
      const format = bytes.readUInt16LE(offset + 8);
      const channels = bytes.readUInt16LE(offset + 10);
      const sampleRate = bytes.readUInt32LE(offset + 12);
      const bits = bytes.readUInt16LE(offset + 22);
      return (
        format === 1 &&
        channels >= 1 &&
        channels <= 2 &&
        sampleRate >= 8000 &&
        sampleRate <= 96000 &&
        bits === 16
      );
    }
    offset += 8 + size + (size % 2);
  }
  return false;
}

@Injectable()
export class EngineAudioIngestionService {
  constructor(
    private readonly config: ConfigService,
    private readonly storage: LocalImageStorageService,
  ) {}

  async ingestBytes(bytes: Buffer): Promise<EngineAudioIngestionResult> {
    if (!bytes?.length || bytes.length > ENGINE_AUDIO_MAX_BYTES) {
      return {
        status: 'failed',
        failureReason: 'AUDIO_SIZE_INVALID',
        detail: 'Audio must be between 1 byte and 5 MB',
      };
    }
    const wav = !isMp3Bytes(bytes) && isPcmWavBytes(bytes);
    if (!wav && !isMp3Bytes(bytes)) {
      return {
        status: 'failed',
        failureReason: 'AUDIO_BYTES_INVALID',
        detail: 'Asset must be a valid MP3 or 16-bit PCM WAV file',
      };
    }
    const mimetype = wav ? 'audio/wav' : 'audio/mpeg';
    try {
      const raw = this.config
        .get<string>(ENGINE_MEDIA_REQUIRE_OBJECT_STORAGE)
        ?.trim()
        .toLowerCase();
      const stored = await this.storage.saveContentAddressed(bytes, {
        directory: ENGINE_IMAGE_DIRECTORY,
        filenamePrefix: ENGINE_IMAGE_FILENAME_PREFIX,
        extension: wav ? '.wav' : '.mp3',
        mimetype,
        requireObjectStorage: !['false', '0', 'no', 'off'].includes(raw ?? ''),
      });
      return {
        status: 'resolved',
        asset: {
          url: stored.url,
          mimetype,
          sha256: stored.sha256,
        },
        provenance: {
          acquisition: 'upload',
          provider: 'admin-upload',
          retrievedAt: new Date().toISOString(),
          byteSize: bytes.length,
        },
        rights: { status: 'UNKNOWN', source: 'unrecorded' },
        storage: {
          objectKey: stored.objectKey,
          mirrored: stored.mirrored,
          reusedLocalFile: stored.reusedLocalFile,
        },
      };
    } catch (error) {
      return {
        status: 'failed',
        failureReason:
          error instanceof ContentAddressedStorageError
            ? error.code
            : 'MEDIA_INGESTION_FAILED',
        detail: error instanceof Error ? error.message : String(error),
      };
    }
  }
}
