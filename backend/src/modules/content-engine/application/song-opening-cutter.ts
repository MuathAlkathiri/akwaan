import { createHash } from 'crypto';
import {
  SilentClipError,
  type AudioTrimmerService,
} from '../infrastructure/audio-trimmer.service';
import type { MediaAudioCheckService } from './media-audio-check.service';

/** The bitrate `AudioTrimmerService` writes; seconds are read off the size. */
export const TRIMMED_MP3_BITS_PER_SECOND = 160_000;

export type SongOpeningFailure =
  | 'VOCALS_NOT_LOCATED'
  | 'SONG_NO_VOCALS'
  | 'SONG_TITLE_IN_CLIP'
  | 'SONG_CLIP_SILENT';

export interface SongOpeningCutInput {
  /** The source recording as MP3. */
  source: Buffer;
  /**
   * How long the source plays. Absent, it is read off the size: right only
   * for MP3 the trimmer itself wrote.
   */
  sourceSeconds?: number;
  /** How long the clip is. */
  seconds: number;
  clipTitle: string;
  songTitle: string;
  artist: string;
  /** Titles the clip must not sing («زمن الطيبين»). */
  avoidSungTitles?: readonly string[];
  /** The reviewer's own start: nothing is listened for. */
  startSeconds?: number;
  jobId?: string;
  /** Identifies the paid listening call: `<candidate>:<slot>`. */
  reservationScope: string;
  /** What the source is, for the reservation key (its URL). */
  sourceKey: string;
}

export type SongOpeningCut =
  | { status: 'cut'; clip: Buffer; startSeconds: number; seconds: number }
  | { status: 'failed'; failureReason: SongOpeningFailure };

/**
 * من أول نغمة's clip out of a longer recording. A recording that opens on a
 * long instrumental intro would give the auction fifteen seconds of music
 * with no song in it, so the clip starts a second before the voice comes in,
 * kept whole inside the source. With no listener configured, the opening as
 * it is. A song whose title must not be sung needs a listener: without one
 * there is no clip, never an unchecked opening.
 */
export async function cutSongOpening(
  deps: { trimmer: AudioTrimmerService; audioCheck?: MediaAudioCheckService },
  input: SongOpeningCutInput,
): Promise<SongOpeningCut> {
  const { trimmer, audioCheck } = deps;
  const sourceSeconds =
    input.sourceSeconds ??
    (input.source.length * 8) / TRIMMED_MP3_BITS_PER_SECOND;
  const digest = createHash('sha256')
    .update(input.sourceKey)
    .digest('hex')
    .slice(0, 12);
  let startSeconds = 0;
  if (input.startSeconds !== undefined) {
    startSeconds = Math.max(
      0,
      Math.min(
        Math.floor(input.startSeconds),
        Math.floor(sourceSeconds - Math.min(input.seconds, sourceSeconds)),
      ),
    );
  } else if (input.avoidSungTitles?.length) {
    if (!audioCheck?.isAvailable()) {
      return { status: 'failed', failureReason: 'VOCALS_NOT_LOCATED' };
    }
    const window = await audioCheck.locateTitleFreeWindow({
      jobId: input.jobId,
      reservationKey: `${input.reservationScope}:title-free:${digest}`,
      audioBytes: input.source,
      mimetype: 'audio/mpeg',
      clipTitle: input.clipTitle,
      songTitle: input.songTitle,
      artist: input.artist,
      previewSeconds: sourceSeconds,
      titles: [...input.avoidSungTitles],
      windowSeconds: input.seconds,
    });
    if (window.status !== 'located') {
      return {
        status: 'failed',
        failureReason:
          window.status === 'silent'
            ? 'SONG_NO_VOCALS'
            : window.status === 'title-in-clip'
              ? 'SONG_TITLE_IN_CLIP'
              : 'VOCALS_NOT_LOCATED',
      };
    }
    startSeconds = window.startSeconds ?? 0;
  } else if (audioCheck?.isAvailable()) {
    const vocals = await audioCheck.locateVocalStart({
      jobId: input.jobId,
      reservationKey: `${input.reservationScope}:vocals:${digest}`,
      audioBytes: input.source,
      mimetype: 'audio/mpeg',
      clipTitle: input.clipTitle,
      songTitle: input.songTitle,
      artist: input.artist,
      previewSeconds: sourceSeconds,
    });
    if (vocals.status !== 'located') {
      return {
        status: 'failed',
        failureReason:
          vocals.status === 'silent' ? 'SONG_NO_VOCALS' : 'VOCALS_NOT_LOCATED',
      };
    }
    startSeconds = Math.max(
      0,
      Math.min(
        Math.floor((vocals.startSeconds ?? 0) - 1),
        Math.floor(sourceSeconds - input.seconds),
      ),
    );
  }
  const seconds = Math.min(input.seconds, sourceSeconds - startSeconds);
  let clip: Buffer;
  try {
    clip = await trimmer.cutMp3(input.source, {
      startSeconds,
      durationSeconds: seconds,
    });
  } catch (error) {
    if (error instanceof SilentClipError) {
      return { status: 'failed', failureReason: 'SONG_CLIP_SILENT' };
    }
    throw error;
  }
  return { status: 'cut', clip, startSeconds, seconds };
}
