import { randomUUID } from 'crypto';
import { Injectable } from '@nestjs/common';
import { LiveSessionDomainError } from '../domain/live-session.errors';

// A 10 s take as 16 kHz mono PCM WAV is ~320 KB; headroom for a slow stop.
export const VOICE_MIMIC_CLIP_MAX_BYTES = 420 * 1024;
export const VOICE_MIMIC_CLIP_TTL_MS = 5 * 60 * 1000;
export const VOICE_MIMIC_CLIP_MAX_ENTRIES = 200;

interface StoredVoiceMimicClip {
  sessionId: string;
  teamId: string;
  buffer: Buffer;
  mimeType: string;
  expiresAt: number;
}

export interface SaveVoiceMimicClipInput {
  sessionId: string;
  teamId: string;
  buffer: Buffer;
  mimeType: string;
}

export interface VoiceMimicClipPayload {
  buffer: Buffer;
  mimeType: string;
}

/**
 * Process-local ephemeral storage for short player voice-mimic takes during a
 * live Closest round. Clips live in memory only (never DB or object storage),
 * expire automatically after 5 minutes, and are strictly bounded by size and
 * total entry count.
 */
@Injectable()
export class VoiceMimicClipStore {
  private readonly entries = new Map<string, StoredVoiceMimicClip>();

  save(input: SaveVoiceMimicClipInput): string {
    const now = Date.now();
    this.pruneExpired(now);

    if (!Buffer.isBuffer(input.buffer) || input.buffer.length === 0) {
      throw new LiveSessionDomainError(
        'INVALID_VOICE_MIMIC_AUDIO',
        'Voice mimic audio clip is empty',
      );
    }
    if (input.buffer.length > VOICE_MIMIC_CLIP_MAX_BYTES) {
      throw new LiveSessionDomainError(
        'VOICE_MIMIC_AUDIO_TOO_LARGE',
        `Voice mimic audio clip exceeds ${VOICE_MIMIC_CLIP_MAX_BYTES} bytes`,
      );
    }

    while (this.entries.size >= VOICE_MIMIC_CLIP_MAX_ENTRIES) {
      const oldestKey = this.entries.keys().next().value;
      if (oldestKey === undefined) break;
      this.entries.delete(oldestKey);
    }

    const clipId = randomUUID();
    const mimeType = input.mimeType?.trim() || 'audio/webm';
    this.entries.set(clipId, {
      sessionId: input.sessionId,
      teamId: input.teamId,
      buffer: Buffer.from(input.buffer),
      mimeType,
      expiresAt: now + VOICE_MIMIC_CLIP_TTL_MS,
    });
    return clipId;
  }

  get(sessionId: string, clipId: string): VoiceMimicClipPayload | null {
    const now = Date.now();
    this.pruneExpired(now);

    const entry = this.entries.get(clipId);
    if (!entry) return null;
    if (entry.sessionId !== sessionId) return null;
    if (entry.expiresAt <= now) {
      this.entries.delete(clipId);
      return null;
    }
    return {
      buffer: entry.buffer,
      mimeType: entry.mimeType,
    };
  }

  delete(sessionId: string, clipId: string): void {
    if (this.entries.get(clipId)?.sessionId === sessionId) {
      this.entries.delete(clipId);
    }
  }

  purgeSession(sessionId: string): void {
    for (const [clipId, entry] of this.entries.entries()) {
      if (entry.sessionId === sessionId) {
        this.entries.delete(clipId);
      }
    }
  }

  private pruneExpired(now: number): void {
    for (const [clipId, entry] of this.entries.entries()) {
      if (entry.expiresAt <= now) {
        this.entries.delete(clipId);
      }
    }
  }
}
