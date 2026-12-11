import { createHash } from 'crypto';
import { Logger } from '@nestjs/common';
import type { FactVerificationResult } from '../domain/fact-verification.types';
import {
  SONG_LENGTH_ENTITY_PREFIX,
  SONG_LENGTH_FAMILY_KEY,
  SONG_LENGTH_MECHANIC_KEY,
  isCanonicalLengthTrack,
  minutesAndSeconds,
  songLengthEntityId,
  songLengthPrompt,
  songLengthSlider,
  verifySongLength,
  type SongLengthStamp,
} from '../domain/song-length';
import type {
  FirstNoteCatalogSong,
  FirstNoteSongCatalogService,
} from './first-note-song-catalog.service';
import type { ItunesSongPreviewDiscoveryProvider } from '../infrastructure/itunes-song-preview.discovery';

export interface SongLengthPlan {
  song: FirstNoteCatalogSong;
  entityId: string;
}

export interface SongLengthBuiltCandidate {
  draft: Record<string, unknown>;
  factualClaims: string[];
  authoring: Record<string, unknown>;
}

export function isSongLengthSlot(
  mechanicKey: string | undefined,
  familyKey: string | null | undefined,
): boolean {
  return (
    mechanicKey === SONG_LENGTH_MECHANIC_KEY &&
    familyKey === SONG_LENGTH_FAMILY_KEY
  );
}

/**
 * «كم مدة الأغنية؟»: the engine picks each slot's song from the Scope's song
 * catalog (the same one من أول نغمة uses: the owner's artists, or the pinned
 * songs of «زمن الطيبين») and fixes the answer to the store track's own
 * duration. The question is the engine's too; the model's slot is a
 * placeholder.
 */
export class SongLengthQuestionService {
  private readonly logger = new Logger(SongLengthQuestionService.name);

  constructor(
    private readonly catalogs: Pick<
      FirstNoteSongCatalogService,
      'covers' | 'build' | 'arabicNames'
    >,
    private readonly store?: Pick<
      ItunesSongPreviewDiscoveryProvider,
      'lookupTracks'
    >,
    private readonly now: () => Date = () => new Date(),
  ) {}

  covers(scopeKey: string): boolean {
    return this.catalogs.covers(scopeKey);
  }

  /**
   * One song per slot, seeded by the job: a different artist for each while
   * the catalog allows. Ordinals with no song left are reported, and the
   * caller refuses the batch before anything is spent.
   */
  async planBatch(input: {
    jobId: string;
    scopeKey: string;
    ordinals: readonly number[];
    usedEntityIds?: readonly string[];
  }): Promise<{ plans: Map<number, SongLengthPlan>; unplanned: number[] }> {
    const plans = new Map<number, SongLengthPlan>();
    if (!input.ordinals.length) return { plans, unplanned: [] };
    const used = new Set(
      (input.usedEntityIds ?? []).filter((id) =>
        id.startsWith(SONG_LENGTH_ENTITY_PREFIX),
      ),
    );
    const catalog = this.catalogs.covers(input.scopeKey)
      ? await this.catalogs.build({
          scopeKey: input.scopeKey,
          count: input.ordinals.length,
          variantKeys: [],
        })
      : null;
    const pool = (catalog?.songs ?? []).filter(
      (song) =>
        isCanonicalLengthTrack(song.track) &&
        !used.has(songLengthEntityId(song.track.trackId)),
    );
    const ordered = [...pool].sort((a, b) =>
      rank(input.jobId, a).localeCompare(rank(input.jobId, b)),
    );
    const artists = new Set<number>();
    const taken = new Set<number>();
    const unplanned: number[] = [];
    for (const ordinal of input.ordinals) {
      const pick =
        ordered.find(
          (song) =>
            !taken.has(song.track.trackId) &&
            !artists.has(song.artist.artistId),
        ) ?? ordered.find((song) => !taken.has(song.track.trackId));
      if (!pick) {
        unplanned.push(ordinal);
        continue;
      }
      taken.add(pick.track.trackId);
      artists.add(pick.artist.artistId);
      plans.set(ordinal, {
        song: pick,
        entityId: songLengthEntityId(pick.track.trackId),
      });
    }
    return { plans, unplanned };
  }

  brief(): string {
    return 'DRAWN BY THE ENGINE — return the shortest valid placeholder for this slot; it is discarded.';
  }

  /** The candidate: the store track's duration, the engine's question. */
  async build(plan: SongLengthPlan): Promise<SongLengthBuiltCandidate> {
    const { song } = plan;
    const { track, artist } = song;
    const seconds = track.trackSeconds!;
    const slider = songLengthSlider(seconds);
    const title =
      song.pinned?.titleAr ??
      arabicOrNothing((await this.catalogs.arabicNames(track.trackId)).title) ??
      track.trackName.replace(/\s*[([].*$/, '').trim();
    const prompt = songLengthPrompt({
      title,
      artistAr: artist.nameAr,
      unit: slider.unit,
    });
    const stamp: SongLengthStamp = {
      trackId: track.trackId,
      artistId: track.artistId,
      trackName: track.trackName,
      artistName: track.artistName,
      trackSeconds: seconds,
      trackViewUrl: track.trackViewUrl,
      unit: slider.unit,
      value: slider.value,
    };
    const shown =
      slider.unit === 'ثانية'
        ? `${seconds} ثانية (${minutesAndSeconds(seconds)})`
        : `${slider.value} دقيقة (${minutesAndSeconds(seconds)})`;
    return {
      draft: {
        prompt: { ar: prompt },
        answerPayload: { mode: 'closest', correctValue: slider.value },
        mechanicPayload: {
          closestSlider: {
            mode: 'numeric-range',
            min: slider.min,
            max: slider.max,
            step: slider.step,
            unit: slider.unit,
          },
        },
        metadata: {
          notes: `Answer: store track ${track.trackId} (${track.trackName} — ${track.artistName}${track.collectionName ? `, ${track.collectionName}` : ''}) lasts ${minutesAndSeconds(seconds)}.`,
          entityId: plan.entityId,
        },
      },
      factualClaims: [
        `«${title}» لـ${artist.nameAr} مدتها ${shown} في تسجيل المتجر ${track.trackId}`,
      ],
      authoring: {
        concept: `${SONG_LENGTH_FAMILY_KEY} · ${track.trackName} — ${track.artistName}`,
        answerBasis: 'knowledge-anchored',
        playerReasoningStrategy:
          slider.unit === 'ثانية'
            ? 'Hum it through: verse, chorus, verse, chorus, bridge. Most songs land between three and four and a half minutes; then convert to seconds.'
            : 'A طرب recording runs long: count the sections and the repeats of the refrain.',
        domainDescription:
          slider.unit === 'ثانية'
            ? `Length of a song in seconds, ${slider.min} to ${slider.max}`
            : `Length of a recording in minutes, ${slider.min} to ${slider.max}`,
        stepsFromMin: (slider.value - slider.min) / slider.step,
        songLength: stamp,
      },
    };
  }

  /**
   * The fact check for a song-length candidate: the same store track read
   * again. `null` for any other candidate.
   */
  async verify(candidate: {
    authoring?: unknown;
    draft?: unknown;
    factualClaims?: readonly string[] | null;
  }): Promise<FactVerificationResult | null> {
    const stamp = (
      candidate.authoring as { songLength?: SongLengthStamp } | null
    )?.songLength;
    if (!stamp?.trackId) return null;
    let current: { trackSeconds?: number; trackViewUrl: string } | null = null;
    try {
      current =
        (await this.store?.lookupTracks([stamp.trackId]))?.find(
          (track) => track.trackId === stamp.trackId,
        ) ?? null;
    } catch (error) {
      this.logger.warn(
        `song length: lookup of ${stamp.trackId} failed (${error instanceof Error ? error.message : String(error)})`,
      );
    }
    return verifySongLength({
      stamp,
      correctValue: (
        candidate.draft as { answerPayload?: { correctValue?: unknown } } | null
      )?.answerPayload?.correctValue,
      claim:
        candidate.factualClaims?.[0] ??
        `${stamp.trackName} — ${stamp.artistName}: ${stamp.value} ${stamp.unit}`,
      current,
      retrievedAt: this.now().toISOString(),
    });
  }
}

function rank(seed: string, song: FirstNoteCatalogSong): string {
  return createHash('sha256')
    .update(`${seed}:${song.track.trackId}`)
    .digest('hex');
}

function arabicOrNothing(value: string | undefined): string | undefined {
  return value && /[؀-ۿ]/.test(value) ? value : undefined;
}
