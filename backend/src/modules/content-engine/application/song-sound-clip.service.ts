import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import {
  SONG_SOUND_GAP_SECONDS,
  SONG_SOUND_MAX_SECONDS,
  type SongSoundIntent,
  type SongSoundPart,
} from '../domain/song-sound';
import {
  AudioTrimmerService,
  SilentClipError,
} from '../infrastructure/audio-trimmer.service';
import { EngineAudioIngestionService } from '../infrastructure/engine-audio-ingestion.service';
import { EngineImageIngestionService } from '../infrastructure/engine-image-ingestion.service';
import {
  ITUNES_PREVIEW_LICENCE_NOTE,
  ItunesSongPreviewDiscoveryProvider,
} from '../infrastructure/itunes-song-preview.discovery';
import { EngineSongCutDocument } from '../schemas/engine-song-cut.schema';

/** Who made the clip, for its provenance: the engine, from its Scope's songs. */
export const SONG_SOUND_PROVIDER = 'song-sound';

/** A song's recording as it was used, for the rights record. */
interface PartRecording {
  bytes: Buffer;
  /** Where it came from and what is known of its rights. */
  record: string;
}

export type SongSoundClip =
  | { status: 'made'; clip: Buffer; licenceNote: string }
  | { status: 'failed'; failureReason: string };

/**
 * The sound of a sound question: each song's approved clip, or its store
 * preview, joined into one MP3. No model hears or chooses anything here.
 */
@Injectable()
export class SongSoundClipService {
  private readonly logger = new Logger(SongSoundClipService.name);

  constructor(
    @InjectModel(EngineSongCutDocument.name)
    private readonly cuts: Model<EngineSongCutDocument>,
    private readonly files: EngineImageIngestionService,
    private readonly audio: EngineAudioIngestionService,
    private readonly trimmer: AudioTrimmerService,
    // Named: Nest cannot read a class out of `X | null`.
    @Optional()
    @Inject(ItunesSongPreviewDiscoveryProvider)
    private readonly store?: ItunesSongPreviewDiscoveryProvider | null,
  ) {}

  async make(sound: SongSoundIntent): Promise<SongSoundClip> {
    if (!this.trimmer.isAvailable())
      return { status: 'failed', failureReason: 'SONG_AUDIO_UNAVAILABLE' };
    const gaps = sound.recipe === 'sequence' ? sound.parts.length - 1 : 0;
    const played =
      sound.partSeconds *
        (sound.recipe === 'sequence' ? sound.parts.length : 1) +
      gaps * SONG_SOUND_GAP_SECONDS;
    if (played > SONG_SOUND_MAX_SECONDS)
      return { status: 'failed', failureReason: 'SONG_SOUND_TOO_LONG' };
    try {
      const recordings: PartRecording[] = [];
      for (const part of sound.parts) {
        const recording = await this.recordingOf(part, sound.partSeconds);
        if (!recording)
          return {
            status: 'failed',
            failureReason: 'SONG_SOUND_SOURCE_MISSING',
          };
        recordings.push(recording);
      }
      return {
        status: 'made',
        clip: await this.trimmer.joinMp3(
          recordings.map(({ bytes }) => bytes),
          {
            recipe: sound.recipe,
            partSeconds: sound.partSeconds,
            gapSeconds: SONG_SOUND_GAP_SECONDS,
          },
        ),
        licenceNote: sound.parts
          .map(
            ({ title, singer }, at) =>
              `${at + 1}. ${title}${singer ? ` — ${singer}` : ''} [${recordings[at].record}]`,
          )
          .join(' · '),
      };
    } catch (error) {
      this.logger.warn(
        `song sound not made: ${error instanceof Error ? error.message : String(error)}`,
      );
      return {
        status: 'failed',
        failureReason:
          error instanceof SilentClipError
            ? 'SONG_CLIP_SILENT'
            : 'SONG_SOUND_NOT_MADE',
      };
    }
  }

  private async recordingOf(
    part: SongSoundPart,
    seconds: number,
  ): Promise<PartRecording | null> {
    if (part.clipUrl) {
      const kept = await this.files.readStoredBytes(part.clipUrl);
      if (
        kept &&
        // An approved clip shorter than this question needs is no use to it.
        (await this.trimmer.durationSeconds(kept.bytes)) >= seconds + 0.5
      )
        return {
          bytes: kept.bytes,
          record: `approved clip of question ${part.contentItemId}, rights as recorded there`,
        };
    }
    const preview =
      part.trackId === null ? null : await this.preview(part.trackId);
    if (!preview || !part.startSeconds) return preview;
    return {
      ...preview,
      bytes: await this.trimmer.cutMp3(preview.bytes, {
        startSeconds: part.startSeconds,
        // A little more than is played: silence at its start is dropped.
        durationSeconds: seconds + 1,
      }),
    };
  }

  private async preview(trackId: number): Promise<PartRecording | null> {
    const record = `${ITUNES_PREVIEW_LICENCE_NOTE} https://music.apple.com/sa/song/${trackId}`;
    const held = await this.cuts.findOne({ trackId }).lean().exec();
    const kept = held ? await this.files.readStoredBytes(held.url) : null;
    if (kept) return { bytes: kept.bytes, record };
    const track = (await this.store?.lookupTracks([trackId]))?.find(
      (one) => one.trackId === trackId,
    );
    if (!track || !this.store) return null;
    const bytes = await this.trimmer.toMp3(
      await this.store.fetchPreviewBytes(track.previewUrl),
    );
    const stored = await this.audio.ingestBytes(bytes);
    // Not kept is only slower: the question itself can still be made.
    if (stored.status === 'resolved')
      await this.cuts
        .updateOne(
          { trackId },
          {
            $set: {
              url: stored.asset.url,
              sourceUrl: track.previewUrl,
              licenceNote: ITUNES_PREVIEW_LICENCE_NOTE,
            },
          },
          { upsert: true },
        )
        .exec();
    return { bytes, record };
  }
}
