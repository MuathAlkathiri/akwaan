import { Inject, Injectable, Logger, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { AiProvider } from '../../ai-agent/domain/ai-provider.interface';
import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';
import {
  SONG_DRAW_TAG_PREFIX,
  songTagsOf,
} from '../../world-content/domain/draw-tags';
import {
  ContentItemStatus,
  ContentMediaType,
} from '../../world-content/domain/world-content.constants';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { Scope } from '../../world-content/schemas/scope.schema';
import { World } from '../../world-content/schemas/world.schema';
import type { CandidateAudioIntent } from '../domain/candidate-media-intent';
import { ENGINE_AI_PROVIDER } from '../domain/content-engine.constants';
import type { TokenUsage } from '../domain/engine-pricing.service';
import { showsLatinSingers } from '../domain/first-note-latin-singers';
import {
  LATIN_TITLE_SCOPES,
  firstNoteSongsOf,
} from '../domain/first-note-songs';
import { FIRST_NOTE_THEME_PROMPT_AR } from '../domain/first-note-themes';
import { resolveBankGenerationModel } from '../domain/generation-specification';
import { FAMILY_AUDIO_SLOT_KEY } from '../domain/media-requirements';
import { coverPool, type CoverSinger } from '../domain/song-covers';
import { COVER_SINGERS } from '../domain/song-covers.data';
import { SONG_PHRASE_COUNTS } from '../domain/song-phrase-counts.data';
import { songFameScore } from '../domain/song-sources';
import {
  HAND_FED_FAMILY_KEYS,
  PICK_SCHEMA,
  SONG_SOUND_FAMILIES,
  SONG_SOUND_FAMILY_KEYS,
  answerPlaces,
  fairOrder,
  fillOthers,
  leastPlayed,
  openSubjects,
  pickPrompt,
  pickTokens,
  readPicks,
  songSoundEntityId,
  songSoundQuestion,
  songSoundTags,
  songsFor,
  titleKeysOf,
  viewSlider,
  yearSpan,
  type PickRequest,
  type PoolSong,
  type SongContext,
  type SongKind,
  type SongPhraseCount,
  type SongSoundFamilyKey,
  type SongSoundPlan,
  type SongUses,
  type SongViews,
} from '../domain/song-sound';
import { ItunesSongPreviewDiscoveryProvider } from '../infrastructure/itunes-song-preview.discovery';
import {
  YOUTUBE_AUDIO_PROVIDER,
  YoutubeSongSearchProvider,
  clearYoutubeLead,
} from '../infrastructure/youtube-song-search.provider';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import { resolveHistoricalTarget } from './authoring-target-resolver';
import { EngineBudgetService } from './engine-budget.service';
import { SongFinderService } from './song-finder.service';
import { SongLibraryFeed } from './song-library-feed.service';

/** A clip a person started here is the song's own opening. */
const OPENING_STARTS_WITHIN_SECONDS = 3;
/** YouTube is asked about this many songs at a time. */
const VIEW_LOOKUPS_AT_ONCE = 4;
/** Songs looked up for each view question before the batch gives up. */
const VIEW_TRIES_PER_QUESTION = 4;
/** Songs of a large Scope one batch looks at, the least played of them. */
const MAX_POOL = 400;
/** Songs the wrong options of a question are chosen from, at least. */
const MIN_CHOICE = 24;
/** Families that need the song's year. */
const NEEDS_YEAR: ReadonlySet<SongSoundFamilyKey> = new Set([
  'oldest-by-ear',
  'release-year',
]);
const PICK_TIMEOUT_MS = 60_000;
export const SONG_PICK_STAGE = 'song_pick';
/** «A & B», «A, B», «A feat. B»: more than one voice. */
const SEVERAL_SINGERS = /\s(?:&|x|و)\s|,|،|\bfeat\b|\bft\b/i;

interface StoredItem {
  _id: unknown;
  prompt?: { ar?: string };
  media?: { assets?: Array<{ url?: string }> };
  answerPayload?: { acceptedAnswers?: string[] };
  mechanicPayload?: unknown;
  metadata?: { entityId?: string } | null;
}

interface StoredPlan {
  publishedContentItemId?: unknown;
  mediaPlan?: Array<{
    provenance?: { provider?: string; clip?: { startSeconds?: number } };
  }>;
}

const kindOf = (scopeKey: string): SongKind =>
  scopeKey === 'sheilat' ? 'sheila' : 'song';

const riyadhDay = (now: Date): string =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Riyadh' }).format(now);

/**
 * The Music World's sound families (`domain/song-sound.ts`), planned before
 * anything is spent. The songs are the Scope's own: the approved library, the
 * «من أول نغمة» pins, and the songs already live there with their approved
 * clips. When those not played yet run low, the engine finds more first
 * (`SongFinderService`). One cheap call may choose the wrong options of a whole batch from a
 * numbered list; without it, or where its choice breaks a rule, the engine
 * chooses. A song is never taken from a model's memory.
 */
@Injectable()
export class SongSoundQuestionService {
  private readonly logger = new Logger(SongSoundQuestionService.name);
  /** Tests give their own. */
  phrases: readonly SongPhraseCount[] = SONG_PHRASE_COUNTS;
  coverSingers: readonly CoverSinger[] = COVER_SINGERS;
  now: () => Date = () => new Date();

  constructor(
    @InjectModel(ContentItem.name)
    private readonly contentItems: Model<ContentItem>,
    @InjectModel(World.name) private readonly worlds: Model<World>,
    @InjectModel(Scope.name) private readonly scopes: Model<Scope>,
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
    private readonly library: SongLibraryFeed,
    private readonly budget: EngineBudgetService,
    private readonly config: ConfigService,
    // Named: Nest cannot read a class out of `X | null`, and an optional one it
    // cannot read is silently absent (production, 2026-12-31).
    @Optional()
    @Inject(ItunesSongPreviewDiscoveryProvider)
    private readonly store?: ItunesSongPreviewDiscoveryProvider | null,
    @Optional()
    @Inject(YoutubeSongSearchProvider)
    private readonly youtube?: YoutubeSongSearchProvider | null,
    @Optional()
    @Inject(ENGINE_AI_PROVIDER)
    private readonly provider?: AiProvider | null,
    @Optional() private readonly finder?: SongFinderService,
  ) {}

  /** The Scope's real songs, each once: library, then pins, then live ones. */
  async pool(worldKey: string, scopeKey: string): Promise<PoolSong[]> {
    const live = await this.liveSongs(worldKey, scopeKey);
    const liveById = new Map(live.map((song) => [song.id, song]));
    const latin = showsLatinSingers(scopeKey);
    const kind = kindOf(scopeKey);
    const decided = this.library.songsOf(scopeKey);
    const fromLibrary = decided.flatMap((song): PoolSong[] => {
      if (song.status === 'rejected') return [];
      const title =
        song.titleAr ??
        (LATIN_TITLE_SCOPES.has(scopeKey) ? song.titleStore : null);
      if (!title) return [];
      return [
        {
          id: String(song.trackId),
          trackId: song.trackId,
          artistId: song.artistId,
          title,
          titleKeys: titleKeysOf([title, song.titleStore, ...song.alternates]),
          singer: latin ? song.singerLatin : song.singerAr,
          year: song.year,
          yearSource: song.yearSource,
          flags: {
            openingGivesTitle: song.flags.includes('opening-gives-title'),
            coverOrRemake: song.flags.includes('cover-or-remake'),
            moreThanOneSinger: song.flags.includes('more-than-one-singer'),
          },
          fame: songFameScore(song.fame),
          openingHeard: song.status === 'approved',
          startsAtTheStart: false,
          kind,
          source: 'library',
          ...(song.previewUrl ? { previewUrl: song.previewUrl } : {}),
        },
      ];
    });
    const fromPins = (
      firstNoteSongsOf(scopeKey, this.library.firstNotePins())?.songs ?? []
    ).map((pin): PoolSong => ({
      id: String(pin.trackId),
      trackId: pin.trackId,
      artistId: pin.artist.artistId,
      title: pin.titleAr,
      titleKeys: titleKeysOf([
        pin.titleAr,
        pin.titleStore,
        ...(pin.alternates ?? []),
      ]),
      singer: latin ? pin.artist.name : pin.artist.nameAr,
      year: pin.originalYear?.year ?? null,
      yearSource: pin.originalYear?.source ?? null,
      flags: {
        openingGivesTitle: false,
        coverOrRemake: false,
        moreThanOneSinger: !pin.singleSinger,
      },
      // Nobody confirmed that its opening keeps the title to itself.
      openingHeard: false,
      startsAtTheStart: false,
      kind,
      source: 'pin',
    }));
    const pool = new Map<string, PoolSong>();
    for (const song of [...fromLibrary, ...fromPins, ...live]) {
      if (
        pool.has(song.id) ||
        this.library.isRefused({
          trackId: song.trackId,
          artistId: song.artistId,
          titles: [song.title, ...song.titleKeys],
          singers: [song.singer],
        }) ||
        mentionsIsrael(`${song.title} ${song.singer}`)
      )
        continue;
      const played = liveById.get(song.id);
      pool.set(
        song.id,
        played && played !== song
          ? {
              ...song,
              storedClip: played.storedClip,
              openingHeard: true,
              startsAtTheStart: played.startsAtTheStart,
            }
          : song,
      );
    }
    return [...pool.values()];
  }

  /**
   * How many questions each song of the Scope is in, live or waiting for the
   * owner, whatever the family: as the answer or beside it.
   */
  async songUses(worldKey: string, scopeKey: string): Promise<SongUses> {
    const target = await resolveHistoricalTarget(
      this.worlds,
      this.scopes,
      worldKey,
      scopeKey,
    );
    const [live, waiting] = await Promise.all([
      target
        ? this.contentItems
            .find(
              {
                scopeId: target.scope._id,
                status: { $ne: ContentItemStatus.ARCHIVED },
              },
              { 'mechanicPayload.drawTags': 1, 'metadata.entityId': 1 },
            )
            .lean()
            .exec()
        : [],
      // A track is in one Scope, so another Scope's questions count nothing.
      this.candidates
        .find(
          {
            reviewStatus: { $in: ['pending', 'approved', null] },
            publishedContentItemId: null,
            draft: { $ne: null },
          },
          {
            'draft.mechanicPayload.drawTags': 1,
            'draft.metadata.entityId': 1,
          },
        )
        .lean()
        .exec(),
    ]);
    const uses = new Map<string, number>();
    for (const item of [
      ...(live as unknown as StoredItem[]),
      ...(waiting as unknown as Array<{ draft: StoredItem }>).map(
        ({ draft }) => draft,
      ),
    ])
      for (const tag of new Set(songTagsOf(item ?? {}))) {
        const id = tag.slice(SONG_DRAW_TAG_PREFIX.length);
        uses.set(id, (uses.get(id) ?? 0) + 1);
      }
    return uses;
  }

  /** Questions each family can still make for `mechanicKey` in this Scope. */
  async room(input: {
    worldKey: string;
    scopeKey: string;
    mechanicKey: string;
    used: ReadonlySet<string>;
  }): Promise<Partial<Record<SongSoundFamilyKey, number>>> {
    // No search here: a person waits for the answer.
    const grows = (await this.finder?.covers(input.scopeKey)) ?? false;
    const { songs: pool } = await this.withStore(
      await this.pool(input.worldKey, input.scopeKey),
    );
    const { songs: covers } =
      SONG_SOUND_FAMILIES['odd-singer-out'].mechanicKey === input.mechanicKey
        ? await this.withStore(this.coversOf(input.scopeKey))
        : { songs: [] };
    return Object.fromEntries(
      SONG_SOUND_FAMILY_KEYS.filter(
        (key) => SONG_SOUND_FAMILIES[key].mechanicKey === input.mechanicKey,
      ).map((key) => [
        key,
        grows && !HAND_FED_FAMILY_KEYS.has(key)
          ? Number.MAX_SAFE_INTEGER
          : openSubjects(key, pool, {
              used: input.used,
              seed: 'room',
              ...this.context(input.scopeKey, covers),
            }).length,
      ]),
    );
  }

  /**
   * A plan for every slot, or the ordinals the Scope has no songs left for.
   * Subjects and places are the engine's; the model is asked at most once.
   */
  async planBatch(input: {
    seed: string;
    /** What the one call is paid under. */
    jobId: string;
    callKey: string;
    worldKey: string;
    scopeKey: string;
    slots: ReadonlyArray<{ ordinal: number; familyKey: SongSoundFamilyKey }>;
    usedEntityIds?: readonly string[];
  }): Promise<{
    plans: Map<number, SongSoundPlan>;
    unplanned: number[];
    /** Songs of the Scope left out because the store gave no sound for them. */
    withoutSound: number;
  }> {
    const plans = new Map<number, SongSoundPlan>();
    if (!input.slots.length) return { plans, unplanned: [], withoutSound: 0 };
    const uses = await this.songUses(input.worldKey, input.scopeKey);
    await this.findMissing(input, uses);
    const families = new Set(input.slots.map(({ familyKey }) => familyKey));
    // Nothing is asked of the store that no question of the batch needs.
    const fromCovers = families.delete('odd-singer-out');
    const scope = families.size
      ? await this.withStore(
          (await this.pool(input.worldKey, input.scopeKey))
            .sort(fairOrder(uses))
            .slice(0, MAX_POOL),
        )
      : { songs: [], withoutSound: 0 };
    const covers = fromCovers
      ? await this.withStore(this.coversOf(input.scopeKey))
      : { songs: [], withoutSound: 0 };
    const pool = scope.songs;
    const withoutSound = scope.withoutSound + covers.withoutSound;
    const context = this.context(input.scopeKey, covers.songs);
    const used = new Set(input.usedEntityIds ?? []);
    const taken = new Set<string>();
    const queues = new Map<SongSoundFamilyKey, PoolSong[][]>();
    const views = new Map<string, SongViews>();
    for (const { familyKey } of input.slots) {
      if (queues.has(familyKey)) continue;
      let open = openSubjects(familyKey, pool, {
        used,
        uses,
        seed: input.seed,
        ...context,
      });
      if (familyKey === 'view-count') {
        const wanted = input.slots.filter(
          (slot) => slot.familyKey === familyKey,
        ).length;
        await this.readViews(
          open.map(([song]) => song),
          wanted,
          views,
        );
        open = open.filter(([song]) => views.has(song.id));
      }
      queues.set(familyKey, open);
    }
    const unplanned: number[] = [];
    const waiting: Array<{
      ordinal: number;
      familyKey: SongSoundFamilyKey;
      subject: PoolSong[];
    }> = [];
    for (const { ordinal, familyKey } of input.slots) {
      const queue = queues.get(familyKey)!;
      // A song the batch has not asked about yet, while there is one.
      const fresh = queue.findIndex((subject) =>
        subject.every(({ id }) => !taken.has(id)),
      );
      const [subject] = queue.splice(Math.max(fresh, 0), 1);
      if (!subject) {
        unplanned.push(ordinal);
        continue;
      }
      subject.forEach(({ id }) => taken.add(id));
      waiting.push({ ordinal, familyKey, subject });
    }
    // Nothing is spent where the Scope can make no question.
    if (!waiting.length) return { plans, unplanned, withoutSound };

    const timesUsed = new Map(uses);
    waiting.forEach(({ subject }) =>
      subject.forEach(({ id }) =>
        timesUsed.set(id, (timesUsed.get(id) ?? 0) + 1),
      ),
    );
    const requestOf = ({
      familyKey,
      subject,
    }: (typeof waiting)[number]): PickRequest => ({
      familyKey,
      subject,
      among: leastPlayed(
        songsFor(familyKey, pool, context).filter(
          (song) => !subject.some(({ id }) => id === song.id),
        ),
        timesUsed,
        Math.max(MIN_CHOICE, waiting.length * 4),
      ),
    });
    const tasteful = waiting.filter(
      ({ familyKey }) => SONG_SOUND_FAMILIES[familyKey].needsTaste,
    );
    const picks = new Map<number, PoolSong[]>();
    (await this.pick(tasteful.map(requestOf), input)).forEach((songs, at) => {
      if (songs) picks.set(tasteful[at].ordinal, songs);
    });

    const isRyo = (familyKey: SongSoundFamilyKey) =>
      SONG_SOUND_FAMILIES[familyKey].recipe !== 'single';
    const places = answerPlaces(
      input.seed,
      waiting.filter(({ familyKey }) => isRyo(familyKey)).length,
    );
    for (const { ordinal, familyKey, subject } of waiting) {
      const entityId = songSoundEntityId(familyKey, subject);
      if (!isRyo(familyKey)) {
        plans.set(ordinal, {
          familyKey,
          entityId,
          subject,
          others: [],
          chosenBy: 'engine',
          ...(familyKey === 'release-year'
            ? { year: yearSpan(pool, context.thisYear)! }
            : {}),
          ...(familyKey === 'view-count'
            ? { views: views.get(subject[0].id) }
            : {}),
          ...(familyKey === 'phrase-count'
            ? {
                phrase: context.phrases.find(
                  ({ trackId }) => trackId === subject[0].trackId,
                ),
              }
            : {}),
        });
        continue;
      }
      const picked = picks.get(ordinal);
      const others =
        picked ??
        fillOthers(
          familyKey,
          subject,
          songsFor(familyKey, pool, context),
          input.seed,
          timesUsed,
        );
      if (!others) {
        unplanned.push(ordinal);
        continue;
      }
      others.forEach(({ id }) =>
        timesUsed.set(id, (timesUsed.get(id) ?? 0) + 1),
      );
      plans.set(ordinal, {
        familyKey,
        entityId,
        subject,
        others,
        answerPlace: places.shift(),
        chosenBy: picked ? 'model' : 'engine',
      });
    }
    return { plans, unplanned, withoutSound };
  }

  /** The candidate: everything in it is the engine's. */
  build(plan: SongSoundPlan): {
    draft: Record<string, unknown>;
    factualClaims: string[];
    authoring: Record<string, unknown>;
    drawTags: string[];
  } {
    const question = songSoundQuestion(plan);
    const { options, slider, correctValue, sound } = question;
    const drawTags = songSoundTags(plan);
    const audioIntent: CandidateAudioIntent = {
      slotKey: FAMILY_AUDIO_SLOT_KEY,
      subject: sound.parts.map(({ title }) => title).join(' / '),
      cue: `${sound.recipe}: ${sound.parts.length} song(s)`,
      sourceContext: 'songs of the Scope, joined by the engine',
      songSound: sound,
    };
    return {
      draft: {
        prompt: { ar: question.promptAr },
        answerPayload: options
          ? {
              mode: 'multiple_choice',
              options: options.map(({ id, label }) => ({
                id,
                label: { ar: label },
              })),
              correctOptionId: question.correctOptionId,
            }
          : { mode: 'closest', correctValue },
        mechanicPayload: {
          ...(slider ? { closestSlider: slider } : {}),
          ...(question.revealNotes
            ? { revealNotes: question.revealNotes }
            : {}),
          drawTags,
        },
        metadata: { entityId: plan.entityId, notes: question.answerNote },
      },
      factualClaims: question.claims,
      authoring: {
        concept: `${plan.familyKey} — ${question.answerNote}`,
        // The songs, their years and the wording are a person's already.
        bankDirect: true,
        factsFromBank: true,
        ...(options
          ? {
              distractorRationale: options.flatMap(({ id, why }) =>
                why ? [{ optionId: id, why }] : [],
              ),
              estimatedConfidence: {
                band: 'even',
                reason: 'Known songs, told apart by ear in a few seconds.',
              },
            }
          : {
              answerBasis: 'knowledge-anchored',
              playerReasoningStrategy:
                'The song plays: its sound and how well everyone knows it say about where the number is.',
              domainDescription: `${slider!.min} to ${slider!.max}`,
              stepsFromMin: Math.round(
                (correctValue! - slider!.min) / slider!.step,
              ),
            }),
        audioIntent,
        songSound: {
          answer: question.answerNote,
          chosenBy: plan.chosenBy,
          songs: sound.parts.map(({ title, singer, source, trackId }) => ({
            title,
            singer,
            source,
            ...(trackId === null
              ? {}
              : { trackId, url: `https://music.apple.com/sa/song/${trackId}` }),
          })),
          ...(plan.views ? { views: plan.views } : {}),
        },
      },
      drawTags,
    };
  }

  /** Finds songs first when too few are left that no question has played. */
  private async findMissing(
    input: {
      jobId: string;
      worldKey: string;
      scopeKey: string;
      slots: ReadonlyArray<{ familyKey: SongSoundFamilyKey }>;
    },
    uses: SongUses,
  ): Promise<void> {
    if (!(await this.finder?.covers(input.scopeKey))) return;
    const unplayed = (await this.pool(input.worldKey, input.scopeKey)).filter(
      ({ id }) => !uses.has(id),
    );
    const needed = (families: readonly SongSoundFamilyKey[]) =>
      families
        .filter((key) => !HAND_FED_FAMILY_KEYS.has(key))
        .reduce(
          (sum, key) =>
            sum + (SONG_SOUND_FAMILIES[key].recipe === 'single' ? 1 : 4),
          0,
        );
    const families = input.slots.map(({ familyKey }) => familyKey);
    const songs = Math.max(0, needed(families) - unplayed.length);
    const dated = Math.max(
      0,
      needed(families.filter((key) => NEEDS_YEAR.has(key))) -
        unplayed.filter(({ year }) => year !== null).length,
    );
    if (songs || dated)
      await this.finder!.refill({
        scopeKey: input.scopeKey,
        jobId: input.jobId,
        songs,
        dated,
      });
  }

  private coversOf(scopeKey: string): PoolSong[] {
    return coverPool(scopeKey, this.coverSingers).filter(
      (song) =>
        !this.library.isRefused({
          trackId: song.trackId,
          artistId: song.artistId,
          titles: song.titleKeys,
          singers: [song.singer],
        }),
    );
  }

  private context(
    scopeKey: string,
    covers: readonly PoolSong[] = [],
  ): SongContext & { phrases: readonly SongPhraseCount[] } {
    return {
      thisYear: Number(riyadhDay(this.now()).slice(0, 4)),
      phrases: this.phrases.filter((entry) => entry.scopeKey === scopeKey),
      covers,
    };
  }

  /** Live «من أول نغمة» questions, with the clip a person approved. */
  private async liveSongs(
    worldKey: string,
    scopeKey: string,
  ): Promise<PoolSong[]> {
    const target = await resolveHistoricalTarget(
      this.worlds,
      this.scopes,
      worldKey,
      scopeKey,
    );
    if (!target) return [];
    const items = (await this.contentItems
      .find({
        scopeId: target.scope._id,
        status: ContentItemStatus.READY,
        'mechanicPayload.variant': 'first-note',
        'media.type': ContentMediaType.AUDIO,
      })
      .lean()
      .exec()) as unknown as StoredItem[];
    const openings = await this.openingClips(items.map(({ _id }) => _id));
    return items.flatMap((item): PoolSong[] => {
      const contentItemId = String(item._id);
      const url = item.media?.assets?.[0]?.url?.trim();
      const answers = (item.answerPayload?.acceptedAnswers ?? [])
        .map((answer) => (typeof answer === 'string' ? answer.trim() : ''))
        .filter(Boolean);
      const id = songTagsOf(item)[0]?.slice(SONG_DRAW_TAG_PREFIX.length);
      if (!url?.startsWith('/uploads/') || !answers.length || !id) return [];
      const trackId = /^\d+$/.test(id) ? Number(id) : null;
      const kind: SongKind =
        item.prompt?.ar?.trim() === FIRST_NOTE_THEME_PROMPT_AR
          ? 'theme'
          : kindOf(scopeKey);
      return [
        {
          id,
          trackId,
          artistId: null,
          title:
            (LATIN_TITLE_SCOPES.has(scopeKey)
              ? answers.find((answer) => /^[^\u0600-\u06ff]+$/u.test(answer))
              : undefined) ?? answers[0],
          titleKeys: titleKeysOf(answers),
          singer: '',
          year: null,
          yearSource: null,
          flags: {
            openingGivesTitle: false,
            coverOrRemake: false,
            moreThanOneSinger: false,
          },
          openingHeard: true,
          startsAtTheStart: openings.has(contentItemId),
          kind,
          source: 'live',
          storedClip: { url, contentItemId },
        },
      ];
    });
  }

  /** Live clips known to start where their recording starts. */
  private async openingClips(ids: readonly unknown[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const plans = (await this.candidates
      .find(
        { publishedContentItemId: { $in: ids.map(String) } },
        { publishedContentItemId: 1, mediaPlan: 1 },
      )
      .lean()
      .exec()) as unknown as StoredPlan[];
    return new Set(
      plans
        .filter(({ mediaPlan }) =>
          mediaPlan?.some(
            ({ provenance }) =>
              // A store preview starts somewhere inside the song.
              provenance?.provider === YOUTUBE_AUDIO_PROVIDER &&
              typeof provenance.clip?.startSeconds === 'number' &&
              provenance.clip.startSeconds <= OPENING_STARTS_WITHIN_SECONDS,
          ),
        )
        .map(({ publishedContentItemId }) => String(publishedContentItemId)),
    );
  }

  /**
   * The store's word on each track: who sings a live song, and which songs
   * have a sound to play at all. When it does not answer, only songs with a
   * clip of our own can be used.
   */
  private async withStore(
    pool: readonly PoolSong[],
  ): Promise<{ songs: PoolSong[]; withoutSound: number }> {
    const ids = pool.flatMap(({ trackId }) => (trackId ? [trackId] : []));
    let tracks = new Map<
      number,
      { artistId: number; artistName: string; previewUrl: string }
    >();
    if (ids.length && !this.store)
      this.logger.warn(
        `song sounds: no song store is bound, so ${ids.length} tracks were not looked up`,
      );
    if (ids.length && this.store) {
      try {
        tracks = new Map(
          (await this.store.lookupTracks(ids)).map((track) => [
            track.trackId,
            track,
          ]),
        );
      } catch (error) {
        this.logger.warn(
          `song sounds: the store did not answer (${error instanceof Error ? error.message : String(error)})`,
        );
      }
    }
    const songs = pool.flatMap((song) => {
      const track = song.trackId ? tracks.get(song.trackId) : undefined;
      if (!track) return song.storedClip ? [song] : [];
      return [
        {
          ...song,
          artistId: song.artistId ?? track.artistId,
          singer: song.singer || track.artistName,
          storeSinger: track.artistName.trim().toLowerCase(),
          previewUrl: track.previewUrl,
          flags: {
            ...song.flags,
            moreThanOneSinger:
              song.flags.moreThanOneSinger ||
              (song.source === 'live' &&
                SEVERAL_SINGERS.test(track.artistName)),
          },
        },
      ];
    });
    return { songs, withoutSound: pool.length - songs.length };
  }

  /** Reads the counts of the songs' own videos, until there are enough. */
  private async readViews(
    songs: readonly PoolSong[],
    wanted: number,
    found: Map<string, SongViews>,
  ): Promise<void> {
    if (!this.youtube) {
      this.logger.warn('song sounds: YouTube is not bound, so no views');
      return;
    }
    const most = Math.min(songs.length, wanted * VIEW_TRIES_PER_QUESTION);
    for (
      let at = 0;
      at < most && found.size < wanted;
      at += VIEW_LOOKUPS_AT_ONCE
    ) {
      await Promise.all(
        songs
          .slice(at, Math.min(at + VIEW_LOOKUPS_AT_ONCE, most))
          .map(async (song) => {
            const singers = [song.singer, song.storeSinger ?? ''];
            const videos = await this.youtube!.search(
              `${song.singer} ${song.title}`,
            );
            const lead = clearYoutubeLead(videos, [song.title], singers);
            if (!lead?.views || !viewSlider(lead.views)) return;
            const readOn = riyadhDay(this.now());
            // The date stands in the question: it must not hold the answer.
            const { value } = viewSlider(lead.views)!;
            if (readOn.split('-').map(Number).includes(value)) return;
            found.set(song.id, {
              videoId: lead.id,
              videoTitle: lead.title,
              channel: lead.channel,
              views: lead.views,
              readOn,
            });
          }),
      );
    }
  }

  /** The one paid call. Whatever goes wrong with it, the engine chooses. */
  private async pick(
    requests: readonly PickRequest[],
    input: { seed: string; jobId: string; callKey: string },
  ): Promise<Array<PoolSong[] | null>> {
    const none = requests.map(() => null);
    const providerName =
      this.config.get<string>('ENGINE_PROVIDER_NAME') ?? 'fake';
    // The cheap model whatever writes the other batches; none without a price.
    const model = resolveBankGenerationModel(this.config, providerName, '');
    if (!requests.length || !this.provider || !model) return none;
    const { list, prompt } = pickPrompt(requests, input.seed);
    const expected = pickTokens(requests.length, prompt.length);
    const reservationId = `${input.jobId}:${SONG_PICK_STAGE}:${input.callKey}`;
    try {
      await this.budget.reserve({
        reservationId,
        jobId: input.jobId,
        stage: SONG_PICK_STAGE,
        provider: providerName,
        model,
        expected,
      });
    } catch (error) {
      this.logger.warn(
        `song picks not bought, the engine chooses (${error instanceof Error ? error.message : String(error)})`,
      );
      return none;
    }
    let response: Awaited<ReturnType<AiProvider['generateText']>>;
    try {
      response = await this.provider.generateText({
        model,
        prompt,
        responseSchema: PICK_SCHEMA,
        omitTemperature: true,
        reasoningEffort: null,
        maxOutputTokens: expected.maxOutputTokens,
        timeoutMs: PICK_TIMEOUT_MS,
      });
    } catch (error) {
      const failure = error as {
        definitelyNotBilled?: unknown;
        billableUsage?: TokenUsage;
      };
      await this.budget.settle({
        reservationId,
        ...(failure?.definitelyNotBilled === true
          ? { providerRejected: true }
          : failure?.billableUsage
            ? { usage: failure.billableUsage }
            : { timedOut: true }),
      });
      return none;
    }
    await this.budget.settle({ reservationId, usage: response.usage });
    try {
      return readPicks(JSON.parse(response.text), requests, list);
    } catch {
      return none;
    }
  }
}
