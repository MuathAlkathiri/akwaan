import { randomBytes } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import {
  MEDIA_OBJECT_STORAGE,
  MediaObjectStorage,
} from '../../../common/uploads/media-object-storage';
import {
  CLOSEST_MODE_KEY,
  ClosestItemResult,
  ClosestRuntimeItem,
} from '../domain/closest-gameplay.plugin';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../domain/gameplay-runtime.repository';
import {
  LiveSessionDomainError,
  LiveSessionForbiddenError,
} from '../domain/live-session.errors';
import { SavedVoiceClipRepository } from '../infrastructure/saved-voice-clip.repository';
import { SavedVoiceClip } from '../infrastructure/saved-voice-clip.schema';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { ScopeNamingService } from './scope-naming.service';
import { VoiceMimicClipStore } from './voice-mimic-clip.store';

/**
 * The consent wordings a phone may show, newest first. A changed wording gets
 * a new version here and in the frontend (`voice-clip-consent.tsx`); old ones
 * stay, so a record always says exactly what its player agreed to.
 */
export const VOICE_CLIP_CONSENT_VERSIONS = ['2026-12-22'] as const;

export interface VoiceClipConsentInput {
  sessionId: string;
  clipId: string;
  participantId: string;
  consentVersion: string;
}

/**
 * Voice takes kept because the player who recorded them said yes. Every other
 * take lives in memory for five minutes and is gone.
 */
@Injectable()
export class SavedVoiceClipService {
  constructor(
    private readonly held: VoiceMimicClipStore,
    private readonly records: SavedVoiceClipRepository,
    @Inject(MEDIA_OBJECT_STORAGE)
    private readonly storage: MediaObjectStorage,
    @Inject(GAMEPLAY_RUNTIME_REPOSITORY)
    private readonly runtimes: GameplayRuntimeRepository,
    private readonly scopeNaming: ScopeNamingService,
    @Inject(LIVE_SESSION_CLOCK)
    private readonly clock: LiveSessionClock,
  ) {}

  async saveWithConsent(input: VoiceClipConsentInput): Promise<void> {
    if (
      !(VOICE_CLIP_CONSENT_VERSIONS as readonly string[]).includes(
        input.consentVersion,
      )
    ) {
      throw new LiveSessionDomainError(
        'VOICE_CLIP_CONSENT_UNKNOWN',
        'The consent wording is not one this server knows',
      );
    }
    const take = this.held.get(input.sessionId, input.clipId);
    if (!take) {
      throw new LiveSessionDomainError(
        'VOICE_CLIP_EXPIRED',
        'This recording is no longer held',
      );
    }
    if (take.participantId !== input.participantId) {
      throw new LiveSessionForbiddenError();
    }
    // Never to the local disk: `/uploads` is served to anyone.
    if (!this.storage.enabled) {
      throw new LiveSessionDomainError(
        'VOICE_CLIP_STORAGE_UNAVAILABLE',
        'There is no object storage to keep this recording in',
      );
    }
    const played = await this.playedItem(
      input.sessionId,
      input.clipId,
      take.teamId,
    );
    if (await this.records.findById(input.clipId)) return;

    // Its own random address: the clip id is known to the whole room.
    const objectKey = `voice-clips/${randomBytes(32).toString('hex')}`;
    const place = await this.scopeNaming.placeOf(played.itemId);
    await this.storage.put(objectKey, take.buffer, take.mimeType);
    let kept = false;
    try {
      kept = await this.records.insert({
        _id: input.clipId,
        sessionId: input.sessionId,
        ...played,
        ...place,
        durationMs: take.durationMs ?? null,
        mimeType: take.mimeType,
        objectKey,
        consentAt: this.clock.now(),
        consentVersion: input.consentVersion,
      });
    } finally {
      // The record failed, or another yes for the same take got there first.
      if (!kept) await this.storage.remove(objectKey);
    }
  }

  page(input: { before?: Date; limit: number }): Promise<SavedVoiceClip[]> {
    return this.records.page(input);
  }

  async audio(id: string): Promise<{ bytes: Buffer; mimeType: string } | null> {
    const record = await this.records.findById(id);
    if (!record) return null;
    const file = await this.storage.get(record.objectKey);
    return file ? { bytes: file.bytes, mimeType: record.mimeType } : null;
  }

  /** The file first: while the record stands, a failed delete can be retried. */
  async delete(id: string): Promise<boolean> {
    const record = await this.records.findById(id);
    if (!record) return false;
    await this.storage.erase(record.objectKey);
    await this.records.deleteById(id);
    return true;
  }

  /** What the take was for, once its item has been revealed. */
  private async playedItem(
    sessionId: string,
    clipId: string,
    teamId: string,
  ): Promise<{ itemId: string; prompt: string; score: number | null }> {
    const state = (await this.runtimes.findBySessionId(sessionId))?.serialize();
    const results =
      state?.modeKey === CLOSEST_MODE_KEY
        ? (JSON.parse(
            String(state.runtimeState.resultsJson ?? '[]'),
          ) as ClosestItemResult[])
        : [];
    const result = results.find(
      (entry) => entry.voiceClips?.[teamId] === clipId,
    );
    const items = JSON.parse(
      String(state?.runtimeState.itemsJson ?? '[]'),
    ) as ClosestRuntimeItem[];
    const item = result && items[result.itemIndex];
    if (!result || !item) {
      throw new LiveSessionDomainError(
        'VOICE_CLIP_NOT_REVEALED',
        'This recording has not been revealed in the running challenge',
      );
    }
    return {
      itemId: item.id,
      prompt: promptText(item.prompt),
      score: result.answers[teamId] ?? null,
    };
  }
}

function promptText(prompt: unknown): string {
  const text =
    prompt && typeof prompt === 'object'
      ? (prompt as { ar?: unknown }).ar
      : prompt;
  return typeof text === 'string' ? text.trim() : '';
}
