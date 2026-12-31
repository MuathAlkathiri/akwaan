/**
 * What picture a candidate needs, stated by whoever authored it.
 *
 * An intent is a request, not an asset: it names a real subject to look for and
 * what the picture must not give away. It lives in the candidate's authoring
 * metadata, beside the draft and never inside it — the draft becomes a
 * `CreateContentItemDto`, and nothing about how an image was chosen belongs in
 * canonical content.
 */

export const BOMB_IMAGE_KINDS = [
  'person',
  'club-or-brand-mark',
  'place',
  'vehicle',
  'object',
  'work-or-scene',
  'other',
] as const;

export type BombImageKind = (typeof BOMB_IMAGE_KINDS)[number];

import {
  SONG_SOUND_MAX_SECONDS,
  SONG_SOUND_RECIPES,
  SONG_SOURCES,
  type SongSoundIntent,
  type SongSoundPart,
} from './song-sound';
import { isSoundLength } from './sound-length';
import {
  PINNED_CLIP_MAX_SECONDS,
  PINNED_CLIP_MIN_SECONDS,
} from './voice-mimic-clips.data';
import type {
  CatalogAudioSource,
  CatalogPictureSubject,
  PictureSubjectRealm,
} from './canonical-family.types';

export const FANDOM_WIKI_SUBDOMAIN_PATTERN = /^[a-z0-9][a-z0-9-]*$/i;

/**
 * Where the picture must come from, copied from the Scope's `pictureSubject`
 * when the candidate is generated. `in-game` / `in-anime`: a screenshot or
 * official artwork from inside the named game or anime, never a real-world
 * photograph, cosplayer, or stat chart. Absent, the picture is a real
 * photograph, as it always was.
 */
export interface MediaIntentPictureSubject {
  realm: PictureSubjectRealm;
  /** The game or anime, as players know it: "Call of Duty", "Naruto". */
  title: string;
  titleAr?: string;
  /** Optional Fandom wiki subdomain (e.g. "naruto", "onepiece"). */
  fandomWiki?: string;
  /**
   * The Scope's kinds of subject with no usable picture, with the words that
   * name them. Carried so the screen can refuse a picture slot about one.
   */
  unpicturable?: Array<{ kind: string; terms: string[] }>;
}

export interface CandidateMediaIntent {
  /** The media slot this intent is for, as named in `MEDIA_REQUIREMENTS`. */
  slotKey: string;
  /** The subject's catalogue name, in Latin script — the phrase to search. */
  subject: string;
  subjectAr?: string;
  kind: BombImageKind;
  /** What would answer the question if it were readable in the picture. */
  mustNotShow: string[];
  /**
   * What the picture is wanted for, told to whoever looks at it before it is
   * attached. Never `altText`, which players can read.
   */
  mustShow?: string;
  /** A description that does not state the answer. */
  altText?: string;
  /** Authentic source pictures, in display order, for a flattened composite. */
  parts?: string[];
  assemblyInstruction?: string;
  /** Set for a Scope about a game: the picture is from inside the game. */
  pictureSubject?: MediaIntentPictureSubject;
  /**
   * The one picture the owner chose for this subject. When set, nothing is
   * searched for: this file is fetched and attached.
   */
  pinned?: PinnedMedia;
  /**
   * The question is true of the pinned file alone («how many are in it?»), so
   * the library's picture of the same subject is not taken in its place.
   */
  exactPicture?: boolean;
  /**
   * Further phrases to search with, written by the engine from the catalog
   * (the species' plain English name), never by the model. Tried after the
   * authored subject.
   */
  searchPhrases?: string[];
  /**
   * What the web is asked for a listed subject inside a game or an anime,
   * instead of its bare name: «Akatsuki» alone finds its members, not its
   * cloud. With it, `mustShow` is what the look holds the picture to.
   */
  webPhrase?: string;
  /**
   * The answer is something about the subject, not its name («وش لون شعره؟»):
   * its picture is never kept under the answer.
   */
  answerNotSubject?: boolean;
  /**
   * The bank entry's own names for this subject, written by the engine from
   * the entry (`familyBankLibraryNames`), never by the model. The media
   * library is asked with these first, then the model's subject.
   */
  libraryNames?: string[];
  /**
   * The entry's other accepted spellings: the library is asked with these
   * last, after the model's subject.
   */
  libraryAliases?: string[];
  /** The family takes real photographs only (`photographOnly`). */
  photographOnly?: boolean;
  /** The one true look of a real thing, never redrawn (`realPicture`). */
  realPicture?: boolean;
  /**
   * With `realPicture`: what the catalog says this template's picture is («A
   * real X-ray image of one household appliance»), written by the engine.
   * The vision check holds the picture to it, not only to the subject's name.
   */
  pictureRule?: string;
  /**
   * رسالة من المسافر: a real photograph of a place, from our library or an
   * openly licensed source only. Never a paid web search, never a picture
   * with no clear licence, never one with writing cleaned off it.
   */
  placePhoto?: boolean;
  /** Its Wikipedia article: which place of that name is meant. */
  placeArticle?: string;
  /** The template's picture is one part filling the frame (`pictureFraming`). */
  partFillsFrame?: boolean;
  /**
   * The part the picture must show, from the catalog's answer
   * (`closeUpPart`), never the model's. Written with `partFillsFrame` or
   * `closeUp`.
   */
  requiredPart?: string;
  /**
   * A close-up family of a real-photo catalog (`subjectPresentation:
   * "close-up"`): the picture is refused whole, and refused outright when the
   * catalog gives no `requiredPart` to confirm (animals prod-1).
   */
  closeUp?: boolean;
  /**
   * The species the catalog names for the answer (its `search` name), which
   * the vision check confirms: never the model's subject.
   */
  species?: string;
  /**
   * A «which place, which dish?» family (Food, مطاعمنا and the cafés of حلا
   * وقهوة): the listed place or dish, from the Scope's own list, never the
   * model's. Every picture is looked at before it is attached, and the look
   * also asks whether it shows something distinctive of this place or dish
   * rather than a generic item, a bare logo or a name sign.
   */
  distinctiveOf?: string;
}

/** A picture chosen by the owner ahead of time, with where it came from. */
export interface PinnedMedia {
  /** The file to download (https). */
  url: string;
  /** The page that states its licence and author. */
  pageUrl: string;
  licence: string;
  author?: string;
}

/** A stored pinned picture, read strictly; anything incomplete is absent. */
export function pinnedMediaOf(value: unknown): PinnedMedia | undefined {
  const record = value as Partial<PinnedMedia> | null | undefined;
  if (!record || typeof record !== 'object') return undefined;
  const text = (entry: unknown) =>
    typeof entry === 'string' ? entry.trim() : '';
  const url = text(record.url);
  const pageUrl = text(record.pageUrl);
  const licence = text(record.licence);
  if (!/^https:\/\//i.test(url) || !/^https:\/\//i.test(pageUrl) || !licence)
    return undefined;
  const author = text(record.author);
  return { url, pageUrl, licence, ...(author ? { author } : {}) };
}

/** The realm a stored intent declares, read strictly; anything else is absent. */
export function pictureSubjectOf(
  value: unknown,
): MediaIntentPictureSubject | undefined {
  const record = value as
    | {
        realm?: unknown;
        title?: unknown;
        titleAr?: unknown;
        fandomWiki?: unknown;
      }
    | null
    | undefined;
  if (
    !record ||
    typeof record !== 'object' ||
    (record.realm !== 'in-game' && record.realm !== 'in-anime')
  )
    return undefined;
  const title = typeof record.title === 'string' ? record.title.trim() : '';
  if (!title) return undefined;
  const titleAr =
    typeof record.titleAr === 'string' ? record.titleAr.trim() : '';
  const rawWiki =
    typeof record.fandomWiki === 'string'
      ? record.fandomWiki.trim().toLowerCase()
      : '';
  const fandomWiki =
    rawWiki && FANDOM_WIKI_SUBDOMAIN_PATTERN.test(rawWiki) ? rawWiki : '';
  const unpicturable = Array.isArray(
    (record as { unpicturable?: unknown }).unpicturable,
  )
    ? ((record as { unpicturable: unknown[] }).unpicturable
        .map((entry) => {
          const row = entry as { kind?: unknown; terms?: unknown } | null;
          const kind = typeof row?.kind === 'string' ? row.kind.trim() : '';
          const terms = Array.isArray(row?.terms)
            ? row.terms
                .filter((term): term is string => typeof term === 'string')
                .map((term) => term.trim())
                .filter(Boolean)
            : [];
          return kind && terms.length ? { kind, terms } : null;
        })
        .filter(Boolean) as Array<{ kind: string; terms: string[] }>)
    : [];
  return {
    realm: record.realm,
    title,
    ...(titleAr ? { titleAr } : {}),
    ...(fandomWiki ? { fandomWiki } : {}),
    ...(unpicturable.length ? { unpicturable } : {}),
  };
}

/**
 * The barred kind a picture intent or its question names, if any: "perk" for
 * a subject "Stamin-Up perk, Call of Duty: Black Ops" or a question
 * «وش اسم هذا البيرك؟». Whole words only, case-blind, so "Perk-a-Cola" and
 * "perks" match and "Superkick" does not.
 */
export function unpicturableKindOf(
  intent: CandidateMediaIntent | null,
  prompt = '',
): string | undefined {
  const bars = intent?.pictureSubject?.unpicturable ?? [];
  if (!bars.length) return undefined;
  const text = [intent?.subject, intent?.subjectAr, prompt]
    .filter(Boolean)
    .join(' \n ')
    .toLowerCase();
  const escape = (value: string) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const bar of bars) {
    for (const term of bar.terms) {
      // \b does not see Arabic letters; bound on anything not a letter/digit.
      const pattern = new RegExp(
        `(?:^|[^\\p{L}\\p{N}])(?:ال)?${escape(term.toLowerCase())}(?:s|ات)?(?=$|[^\\p{L}\\p{N}])`,
        'u',
      );
      if (pattern.test(text)) return bar.kind;
    }
  }
  return undefined;
}

/** Exact original clip requested for a human-supplied audio evidence slot. */
export interface CandidateAudioIntent {
  slotKey: string;
  subject: string;
  subjectAr?: string;
  cue: string;
  sourceContext: string;
  /**
   * The Scope's Fandom wiki, copied from its `pictureSubject`: where the
   * engine looks for this clip's original file to offer the reviewer.
   */
  fandomWiki?: string;
  /**
   * The clip is part of a real song (the Scope's `audioSource` is
   * `song-preview`): enrichment finds the song's store preview, hears where
   * the part is, and cuts it. `subject` names the song and its artist.
   */
  songPreview?: boolean;
  /**
   * من أول نغمة: the clip is the preview's opening this many seconds long (the
   * auction ceiling), taken as it is. No part is located: the auction decides
   * how much of it a team hears.
   */
  openingClipSeconds?: number;
  /**
   * من أول نغمة: store results released before this year are not the song
   * (or the song is too old to ask about). Absent means any year.
   */
  minReleaseYear?: number;
  /**
   * من أول نغمة: the exact store track the song was chosen from (the engine's
   * song catalog). When present the clip is cut from this preview and nothing
   * else: no search, no closest title, no fallback to another result.
   */
  songTrack?: CandidateSongTrack;
  /**
   * من أول نغمة, «زمن الطيبين»: the song's titles. The clip window must hold
   * the singer's voice and none of these sung; a preview with no such window
   * gets no clip (`SONG_TITLE_IN_CLIP`). In طرب the title is the opening line,
   * so a clip from the first sung word would sing the answer.
   */
  avoidSungTitles?: string[];
  /**
   * من أول نغمة: a song the model named for a Scope whose store recordings
   * are not trusted. The store is not searched at all: its top result for a
   * classic is a reissue, a concert or another singer, and attaching it
   * unheard is how wrong songs shipped. YouTube results go to the reviewer.
   */
  skipStore?: boolean;
  /**
   * A game sound whose Scope's `audioSource` is `game-youtube`: when the
   * Fandom wiki (or soundboard) attaches nothing, YouTube results for the cue
   * are offered for the reviewer to pick with a start second.
   */
  youtubeSearch?: boolean;
  /** The game as players know it («Call of Duty»), added to the search. */
  gameTitle?: string;
  /**
   * «تقليد الصوت» from the pinned registry (`voice-mimic-clips.data.ts`): the
   * one recording and the exact window a person chose. Enrichment searches
   * nothing and locates nothing: it cuts this window from this source.
   */
  pinnedClip?: CandidatePinnedAudioClip;
  /**
   * القنبلة's sound question (`bomb-clip.ts`): the approved «من أول نغمة»
   * clip its three seconds are cut from. `avoidSungTitles` holds every
   * accepted answer; none may be heard in the cut.
   */
  storedClip?: CandidateStoredClip;
  /** A Music sound question: the songs the engine joins into its clip. */
  songSound?: SongSoundIntent;
}

export interface CandidateStoredClip {
  /** The stored file («/uploads/…»). */
  url: string;
  /** The live question it belongs to. */
  contentItemId: string;
  mode: 'recognise' | 'before-word';
  /** `before-word`: the sung line, its last word written ____. */
  line?: string;
}

function storedClipOf(raw: unknown): CandidateStoredClip | null {
  if (!raw || typeof raw !== 'object') return null;
  const clip = raw as Record<string, unknown>;
  const url = typeof clip.url === 'string' ? clip.url.trim() : '';
  const contentItemId =
    typeof clip.contentItemId === 'string' ? clip.contentItemId.trim() : '';
  const line = typeof clip.line === 'string' ? clip.line.trim() : '';
  const { mode } = clip;
  if (
    !url.startsWith('/uploads/') ||
    !contentItemId ||
    (mode !== 'recognise' && mode !== 'before-word') ||
    (mode === 'before-word' && !line)
  )
    return null;
  return { url, contentItemId, mode, ...(line ? { line } : {}) };
}

/** The songs of a sound question; null unless every one of them is whole. */
function songSoundOf(raw: unknown): SongSoundIntent | null {
  if (!raw || typeof raw !== 'object') return null;
  const { recipe, partSeconds, parts } = raw as Partial<
    Record<keyof SongSoundIntent, unknown>
  >;
  const known = SONG_SOUND_RECIPES.find((one) => one === recipe);
  if (
    !known ||
    typeof partSeconds !== 'number' ||
    !(partSeconds > 0 && partSeconds <= SONG_SOUND_MAX_SECONDS) ||
    !Array.isArray(parts) ||
    !parts.length ||
    parts.length > 4
  )
    return null;
  const read = parts.flatMap((one: unknown): SongSoundPart[] => {
    const part = (one ?? {}) as Partial<Record<keyof SongSoundPart, unknown>>;
    const text = (value: unknown) =>
      typeof value === 'string' ? value.trim() : '';
    const trackId =
      typeof part.trackId === 'number' &&
      Number.isInteger(part.trackId) &&
      part.trackId > 0
        ? part.trackId
        : null;
    const clipUrl = /^\/uploads\/[^?#]+$/.test(text(part.clipUrl))
      ? text(part.clipUrl)
      : undefined;
    const source = SONG_SOURCES.find((name) => name === part.source);
    if (!text(part.id) || !text(part.title) || !source) return [];
    if (trackId === null && !clipUrl) return [];
    return [
      {
        id: text(part.id),
        title: text(part.title),
        singer: text(part.singer),
        source,
        trackId,
        ...(clipUrl
          ? { clipUrl, contentItemId: text(part.contentItemId) }
          : {}),
        ...(typeof part.startSeconds === 'number' && part.startSeconds > 0
          ? { startSeconds: part.startSeconds }
          : {}),
      },
    ];
  });
  return read.length === parts.length
    ? { recipe: known, partSeconds, parts: read }
    : null;
}

/** A pinned clip's source and window, as the intent carries it. */
export interface CandidatePinnedAudioClip {
  /** The registry key (`PinnedVoiceMimicClip.key`). */
  key: string;
  youtubeVideoId?: string;
  itunesTrackId?: number;
  directAudioUrl?: string;
  pageUrl?: string;
  licenceNote?: string;
  startSeconds: number;
  durationSeconds: number;
  /** Its length is the answer (`sound-length.ts`): no other sound will do. */
  exactLength?: true;
}

function pinnedClipOf(raw: unknown): CandidatePinnedAudioClip | null {
  if (!raw || typeof raw !== 'object') return null;
  const clip = raw as Record<string, unknown>;
  const key = typeof clip.key === 'string' ? clip.key.trim() : '';
  const youtubeVideoId =
    typeof clip.youtubeVideoId === 'string' &&
    /^[A-Za-z0-9_-]{11}$/.test(clip.youtubeVideoId)
      ? clip.youtubeVideoId
      : undefined;
  const itunesTrackId =
    typeof clip.itunesTrackId === 'number' &&
    Number.isInteger(clip.itunesTrackId) &&
    clip.itunesTrackId > 0
      ? clip.itunesTrackId
      : undefined;
  const directAudioUrl =
    typeof clip.directAudioUrl === 'string' &&
    /^https:\/\//i.test(clip.directAudioUrl.trim())
      ? clip.directAudioUrl.trim()
      : undefined;
  const pageUrl =
    typeof clip.pageUrl === 'string' && /^https:\/\//i.test(clip.pageUrl.trim())
      ? clip.pageUrl.trim()
      : undefined;
  const licenceNote =
    typeof clip.licenceNote === 'string' && clip.licenceNote.trim()
      ? clip.licenceNote.trim()
      : undefined;
  const { startSeconds } = clip;
  // Written before 2026-12-31's change: the whole length stood beside a short
  // opening. The question plays the whole now.
  const wholeSeconds = clip.revealSeconds ?? clip.durationSeconds;
  const exactLength =
    clip.exactLength === true || clip.revealSeconds !== undefined;
  const durationSeconds = exactLength ? wholeSeconds : clip.durationSeconds;
  if (
    !key ||
    (!youtubeVideoId && !itunesTrackId && !directAudioUrl) ||
    typeof startSeconds !== 'number' ||
    !Number.isFinite(startSeconds) ||
    startSeconds < 0 ||
    typeof durationSeconds !== 'number' ||
    !Number.isFinite(durationSeconds) ||
    (exactLength
      ? !isSoundLength(durationSeconds)
      : durationSeconds < PINNED_CLIP_MIN_SECONDS ||
        durationSeconds > PINNED_CLIP_MAX_SECONDS)
  )
    return null;
  return {
    key,
    ...(youtubeVideoId ? { youtubeVideoId } : {}),
    ...(itunesTrackId ? { itunesTrackId } : {}),
    ...(directAudioUrl ? { directAudioUrl } : {}),
    ...(pageUrl ? { pageUrl } : {}),
    ...(licenceNote ? { licenceNote } : {}),
    startSeconds,
    durationSeconds,
    ...(exactLength ? { exactLength } : {}),
  };
}

/** One store track, as the من أول نغمة song catalog recorded it. */
export interface CandidateSongTrack {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  previewUrl: string;
  trackViewUrl: string;
  releaseYear?: number;
}

function songTrackOf(raw: unknown): CandidateSongTrack | null {
  if (!raw || typeof raw !== 'object') return null;
  const track = raw as Record<string, unknown>;
  const str = (key: string): string =>
    typeof track[key] === 'string' ? (track[key] as string).trim() : '';
  const trackId = track.trackId;
  if (typeof trackId !== 'number' || !Number.isInteger(trackId)) return null;
  const previewUrl = str('previewUrl');
  if (
    !str('trackName') ||
    !str('artistName') ||
    !/^https:\/\//.test(previewUrl)
  )
    return null;
  return {
    trackId,
    trackName: str('trackName'),
    artistName: str('artistName'),
    ...(str('collectionName') ? { collectionName: str('collectionName') } : {}),
    previewUrl,
    trackViewUrl: str('trackViewUrl') || previewUrl,
    ...(typeof track.releaseYear === 'number' &&
    Number.isInteger(track.releaseYear)
      ? { releaseYear: track.releaseYear }
      : {}),
  };
}

export function audioIntentOf(
  authoring: unknown,
  slotKey: string,
): CandidateAudioIntent | null {
  const intent = (authoring as { audioIntent?: unknown } | null | undefined)
    ?.audioIntent as Partial<CandidateAudioIntent> | undefined;
  if (!intent || typeof intent !== 'object' || intent.slotKey !== slotKey)
    return null;
  const subject =
    typeof intent.subject === 'string' ? intent.subject.trim() : '';
  const cue = typeof intent.cue === 'string' ? intent.cue.trim() : '';
  const sourceContext =
    typeof intent.sourceContext === 'string' ? intent.sourceContext.trim() : '';
  if (!subject || !cue || !sourceContext) return null;
  const songTrack = songTrackOf(intent.songTrack);
  const pinnedClip = pinnedClipOf(intent.pinnedClip);
  const storedClip = storedClipOf(intent.storedClip);
  const songSound = songSoundOf(intent.songSound);
  return {
    slotKey,
    subject,
    cue,
    sourceContext,
    ...(typeof intent.subjectAr === 'string' && intent.subjectAr.trim()
      ? { subjectAr: intent.subjectAr.trim() }
      : {}),
    ...(typeof intent.fandomWiki === 'string' &&
    FANDOM_WIKI_SUBDOMAIN_PATTERN.test(intent.fandomWiki.trim().toLowerCase())
      ? { fandomWiki: intent.fandomWiki.trim().toLowerCase() }
      : {}),
    ...(intent.songPreview === true ? { songPreview: true } : {}),
    ...(typeof intent.openingClipSeconds === 'number' &&
    Number.isFinite(intent.openingClipSeconds) &&
    intent.openingClipSeconds > 0
      ? { openingClipSeconds: intent.openingClipSeconds }
      : {}),
    ...(typeof intent.minReleaseYear === 'number' &&
    Number.isInteger(intent.minReleaseYear)
      ? { minReleaseYear: intent.minReleaseYear }
      : {}),
    ...(songTrack ? { songTrack } : {}),
    ...(intent.skipStore === true ? { skipStore: true } : {}),
    ...(intent.youtubeSearch === true ? { youtubeSearch: true } : {}),
    ...(typeof intent.gameTitle === 'string' && intent.gameTitle.trim()
      ? { gameTitle: intent.gameTitle.trim() }
      : {}),
    ...(pinnedClip ? { pinnedClip } : {}),
    ...(storedClip ? { storedClip } : {}),
    ...(songSound ? { songSound } : {}),
    ...(Array.isArray(intent.avoidSungTitles) &&
    intent.avoidSungTitles.some(
      (title) => typeof title === 'string' && title.trim(),
    )
      ? {
          avoidSungTitles: intent.avoidSungTitles
            .filter((title): title is string => typeof title === 'string')
            .map((title) => title.trim())
            .filter(Boolean),
        }
      : {}),
  };
}

/** A stored list of names, trimmed; absent when it holds none. */
function namesOf(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const names = value
    .filter((name): name is string => typeof name === 'string')
    .map((name) => name.trim().slice(0, 120))
    .filter(Boolean)
    .slice(0, 12);
  return names.length ? names : undefined;
}

/** What the question's picture is to show, found or still to be found. */
export const questionPictureSubjectOf = (
  authoring: unknown,
): string | undefined => mediaIntentOf(authoring, 'item-image')?.subject;

/** The intent recorded for a slot, if the authoring metadata carries one. */
export function mediaIntentOf(
  authoring: unknown,
  slotKey: string,
): CandidateMediaIntent | null {
  const intent = (authoring as { mediaIntent?: unknown } | null | undefined)
    ?.mediaIntent as Partial<CandidateMediaIntent> | undefined;
  if (!intent || typeof intent !== 'object') return null;
  if (intent.slotKey !== slotKey) return null;
  if (typeof intent.subject !== 'string' || !intent.subject.trim()) return null;
  return {
    slotKey,
    subject: intent.subject.trim(),
    ...(typeof intent.subjectAr === 'string' && intent.subjectAr.trim()
      ? { subjectAr: intent.subjectAr.trim() }
      : {}),
    kind: (BOMB_IMAGE_KINDS as readonly string[]).includes(String(intent.kind))
      ? (intent.kind as BombImageKind)
      : 'other',
    mustNotShow: Array.isArray(intent.mustNotShow)
      ? intent.mustNotShow.filter(
          (entry): entry is string =>
            typeof entry === 'string' && Boolean(entry.trim()),
        )
      : [],
    ...(typeof intent.mustShow === 'string' && intent.mustShow.trim()
      ? { mustShow: intent.mustShow.trim() }
      : {}),
    ...(typeof intent.altText === 'string' && intent.altText.trim()
      ? { altText: intent.altText.trim() }
      : {}),
    ...(Array.isArray(intent.parts)
      ? {
          parts: intent.parts
            .filter(
              (part): part is string =>
                typeof part === 'string' && Boolean(part.trim()),
            )
            .map((part) => part.trim()),
        }
      : {}),
    ...(typeof intent.assemblyInstruction === 'string' &&
    intent.assemblyInstruction.trim()
      ? { assemblyInstruction: intent.assemblyInstruction.trim() }
      : {}),
    ...(pictureSubjectOf(intent.pictureSubject)
      ? { pictureSubject: pictureSubjectOf(intent.pictureSubject) }
      : {}),
    ...(pinnedMediaOf(intent.pinned)
      ? { pinned: pinnedMediaOf(intent.pinned) }
      : {}),
    ...(intent.exactPicture === true ? { exactPicture: true } : {}),
    ...(Array.isArray(intent.searchPhrases) &&
    intent.searchPhrases.some(
      (phrase) => typeof phrase === 'string' && phrase.trim(),
    )
      ? {
          searchPhrases: intent.searchPhrases
            .filter((phrase): phrase is string => typeof phrase === 'string')
            .map((phrase) => phrase.trim())
            .filter(Boolean),
        }
      : {}),
    ...(typeof intent.webPhrase === 'string' && intent.webPhrase.trim()
      ? { webPhrase: intent.webPhrase.trim().slice(0, 200) }
      : {}),
    ...(intent.answerNotSubject === true ? { answerNotSubject: true } : {}),
    ...(namesOf(intent.libraryNames)
      ? { libraryNames: namesOf(intent.libraryNames) }
      : {}),
    ...(namesOf(intent.libraryAliases)
      ? { libraryAliases: namesOf(intent.libraryAliases) }
      : {}),
    ...(intent.photographOnly === true ? { photographOnly: true } : {}),
    ...(intent.realPicture === true ? { realPicture: true } : {}),
    ...(intent.realPicture === true &&
    typeof intent.pictureRule === 'string' &&
    intent.pictureRule.trim()
      ? { pictureRule: intent.pictureRule.trim().slice(0, 500) }
      : {}),
    ...(intent.placePhoto === true ? { placePhoto: true } : {}),
    ...(intent.placePhoto === true && typeof intent.placeArticle === 'string'
      ? { placeArticle: intent.placeArticle }
      : {}),
    ...(intent.partFillsFrame === true ? { partFillsFrame: true } : {}),
    ...(intent.closeUp === true ? { closeUp: true } : {}),
    ...((intent.partFillsFrame === true || intent.closeUp === true) &&
    typeof intent.requiredPart === 'string' &&
    intent.requiredPart.trim()
      ? { requiredPart: intent.requiredPart.trim().slice(0, 200) }
      : {}),
    ...(typeof intent.species === 'string' && intent.species.trim()
      ? { species: intent.species.trim().slice(0, 120) }
      : {}),
    ...(typeof intent.distinctiveOf === 'string' && intent.distinctiveOf.trim()
      ? { distinctiveOf: intent.distinctiveOf.trim().slice(0, 160) }
      : {}),
  };
}

/**
 * What YouTube is asked for a game sound: the cue the generator wrote («Pave
 * Low inbound announcer»), then the words of the game's title and of its
 * source context that are not already said. Capped, since a long query
 * finds nothing. Only the reviewer reads the results: players hear the cut
 * clip and never see a video title.
 */
export function gameSoundYoutubeQuery(
  intent: Pick<CandidateAudioIntent, 'cue' | 'sourceContext' | 'gameTitle'>,
  maxWords = 14,
): string {
  const words: string[] = [];
  const seen = new Set<string>();
  for (const phrase of [intent.cue, intent.gameTitle, intent.sourceContext]) {
    for (const raw of (phrase ?? '').split(/\s+/)) {
      const word = raw.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '');
      const key = word.toLowerCase();
      if (!word || seen.has(key)) continue;
      seen.add(key);
      words.push(word);
    }
  }
  return words.slice(0, maxWords).join(' ');
}

/**
 * A generated clip request with what its Scope's catalog says about sound
 * added: the wiki that hosts the Scope's sounds (D-130), that the clip is part
 * of a real song (`song-preview`), or that YouTube is searched for a game
 * sound when the wiki has none (`game-youtube`), with the game's title for the
 * search.
 */
export function withCatalogAudioSource(
  audioIntent: Record<string, unknown>,
  catalog:
    | {
        pictureSubject?: Pick<CatalogPictureSubject, 'title' | 'fandomWiki'>;
        audioSource?: CatalogAudioSource;
      }
    | undefined,
): Record<string, unknown> {
  const subject = catalog?.pictureSubject;
  return {
    ...audioIntent,
    ...(subject?.fandomWiki ? { fandomWiki: subject.fandomWiki } : {}),
    ...(catalog?.audioSource === 'song-preview' ? { songPreview: true } : {}),
    ...(catalog?.audioSource === 'game-youtube'
      ? {
          youtubeSearch: true,
          ...(subject?.title ? { gameTitle: subject.title } : {}),
        }
      : {}),
  };
}

// `\b` does not work next to Arabic letters, so the Arabic words stay outside it.
const VOICE_CLIP_WORDS =
  /\b(?:voice|says?|said|line|lines|quote|dialogue|speech|taunt|shout|laugh)\b|صوت|عبارة|يقول|جملة|كلام|صرخة|ضحكة/i;

/**
 * A YouTube-searched game sound that asks for a spoken line: the slots whose
 * prepared clips start on the character speaking.
 */
export function isVoiceClipIntent(
  intent: Pick<
    CandidateAudioIntent,
    | 'subject'
    | 'subjectAr'
    | 'cue'
    | 'sourceContext'
    | 'songPreview'
    | 'youtubeSearch'
    | 'pinnedClip'
  >,
): boolean {
  if (intent.youtubeSearch !== true || intent.songPreview || intent.pinnedClip)
    return false;
  return [intent.subject, intent.subjectAr, intent.cue, intent.sourceContext]
    .filter((text): text is string => typeof text === 'string')
    .some((text) => VOICE_CLIP_WORDS.test(text));
}
