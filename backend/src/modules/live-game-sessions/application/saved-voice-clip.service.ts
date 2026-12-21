import { randomBytes } from 'crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  MEDIA_OBJECT_STORAGE,
  MediaObjectStorage,
} from '../../../common/uploads/media-object-storage';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import { UsersService } from '../../users/users.service';
import { SavedVoiceClipRepository } from '../infrastructure/saved-voice-clip.repository';
import { SavedVoiceClip } from '../infrastructure/saved-voice-clip.schema';
import { LIVE_SESSION_CLOCK, LiveSessionClock } from './live-session-clock';
import { ScopeNamingService } from './scope-naming.service';
import { VoiceMimicClipPayload } from './voice-mimic-clip.store';

/** Off unless it says "true". */
export const VOICE_CLIP_SAVING_ENABLED = 'VOICE_CLIP_SAVING_ENABLED';
/** Account emails, comma separated. Empty: nobody's matches are kept. */
export const VOICE_CLIP_SAVING_HOST_EMAILS = 'VOICE_CLIP_SAVING_HOST_EMAILS';

export interface VoiceClipToKeep {
  sessionId: string;
  clipId: string;
  itemId: string;
  prompt: string;
  /** Null when the judge could not score the take. */
  score: number | null;
  durationMs?: number;
  take: VoiceMimicClipPayload;
}

/**
 * Keeps «تقليد الصوت» takes from the owner's own matches, for as long as the
 * owner wants them. Temporary: everyone else's takes live in memory for five
 * minutes and are gone.
 *
 * To stop, turn the switch off. To remove: drop the `keep` call in
 * `VoiceMimicJudgingService`; the admin page stays until the clips are deleted.
 */
@Injectable()
export class SavedVoiceClipService {
  private readonly logger = new Logger(SavedVoiceClipService.name);

  constructor(
    private readonly config: ConfigService,
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    private readonly users: UsersService,
    private readonly records: SavedVoiceClipRepository,
    @Inject(MEDIA_OBJECT_STORAGE)
    private readonly storage: MediaObjectStorage,
    private readonly scopeNaming: ScopeNamingService,
    @Inject(LIVE_SESSION_CLOCK)
    private readonly clock: LiveSessionClock,
  ) {}

  /** Never throws: a clip that cannot be kept must not touch the game. */
  async keep(input: VoiceClipToKeep): Promise<void> {
    try {
      if (!(await this.isWanted(input.sessionId))) return;
      // Never to the local disk: `/uploads` is served to anyone.
      if (!this.storage.enabled) {
        throw new Error('there is no object storage to keep it in');
      }
      await this.store(input);
    } catch (error) {
      this.logger.warn(
        `voice clip not kept (${input.sessionId}): ${error instanceof Error ? error.message : String(error)}`,
      );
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

  /** The switch is on, and a listed account created this session. */
  private async isWanted(sessionId: string): Promise<boolean> {
    const setting = (name: string) => this.config.get<string>(name) ?? '';
    if (setting(VOICE_CLIP_SAVING_ENABLED).trim() !== 'true') return false;
    const hosts = setting(VOICE_CLIP_SAVING_HOST_EMAILS)
      .split(',')
      .map((email) => email.trim().toLowerCase())
      .filter(Boolean);
    if (hosts.length === 0) return false;
    // From the stored session and account: nothing a phone sends is asked.
    const session = await this.sessions.findById(sessionId);
    if (!session) return false;
    const host = await this.users.findById(session.controllerActorId);
    return hosts.includes(host.email.trim().toLowerCase());
  }

  private async store(input: VoiceClipToKeep): Promise<void> {
    // Its own random address: the clip id is known to the whole room.
    const objectKey = `voice-clips/${randomBytes(32).toString('hex')}`;
    const place = await this.scopeNaming.placeOf(input.itemId);
    await this.storage.put(objectKey, input.take.buffer, input.take.mimeType);
    let kept = false;
    try {
      kept = await this.records.insert({
        _id: input.clipId,
        sessionId: input.sessionId,
        itemId: input.itemId,
        prompt: input.prompt,
        ...place,
        score: input.score,
        durationMs: input.durationMs ?? null,
        mimeType: input.take.mimeType,
        objectKey,
        savedAt: this.clock.now(),
      });
    } finally {
      // The record failed, or this take already has one.
      if (!kept) await this.storage.remove(objectKey);
    }
  }
}
