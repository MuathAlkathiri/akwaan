import {
  BANK_SONG_CLOSEST_FAMILY_KEYS,
  BANK_SONG_FAMILY_KEYS,
  SONG_SOUND_FAMILY_KEYS,
} from '../domain/song-sound';
import { scopeQuestionBansOf } from '../domain/scope-question-bans';
import { playerVisibleTextsOf } from '../../world-content/domain/banned-mentions.policy';
import { bombMaxAnswers } from '../../world-content/domain/bomb-content.policy';
import { Injectable, Optional } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { ClientSession, Model } from 'mongoose';
import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import {
  RYO_CONFIDENCE_BANDS,
  RYO_TARGET_CONFIDENCE_BANDS,
  type RyoConfidenceBand,
} from './candidate-generator.service';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  BOMB_MAX_PROMPT_LENGTH,
  FIRST_NOTE_MIN_RELEASE_YEAR,
  COMBO_MAX_ACCEPTED_ANSWERS,
  MARHALA_OPTION_COUNT,
} from './candidate-generator.service';
import {
  BOMB_SLUG,
  LAQATHA_SLUG,
  FIRST_NOTE_SLUG,
  MARHALA_SLUG,
  MOVING_XO_SLUG,
  QASSA_ATHAR_SLUG,
} from '../../world-content/domain/world-content.constants';
import { QassaAtharCatalogService } from '../../world-content/application/qassa-athar-catalog.service';
import type { QassaAtharAnimal } from '../../live-game-sessions/domain/qassa-athar-clues';
import {
  qassaAtharAnimalOfDraft,
  QassaAtharNeighbour,
  qassaAtharScreenProblems,
} from '../domain/qassa-athar-authoring';
import { isMarhalaDifficulty } from '../../world-content/domain/marhala-content.policy';
import {
  composedFamilyDraws,
  isComposedFamily,
} from '../domain/composed-visuals';
import {
  audioIntentOf,
  mediaIntentOf,
  questionPictureSubjectOf,
  unpicturableKindOf,
} from '../domain/candidate-media-intent';
import {
  BOMB_IMAGE_SLOT,
  bombTextCardText,
  expectsGameplayPicture,
  familyModalityOf,
  isBombTextCard,
  FAMILY_AUDIO_SLOT_KEY,
} from '../domain/media-requirements';
import { readTextCard, TextCardError } from '../domain/bomb-text-card';
import {
  ScreenFinding,
  EngineCandidateDocument,
} from '../schemas/engine-candidate.schema';
import { EngineJobDocument } from '../schemas/engine-job.schema';
import { EngineDraftPublicationDocument } from '../schemas/engine-draft-publication.schema';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { ChallengeType } from '../../world-content/schemas/challenge-type.schema';
import { applyDuplicateRule, isOtherChallenge } from '../domain/duplicate-rule';
import { isOwnerTasteReason, type OwnerRejection } from '../domain/owner-rejections';
import { ContentItemStatus } from '../../world-content/domain/world-content.constants';
import { Scope } from '../../world-content/schemas/scope.schema';
import { World } from '../../world-content/schemas/world.schema';
import { AnswerAlias } from '../../world-content/schemas/answer-alias.schema';
import {
  AnswerLibraryEntry,
  resolveAnswerLibraryEntry,
} from '../../world-content/domain/answer-autocomplete.policy';
import {
  asksNumberOfPicture,
  extractContentIdentity,
  isOldCardEntry,
  compareContentIdentities,
  FC_CARD_ENTITY_PREFIX,
  isSongEntity,
} from '../domain/content-identity.policy';
import {
  ContentIdentity,
  RawContentItemInput,
} from '../domain/content-identity.types';
import { classifyHistoricalApprovals } from './historical-approved-inventory';
import { evaluateFamilyCompliance } from '../domain/family-compliance.policy';
import { dishCardProblems } from '../domain/la-tahriqha-dishes';
import { validateLaTahriqhaPayload } from '../../world-content/domain/la-tahriqha-content.policy';
import type {
  LaTahriqhaPayload,
  TravelCallPayload,
} from '../../world-content/domain/world-content.types';
import {
  travelCallContractProblems,
  type TravelCallProblem,
} from '../domain/travel-call-places';
import {
  laqathaPayloadProblems,
  type LaqathaProblem,
} from '../domain/laqatha-films';
import { dropReasonOf } from '../domain/replacement-rounds';
import {
  CATALOG_ANSWER_AMBIGUOUS,
  CATALOG_ANSWER_NOT_LISTED,
  type CatalogAnswerStamp,
} from '../domain/catalog-answers';
import {
  BOMB_PICTURE_ANSWER_NOT_LISTED,
  BOMB_PICTURE_SUBJECT_CONFLICT,
  type BombPictureOpenStamp,
} from '../domain/bomb-pictures';
import {
  FAMILY_BANK_OFF_SUBJECT,
  nestedOptionPair,
  type FamilyBankSubjectStamp,
} from '../domain/family-bank';
import {
  candidateIdentityMetadata,
  CandidateIdentityConflictError,
} from '../domain/candidate-identity-metadata';
import {
  resolveHistoricalTarget,
  useMongoSession,
} from './authoring-target-resolver';
import {
  buildOverlapEvidence,
  contentVersionHash,
  OverlapEvidence,
} from '../domain/overlap-acknowledgment';

export interface ScreenResult {
  passed: boolean;
  findings: ScreenFinding[];
}

export type HistoricalScopeLoadStatus =
  'COMPLETE' | 'PARTIAL' | 'UNAVAILABLE' | 'NOT_CONFIGURED';

export interface HistoricalScopeLoadResult {
  status: HistoricalScopeLoadStatus;
  recordCount: number;
  canonicalCount: number;
  candidateCount: number;
  isTruncated: boolean;
  scopeKey?: string;
  worldKey?: string;
  error?: string;
}

export interface HistoricalContentRecord {
  id: string;
  sourceType:
    | 'CANONICAL_READY'
    | 'CANONICAL_DRAFT'
    | 'APPROVED_CANDIDATE'
    | 'SETTLED_CANDIDATE';
  scopeKey?: string;
  worldKey?: string;
  draft: Record<string, unknown>;
  identity?: ContentIdentity;
  /** R4-A: content version of the record, bound into overlap fingerprints. */
  contentHash?: string;
  /**
   * A rejected candidate that never had its gameplay media attached. It was
   * turned down for a missing picture or clip, not for its subject, so a
   * fixed list (pinned songs) may offer that subject again.
   */
  rejectedWithoutMedia?: boolean;
  /**
   * The challenges the item is for: a candidate's job mechanic, or the slugs
   * of a canonical item's compatible challenge types. Absent when unreadable.
   */
  mechanicKeys?: string[];
  /** The job a candidate record came from; absent on canonical items. */
  jobId?: string;
  /** A candidate the owner turned down: never a reason to block another. */
  ownerRejected?: boolean;
  /**
   * A candidate the engine dropped itself (a missing picture, a repeat). The
   * owner never saw it, so it says nothing about what may be asked next.
   */
  engineDropped?: boolean;
  /** Dropped because a service failed, so its subject was never really tried. */
  serviceDropped?: boolean;
  /** Turned down as «ممل» or «غامض»: a lesson for its family's next batch. */
  ownerRejection?: OwnerRejection;
}

/**
 * Years a prompt states as separate facts, ignoring a season written as a
 * span.
 *
 * «موسم 2006-2007» is one season, not two dates, and the gap between its two
 * numbers means nothing — so the span is removed before the years are read.
 * «بين 2018 و2019» is two stated dates, and their gap is arithmetic the
 * player can do on the screen.
 */
export function statedYears(prompt: string): number[] {
  const withoutSpans = prompt.replace(/\d{4}\s*[-–—/]\s*\d{2,4}/g, ' ');
  const years = withoutSpans.match(/\b(1[89]\d{2}|20\d{2})\b/g) ?? [];
  return [...new Set(years.map(Number))];
}

/**
 * The answer worked out by subtracting two years the prompt itself states.
 *
 * «كم سنة قضى المدرب مع النادي بين 2018 و2019؟» has its answer printed in it:
 * the player subtracts and is exactly right without knowing anything. The
 * leak screen cannot see it, because it looks for the answer as *text* and
 * the number 1 is nowhere on the line.
 *
 * Returns the pair that gives the target, or null. A warning rather than a
 * block: two dates can appear in a prompt whose answer happens to equal their
 * gap by coincidence, and a reviewer tells that apart in a glance.
 */
export function yearGapAnswer(
  prompt: string,
  target: number,
): [number, number] | null {
  if (!Number.isInteger(target) || target <= 0) return null;
  const years = statedYears(prompt);
  for (let i = 0; i < years.length; i += 1) {
    for (let j = i + 1; j < years.length; j += 1) {
      if (Math.abs(years[i] - years[j]) === target) {
        return [years[i], years[j]];
      }
    }
  }
  return null;
}

export interface ScreenOptions {
  candidateId?: string;
  scopeKey?: string;
  worldKey?: string;
  /**
   * The mechanic the candidate was authored for. Two mechanics share the
   * `match` answer mode, and only this tells them apart. Absent means الكومبو:
   * a caller that does not say is held to the stricter of the two contracts,
   * so a forgotten argument blocks a candidate instead of waving it through.
   */
  mechanicKey?: string;
  session?: DeterministicScreenSession;
  historicalRecords?: HistoricalContentRecord[];
  /**
   * A batch is being written, and nobody has seen this candidate yet. An
   * animal already waiting for the owner is then not written again. Once both
   * wait, neither blocks the other: the first one accepted wins.
   */
  beingWritten?: boolean;
}

/** Words that ask about the present moment, which no stored item can answer for long. */
/**
 * Words that say "now", which an answer may not depend on.
 *
 * Written twice for the same idea, a month apart: `TIME_UNSTABLE_MARKERS`
 * (2026-10-21, a warning for every mechanic) held «حتى اليوم» and «هذا العام»,
 * `BOMB_UNPINNED_NOW` (2026-11-23, blocking for Bomb) held «الحين» and «الآن»,
 * and each missed what the other had — so a Bomb prompt saying «حتى اليوم» was
 * only warned about, and «الحين» anywhere else was not noticed at all. One
 * list now, matched against the folded prompt so a spelling of «حاليًا» does
 * not have to be listed three times. What differs between mechanics is the
 * severity, not the vocabulary.
 */
const NOW_WORDS = [
  'حاليا',
  'الحين',
  'الان',
  'هذا الموسم',
  'الموسم الحالي',
  'هذا العام',
  'هذه السنة',
  'حتى الان',
  'حتى اليوم',
  'في الوقت الحالي',
] as const;

/**
 * A prompt, or a now-word, with the forms grading folds removed.
 *
 * Both sides are folded. Folding only the prompt silently broke «حتى اليوم»,
 * whose ى became ي while the list still held ى — the kind of miss a word list
 * never announces.
 */
const foldForNowWords = (text: string): string =>
  text
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A');

/**
 * Each now-word as a pattern that will not match inside another word.
 *
 * Plain `includes` found «الان» inside «الانجليزي» — the fold turns إ into ا —
 * and warned that «أكثر الهدافين في تاريخ الدوري الإنجليزي» had a moving
 * answer. A word list that matches halves of words is a list that cries at
 * nothing, which is how a reviewer learns to ignore it.
 */
const NOW_WORD_PATTERNS: readonly { word: string; pattern: RegExp }[] =
  NOW_WORDS.map((word) => ({
    word,
    pattern: new RegExp(
      `(^|[^\\u0621-\\u064A])${foldForNowWords(word)}($|[^\\u0621-\\u064A])`,
    ),
  }));

const findNowWord = (folded: string): string | undefined =>
  NOW_WORD_PATTERNS.find((entry) => entry.pattern.test(folded))?.word;

/**
 * A Bomb picture of a person is taken in that person's working clothes, so the
 * club, the team and the national side are printed on the shirt, the badge and
 * the training jacket. Asking which club a pictured person belongs to therefore
 * asks for an answer the picture itself spells out, and the visual check
 * rejects every photograph of them in turn: the batch of 2026-11-28 came back
 * with no pictures at all for exactly this reason, every suggestion refused
 * with "the badge on the jacket displays Bayern München".
 *
 * Nationality is safe and stays allowed ("من أي بلد هذا المدرب؟" cleared on the
 * same batch), because nobody wears their passport. A crest, a trophy or a
 * stadium may still be asked which club it belongs to — the answer names the
 * pictured thing itself rather than a second entity beside it.
 */
const BOMB_PICTURED_PERSON = [
  'المدرب',
  'اللاعب',
  'الحارس',
  'المهاجم',
  'المدافع',
  'الحكم',
  'النجم',
  'الشخصية',
] as const;

/**
 * Angles a photograph of a person cannot carry.
 *
 * Any photograph of a player or a manager shows a kit and a badge. Asked which
 * club or national team they belong to, the picture either spells the answer
 * out or shows a different one and makes a correct item look wrong. The angle
 * is declared beside the candidate, so this is caught without reading the
 * Arabic: `imageKind` of "person" and one of these angles cannot be an item.
 */
const BOMB_ANGLES_NOT_FOR_A_PERSON = ['affiliation', 'moved'] as const;

const BOMB_WORN_AFFILIATION = [
  'نادي',
  'النادي',
  'فريق',
  'الفريق',
  'منتخب',
  'المنتخب',
] as const;

export interface DeterministicScreenSession {
  worldKey?: string;
  scopeKey?: string;
  historicalScopeStatus?: HistoricalScopeLoadResult;
  historicalRecords: HistoricalContentRecord[];
  seenInBatch: Map<string, string>;
  seenBatchCandidates: Array<{
    identity: ContentIdentity;
    candidateId?: string;
    contentHash?: string;
    correctLabel: string;
    rawPrompt: string;
  }>;
  exemplarPhrases: string[][];
  /**
   * The answer-library names that apply to this Scope (its own and the
   * World-wide ones), loaded with the historical inventory. Empty or absent
   * means the Scope has no library and no answer-key rule applies.
   */
  answerLibrary?: AnswerLibraryEntry[];
  /**
   * خمّن المخفي: the World's published animals, read before the batch is
   * screened (`loadQassaAtharWorld`). Absent means they could not be read;
   * the publish gate still checks, and the screen says so.
   */
  qassaAtharWorld?: QassaAtharAnimal[];
  /** خمّن المخفي: the animals of this batch that passed so far. */
  qassaAtharBatch?: QassaAtharAnimal[];
}

export const INCOMPLETE_HISTORICAL_FINDING_CODES = [
  'HISTORICAL_INVENTORY_PARTIAL',
  'HISTORICAL_INVENTORY_UNAVAILABLE',
  'HISTORICAL_INVENTORY_NOT_CONFIGURED',
  'HISTORICAL_INVENTORY_SCOPE_MISMATCH',
] as const;

export function hasIncompleteHistoricalVerification(
  findings?: Array<{ code: string }> | null,
): boolean {
  if (!findings || !Array.isArray(findings)) return false;
  return findings.some((f) =>
    INCOMPLETE_HISTORICAL_FINDING_CODES.includes(f.code as any),
  );
}

/**
 * Arabic demonstratives. A prompt that says "this ability" is pointing at
 * something; if nothing is attached, it points at nothing.
 */
const DEMONSTRATIVES = ['هذه', 'هذا', 'هؤلاء', 'تلك', 'ذلك', 'هذي'];

/**
 * Phrases where a demonstrative legitimately refers to the answer options
 * themselves rather than to absent media — "which of these…".
 */
const OPTION_REFERENCES = [
  'من هذه',
  'من هؤلاء',
  'من هذي',
  'هذه الخيارات',
  'هذه الإجابات',
];

/**
 * Below this many positions a slider stops being an estimation surface. The
 * pilot's «primary colours in RGB» item ran 2-5 by a step of 1: four positions,
 * which is a multiple-choice question wearing a slider.
 */
const MIN_SLIDER_POSITIONS = 10;

/** Written without diacritics and with alef folded; see `timeStability`. */
/**
 * Roadmap §6.1: a multiple-choice prompt carries 2-4 options. Four is a phone
 * screen's comfortable limit, and the ceiling is a gameplay rule rather than a
 * schema convenience.
 */
const MAX_ANSWER_OPTIONS = 4;

/**
 * Outer fraction of a span, inclusive, in which a target is flagged as badly
 * placed. A single-seeded fruit one step from the end of a 0-20 slider sits
 * exactly on this line, and that is the case worth catching.
 */
const ENDPOINT_PROXIMITY_FRACTION = 0.05;

/** Share of an exemplar phrase's words a candidate may share before warning. */
const EXEMPLAR_OVERLAP_THRESHOLD = 0.7;

/** Content words, folded for comparison. Arabic and Latin alike. */
const words = (value: string): string[] =>
  value
    .toLowerCase()
    .replace(/[\u064B-\u0652\u0670]/g, '')
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .split(' ')
    .filter((word) => word.length > 2);

/**
 * The quoted prompts and domain lines of a Scope's `EXEMPLARS.md`.
 *
 * Only the lines that describe an item are taken — block quotes and `Domain:`
 * bullets — so the file's prose about authoring rules does not become a
 * similarity target in its own right.
 */
const exemplarPhrases = (exemplars?: string): string[][] => {
  if (!exemplars) return [];
  return exemplars
    .split('\n')
    .map((line) => {
      if (line.trimStart().startsWith('>') || /^-\s*Domain:/i.test(line.trim()))
        return words(line);
      const item = recordedItemQuestion(line);
      return item === undefined ? [] : words(item);
    })
    .filter((phrase) => phrase.length >= 4);
};

/**
 * The question of a recorded Human Product rejection, written by the older
 * `record_human_product_decision.py` as `- **Item**: <question>`. Every
 * historical REJECTED block keeps its question there, so it is extracted the
 * same way a quoted line is. A trailing `-> answer` or `(…)` note is dropped:
 * those words belong to the answer, not the question, and would dilute the
 * overlap.
 */
const recordedItemQuestion = (line: string): string | undefined => {
  const match = /^\s*-\s*\*\*Item\*\*:\s*(.*)$/.exec(line);
  if (!match) return undefined;
  return match[1]
    .split(/\s+->\s+/)[0]
    .replace(/\s*\([^()]*\)\s*$/, '')
    .trim();
};

/**
 * Worked examples inside a mechanic profile.
 *
 * Narrow on purpose. The profile is thousands of words of rules, and treating
 * all of it as a similarity corpus would flag any candidate that happened to
 * discuss the mechanic's own vocabulary. Only the italic phrase on a line that
 * opens with a bold `Works` or `Fails` marker is taken — the convention the
 * profiles use to label a retired subject.
 */
const mechanicRetiredPhrases = (profile?: string): string[][] => {
  if (!profile) return [];
  const phrases: string[][] = [];
  for (const line of profile.split('\n')) {
    const match = /^\*\*(?:Works|Fails)\*\*\s*[—-]\s*\*([^*]+)\*/.exec(
      line.trim(),
    );
    if (match) {
      const phrase = words(match[1]);
      if (phrase.length >= 4) phrases.push(phrase);
    }
  }
  return phrases;
};

/**
 * Half-width of the centre band a between-anchors target may not fall in, as
 * a share of the line: 0.1 either side of the midpoint is the middle fifth.
 */
export const CLOSEST_ANCHOR_CENTRE_BAND = 0.1;

/** Answer-library hold reasons for answer autocomplete (design 2026-12-05). */
export const ANSWER_KEY_NOT_IN_LIBRARY = 'ANSWER_KEY_NOT_IN_LIBRARY';
export const ANSWER_KEY_AMBIGUOUS = 'ANSWER_KEY_AMBIGUOUS';
export const ANSWER_KIND_MISMATCH = 'ANSWER_KIND_MISMATCH';
export const ANSWER_KEY_FORMS_MISMATCH = 'ANSWER_KEY_FORMS_MISMATCH';
/** Above this many names, the library is too large to list to the generator. */
export const ANSWER_LIBRARY_PROMPT_CEILING = 400;

/** The World whose items are solved from the prompt rather than recalled. */
const PUZZLES_WORLD_KEY = 'puzzles';

const blocking = (code: string, message: string): ScreenFinding => ({
  code,
  severity: 'blocking',
  message,
});
const warning = (code: string, message: string): ScreenFinding => ({
  code,
  severity: 'warning',
  message,
});
/** A record's challenges, or nothing when none of them could be read. */
const mechanicsOf = (
  slugs: ReadonlyArray<string | null | undefined>,
): Pick<HistoricalContentRecord, 'mechanicKeys'> => {
  const known = slugs.filter((slug): slug is string => Boolean(slug));
  return known.length ? { mechanicKeys: known } : {};
};

/** The owner's taste reason and note on a rejected candidate, with its family. */
const ownerRejectionOf = (candidate: {
  reviewDecision?: Record<string, unknown> | null;
  authoring?: unknown;
  draft?: unknown;
}): Pick<HistoricalContentRecord, 'ownerRejection'> => {
  const decision = candidate.reviewDecision;
  const reason = decision?.explanation;
  const note = decision?.note;
  const familyKey = (
    candidate.authoring as { assignedSlot?: { familyKey?: unknown } } | null
  )?.assignedSlot?.familyKey;
  const question = (candidate.draft as { prompt?: { ar?: unknown } } | null)
    ?.prompt?.ar;
  return decision?.reasonCode === 'LOW_QUALITY' &&
    isOwnerTasteReason(reason) &&
    typeof familyKey === 'string' &&
    typeof question === 'string'
    ? {
        ownerRejection: {
          familyKey,
          question,
          reason,
          ...(typeof note === 'string' && note.trim() ? { note } : {}),
        },
      }
    : {};
};

/** Attaches R4-A acknowledgment evidence to an overlap finding. */
export const withOverlapEvidence = (
  finding: ScreenFinding,
  evidence: OverlapEvidence,
): ScreenFinding => ({
  ...finding,
  fingerprint: evidence.fingerprint,
  evidence: {
    candidateContentHash: evidence.candidateContentHash,
    reasonCode: evidence.reasonCode,
    reference: { ...evidence.reference },
  },
});

const deferred = (code: string, message: string): ScreenFinding => ({
  code,
  severity: 'deferred',
  message,
});

/**
 * What makes a «مين أقرب» question the same one again inside a batch.
 *
 * Usually its words. Not where the engine asks one short sentence of many
 * things: over a drawing («كم كرة؟») the drawing is the question, over an FC
 * card the card and what is hidden on it, and over a song («بأي سنة نزلت؟»)
 * the song. Those are read from marks the engine sets. A found photo has no
 * such mark, so there it is the subject the photo was asked for by.
 */
function closestBatchIdentities(
  draft: Record<string, unknown>,
  authoring?: Record<string, unknown> | null,
): string[] {
  const words = normalizeAnswer(
    ((draft.prompt as { ar?: string })?.ar ?? '').trim(),
  );
  if (!words) return [];
  const entityId = (draft.metadata as { entityId?: unknown } | undefined)
    ?.entityId;
  const entity = typeof entityId === 'string' ? entityId : '';
  const drawn = authoring?.composedVisual as
    { familyKey?: unknown; variant?: unknown } | undefined;
  if (drawn && typeof drawn.variant === 'string')
    return [
      entity.startsWith(FC_CARD_ENTITY_PREFIX)
        ? `closest-drawn:${entity}`
        : `closest-drawn:${String(drawn.familyKey)}:${drawn.variant}`,
    ];
  // «كم ريت هالبطاقة؟»: each bank entry is one card of its own.
  if (isOldCardEntry(entity)) return [`closest-card:${entity}`];
  if (!isSongEntity(entity)) {
    // «هذا القميص لُبس في أي موسم؟»: the photo is the question, as it is
    // against history (owner, 2027-01-01).
    const identity = extractContentIdentity({
      prompt: draft.prompt as any,
      answerPayload: (draft.answerPayload ?? {}) as any,
      mechanicPayload: draft.mechanicPayload as any,
      metadata: draft.metadata as any,
      pictureSubject: questionPictureSubjectOf(authoring),
    });
    const { pictureSubject } = identity.mechanicPayload;
    return pictureSubject && asksNumberOfPicture(identity)
      ? [`closest-picture:${pictureSubject}:${words}`]
      : [`closest:${words}`];
  }
  // A song asked about in writing is named in the words, so they count too.
  return authoring?.songSound
    ? [`closest-song:${entity}`]
    : [`closest-song:${entity}`, `closest:${words}`];
}

/**
 * The cheap gate, run before a single judging token is spent.
 *
 * Everything here is deterministic and free. That is the point: the economics
 * of the engine depend on rejecting weak candidates *before* they reach an AI
 * judge, and on the judge's output never being what decides structural
 * validity.
 *
 * Findings are three-way on purpose:
 *
 *   blocking  the candidate is wrong and stops here
 *   warning   a human should look, but it may be fine
 *   deferred  a check that genuinely cannot run yet, named rather than skipped
 *
 * The third category matters. Phase 1c runs the canonical compatibility policy
 * in a separate stage, so this screen records only checks that genuinely belong
 * later (factual verification and incomplete novelty coverage).
 */
@Injectable()
export class DeterministicScreenService {
  constructor(
    private readonly config: ConfigService,
    @Optional()
    @InjectModel(ContentItem.name)
    private readonly contentItems?: Model<ContentItem>,
    @Optional()
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates?: Model<EngineCandidateDocument>,
    @Optional()
    @InjectModel(EngineDraftPublicationDocument.name)
    private readonly publications?: Model<EngineDraftPublicationDocument>,
    @Optional()
    @InjectModel(EngineJobDocument.name)
    private readonly jobs?: Model<EngineJobDocument>,
    @Optional()
    @InjectModel(World.name)
    private readonly worlds?: Model<World>,
    @Optional()
    @InjectModel(Scope.name)
    private readonly scopes?: Model<Scope>,
    @Optional()
    @InjectModel(AnswerAlias.name)
    private readonly answerAliases?: Model<AnswerAlias>,
    @Optional()
    private readonly qassaAtharCatalog?: QassaAtharCatalogService,
    @Optional()
    @InjectModel(ChallengeType.name)
    private readonly challengeTypes?: Model<ChallengeType>,
  ) {}

  /**
   * خمّن المخفي: reads the World's published animals into the session, so
   * every candidate of the batch is screened against the whole World — a
   * guess may name any animal of it, whatever Scope the hidden one is from.
   * Best effort: an unreadable catalog leaves the list absent and the screen
   * warns; publishing checks the World again either way.
   */
  async loadQassaAtharWorld(
    params: { worldKey?: string; scopeKey?: string },
    session?: DeterministicScreenSession,
  ): Promise<void> {
    const target = session ?? this.defaultSession;
    target.qassaAtharWorld = undefined;
    target.qassaAtharBatch = [];
    if (
      !this.qassaAtharCatalog ||
      !this.worlds ||
      !this.scopes ||
      !params.worldKey ||
      !params.scopeKey
    )
      return;
    try {
      const resolved = await resolveHistoricalTarget(
        this.worlds,
        this.scopes,
        params.worldKey,
        params.scopeKey,
      );
      if (!resolved) return;
      const catalog = await this.qassaAtharCatalog.load({
        worldId: String(resolved.world._id),
      });
      target.qassaAtharWorld = [...catalog.dataset.animals];
    } catch {
      target.qassaAtharWorld = undefined;
    }
  }

  private readonly defaultSession: DeterministicScreenSession = {
    historicalRecords: [],
    seenInBatch: new Map<string, string>(),
    seenBatchCandidates: [],
    exemplarPhrases: [],
  };

  get historicalScopeStatus(): HistoricalScopeLoadResult | undefined {
    return this.defaultSession.historicalScopeStatus;
  }

  set historicalScopeStatus(value: HistoricalScopeLoadResult | undefined) {
    this.defaultSession.historicalScopeStatus = value;
  }

  get historicalRecords(): HistoricalContentRecord[] {
    return this.defaultSession.historicalRecords;
  }

  set historicalRecords(value: HistoricalContentRecord[]) {
    this.defaultSession.historicalRecords = value;
  }

  get seenBatchCandidates(): Array<{
    identity: ContentIdentity;
    candidateId?: string;
    contentHash?: string;
    correctLabel: string;
    rawPrompt: string;
  }> {
    return this.defaultSession.seenBatchCandidates;
  }

  set seenBatchCandidates(
    value: Array<{
      identity: ContentIdentity;
      candidateId?: string;
      contentHash?: string;
      correctLabel: string;
      rawPrompt: string;
    }>,
  ) {
    this.defaultSession.seenBatchCandidates = value;
  }

  get seenInBatch(): Map<string, string> {
    return this.defaultSession.seenInBatch;
  }

  set seenInBatch(value: Map<string, string>) {
    this.defaultSession.seenInBatch = value;
  }

  get batchScopeKey(): string | undefined {
    return this.defaultSession.scopeKey;
  }

  set batchScopeKey(value: string | undefined) {
    this.defaultSession.scopeKey = value;
  }

  get batchWorldKey(): string | undefined {
    return this.defaultSession.worldKey;
  }

  set batchWorldKey(value: string | undefined) {
    this.defaultSession.worldKey = value;
  }

  get exemplarPhrases(): string[][] {
    return this.defaultSession.exemplarPhrases;
  }

  set exemplarPhrases(value: string[][]) {
    this.defaultSession.exemplarPhrases = value;
  }

  createSession(options?: {
    worldKey?: string;
    scopeKey?: string;
    exemplars?: string;
    mechanicProfile?: string;
    historicalRecords?: HistoricalContentRecord[];
    historicalScopeStatus?: HistoricalScopeLoadResult;
  }): DeterministicScreenSession {
    return {
      worldKey: options?.worldKey,
      scopeKey: options?.scopeKey,
      historicalScopeStatus: options?.historicalScopeStatus,
      historicalRecords: options?.historicalRecords
        ? [...options.historicalRecords]
        : [],
      seenInBatch: new Map<string, string>(),
      seenBatchCandidates: [],
      exemplarPhrases: [
        ...exemplarPhrases(options?.exemplars),
        ...mechanicRetiredPhrases(options?.mechanicProfile),
      ],
    };
  }

  private getActiveSession(
    options?: ScreenOptions,
  ): DeterministicScreenSession {
    return options?.session ?? this.defaultSession;
  }

  getHistoricalScopeStatus(
    session?: DeterministicScreenSession,
  ): HistoricalScopeLoadResult | undefined {
    return session
      ? session.historicalScopeStatus
      : this.defaultSession.historicalScopeStatus;
  }

  beginBatch(
    exemplars?: string,
    mechanicProfile?: string,
    options?: {
      scopeKey?: string;
      worldKey?: string;
      session?: DeterministicScreenSession;
    },
  ): void {
    const session = options?.session ?? this.defaultSession;
    session.seenInBatch = new Map<string, string>();
    session.seenBatchCandidates = [];
    session.qassaAtharBatch = [];
    if (options?.scopeKey) {
      session.scopeKey = options.scopeKey;
    }
    if (options?.worldKey) {
      session.worldKey = options.worldKey;
    }
    session.exemplarPhrases = [
      ...exemplarPhrases(exemplars),
      ...mechanicRetiredPhrases(mechanicProfile),
    ];
  }

  registerHistoricalRecords(
    records: HistoricalContentRecord[],
    session?: DeterministicScreenSession,
  ): void {
    const targetSession = session ?? this.defaultSession;
    for (const record of records) {
      if (!record.identity) {
        record.identity = extractContentIdentity({
          scopeKey: record.scopeKey,
          worldKey: record.worldKey,
          prompt: record.draft.prompt as any,
          answerPayload: (record.draft.answerPayload ?? {}) as any,
          mechanicPayload: record.draft.mechanicPayload as any,
          media: record.draft.media as any,
          revealMedia: record.draft.revealMedia as any,
          metadata: candidateIdentityMetadata(record.draft) as any,
        });
      }
      targetSession.historicalRecords.push(record);
    }
    if (!targetSession.historicalScopeStatus) {
      targetSession.historicalScopeStatus = {
        status: 'COMPLETE',
        recordCount: targetSession.historicalRecords.length,
        canonicalCount: targetSession.historicalRecords.filter((r) =>
          r.sourceType.startsWith('CANONICAL_'),
        ).length,
        candidateCount: targetSession.historicalRecords.filter(
          (r) => r.sourceType === 'APPROVED_CANDIDATE',
        ).length,
        isTruncated: false,
        scopeKey: records[0]?.scopeKey ?? targetSession.scopeKey,
        worldKey: records[0]?.worldKey ?? targetSession.worldKey,
      };
    }
  }

  clearHistoricalRecords(session?: DeterministicScreenSession): void {
    const target = session ?? this.defaultSession;
    target.historicalRecords = [];
    target.historicalScopeStatus = undefined;
    target.scopeKey = undefined;
    target.worldKey = undefined;
    target.answerLibrary = undefined;
  }

  /**
   * The answer-library names a Scope's candidates are linked against, for
   * answer autocomplete. Best effort: a library that cannot be read leaves the
   * answer-key rule off for this batch rather than holding every candidate.
   */
  private async loadAnswerLibrary(
    worldId: unknown,
    scopeId: unknown,
    mongoSession?: ClientSession,
  ): Promise<AnswerLibraryEntry[] | undefined> {
    if (!this.answerAliases) return undefined;
    try {
      const rows = await useMongoSession(
        this.answerAliases.find(
          {
            worldId,
            $or: [
              { scopeIds: scopeId },
              { scopeIds: { $exists: false } },
              { scopeIds: { $size: 0 } },
            ],
          },
          { canonicalKey: 1, forms: 1, scopeIds: 1, kind: 1 },
        ),
        mongoSession,
      )
        .limit(ANSWER_LIBRARY_PROMPT_CEILING + 1)
        .lean()
        .exec();
      if (!Array.isArray(rows) || rows.length > ANSWER_LIBRARY_PROMPT_CEILING)
        return undefined;
      return rows.map((row) => ({
        canonicalKey: String(row.canonicalKey),
        forms: [...(row.forms ?? [])],
        ...(row.scopeIds?.length
          ? { scopeIds: row.scopeIds.map((id) => String(id)) }
          : {}),
        ...(row.kind ? { kind: row.kind } : {}),
      }));
    } catch {
      return undefined;
    }
  }

  /** Slugs of the challenge types these items name; empty when unreadable. */
  private async challengeSlugs(
    items: readonly unknown[],
    mongoSession?: ClientSession,
  ): Promise<Map<string, string>> {
    const ids = [
      ...new Set(
        items.flatMap((item) =>
          (
            (item as { compatibleChallengeTypeIds?: unknown[] })
              .compatibleChallengeTypeIds ?? []
          ).map(String),
        ),
      ),
    ];
    if (!this.challengeTypes || ids.length === 0) return new Map();
    const types = await useMongoSession(
      this.challengeTypes.find({ _id: { $in: ids } }),
      mongoSession,
    )
      .select('_id slug')
      .lean()
      .exec();
    return new Map(types.map((type) => [String(type._id), type.slug]));
  }

  /** The challenge each job was authored for. */
  private async jobMechanics(
    jobIds: readonly unknown[],
    mongoSession?: ClientSession,
  ): Promise<Map<string, string>> {
    const ids = [...new Set(jobIds.map(String))];
    if (!this.jobs || ids.length === 0) return new Map();
    const jobs = await useMongoSession(
      this.jobs.find({ _id: { $in: ids } }),
      mongoSession,
    )
      .select('_id mechanicKey')
      .lean()
      .exec();
    return new Map(jobs.map((job) => [String(job._id), job.mechanicKey]));
  }

  /**
   * Bounded read-only retrieval of existing canonical items and approved
   * unpublished candidates for the given Scope.
   * Published candidates already represented in canonical items are strictly excluded.
   * Restores Slice 2A human approval provenance rules and deterministic ordering.
   */
  async loadHistoricalScope(
    params: {
      worldKey?: string;
      scopeKey?: string;
      limit?: number;
      mongoSession?: ClientSession;
    },
    session?: DeterministicScreenSession,
  ): Promise<HistoricalScopeLoadResult> {
    const targetSession = session ?? this.defaultSession;
    const { worldKey, scopeKey, limit = 500, mongoSession } = params;

    // Reset state before loading to prevent leakage across jobs
    this.clearHistoricalRecords(targetSession);
    targetSession.scopeKey = scopeKey;
    targetSession.worldKey = worldKey;

    if (!worldKey || !scopeKey) {
      const result: HistoricalScopeLoadResult = {
        status: 'NOT_CONFIGURED',
        recordCount: 0,
        canonicalCount: 0,
        candidateCount: 0,
        isTruncated: false,
        scopeKey,
        worldKey,
        error: 'worldKey and scopeKey are required',
      };
      targetSession.historicalScopeStatus = result;
      return result;
    }

    if (
      !this.contentItems ||
      !this.candidates ||
      !this.publications ||
      !this.jobs ||
      !this.worlds ||
      !this.scopes
    ) {
      const result: HistoricalScopeLoadResult = {
        status: 'UNAVAILABLE',
        recordCount: 0,
        canonicalCount: 0,
        candidateCount: 0,
        isTruncated: false,
        scopeKey,
        worldKey,
        error:
          'Required Mongoose models are not injected in DeterministicScreenService',
      };
      targetSession.historicalScopeStatus = result;
      return result;
    }

    try {
      const target = await resolveHistoricalTarget(
        this.worlds,
        this.scopes,
        worldKey,
        scopeKey,
        mongoSession,
      );
      if (!target) {
        const result: HistoricalScopeLoadResult = {
          status: 'NOT_CONFIGURED',
          recordCount: 0,
          canonicalCount: 0,
          candidateCount: 0,
          isTruncated: false,
          scopeKey,
          worldKey,
          error: `World or Scope "${worldKey}/${scopeKey}" missing or ambiguous in database catalog`,
        };
        targetSession.historicalScopeStatus = result;
        return result;
      }

      const scopeDoc = target.scope;
      targetSession.answerLibrary = await this.loadAnswerLibrary(
        target.world._id,
        scopeDoc._id,
        mongoSession,
      );

      const boundedLimit = Math.min(Math.max(limit, 1), 1000);
      const queryLimit = boundedLimit + 1; // Limit-plus-one to detect truncation explicitly

      // 1. Fetch canonical ContentItems in this Scope (READY and DRAFT) with deterministic sort
      const itemsRaw = await useMongoSession(
        this.contentItems.find({
          scopeId: scopeDoc._id,
          status: { $in: [ContentItemStatus.READY, ContentItemStatus.DRAFT] },
        }),
        mongoSession,
      )
        .sort({ createdAt: 1, _id: 1 })
        .limit(queryLimit)
        .lean()
        .exec();

      const isCanonicalTruncated = itemsRaw.length > boundedLimit;
      const items = isCanonicalTruncated
        ? itemsRaw.slice(0, boundedLimit)
        : itemsRaw;
      const itemIds = items.map((item) => (item as any)._id.toString());

      // 2. Query publications for these canonical items to avoid double comparison
      const publishedCandidateIds = new Set<string>();
      const candidateOfItem = new Map<string, string>();
      if (itemIds.length > 0) {
        const pubDocs = await useMongoSession(
          this.publications.find({ contentItemId: { $in: itemIds } }),
          mongoSession,
        )
          .lean()
          .exec();
        for (const pub of pubDocs) {
          if (pub.candidateId) {
            publishedCandidateIds.add(pub.candidateId);
            candidateOfItem.set(String(pub.contentItemId), pub.candidateId);
          }
        }
      }
      // A live item keeps its picture's file but not what it was to show; the
      // candidate it came from does. Read for the choices asked of a picture,
      // the one comparison that needs it (`asksChoiceOfPicture`).
      const pictureSubjects = new Map<string, string | undefined>();
      const pictured = items.flatMap((item) => {
        const candidateId = candidateOfItem.get(String(item._id));
        return candidateId &&
          (item.media as { assets?: unknown[] } | undefined)?.assets?.length &&
          (item.answerPayload as { mode?: string } | undefined)?.mode ===
            'multiple_choice'
          ? [candidateId]
          : [];
      });
      if (pictured.length > 0) {
        const sources = await useMongoSession(
          this.candidates.find(
            { candidateId: { $in: pictured } },
            { candidateId: 1, 'authoring.mediaIntent': 1 },
          ),
          mongoSession,
        )
          .lean()
          .exec();
        for (const source of sources)
          pictureSubjects.set(
            source.candidateId,
            questionPictureSubjectOf(source.authoring),
          );
      }

      const records: HistoricalContentRecord[] = [];
      const challengeSlugs = await this.challengeSlugs(items, mongoSession);

      for (const item of items) {
        const draft: Record<string, unknown> = {
          prompt: item.prompt as any,
          answerPayload: item.answerPayload as any,
          mechanicPayload: item.mechanicPayload,
          media: item.media,
          revealMedia: item.revealMedia,
          metadata: candidateIdentityMetadata({
            metadata: item.metadata,
          }) as any,
        };
        const identity = extractContentIdentity({
          scopeKey,
          worldKey,
          prompt: item.prompt as any,
          answerPayload: item.answerPayload as any,
          mechanicPayload: item.mechanicPayload,
          media: item.media,
          revealMedia: item.revealMedia,
          metadata: candidateIdentityMetadata({
            metadata: item.metadata,
          }) as any,
          pictureSubject: pictureSubjects.get(
            candidateOfItem.get(String(item._id)) ?? '',
          ),
        });

        records.push({
          id: (item as any)._id.toString(),
          sourceType:
            item.status === ContentItemStatus.READY
              ? 'CANONICAL_READY'
              : 'CANONICAL_DRAFT',
          scopeKey,
          worldKey,
          draft,
          identity,
          contentHash: contentVersionHash(
            draft,
            candidateIdentityMetadata({ metadata: item.metadata }),
          ),
          ...mechanicsOf(
            (
              (item as { compatibleChallengeTypeIds?: unknown[] })
                .compatibleChallengeTypeIds ?? []
            ).map((id) => challengeSlugs.get(String(id))),
          ),
        });
      }

      // 3. Fetch approved candidates that have NOT been published to canonical items
      let isCandidateTruncated = false;
      let candidateCount = 0;

      if (this.jobs) {
        const approvedIds = await classifyHistoricalApprovals(
          {
            candidates: this.candidates,
            jobs: this.jobs,
            publications: this.publications,
            contentItems: this.contentItems,
            worlds: this.worlds,
            scopes: this.scopes,
          },
          scopeDoc._id,
          mongoSession,
        );

        if (approvedIds.length > 0) {
          const candidatesRaw = await useMongoSession(
            this.candidates.find({
              candidateId: { $in: approvedIds },
              reviewStatus: 'approved',
            }),
            mongoSession,
          )
            .sort({ createdAt: 1, _id: 1 })
            .limit(queryLimit)
            .lean()
            .exec();

          if (
            candidatesRaw.length !== Math.min(approvedIds.length, queryLimit)
          ) {
            throw new Error(
              'Historical approved candidate inventory changed during verification',
            );
          }

          isCandidateTruncated = candidatesRaw.length > boundedLimit;
          const candidateDocs = isCandidateTruncated
            ? candidatesRaw.slice(0, boundedLimit)
            : candidatesRaw;
          const approvedJobMechanics = await this.jobMechanics(
            candidateDocs.map((cand) => cand.jobId),
            mongoSession,
          );

          for (const cand of candidateDocs) {
            // A. Skip if already published to canonical item
            if (
              cand.publishedContentItemId ||
              publishedCandidateIds.has(cand.candidateId)
            ) {
              continue;
            }

            const candDraft = (cand.draft ?? {}) as Record<string, unknown>;
            const candMetadata = candidateIdentityMetadata(
              candDraft,
              cand.authoring,
            );
            const identity = extractContentIdentity({
              scopeKey,
              worldKey,
              prompt: candDraft.prompt as any,
              answerPayload: (candDraft.answerPayload ?? {}) as any,
              mechanicPayload: candDraft.mechanicPayload as any,
              media: candDraft.media as any,
              revealMedia: candDraft.revealMedia as any,
              metadata: candMetadata as any,
              pictureSubject: questionPictureSubjectOf(cand.authoring),
            });

            records.push({
              id: cand.candidateId,
              sourceType: 'APPROVED_CANDIDATE',
              scopeKey,
              worldKey,
              draft: candDraft,
              identity,
              contentHash: contentVersionHash(candDraft, candMetadata),
              jobId: cand.jobId,
              ...mechanicsOf([approvedJobMechanics.get(String(cand.jobId))]),
            });
            candidateCount += 1;
          }
        }
      }

      // 4. Fetch candidates already put in front of the owner and not approved:
      //    the ones rejected, and the ones left undecided in an earlier batch.
      //    Until 2026-11-28 the comparison corpus held approved work only, so a
      //    question the owner had rejected, or had simply not reached yet, was
      //    invisible to the screen and came back in the next batch — which is
      //    how the same Jürgen Klopp question was generated twice. These are
      //    reported as warnings, not blockers: a question rejected over its
      //    picture is a fair thing to generate again, and the owner decides.
      if (this.candidates && this.jobs) {
        // A candidate carries its job, not its Scope, so the Scope's jobs come
        // first and the candidates are read against those.
        const scopeJobs = await useMongoSession(
          this.jobs.find({ worldKey, scopeKey }),
          mongoSession,
        )
          .select('_id mechanicKey')
          .sort({ createdAt: -1, _id: -1 })
          .limit(200)
          .lean()
          .exec();
        const scopeJobIds = scopeJobs.map((job) => String(job._id));
        const settledMechanics = new Map(
          scopeJobs.map((job) => [String(job._id), job.mechanicKey]),
        );

        const settledRaw = scopeJobIds.length
          ? await useMongoSession(
              this.candidates.find({
                jobId: { $in: scopeJobIds },
                reviewStatus: { $in: ['rejected', 'pending'] },
              }),
              mongoSession,
            )
              .sort({ createdAt: -1, _id: -1 })
              .limit(boundedLimit)
              .lean()
              .exec()
          : [];

        for (const cand of settledRaw) {
          if (cand.publishedContentItemId) continue;
          const candDraft = (cand.draft ?? {}) as Record<string, unknown>;
          const candMetadata = candidateIdentityMetadata(
            candDraft,
            cand.authoring,
          );
          records.push({
            id: cand.candidateId,
            sourceType: 'SETTLED_CANDIDATE',
            scopeKey,
            worldKey,
            draft: candDraft,
            ...(cand.reviewStatus === 'rejected' &&
            Array.isArray(cand.mediaPlan) &&
            cand.mediaPlan.length > 0 &&
            !cand.mediaPlan.some((slot) => Boolean(slot?.asset))
              ? { rejectedWithoutMedia: true }
              : {}),
            identity: extractContentIdentity({
              scopeKey,
              worldKey,
              prompt: candDraft.prompt as any,
              answerPayload: (candDraft.answerPayload ?? {}) as any,
              mechanicPayload: candDraft.mechanicPayload as any,
              media: candDraft.media as any,
              revealMedia: candDraft.revealMedia as any,
              metadata: candMetadata as any,
              pictureSubject: questionPictureSubjectOf(cand.authoring),
            }),
            contentHash: contentVersionHash(candDraft, candMetadata),
            jobId: cand.jobId,
            ...mechanicsOf([settledMechanics.get(String(cand.jobId))]),
            ...(cand.reviewStatus === 'rejected'
              ? { ownerRejected: true, ...ownerRejectionOf(cand) }
              : cand.status === 'screened_reject' ||
                  cand.status === 'generation_failed'
                ? {
                    engineDropped: true,
                    ...(dropReasonOf(cand) === 'service_down'
                      ? { serviceDropped: true }
                      : {}),
                  }
                : {}),
          });
        }
      }

      this.registerHistoricalRecords(records, targetSession);

      const isTruncated = isCanonicalTruncated || isCandidateTruncated;
      const status: HistoricalScopeLoadStatus = isTruncated
        ? 'PARTIAL'
        : 'COMPLETE';

      const result: HistoricalScopeLoadResult = {
        status,
        recordCount: records.length,
        canonicalCount: items.length,
        candidateCount,
        isTruncated,
        scopeKey,
        worldKey,
      };

      targetSession.historicalScopeStatus = result;
      return result;
    } catch (err) {
      // Preserve MongoDB transaction labels so withTransaction can safely
      // retry a transient read failure instead of treating it as a final one.
      if (
        mongoSession &&
        typeof (err as { hasErrorLabel?: unknown })?.hasErrorLabel ===
          'function' &&
        ((err as { hasErrorLabel(label: string): boolean }).hasErrorLabel(
          'TransientTransactionError',
        ) ||
          (err as { hasErrorLabel(label: string): boolean }).hasErrorLabel(
            'UnknownTransactionCommitResult',
          ))
      ) {
        throw err;
      }
      const result: HistoricalScopeLoadResult = {
        status: 'UNAVAILABLE',
        recordCount: 0,
        canonicalCount: 0,
        candidateCount: 0,
        isTruncated: false,
        scopeKey,
        worldKey,
        error:
          (err as Error)?.message ??
          'Database query error during historical retrieval',
      };
      targetSession.historicalScopeStatus = result;
      return result;
    }
  }

  /**
   * The cross-batch novelty index.
   *
   * Coverage is small — 32 concepts at the time of writing, and the records are
   * not keyed by Scope — so a miss here is **not** evidence a candidate is
   * novel. It is reported as a warning when it hits and claimed as nothing when
   * it does not.
   */
  private knownSubjects(): Set<string> {
    const root =
      this.config.get<string>('ENGINE_AUTHORING_ROOT')?.trim() ?? process.cwd();
    const path = join(root, 'ai/.opencode/authoring-concept-history.json');
    if (!existsSync(path)) return new Set();
    try {
      const parsed = JSON.parse(readFileSync(path, 'utf8')) as {
        concepts?: { conceptKey?: { subject?: string } }[];
      };
      return new Set(
        (parsed.concepts ?? [])
          .map((concept) => normalizeAnswer(concept.conceptKey?.subject ?? ''))
          .filter(Boolean),
      );
    } catch {
      return new Set();
    }
  }

  screen(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
    screenOptions?: ScreenOptions,
  ): ScreenResult {
    const session = this.getActiveSession(screenOptions);
    const seen = session.seenBatchCandidates.length;
    const prompts = new Set(session.seenInBatch.keys());
    const result = this.screenOne(draft, authoring, screenOptions);
    // A candidate that was dropped holds no place in the batch: the next one
    // on its subject is the first that stands, not a repeat of it.
    if (!result.passed) {
      session.seenBatchCandidates.length = seen;
      for (const key of [...session.seenInBatch.keys()])
        if (!prompts.has(key)) session.seenInBatch.delete(key);
    }
    return result;
  }

  /**
   * Puts candidates that already stand into the batch comparison, so one
   * screened later (after a crash, or in a replacement round) is read against
   * them exactly as if they had been screened in one go.
   */
  seedBatch(
    rows: readonly {
      candidateId?: string;
      draft?: Record<string, unknown> | null;
      authoring?: Record<string, unknown> | null;
    }[],
    options: ScreenOptions,
  ): void {
    const session = this.getActiveSession(options);
    for (const row of rows) {
      if (!row.draft) continue;
      let metadata: Record<string, unknown>;
      try {
        metadata = candidateIdentityMetadata(
          row.draft,
          row.authoring,
        ) as Record<string, unknown>;
      } catch (error) {
        if (!(error instanceof CandidateIdentityConflictError)) throw error;
        continue;
      }
      const prompt = ((row.draft.prompt as { ar?: string })?.ar ?? '').trim();
      const payload = row.draft.answerPayload as
        | {
            mode?: string;
            options?: { id?: string; label?: { ar?: string } }[];
            correctOptionId?: string;
          }
        | undefined;
      session.seenBatchCandidates.push({
        candidateId: row.candidateId,
        contentHash: contentVersionHash(row.draft, metadata),
        identity: extractContentIdentity({
          scopeKey: options.scopeKey ?? session.scopeKey,
          worldKey: options.worldKey ?? session.worldKey,
          prompt: row.draft.prompt as any,
          answerPayload: (payload ?? {}) as any,
          mechanicPayload: row.draft.mechanicPayload as any,
          media: row.draft.media as any,
          revealMedia: row.draft.revealMedia as any,
          metadata: metadata as any,
          pictureSubject: questionPictureSubjectOf(row.authoring),
        }),
        correctLabel:
          payload?.options?.find(
            (option) => option.id === payload.correctOptionId,
          )?.label?.ar ?? '',
        rawPrompt: prompt,
      });
      if (payload?.mode === 'closest')
        for (const identity of closestBatchIdentities(row.draft, row.authoring))
          session.seenInBatch.set(identity, '');
      const animal = qassaAtharAnimalOfDraft(
        row.draft,
        options.scopeKey ?? session.scopeKey ?? '',
      );
      if (animal)
        session.qassaAtharBatch = [...(session.qassaAtharBatch ?? []), animal];
    }
  }

  private screenOne(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
    screenOptions?: ScreenOptions,
  ): ScreenResult {
    const findings: ScreenFinding[] = [];

    try {
      candidateIdentityMetadata(draft, authoring);
    } catch (error) {
      if (!(error instanceof CandidateIdentityConflictError)) throw error;
      return {
        passed: false,
        findings: [blocking('CANDIDATE_IDENTITY_CONFLICT', error.message)],
      };
    }

    const prompt = ((draft.prompt as { ar?: string })?.ar ?? '').trim();
    const payload = draft.answerPayload as
      | {
          mode?: string;
          options?: { id?: string; label?: { ar?: string } }[];
          correctOptionId?: string;
          acceptedAnswers?: unknown;
        }
      | undefined;

    // --- required fields ------------------------------------------------
    if (!prompt)
      findings.push(blocking('PROMPT_REQUIRED', 'Arabic prompt is empty'));
    if (!payload) {
      findings.push(
        blocking('ANSWER_PAYLOAD_REQUIRED', 'answerPayload is missing'),
      );
      return { passed: false, findings };
    }

    // Whatever it is answered with, a composed item needs its picture.
    findings.push(...this.composedPictureFindings(draft, authoring));
    const assignedImageParts = authoring?.assignedSlot as
      { imagePartCount?: unknown; imageAcquisition?: unknown } | undefined;
    const assemblyIntent = mediaIntentOf(authoring, 'item-image');
    if (typeof assignedImageParts?.imagePartCount === 'number') {
      const parts = assemblyIntent?.parts ?? [];
      if (
        assignedImageParts.imageAcquisition !== 'upload' ||
        parts.length !== assignedImageParts.imagePartCount ||
        new Set(parts.map((part) => normalizeAnswer(part))).size !==
          parts.length ||
        !assemblyIntent?.assemblyInstruction
      ) {
        findings.push(
          blocking(
            'IMAGE_ASSEMBLY_INTENT_INVALID',
            'a multi-source image needs the assigned number of authentic parts, one assembly instruction and an upload-only slot',
          ),
        );
      }
    } else if (
      assemblyIntent?.parts?.length ||
      assemblyIntent?.assemblyInstruction
    ) {
      findings.push(
        blocking(
          'IMAGE_ASSEMBLY_UNASSIGNED',
          'this slot has no multi-source image contract',
        ),
      );
    }

    // A picture slot about a kind of subject the Scope's game never shows
    // without its name, or only as a thumbnail, cannot get a picture: staging
    // job 6b12f977a5c86bd1e5052ac3 spent a vision look on every Perk-a-Cola
    // machine the search found and attached none. Refused here, before any of
    // that spending.
    const barredKind = unpicturableKindOf(assemblyIntent, prompt);
    if (barredKind) {
      findings.push(
        blocking(
          'IN_GAME_PICTURE_SUBJECT_UNPICTURABLE',
          `the picture is of a ${barredKind}, which this Scope's game never shows in a picture that does not give the answer away`,
        ),
      );
    }

    // An answer that moves is the wrong answer in every mechanic, but this
    // rule (2026-10-21) was only ever called from inside the Closest screen,
    // so a الكومبو or اقرأ خصمك prompt saying «حاليًا» passed clean. It is a
    // warning here and nothing more: القنبلة blocks the same words outright,
    // and would otherwise say it twice.
    if (screenOptions?.mechanicKey !== BOMB_SLUG) {
      findings.push(...this.timeStability(prompt));
    }

    // A slot whose template fixed the question was not asked for a wording.
    findings.push(...this.screenFixedPrompt(prompt, authoring));

    // Questions the owner ruled out, whatever family wrote them. The planned
    // picture's subject and caption are read too: they become the item's.
    const texts = [
      ...playerVisibleTextsOf(draft),
      ...[
        assemblyIntent?.subject,
        assemblyIntent?.subjectAr,
        assemblyIntent?.altText,
        ...(assemblyIntent?.parts ?? []),
      ].filter((text): text is string => typeof text === 'string'),
    ];
    for (const ban of scopeQuestionBansOf(screenOptions?.scopeKey)) {
      if (
        ban.asks({ prompt, mechanicKey: screenOptions?.mechanicKey, texts })
      ) {
        findings.push(blocking(ban.code, ban.reason));
      }
    }

    // --- answer payload integrity (mirrors the backend policy's rules) ---
    if (screenOptions?.mechanicKey === QASSA_ATHAR_SLUG) {
      // خمّن المخفي: the item is an animal record, not a question. Its prompt
      // is its name, so none of the match-question rules apply.
      findings.push(...this.screenQassaAthar(draft, authoring, screenOptions));
      findings.push(...this.deferredNotes());
      return {
        passed: !findings.some((finding) => finding.severity === 'blocking'),
        findings,
      };
    }
    if (payload.mode === 'la_tahriqha') {
      // لا تحرقها: the eight cards are the answer. The runtime contract and
      // the card checks, whoever produced the dish.
      findings.push(...this.screenLaTahriqha(draft));
      findings.push(...this.deferredNotes());
      return {
        passed: !findings.some((finding) => finding.severity === 'blocking'),
        findings,
      };
    }
    if (payload.mode === 'travel_call') {
      // رسالة من المسافر: checked when it was written, against the list and
      // the article (`travel-call-place.service.ts`). A place with no such
      // record was checked by nobody. Its photo is found after this.
      findings.push(...this.screenTravelCall(draft, authoring));
      findings.push(
        ...this.screenDeduplication(draft, authoring, screenOptions),
      );
      findings.push(...this.deferredNotes());
      return {
        passed: !findings.some((finding) => finding.severity === 'blocking'),
        findings,
      };
    }
    if (payload.mode === 'top_5') {
      findings.push(...this.screenTop5(draft, prompt));
      findings.push(
        ...this.screenDeduplication(draft, authoring, screenOptions),
      );
      findings.push(...this.deferredNotes());
      return {
        passed: !findings.some((finding) => finding.severity === 'blocking'),
        findings,
      };
    }
    if (payload.mode === 'closest') {
      findings.push(
        ...this.screenClosest(draft, prompt, authoring, screenOptions),
      );
      findings.push(...this.screenFamilyCompliance(draft, authoring));
      findings.push(...this.deferredNotes());
      return {
        passed: !findings.some((finding) => finding.severity === 'blocking'),
        findings,
      };
    }
    if (payload.mode === 'match') {
      findings.push(
        ...(screenOptions?.mechanicKey === BOMB_SLUG
          ? this.screenBomb(
              prompt,
              payload.acceptedAnswers,
              authoring,
              bombTextCardText(draft),
            )
          : screenOptions?.mechanicKey === MARHALA_SLUG
            ? // D-123: المرحلة is answered by choosing, never by typing.
              [
                blocking(
                  'MARHALA_ITEM_CHOICES_INVALID',
                  'المرحلة is answered by choosing one of exactly four options (D-123), not a typed answer',
                ),
                ...this.screenMarhalaBand(draft, authoring),
                ...this.screenPromptHygiene(prompt),
              ]
            : screenOptions?.mechanicKey === FIRST_NOTE_SLUG
              ? // من أول نغمة: a typed song title and one pre-auction clue
                // that must not hand the title out before a note is heard.
                [
                  ...this.screenMatchAnswers(prompt, payload.acceptedAnswers),
                  ...this.screenFirstNoteClue(draft, payload.acceptedAnswers),
                  ...this.screenFirstNoteYear(authoring),
                ]
              : screenOptions?.mechanicKey === LAQATHA_SLUG
                ? this.screenLaqatha(draft, authoring)
                : screenOptions?.mechanicKey === MOVING_XO_SLUG
                  ? // إكس أو takes a typed answer as it is: one text input on the
                    // phone, graded against the accepted answers. Nothing of
                    // الكومبو's stages applies.
                    [
                      ...this.screenMatchAnswers(
                        prompt,
                        payload.acceptedAnswers,
                      ),
                  ...this.screenPromptHygiene(prompt),
                ]
              : this.screenCombo(
                  draft,
                  prompt,
                  payload.acceptedAnswers,
                  this.getActiveSession(screenOptions).answerLibrary,
                )),
      );
      findings.push(...this.screenCatalogAnswer(authoring));
      findings.push(...this.screenBombPictureOpen(authoring));
      // Until Phase B no typed-answer item was ever compared with the library
      // or the batch: القنبلة repeated a published animal unremarked.
      findings.push(
        ...this.screenDeduplication(draft, authoring, screenOptions),
      );
      findings.push(...this.screenFamilyCompliance(draft, authoring));
      findings.push(...this.deferredNotes());
      return {
        passed: !findings.some((finding) => finding.severity === 'blocking'),
        findings,
      };
    }
    if (payload.mode === 'odd_piece') {
      const mp = (draft.mechanicPayload ?? {}) as Record<string, unknown>;
      if (mp.variant !== 'odd-piece' || mp.version !== 2) {
        findings.push(
          blocking(
            'ODD_PIECE_V2_PAYLOAD_REQUIRED',
            'Odd Piece V2 requires variant "odd-piece" and version 2',
          ),
        );
      }
      const targetId =
        typeof mp.targetVehicleIdentity === 'string'
          ? mp.targetVehicleIdentity.trim()
          : '';
      const intruderId =
        typeof mp.intruderVehicleIdentity === 'string'
          ? mp.intruderVehicleIdentity.trim()
          : '';
      if (!targetId || !intruderId) {
        findings.push(
          blocking(
            'ODD_PIECE_IDENTITIES_REQUIRED',
            'targetVehicleIdentity and intruderVehicleIdentity are required',
          ),
        );
      } else if (targetId === intruderId) {
        findings.push(
          blocking(
            'ODD_PIECE_IDENTITIES_MUST_DIFFER',
            'targetVehicleIdentity and intruderVehicleIdentity must differ',
          ),
        );
      }
      const leakNeedle = [
        targetId,
        typeof mp.targetVehicleLabel === 'string' ? mp.targetVehicleLabel : '',
        intruderId,
        typeof mp.intruderVehicleLabel === 'string'
          ? mp.intruderVehicleLabel
          : '',
      ]
        .map((v) => v.trim().toLocaleLowerCase())
        .filter((v) => v.length >= 3);
      const lowerPrompt = prompt.toLocaleLowerCase();
      if (leakNeedle.some((needle) => lowerPrompt.includes(needle))) {
        findings.push(
          blocking(
            'ODD_PIECE_ANSWER_LEAK',
            'Odd Piece prompt must not contain vehicle identities or labels',
          ),
        );
      }
      findings.push(
        ...this.screenDeduplication(draft, authoring, screenOptions),
      );
      findings.push(...this.screenFamilyCompliance(draft, authoring));
      findings.push(...this.deferredNotes());
      return {
        passed: !findings.some((finding) => finding.severity === 'blocking'),
        findings,
      };
    }
    findings.push(...this.songSoundNamed(authoring));
    if (payload.mode !== 'multiple_choice') {
      findings.push(
        blocking(
          'ANSWER_MODE_UNSUPPORTED',
          `mode "${payload.mode}" is not supported`,
        ),
      );
    }
    const options = payload.options ?? [];
    if (options.length < 2) {
      findings.push(
        blocking('ANSWER_OPTIONS_REQUIRED', 'at least two options required'),
      );
    }
    // Roadmap §6.1: an RYO prompt is multiple choice with **2-4 options**, or a
    // numeric estimate, and never open free text. The lower bound is enforced
    // above and again by `ContentItemCompatibilityPolicy`; the upper bound was
    // carried only by `maxItems` in the generation schema, which OpenAI strict
    // structured outputs rejects. Enforcing it here keeps the gameplay rule
    // independent of which provider generated the candidate — and of whether a
    // schema can express it at all.
    if (options.length > MAX_ANSWER_OPTIONS) {
      findings.push(
        blocking(
          'ANSWER_OPTIONS_TOO_MANY',
          `at most ${MAX_ANSWER_OPTIONS} options are allowed; ${options.length} were authored`,
        ),
      );
    }

    const ids = options.map((option) => (option.id ?? '').trim());
    if (ids.some((id) => !id)) {
      findings.push(
        blocking('ANSWER_OPTION_ID_REQUIRED', 'every option needs an id'),
      );
    }
    if (new Set(ids).size !== ids.length) {
      findings.push(
        blocking('DUPLICATE_ANSWER_OPTION_ID', 'option ids must be unique'),
      );
    }

    const labels = options.map((option) => (option.label?.ar ?? '').trim());
    if (labels.some((label) => !label)) {
      findings.push(
        blocking('ANSWER_OPTION_LABEL_REQUIRED', 'every option needs text'),
      );
    }
    const normalizedLabels = labels.map((label) => normalizeAnswer(label));
    if (
      new Set(normalizedLabels.filter(Boolean)).size !==
      normalizedLabels.filter(Boolean).length
    ) {
      // The same canonical normalizer the runtime grades with: two options that
      // normalize alike are one answer offered twice.
      findings.push(
        blocking(
          'DUPLICATE_ANSWER_OPTION_LABEL',
          'two options read the same once normalized',
        ),
      );
    }
    if (!ids.includes((payload.correctOptionId ?? '').trim())) {
      findings.push(
        blocking(
          'CORRECT_OPTION_NOT_IN_OPTIONS',
          'correctOptionId is not one of the options',
        ),
      );
    }
    // One option inside another («الذكر» in «الذكر صاحب اللبدة»): a player
    // who reasons drops both and is left with the answer. A warning
    // everywhere — «ناروتو» and «ناروتو شيبودن» are two real answers — and
    // blocking for an item drawn from a catalog bank, whose options the
    // engine wrote and must stand apart (animals/wild round 2).
    const written = labels.filter(Boolean);
    const nested = nestedOptionPair(written);
    if (nested) {
      const [inner, outer] = nested.map((index) => written[index]);
      const message = `«${inner}» is contained in «${outer}»; a player can rule both out together without knowing the answer`;
      findings.push(
        typeof (authoring as { familyBankEntry?: unknown } | null)
          ?.familyBankEntry === 'string'
          ? blocking('ANSWER_OPTIONS_NESTED', message)
          : warning('ANSWER_OPTIONS_NESTED', message),
      );
    }

    // --- answer leakage --------------------------------------------------
    const correct = options.find(
      (option) =>
        (option.id ?? '').trim() === (payload.correctOptionId ?? '').trim(),
    );
    const correctLabel = correct?.label?.ar ?? '';
    const normalizedPrompt = normalizeAnswer(prompt);
    if (correctLabel && this.detectAnswerLeakage(prompt, correctLabel)) {
      findings.push(
        // A Puzzles item is solved from what the prompt states, so the right
        // option is routinely built from the prompt's own words — «5 مكائن
        // تصنع 5 ألعاب في 5 دقائق» is answered «5 دقائق», and a ووردل prompt
        // lists every option. There the overlap is the trap, not a giveaway,
        // and only a reader can tell the two apart.
        screenOptions?.worldKey === PUZZLES_WORLD_KEY
          ? warning(
              'ANSWER_WORDING_IN_PROMPT',
              'the correct option also appears in the prompt text; check the prompt does not give it away',
            )
          : blocking(
              'ANSWER_LEAKAGE',
              'the correct answer appears in the prompt text',
            ),
      );
    }

    // --- anagram letter multiset verification ----------------------------
    const anagramFinding = this.checkAnagramLetterConsistency(
      prompt,
      correctLabel,
    );
    if (anagramFinding) {
      findings.push(anagramFinding);
    }

    // --- text normalization ----------------------------------------------
    if (prompt !== prompt.replace(/\s{2,}/g, ' ')) {
      findings.push(
        warning('PROMPT_WHITESPACE', 'collapse repeated whitespace'),
      );
    }
    if (!/[؀-ۿ]/.test(prompt)) {
      findings.push(
        warning('PROMPT_NOT_ARABIC', 'prompt contains no Arabic script'),
      );
    }

    // --- dangling reference ------------------------------------------------
    // Caught deterministically because the rule is checkable: a demonstrative
    // with no media and no option-reference has no referent. "وش اسم هذه
    // القدرة" asks about something the player was never shown. Kept to a
    // warning — a reviewer confirms whether media was intended or the wording
    // should change — because the judgement of *which* is subjective.
    const mediaAttached = Boolean(
      (draft.media as { assets?: unknown[] } | undefined)?.assets?.length,
    );
    // A picture is found and written into the draft by `planMedia`, which runs
    // after screening and after the quality judge. So at this moment an image
    // family's draft NEVER carries media, and «وش اسم هذا الملعب؟» — a question
    // whose whole point is the picture — was warned about on every batch. What
    // settles it is the contract, not the draft: a required gameplay picture
    // means the demonstrative has a referent on its way.
    const pictureComing = expectsGameplayPicture({
      mechanicKey: screenOptions?.mechanicKey,
      scopeKey: screenOptions?.scopeKey,
      familyModality: familyModalityOf(authoring),
    });
    if (!mediaAttached && !pictureComing) {
      const refersToOptions = OPTION_REFERENCES.some((phrase) =>
        prompt.includes(phrase),
      );
      const dangling = DEMONSTRATIVES.find((word) => prompt.includes(word));
      if (dangling && !refersToOptions) {
        findings.push(
          warning(
            'DANGLING_DEMONSTRATIVE',
            `prompt says "${dangling}" but carries no media — the reference has nothing to point at`,
          ),
        );
      }
    }

    // --- duplication ------------------------------------------------------
    if (normalizedPrompt) {
      findings.push(
        ...this.screenDeduplication(draft, authoring, screenOptions),
      );

      const known = this.knownSubjects();
      if (correctLabel && known.has(correctLabel)) {
        findings.push(
          warning(
            'NOVELTY_INDEX_MATCH',
            'this answer subject appears in the concept history',
          ),
        );
      }
    }

    if (screenOptions?.mechanicKey === MARHALA_SLUG) {
      findings.push(
        ...this.screenMarhalaChoices(options, payload.correctOptionId),
        ...this.screenMarhalaBand(draft, authoring),
        ...this.screenPromptHygiene(prompt),
      );
    }

    // --- what cannot be checked here --------------------------------------
    findings.push(
      ...this.ryoRationale(options, payload.correctOptionId, authoring),
    );
    // The same check the closest path runs, against the same corpus.
    //
    // It lived only inside `screenClosest`, so it never saw a multiple-choice
    // candidate. The Phase 2m RYO pilot produced three verbatim copies of the
    // Scope's worked examples and every one screened clean. `concept` is
    // included on the candidate side for the reason Phase 2i established: an
    // Arabic prompt can share no words with an English worked example while
    // the concept restates it almost exactly.
    findings.push(
      ...this.exemplarImitation(prompt, [authoring?.concept], screenOptions),
    );
    findings.push(...this.screenFamilyCompliance(draft, authoring));
    findings.push(...this.deferredNotes());

    return {
      passed: !findings.some((finding) => finding.severity === 'blocking'),
      findings,
    };
  }

  /**
   * A picture family that lists its answers (catalog-answers.ts) takes only
   * those: the generator looked the model's answer up and stamped what it
   * found. An answer the catalog does not list, or one that names two of its
   * entries, is not written over with the catalog's names, so it stops here.
   */
  /**
   * An open item of a family the Scope lists pictured subjects for
   * (bomb-pictures.ts, `reviewOpenBombPicture`): its answer must be a listed
   * subject, and its picture must not be searched as another one.
   */
  private screenBombPictureOpen(
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const stamp = (
      authoring as { bombPictureOpen?: BombPictureOpenStamp } | null
    )?.bombPictureOpen;
    if (!stamp || stamp.status === 'matched') return [];
    return stamp.status === 'conflict'
      ? [
          blocking(
            BOMB_PICTURE_SUBJECT_CONFLICT,
            `the answer is «${stamp.subject}» but the picture was searched as «${stamp.named}»`,
          ),
        ]
      : [
          blocking(
            BOMB_PICTURE_ANSWER_NOT_LISTED,
            "the answer is not one of the subjects this Scope's picture list names for the family",
          ),
        ];
  }

  private screenCatalogAnswer(
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const stamp = (authoring as { catalogAnswer?: CatalogAnswerStamp } | null)
      ?.catalogAnswer;
    if (!stamp || stamp.status === 'matched') return [];
    return stamp.status === 'ambiguous'
      ? [
          blocking(
            CATALOG_ANSWER_AMBIGUOUS,
            `the accepted answers name more than one of the catalog's answers (${(stamp.candidates ?? []).join('، ')})`,
          ),
        ]
      : [
          blocking(
            CATALOG_ANSWER_NOT_LISTED,
            "the answer is not one of the catalog's answers for this family",
          ),
        ];
  }

  private screenFamilyCompliance(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    // An item drawn from a catalog bank whose draft was about another
    // subject (family-bank.ts): its question and claims are the entry's,
    // but what else the model wrote is not, so it is refused, not patched.
    const bankSubject = (
      authoring as { familyBankSubject?: FamilyBankSubjectStamp } | null
    )?.familyBankSubject;
    if (bankSubject?.status === 'off-subject') {
      findings.push(
        blocking(
          FAMILY_BANK_OFF_SUBJECT,
          `the draft is not about the bank entry's subject${
            bankSubject.modelConcept
              ? ` (the model wrote: «${bankSubject.modelConcept}»)`
              : ''
          }`,
        ),
      );
    }
    const assignedSlot = (
      authoring as { assignedSlot?: { familyKey?: string } } | undefined
    )?.assignedSlot;

    if (!assignedSlot?.familyKey) {
      return findings;
    }

    const priorCompliance = (
      authoring as
        | {
            familyCompliance?: {
              reassignedFamilyKey?: string;
              effectiveFamilyKey?: string;
              isCompliant?: boolean;
              verificationMethod?: string;
              resolvedByReviewerId?: string;
            };
          }
        | undefined
    )?.familyCompliance;
    const reassignedTarget = (
      priorCompliance?.reassignedFamilyKey ??
      priorCompliance?.effectiveFamilyKey ??
      ''
    ).trim();

    if (
      priorCompliance?.isCompliant === true &&
      priorCompliance?.verificationMethod === 'manual_review' &&
      priorCompliance?.resolvedByReviewerId &&
      reassignedTarget
    ) {
      return findings;
    }

    const compliance = evaluateFamilyCompliance({
      assignedFamilyKey: reassignedTarget || assignedSlot.familyKey,
      draft,
      authoring,
    });

    if (
      compliance.detectedFamilyKey &&
      compliance.detectedFamilyKey !== compliance.assignedFamilyKey
    ) {
      findings.push(
        warning(
          'FAMILY_COMPLIANCE_MISMATCH',
          compliance.mismatchReason ??
            `candidate matches structural pattern for "${compliance.detectedFamilyKey}" but assigned slot was "${compliance.assignedFamilyKey}"`,
        ),
      );
    } else if (
      !compliance.isCompliant &&
      compliance.verificationMethod === 'manual_review'
    ) {
      findings.push(
        warning(
          'FAMILY_COMPLIANCE_UNVERIFIED',
          compliance.mismatchReason ??
            `candidate family compliance with "${compliance.assignedFamilyKey}" could not be verified automatically`,
        ),
      );
    } else if (!compliance.isCompliant && compliance.mismatchReason) {
      findings.push(
        warning('FAMILY_COMPLIANCE_MISMATCH', compliance.mismatchReason),
      );
    }

    return findings;
  }

  /**
   * Closest-specific structure, mirroring `validateClosestSlider` in the
   * compatibility policy so a candidate fails here — free — rather than at
   * draft creation after a human has already read it.
   *
   * Everything checkable is checked. Whether the span is *honest* — chosen from
   * the question's domain rather than drawn around the answer — is a judgement
   * no rule can make, and stays with the reviewer and the rubric.
   */
  /**
   * الكومبو: a typed answer on a stage.
   *
   * Grading is `normalizeAnswer` on both sides, so this screens what that
   * normalizer cannot save the item from: an answer the prompt already gives
   * away, two accepted answers the grader cannot tell apart, a stage off the
   * ladder, and digits — which the normalizer deliberately leaves alone, so
   * ٧ and 7 lose the turn for a player who answered correctly.
   */
  private screenCombo(
    draft: Record<string, unknown>,
    prompt: string,
    rawAnswers: unknown,
    answerLibrary?: readonly AnswerLibraryEntry[],
  ): ScreenFinding[] {
    const findings = this.screenMatchAnswers(prompt, rawAnswers);
    findings.push(...this.screenAnswerKey(draft, rawAnswers, answerLibrary));

    const stage = (
      draft.mechanicPayload as { comboStage?: unknown } | undefined
    )?.comboStage;
    if (
      typeof stage !== 'number' ||
      !Number.isInteger(stage) ||
      stage < 1 ||
      stage > 4
    ) {
      findings.push(
        blocking(
          'COMBO_STAGE_REQUIRED',
          'mechanicPayload.comboStage must be an integer from 1 to 4',
        ),
      );
    }

    findings.push(...this.screenPromptHygiene(prompt));
    return findings;
  }

  /**
   * Answer autocomplete's link to the Scope's answer library.
   *
   * Only when the Scope has a library. A candidate is held when the key the
   * generator named is not in it, when its answers match more than one name
   * (the runtime could not tell which one is meant), or when its kind is not
   * the library's kind for that name. A candidate with no key whose answers
   * match no name is fine: its answer is not a library name, and it plays as
   * free text.
   */
  private screenAnswerKey(
    draft: Record<string, unknown>,
    rawAnswers: unknown,
    answerLibrary?: readonly AnswerLibraryEntry[],
  ): ScreenFinding[] {
    if (!answerLibrary?.length) return [];
    const payload = draft.mechanicPayload as
      { answerKey?: unknown; answerKind?: unknown } | undefined;
    const acceptedAnswers = Array.isArray(rawAnswers)
      ? rawAnswers.filter(
          (answer): answer is string => typeof answer === 'string',
        )
      : [];
    const resolution = resolveAnswerLibraryEntry(
      { answerKey: payload?.answerKey, acceptedAnswers },
      answerLibrary,
    );
    if (resolution.status === 'unknown-key') {
      return [
        blocking(
          ANSWER_KEY_NOT_IN_LIBRARY,
          `مفتاح الإجابة «${String(payload?.answerKey)}» غير موجود في الإجابات البديلة لهذا النطاق — أضف الاسم للمكتبة أو صحّح المفتاح.`,
        ),
      ];
    }
    if (resolution.status === 'ambiguous') {
      return [
        blocking(
          ANSWER_KEY_AMBIGUOUS,
          `الإجابات المقبولة تطابق أكثر من اسم في الإجابات البديلة (${resolution.keys.join('، ')}) — حدّد المفتاح الصحيح أو نظّف الإجابات.`,
        ),
      ];
    }
    if (resolution.status !== 'resolved') return [];
    const findings: ScreenFinding[] = [];
    const kind = payload?.answerKind;
    if (
      typeof kind === 'string' &&
      kind &&
      resolution.entry.kind &&
      kind !== resolution.entry.kind
    ) {
      findings.push(
        blocking(
          ANSWER_KIND_MISMATCH,
          `نوع الإجابة «${kind}» لا يطابق نوع «${resolution.entry.canonicalKey}» في الإجابات البديلة («${resolution.entry.kind}») — صحّح النوع أو المفتاح.`,
        ),
      );
    }
    if (
      resolution.by === 'key' &&
      acceptedAnswers.length &&
      !acceptedAnswers.some((answer) =>
        resolution.entry.forms.some(
          (form) => normalizeAnswer(form) === normalizeAnswer(answer),
        ),
      )
    ) {
      findings.push(
        warning(
          ANSWER_KEY_FORMS_MISMATCH,
          `ولا إجابة مقبولة تطابق صيغ «${resolution.entry.canonicalKey}» في الإجابات البديلة — تأكد أن المفتاح يدل على نفس الاسم.`,
        ),
      );
    }
    return findings;
  }

  /**
   * المرحلة's four options (D-123, D-124).
   *
   * Exactly four, read apart once normalized — the runtime's own rule, under
   * the runtime's own code. Then the giveaways a player reads without knowing
   * anything: the one option in another script, the one number among names,
   * the one far longer or shorter than the rest.
   */
  private screenMarhalaChoices(
    options: { id?: string; label?: { ar?: string } }[],
    correctOptionId: string | undefined,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    const labels = options.map((option) => (option.label?.ar ?? '').trim());
    const keys = labels.map((label) => normalizeAnswer(label)).filter(Boolean);
    if (
      options.length !== MARHALA_OPTION_COUNT ||
      keys.length !== MARHALA_OPTION_COUNT ||
      new Set(keys).size !== MARHALA_OPTION_COUNT
    ) {
      findings.push(
        blocking(
          'MARHALA_ITEM_CHOICES_INVALID',
          `المرحلة needs exactly ${MARHALA_OPTION_COUNT} options with distinct labels (${options.length} authored, ${new Set(keys).size} distinct)`,
        ),
      );
      return findings;
    }
    const correctIndex = options.findIndex(
      (option) =>
        (option.id ?? '').trim() === (correctOptionId ?? '').trim(),
    );
    if (correctIndex < 0) return findings;
    const correct = labels[correctIndex];
    const others = labels.filter((_, index) => index !== correctIndex);
    const scriptOf = (label: string) =>
      /[\u0600-\u06FF]/.test(label)
        ? 'arabic'
        : /[A-Za-z\u00C0-\u024F]/.test(label)
          ? 'latin'
          : 'other';
    const correctScript = scriptOf(correct);
    const otherScripts = others.map(scriptOf);
    if (otherScripts.every((script) => script !== correctScript)) {
      findings.push(
        blocking(
          'MARHALA_CORRECT_OPTION_SCRIPT_STANDS_OUT',
          'the correct option is the only one in its script; write all four in one language (D-124)',
        ),
      );
    } else if (otherScripts.some((script) => script !== correctScript)) {
      findings.push(
        warning(
          'MARHALA_OPTIONS_MIXED_SCRIPT',
          'the options are not all in one script; distractors follow the correct option\'s language (D-124)',
        ),
      );
    }
    const numeric = (label: string) => /[0-9\u0660-\u0669]/.test(label);
    if (others.every((label) => numeric(label) !== numeric(correct))) {
      findings.push(
        blocking(
          'MARHALA_CORRECT_OPTION_NUMBER_STANDS_OUT',
          numeric(correct)
            ? 'the correct option is the only one with a number in it'
            : 'every option but the correct one has a number in it',
        ),
      );
    }
    const lengths = others.map((label) => label.length);
    const longest = Math.max(...lengths);
    const shortest = Math.min(...lengths);
    if (
      (correct.length > longest &&
        correct.length - longest >= 6 &&
        correct.length >= longest * 1.5) ||
      (correct.length < shortest &&
        shortest - correct.length >= 6 &&
        shortest >= correct.length * 1.5)
    ) {
      findings.push(
        warning(
          'MARHALA_CORRECT_OPTION_LENGTH_STANDS_OUT',
          'the correct option is far longer or shorter than every other option',
        ),
      );
    }
    return findings;
  }

  /** المرحلة's band and its media intents, whatever the answer looks like. */
  private screenMarhalaBand(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    const band = (
      draft.mechanicPayload as { marhalaDifficulty?: unknown } | undefined
    )?.marhalaDifficulty;
    if (!isMarhalaDifficulty(band)) {
      findings.push(
        blocking(
          'MARHALA_DIFFICULTY_REQUIRED',
          'mechanicPayload.marhalaDifficulty must be easy, medium or hard',
        ),
      );
    }
    const assignedEvidence = (
      authoring?.assignedSlot as { evidenceType?: unknown } | undefined
    )?.evidenceType;
    if (
      assignedEvidence === 'audio' &&
      !audioIntentOf(authoring, 'item-audio')
    ) {
      findings.push(
        blocking(
          'MARHALA_AUDIO_INTENT_REQUIRED',
          'an audio family needs an exact original clip identity and source context',
        ),
      );
    }
    if (
      assignedEvidence === 'audio' &&
      mediaIntentOf(authoring, 'item-image')
    ) {
      findings.push(
        blocking(
          'MARHALA_AUDIO_IMAGE_CONFLICT',
          'an audio family cannot ask for a picture as its evidence',
        ),
      );
    }
    if (
      assignedEvidence &&
      assignedEvidence !== 'audio' &&
      audioIntentOf(authoring, 'item-audio')
    ) {
      findings.push(
        blocking(
          'MARHALA_UNASSIGNED_AUDIO_INTENT',
          'an audio clip was requested for a non-audio family',
        ),
      );
    }
    return findings;
  }

  /**
   * القنبلة: a typed answer about one picture, read at a glance.
   *
   * The answer contract is الكومبو's, so it is screened by the same rules.
   * What is Bomb's own is the glance: the Skill bounds the prompt, and a prompt
   * over that bound is a blocker rather than a note, because the clock does not
   * stop while a player reads.
   *
   * The picture itself is not screened here. That it exists is the canonical
   * media contract's job (the required `item-image` slot), and whether it is
   * the right picture is a person's. This only notices when a candidate cannot
   * be searched for, so the reviewer knows the image must be supplied by hand.
   */
  /**
   * A Bomb text card's content (D-140), drawn as its picture: it has its own
   * limit (the card's 160 characters, one missing word), and it may not
   * show the answer, which the prompt's leak check cannot see.
   */
  private bombTextCardFindings(
    cardText: string,
    rawAnswers: unknown,
  ): ScreenFinding[] {
    if (!cardText.trim()) {
      return [
        blocking(
          'BOMB_TEXT_CARD_TEXT_REQUIRED',
          'a text card needs the content its picture shows',
        ),
      ];
    }
    try {
      readTextCard(cardText);
    } catch (error) {
      if (!(error instanceof TextCardError)) throw error;
      return [blocking(error.code, error.message)];
    }
    // Word by word, so a leading «ال» on any word folds the same way.
    const words = (value: string) =>
      value
        .split(/[\s،,.؟?!:؛;«»"'()\-]+/)
        .map((word) => normalizeAnswer(word))
        .filter(Boolean)
        .join(' ');
    const card = ` ${words(cardText.replace(/_{3,}/g, ' '))} `;
    const leaked = (Array.isArray(rawAnswers) ? rawAnswers : [])
      .map((answer) => words(String(answer ?? '')))
      .find((answer) => answer && card.includes(` ${answer} `));
    return leaked
      ? [
          blocking(
            'BOMB_TEXT_CARD_ANSWER_LEAK',
            `the card shows the answer «${leaked}»`,
          ),
        ]
      : [];
  }

  private screenBomb(
    prompt: string,
    rawAnswers: unknown,
    authoring?: Record<string, unknown> | null,
    cardText = '',
  ): ScreenFinding[] {
    const findings = this.screenMatchAnswers(
      prompt,
      rawAnswers,
      bombMaxAnswers(Boolean(cardText.trim())),
    );

    // Bomb is answered out loud and the phone listens in Arabic: a name it
    // hears is written in Arabic letters. Answers in Latin letters only are
    // left to sound matching, which cannot tell short names apart.
    const answers = Array.isArray(rawAnswers)
      ? rawAnswers.filter(
          (answer): answer is string => typeof answer === 'string',
        )
      : [];
    if (
      answers.some((answer) => /[A-Za-z]/.test(answer)) &&
      !answers.some((answer) => /[\u0600-\u06ff]/u.test(answer))
    ) {
      findings.push(
        warning(
          'BOMB_ANSWER_HAS_NO_ARABIC_SPELLING',
          'every accepted answer is in Latin letters; add the usual Arabic spelling, because a spoken answer reaches the server in Arabic letters',
        ),
      );
    }

    if ([...prompt].length >= BOMB_MAX_PROMPT_LENGTH) {
      findings.push(
        blocking(
          'BOMB_PROMPT_TOO_LONG',
          `a Bomb prompt must be under ${BOMB_MAX_PROMPT_LENGTH} characters; this one is ${[...prompt].length}`,
        ),
      );
    }
    const intent = mediaIntentOf(authoring, BOMB_IMAGE_SLOT);
    // A text card (D-140) names no picture: the engine draws its text.
    const textCard = isBombTextCard({
      mechanicKey: BOMB_SLUG,
      familyModality: familyModalityOf(authoring),
    });
    const sound = familyModalityOf(authoring) === 'audio';
    if (sound && !audioIntentOf(authoring, FAMILY_AUDIO_SLOT_KEY)?.storedClip) {
      findings.push(
        blocking(
          'BOMB_CLIP_SOURCE_REQUIRED',
          'a Bomb sound question is cut from an approved «من أول نغمة» clip of its Music Scope, and this one names none',
        ),
      );
    }
    if (!intent && !textCard && !sound) {
      findings.push(
        warning(
          'BOMB_IMAGE_SUBJECT_MISSING',
          'the candidate does not name the subject of its picture, so no image can be found for it automatically',
        ),
      );
    }
    if (textCard)
      findings.push(...this.bombTextCardFindings(cardText, rawAnswers));

    // What the item set out to ask, checked before how it was worded: the
    // angle and the picture's kind are both declared, so a person asked for a
    // club is caught whatever words were used for it.
    const declaredAngle = (authoring as { angle?: unknown } | null)?.angle;
    const forbiddenAngle =
      intent?.kind === 'person' && typeof declaredAngle === 'string'
        ? BOMB_ANGLES_NOT_FOR_A_PERSON.find((angle) => angle === declaredAngle)
        : undefined;
    if (forbiddenAngle) {
      findings.push(
        blocking(
          'BOMB_ANGLE_NOT_FOR_A_PICTURED_PERSON',
          `the picture is a person and the angle is "${forbiddenAngle}", so the answer is a club or a national team that the kit and badge in any photograph of them either spell out or contradict; ask for their name, a part of their name, or the country they come from`,
        ),
      );
    }

    const picturedPerson = BOMB_PICTURED_PERSON.find(
      (word) =>
        prompt.includes(`هذا ${word}`) ||
        prompt.includes(`هذي ${word}`) ||
        prompt.includes(`هذه ${word}`) ||
        prompt.includes(`هالـ${word}`),
    );
    const wornAnswer = picturedPerson
      ? BOMB_WORN_AFFILIATION.find((word) => prompt.includes(word))
      : undefined;
    if (picturedPerson && wornAnswer) {
      findings.push(
        blocking(
          'BOMB_ANSWER_WORN_IN_THE_PICTURE',
          `the picture shows ${picturedPerson} and the answer is their ${wornAnswer}, which the shirt or badge in any photograph of them spells out; ask what the picture names about them instead (their name, their nationality)`,
        ),
      );
    }

    // A changeable answer has to be pinned to a moment, in the prompt itself:
    // "who does he play for" is right today and wrong after a transfer.
    //
    // The owner's bare-prompt rule (2026-11-28) forbids a clue that would
    // answer the question with the picture removed — an epithet, a nickname, a
    // hint of the era. A season or a year is not that clue: it does not say
    // who is pictured, it says which fact about them is being asked, and the
    // owner asked for it outright («كم كم انتهت نتيجة الكلاسيكو عام 2018-2019»).
    // Reading a date as a clue and blocking it was this screen's own
    // invention, credited to a decision never made; it refused most of two
    // batches before the owner caught it on 2026-11-30.
    const folded = foldForNowWords(prompt);
    const unpinned = findNowWord(folded);
    if (unpinned) {
      findings.push(
        blocking(
          'BOMB_ANSWER_NOT_PINNED_IN_TIME',
          `the prompt asks about "${unpinned}", so its answer will change; name the season, year or event instead`,
        ),
      );
    }
    const anchor = (authoring as { timeAnchor?: unknown } | null | undefined)
      ?.timeAnchor;
    if (
      typeof anchor === 'string' &&
      anchor.trim() &&
      !(anchor.match(/[0-9٠-٩]{4}/g) ?? [anchor.trim()]).every((part) =>
        prompt.includes(part),
      )
    ) {
      findings.push(
        warning(
          'BOMB_TIME_ANCHOR_NOT_IN_PROMPT',
          `the item says its answer is true for "${anchor.trim()}", but the prompt does not say so; a player cannot know which moment is meant`,
        ),
      );
    }

    findings.push(...this.screenPromptHygiene(prompt));
    return findings;
  }

  /**
   * A template that fixed its question, held to it.
   *
   * Where the catalogue writes the sentence, the generator's only work is the
   * subject, and a prompt that came back different is a question nobody asked
   * for: its answer may not even be about the picture that was found. Compared
   * after folding the spacing and the Arabic forms grading already folds, so a
   * stray space or a different أ is not an incident.
   */
  private screenFixedPrompt(
    prompt: string,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const fixed = (
      (authoring as { assignedSlot?: { variantPrompt?: unknown } } | null)
        ?.assignedSlot as { variantPrompt?: unknown } | undefined
    )?.variantPrompt;
    if (typeof fixed !== 'string' || !fixed.trim()) return [];
    if (normalizeAnswer(prompt) === normalizeAnswer(fixed)) return [];
    return [
      blocking(
        'FIXED_PROMPT_NOT_USED',
        `this slot's template fixes its question as «${fixed.trim()}», and the item asks «${prompt.trim()}» instead; the wording is not the author's to choose here, only the subject of the picture is`,
      ),
    ];
  }

  /**
   * توب ٥: ten entries, five of them ranked, and no options at all.
   *
   * Without this the card fell through to the multiple-choice branch and was
   * blocked three times over for having no options — every card, always. The
   * full contract is the compatibility policy's (`validateTop5Payload`), which
   * gates publication; what is checked here is the shape a reviewer would
   * otherwise have to open the card to see.
   */
  /**
   * لا تحرقها: exactly eight cards, five correct, stable ids (the runtime
   * policy), then the card checks a record already passed — no two names for
   * one ingredient, no distractor that is a kind of a correct card, no card
   * the dish name hands out, no water, salt, pork or alcohol.
   */
  /**
   * خمّن المخفي: the payload contract, a source per value, the job's Scope,
   * and the animal beside every other one a guess could name — the World's
   * published animals, the Scope's stored ones and this batch's. A shared
   * name, a twin in every column, a repeated id or a number printed alike
   * blocks (D-136, D-138).
   */
  private screenQassaAthar(
    draft: Record<string, unknown>,
    authoring: Record<string, unknown> | null | undefined,
    options: ScreenOptions,
  ): ScreenFinding[] {
    const session = this.getActiveSession(options);
    const neighbours: QassaAtharNeighbour[] = [
      ...(session.qassaAtharWorld ?? []).map((animal) => ({
        animal,
        origin: 'published' as const,
      })),
      ...session.historicalRecords.flatMap((record) => {
        // The inventory holds the candidate's own stored row: on 2027-01-02
        // ten animals were refused on production for meeting themselves.
        if (options.candidateId && record.id === options.candidateId) return [];
        // Dropped before anybody saw it, so it holds no place.
        if (record.engineDropped) return [];
        const animal = qassaAtharAnimalOfDraft(
          record.draft,
          record.scopeKey ?? '',
        );
        return animal
          ? [
              {
                animal,
                origin: 'library' as const,
                undecided:
                  !options.beingWritten &&
                  record.sourceType === 'SETTLED_CANDIDATE',
              },
            ]
          : [];
      }),
      ...(session.qassaAtharBatch ?? []).map((animal) => ({
        animal,
        origin: 'batch' as const,
      })),
    ];
    const findings = qassaAtharScreenProblems({
      draft,
      proposedScopeKey: (
        authoring as { qassaAthar?: { scopeKey?: unknown } } | null | undefined
      )?.qassaAthar?.scopeKey as string | undefined,
      jobScopeKey: options.scopeKey ?? session.scopeKey,
      neighbours,
    }).map((problem) =>
      problem.undecided
        ? warning('REPEAT_OF_UNAPPROVED_CANDIDATE', problem.message)
        : blocking(problem.code, problem.message),
    );
    if (!session.qassaAtharWorld) {
      findings.push(
        warning(
          'QASSA_ATHAR_WORLD_NOT_CHECKED',
          "the World's published animals could not be read for this screen; publishing checks them again",
        ),
      );
    }
    if (!findings.some((finding) => finding.severity === 'blocking')) {
      const animal = qassaAtharAnimalOfDraft(
        draft,
        options.scopeKey ?? session.scopeKey ?? '',
      );
      if (animal) session.qassaAtharBatch = [...(session.qassaAtharBatch ?? []), animal];
    }
    return findings;
  }

  private screenLaTahriqha(draft: Record<string, unknown>): ScreenFinding[] {
    const payload = draft.mechanicPayload as Partial<LaTahriqhaPayload> | undefined;
    const findings = validateLaTahriqhaPayload(payload).map((entry) =>
      blocking(entry.code, entry.message),
    );
    const cards = Array.isArray(payload?.ingredients) ? payload.ingredients : [];
    findings.push(
      ...dishCardProblems(
        String(payload?.dishName?.ar ?? ''),
        cards.map((card) => ({
          label: String(card?.label?.ar ?? ''),
          correct: card?.correct === true,
        })),
      ).map((entry) => blocking(entry.code, entry.message)),
    );
    return findings;
  }

  /**
   * القطها: checked when it was written, against the list and by a player who
   * did not know the film (`laqatha-film.service.ts`). A film with no such
   * record was checked by nobody.
   */
  private screenLaqatha(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const stamp = authoring?.laqathaFilm as
      { problems?: LaqathaProblem[]; notes?: LaqathaProblem[] } | undefined;
    if (!Array.isArray(stamp?.problems)) {
      return [
        blocking(
          'LAQATHA_FILM_UNCHECKED',
          'the film was not drawn from the Scope list and checked by the engine',
        ),
      ];
    }
    return [
      ...[
        ...stamp.problems,
        ...laqathaPayloadProblems(draft.mechanicPayload),
      ].map(({ code, detail }) => blocking(code, detail)),
      ...(stamp.notes ?? []).map(({ code, detail }) => warning(code, detail)),
    ];
  }

  private screenTravelCall(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const stamp = authoring?.travelCallPlace as
      { problems?: TravelCallProblem[] } | undefined;
    if (!Array.isArray(stamp?.problems)) {
      return [
        blocking(
          'TRAVEL_CALL_PLACE_UNCHECKED',
          'the place was not drawn from the Scope list and checked by the engine',
        ),
      ];
    }
    const problems = [
      ...stamp.problems,
      ...travelCallContractProblems(
        draft.mechanicPayload as Partial<TravelCallPayload> | undefined,
      ),
    ];
    return problems
      .filter(
        (entry, index) =>
          problems.findIndex((other) => other.code === entry.code) === index,
      )
      .map((entry) => blocking(entry.code, entry.detail));
  }

  private screenTop5(
    draft: Record<string, unknown>,
    prompt: string,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    const payload = draft.mechanicPayload as
      | {
          variant?: unknown;
          entries?: Array<{ rank?: unknown; label?: unknown }>;
          sourceUrl?: unknown;
          asOfDate?: unknown;
        }
      | undefined;

    if (!payload || payload.variant !== 'keep-or-give') {
      findings.push(
        blocking(
          'TOP5_PAYLOAD_REQUIRED',
          'a Top 5 item carries its ten entries in mechanicPayload, declaring the keep-or-give variant',
        ),
      );
      return [...findings, ...this.screenPromptHygiene(prompt)];
    }

    const entries = Array.isArray(payload.entries) ? payload.entries : [];
    if (entries.length !== 10) {
      findings.push(
        blocking(
          'TOP5_ENTRY_COUNT_INVALID',
          `a Top 5 item holds exactly ten entries; this one holds ${entries.length}`,
        ),
      );
    }
    const ranks = entries
      .map((entry) => entry.rank)
      .filter((rank): rank is number => typeof rank === 'number')
      .sort((a, b) => a - b);
    if (ranks.join(',') !== '1,2,3,4,5') {
      findings.push(
        blocking(
          'TOP5_RANKS_INVALID',
          `five entries must hold the ranks 1 to 5, once each; these hold [${ranks.join(', ')}]`,
        ),
      );
    }
    // A ranking with no source and no date is an opinion. The mechanic's
    // contract asks for both, and a card composed from a table has both.
    if (typeof payload.sourceUrl !== 'string' || !payload.sourceUrl.trim()) {
      findings.push(
        blocking('TOP5_SOURCE_URL_REQUIRED', 'a ranking must cite its source'),
      );
    }
    if (typeof payload.asOfDate !== 'string' || !payload.asOfDate.trim()) {
      findings.push(
        blocking(
          'TOP5_AS_OF_DATE_REQUIRED',
          'a ranking must say when it was read, or it cannot be known to be stale',
        ),
      );
    }

    return [...findings, ...this.screenPromptHygiene(prompt)];
  }

  /** What every text-matched answer list is held to, whatever the mechanic. */
  private screenMatchAnswers(
    prompt: string,
    rawAnswers: unknown,
    maxAnswers = COMBO_MAX_ACCEPTED_ANSWERS,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = [];

    const answers = (Array.isArray(rawAnswers) ? rawAnswers : [])
      .map((answer) => (typeof answer === 'string' ? answer.trim() : ''))
      .filter(Boolean);
    if (!answers.length) {
      findings.push(
        blocking(
          'ACCEPTED_ANSWERS_REQUIRED',
          'a match item needs at least one accepted answer',
        ),
      );
    }
    if (answers.length > maxAnswers) {
      findings.push(
        blocking(
          'ACCEPTED_ANSWERS_TOO_MANY',
          `at most ${maxAnswers} accepted answers`,
        ),
      );
    }

    const seen = new Set<string>();
    for (const answer of answers) {
      const key = normalizeAnswer(answer);
      if (!key) {
        findings.push(
          blocking(
            'ACCEPTED_ANSWER_EMPTY_AFTER_NORMALIZATION',
            `"${answer}" normalizes to nothing and can never be matched`,
          ),
        );
        continue;
      }
      if (seen.has(key)) {
        findings.push(
          warning(
            'ACCEPTED_ANSWER_DUPLICATE',
            `"${answer}" is the same answer as one already accepted once normalized`,
          ),
        );
      }
      seen.add(key);
      if (this.detectAnswerLeakage(prompt, answer)) {
        findings.push(
          blocking(
            'ANSWER_LEAKAGE',
            'an accepted answer appears in the prompt text',
          ),
        );
      }
    }

    return findings;
  }

  /** من أول نغمة: recent songs only (owner, 2026-12-08). */
  private screenFirstNoteYear(
    authoring: Record<string, unknown> | null | undefined,
  ): ScreenFinding[] {
    const record = (authoring ?? {}) as {
      releaseYear?: unknown;
      releaseYearFloor?: unknown;
      songCatalogMiss?: unknown;
    };
    if (typeof record.songCatalogMiss === 'string') {
      return [
        blocking(
          'FIRST_NOTE_SONG_NOT_IN_CATALOG',
          `song id "${record.songCatalogMiss}" is not in the batch's song catalog`,
        ),
      ];
    }
    const year = record.releaseYear;
    // A catalog song carries its tier's floor; null is the classic tier.
    const floor =
      record.releaseYearFloor === null
        ? null
        : typeof record.releaseYearFloor === 'number'
          ? record.releaseYearFloor
          : FIRST_NOTE_MIN_RELEASE_YEAR;
    if (floor === null) return [];
    if (typeof year !== 'number' || !Number.isInteger(year)) {
      return [
        blocking(
          'FIRST_NOTE_RELEASE_YEAR_MISSING',
          "من أول نغمة needs the song's release year",
        ),
      ];
    }
    return year < floor
      ? [
          blocking(
            'FIRST_NOTE_SONG_TOO_OLD',
            `released ${year}; this tier takes songs from ${floor} on`,
          ),
        ]
      : [];
  }

  /** من أول نغمة: the clue exists and does not carry the song title. */
  private screenFirstNoteClue(
    draft: Record<string, unknown>,
    rawAnswers: unknown,
  ): ScreenFinding[] {
    const clue = (
      draft.mechanicPayload as { contextualClue?: { ar?: unknown } } | undefined
    )?.contextualClue?.ar;
    const clueText = typeof clue === 'string' ? clue.trim() : '';
    if (!clueText) {
      return [
        blocking(
          'FIRST_NOTE_CLUE_MISSING',
          'من أول نغمة needs one pre-auction clue',
        ),
      ];
    }
    const clueKey = normalizeAnswer(clueText);
    const leaks = (Array.isArray(rawAnswers) ? rawAnswers : []).some(
      (answer) => {
        const key =
          typeof answer === 'string' ? normalizeAnswer(answer.trim()) : '';
        return Boolean(key) && clueKey.includes(key);
      },
    );
    return leaks
      ? [
          blocking(
            'FIRST_NOTE_CLUE_REVEALS_TITLE',
            'the pre-auction clue contains the song title',
          ),
        ]
      : [];
  }

  private screenPromptHygiene(prompt: string): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    if (prompt !== prompt.replace(/\s{2,}/g, ' ')) {
      findings.push(
        warning('PROMPT_WHITESPACE', 'collapse repeated whitespace'),
      );
    }
    if (!/[؀-ۿ]/.test(prompt)) {
      findings.push(
        warning('PROMPT_NOT_ARABIC', 'prompt contains no Arabic script'),
      );
    }

    return findings;
  }

  /** A Music sound question names the songs its clip is joined from. */
  private songSoundNamed(
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const familyKey = (
      authoring?.assignedSlot as { familyKey?: string } | undefined
    )?.familyKey;
    return familyModalityOf(authoring) === 'audio' &&
      [
        ...SONG_SOUND_FAMILY_KEYS,
        ...BANK_SONG_FAMILY_KEYS,
        ...BANK_SONG_CLOSEST_FAMILY_KEYS,
      ].some((key) => key === familyKey) &&
      !audioIntentOf(authoring, FAMILY_AUDIO_SLOT_KEY)?.songSound
      ? [
          blocking(
            'SONG_SOUND_SOURCE_REQUIRED',
            'a Music sound question is joined from approved songs of its Scope, and this one names none',
          ),
        ]
      : [];
  }

  private screenClosest(
    draft: Record<string, unknown>,
    prompt: string,
    authoring?: Record<string, unknown> | null,
    options?: ScreenOptions,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = this.songSoundNamed(authoring);
    const payload = draft.answerPayload as {
      correctValue?: unknown;
      acceptedTolerance?: unknown;
    };
    const slider = (
      draft.mechanicPayload as
        { closestSlider?: Record<string, unknown> } | undefined
    )?.closestSlider;
    const assignedSliderMode = (
      authoring?.assignedSlot as { closestSliderMode?: unknown } | undefined
    )?.closestSliderMode;
    if (
      (assignedSliderMode === 'numeric-range' ||
        assignedSliderMode === 'between-anchors' ||
        assignedSliderMode === 'numeric-references' ||
        assignedSliderMode === 'colour-hue' ||
        assignedSliderMode === 'voice-mimic') &&
      (assignedSliderMode === 'numeric-references'
        ? slider?.mode !== 'numeric-range' ||
          !slider.leftAnchor ||
          !slider.rightAnchor
        : slider?.mode !== assignedSliderMode)
    ) {
      findings.push(
        blocking(
          'CLOSEST_ASSIGNED_SLIDER_MODE_MISMATCH',
          `the assigned template requires ${assignedSliderMode}`,
        ),
      );
    }

    const finite = (value: unknown): value is number =>
      typeof value === 'number' && Number.isFinite(value);
    const target = payload.correctValue;

    if (!finite(target)) {
      findings.push(
        blocking(
          'NUMERIC_ANSWER_REQUIRED',
          'a closest item needs a finite numeric target',
        ),
      );
    }

    // The answer the prompt does its own arithmetic for. «كم سنة قضى المدرب
    // مع النادي بين 2018 و2019؟» is subtraction on the screen: the player is
    // exactly right knowing nothing. The leak screen above cannot see it —
    // it looks for the answer as text, and the number is nowhere on the line.
    if (finite(target)) {
      const gap = yearGapAnswer(prompt, target);
      if (gap) {
        findings.push(
          warning(
            'ANSWER_IS_A_STATED_YEAR_GAP',
            `the prompt states ${gap[0]} and ${gap[1]}, and their difference is the answer — a player subtracts instead of estimating`,
          ),
        );
      }
    }

    if (payload.acceptedTolerance !== undefined) {
      const tolerance = payload.acceptedTolerance;
      if (!finite(tolerance) || tolerance < 0) {
        findings.push(
          blocking(
            'INVALID_ANSWER_TOLERANCE',
            'tolerance must be a finite number of zero or more',
          ),
        );
      } else {
        // Valid but inert: the Closest runtime grades nearest-wins and never
        // reads it. Surfaced so a reviewer is not misled into thinking it does.
        findings.push(
          warning(
            'CLOSEST_TOLERANCE_IGNORED',
            'the Closest runtime grades by nearest answer and ignores acceptedTolerance',
          ),
        );
      }
    }

    if (!slider) {
      // New content must choose an interaction mode; a sliderless item is the
      // legacy shape the authoring guard exists to refuse.
      findings.push(
        blocking(
          'CLOSEST_SLIDER_MODE_REQUIRED',
          'a new closest item must author a slider',
        ),
      );
      return findings;
    }

    const mode = slider.mode;
    const min = slider.min;
    const max = slider.max;
    const step = slider.step;
    const unit = slider.unit;
    const displayFormat = slider.displayFormat;

    // A colour question needs a picture whose colour is known exactly — either
    // drawn by the composer (`colour-recall`, `colour-mix`) or assigned to an image-backed
    // `colour-hue` slot whose pixel hue is measured from the retrieved image.
    const composedColour =
      mode === 'colour-hue' &&
      ['colour-recall', 'colour-mix'].includes(
        String(
          (authoring?.composedVisual as { familyKey?: unknown } | undefined)
            ?.familyKey,
        ),
      );
    const authoredColour =
      mode === 'colour-hue' && assignedSliderMode === 'colour-hue';
    const authoredVoiceMimic =
      mode === 'voice-mimic' && assignedSliderMode === 'voice-mimic';
    if (
      mode !== 'numeric-range' &&
      mode !== 'between-anchors' &&
      !composedColour &&
      !authoredColour &&
      !authoredVoiceMimic
    ) {
      findings.push(
        blocking(
          'CLOSEST_SLIDER_MODE_REQUIRED',
          `slider mode "${String(mode)}" is not authorable`,
        ),
      );
    }
    if (
      (composedColour || authoredColour) &&
      (min !== 0 || max !== 360 || !finite(target) || target < 0 || target >= 360)
    ) {
      findings.push(
        blocking(
          'CLOSEST_COLOUR_RANGE_INVALID',
          'a colour question spans the whole wheel: min 0, max 360, and a hue below 360',
        ),
      );
    }
    if (authoredColour && !mediaIntentOf(authoring, 'item-image')) {
      findings.push(
        blocking(
          'CLOSEST_COLOUR_IMAGE_REQUIRED',
          'an authored colour-hue item requires an image intent',
        ),
      );
    }
    if (authoredVoiceMimic) {
      const clipKind = slider.clipKind;
      const maxRecordSeconds = slider.maxRecordSeconds;
      if (min !== 0 || max !== 100 || target !== 100) {
        findings.push(
          blocking(
            'CLOSEST_VOICE_MIMIC_RANGE_INVALID',
            'a voice-mimic question must use min 0, max 100, and target 100',
          ),
        );
      }
      if (clipKind !== 'speech' && clipKind !== 'sound-effect') {
        findings.push(
          blocking(
            'CLOSEST_VOICE_MIMIC_CLIP_KIND_INVALID',
            'voice-mimic clipKind must be speech or sound-effect',
          ),
        );
      }
      if (
        typeof maxRecordSeconds !== 'number' ||
        !Number.isInteger(maxRecordSeconds) ||
        maxRecordSeconds < 3 ||
        maxRecordSeconds > 10
      ) {
        findings.push(
          blocking(
            'CLOSEST_VOICE_MIMIC_DURATION_INVALID',
            'voice-mimic maxRecordSeconds must be an integer between 3 and 10',
          ),
        );
      }
      if (!audioIntentOf(authoring, 'item-audio')) {
        findings.push(
          blocking(
            'CLOSEST_VOICE_AUDIO_INTENT_REQUIRED',
            'a voice-mimic item needs an audio intent identifying the reference clip',
          ),
        );
      }
    }

    if (!finite(min) || !finite(max) || min >= max) {
      findings.push(
        blocking(
          'CLOSEST_SLIDER_RANGE_INVALID',
          'min and max must be finite with min < max',
        ),
      );
    } else if (finite(target) && (target < min || target > max)) {
      findings.push(
        blocking(
          'CLOSEST_SLIDER_TARGET_OUT_OF_RANGE',
          `target ${target} is outside [${min}, ${max}]`,
        ),
      );
    }

    if (step !== undefined) {
      if (!finite(step) || step <= 0) {
        findings.push(
          blocking(
            'CLOSEST_SLIDER_STEP_INVALID',
            'step must be a positive finite number',
          ),
        );
      } else if (
        finite(min) &&
        finite(target) &&
        Math.abs((target - min) / step - Math.round((target - min) / step)) >
          1e-8
      ) {
        findings.push(
          blocking(
            'CLOSEST_SLIDER_TARGET_STEP_INVALID',
            `target ${target} is not reachable from ${min} in steps of ${step}`,
          ),
        );
      }
    }

    if (
      displayFormat !== undefined &&
      displayFormat !== 'number' &&
      displayFormat !== 'calendar-year'
    ) {
      findings.push(
        blocking(
          'CLOSEST_SLIDER_DISPLAY_FORMAT_INVALID',
          'unsupported displayFormat',
        ),
      );
    }
    if (displayFormat === 'calendar-year' && unit !== undefined) {
      findings.push(
        blocking(
          'CLOSEST_SLIDER_YEAR_UNIT_FORBIDDEN',
          'a calendar-year slider takes no unit',
        ),
      );
    }
    if (
      unit !== undefined &&
      (typeof unit !== 'string' || unit.trim().length > 40)
    ) {
      findings.push(
        blocking(
          'CLOSEST_SLIDER_UNIT_INVALID',
          'unit must be at most 40 characters',
        ),
      );
    }

    if (mode === 'numeric-range') {
      const left =
        typeof slider.leftAnchor === 'string' ? slider.leftAnchor.trim() : '';
      const right =
        typeof slider.rightAnchor === 'string' ? slider.rightAnchor.trim() : '';
      if (
        (left || right) &&
        (!left ||
          !right ||
          left === right ||
          left.length > 80 ||
          right.length > 80)
      ) {
        findings.push(
          blocking(
            'CLOSEST_SLIDER_ANCHORS_INVALID',
            'numeric references need two distinct labels of at most 80 characters',
          ),
        );
      }
      if (
        left &&
        right &&
        finite(min) &&
        finite(max) &&
        finite(target) &&
        !(min < target && target < max)
      ) {
        findings.push(
          blocking(
            'CLOSEST_REFERENCE_TARGET_INVALID',
            'the target must fall strictly between the two numeric references',
          ),
        );
      }
    }

    // --- a position line: two labelled ends, and a target off the centre --
    if (mode === 'between-anchors') {
      const left =
        typeof slider.leftAnchor === 'string' ? slider.leftAnchor.trim() : '';
      const right =
        typeof slider.rightAnchor === 'string' ? slider.rightAnchor.trim() : '';
      if (
        !left ||
        !right ||
        left === right ||
        left.length > 80 ||
        right.length > 80
      ) {
        findings.push(
          blocking(
            'CLOSEST_SLIDER_ANCHORS_INVALID',
            'a between-anchors slider needs two distinct labels of at most 80 characters',
          ),
        );
      }
      if (unit !== undefined || displayFormat !== undefined) {
        findings.push(
          blocking(
            'CLOSEST_ANCHOR_SLIDER_SHOWS_NO_NUMBER',
            'a between-anchors slider shows no number, so it takes no unit or display format',
          ),
        );
      }
      // The players see a bare line. A target in the middle of it is the
      // guess a team makes without thinking, so both teams land on it and the
      // round ties. Product rule 2026-11-24.
      if (
        finite(min) &&
        finite(max) &&
        min < max &&
        finite(target) &&
        Math.abs(target - (min + max) / 2) <=
          (max - min) * CLOSEST_ANCHOR_CENTRE_BAND
      ) {
        findings.push(
          blocking(
            'CLOSEST_ANCHOR_TARGET_CENTRED',
            `target ${target} sits in the middle of the line [${min}, ${max}]; a mark left in the centre would win`,
          ),
        );
      }
    }

    const isSpecialClosestMode =
      mode === 'colour-hue' || mode === 'voice-mimic';

    // --- leakage: the number itself must not sit in the question ----------
    if (!isSpecialClosestMode && finite(target)) {
      const western = String(target);
      const arabicIndic = western.replace(
        /[0-9]/g,
        (digit) => '٠١٢٣٤٥٦٧٨٩'[Number(digit)],
      );
      const boundary = new RegExp(`(^|[^0-9])${western}([^0-9]|$)`);
      if (boundary.test(prompt) || prompt.includes(arabicIndic)) {
        findings.push(
          blocking(
            'ANSWER_LEAKAGE',
            `the target ${target} appears in the prompt text`,
          ),
        );
      }
    }

    if (prompt && prompt.trim().length < 12) {
      findings.push(
        warning(
          'PROMPT_UNDERSPECIFIED',
          'prompt is very short for an estimation question',
        ),
      );
    }

    // --- the model's own grid arithmetic, checked ------------------------
    // The schema makes the generator state `stepsFromMin` rather than leave
    // the division implicit. Checking it is pure arithmetic on values the
    // model supplied, so it cannot produce a false positive: either the
    // identity holds or the model did not do the work it claimed.
    const claimedSteps = authoring?.stepsFromMin;
    if (
      !isSpecialClosestMode &&
      typeof claimedSteps === 'number' &&
      Number.isFinite(claimedSteps) &&
      finite(min) &&
      finite(step) &&
      step > 0 &&
      finite(target)
    ) {
      if (!Number.isInteger(claimedSteps)) {
        findings.push(
          blocking(
            'CLOSEST_STEP_GRID_MISMATCH',
            `stepsFromMin ${claimedSteps} is not a whole number of steps`,
          ),
        );
      } else if (Math.abs(min + claimedSteps * step - target) > 1e-8) {
        findings.push(
          blocking(
            'CLOSEST_STEP_GRID_MISMATCH',
            `stated stepsFromMin ${claimedSteps} gives ${
              min + claimedSteps * step
            }, not the target ${target}`,
          ),
        );
      }
    }

    // --- a slider with too few positions is a multiple choice ------------
    if (finite(min) && finite(max) && finite(step) && step > 0 && max > min) {
      const positions = (max - min) / step;
      if (positions < MIN_SLIDER_POSITIONS) {
        findings.push(
          warning(
            'CLOSEST_SLIDER_RESOLUTION_TRIVIAL',
            `the slider offers only ${
              Math.floor(positions) + 1
            } positions; there is little to estimate`,
          ),
        );
      }
    }

    // --- a target sitting on, or beside, an endpoint ---------------------
    // Pilot 02 produced a 1-1024 slider whose answer was 1024: a team that
    // drags to the end and confirms wins outright. This is the same family as
    // the midpoint signal the mechanic profile already records — objective
    // enough to measure, subjective enough that only a human should reject it.
    if (
      !isSpecialClosestMode &&
      finite(min) &&
      finite(max) &&
      finite(target) &&
      max > min
    ) {
      const span = max - min;
      if (target === min || target === max) {
        findings.push(
          warning(
            'CLOSEST_TARGET_AT_ENDPOINT',
            `target ${target} sits exactly on ${
              target === min ? 'min' : 'max'
            }; the slider can be won without reasoning`,
          ),
        );
      } else if (
        Math.min(target - min, max - target) / span <=
        ENDPOINT_PROXIMITY_FRACTION
      ) {
        findings.push(
          warning(
            'CLOSEST_TARGET_NEAR_ENDPOINT',
            `target ${target} sits in the outer ${Math.round(
              ENDPOINT_PROXIMITY_FRACTION * 100,
            )}% of [${min}, ${max}]; check the span is domain-first`,
          ),
        );
      }
    }

    // --- the target seated exactly in the middle of its own range --------
    // A QA signal, never a rejection: the mechanic profile records that a
    // shared, independently defensible continuum may put one answer at its
    // midpoint honestly. It is reported because a thumb that starts centred
    // wins such an item without anyone reasoning.
    if (
      !isSpecialClosestMode &&
      finite(min) &&
      finite(max) &&
      finite(target) &&
      max > min
    ) {
      if (Math.abs(target - (min + max) / 2) <= 1e-8) {
        findings.push(
          warning(
            'CLOSEST_TARGET_AT_MIDPOINT',
            `target ${target} is the exact midpoint of [${min}, ${max}]; confirm the span is domain-first`,
          ),
        );
      }
    }

    findings.push(...this.batchDuplicate(draft, options, authoring));
    findings.push(...this.screenHistoricalOnly(draft, authoring, options));
    findings.push(
      ...this.exemplarImitation(
        prompt,
        [
          authoring?.domainDescription,
          // The GPT-5 batch reproduced the mechanic profile's worked example,
          // and the match lived here: its Arabic prompt shared no words with the
          // English description, but its `concept` restated it almost verbatim.
          authoring?.concept,
        ],
        options,
      ),
    );

    return findings;
  }

  /**
   * Screen candidate strictly against historical records (READY, DRAFT, APPROVED_CANDIDATE).
   */
  private screenHistoricalOnly(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
    options?: ScreenOptions,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    const session = this.getActiveSession(options);
    const scopeKey = options?.scopeKey ?? session.scopeKey;
    const worldKey = options?.worldKey ?? session.worldKey;

    // 1. Evaluate historical retrieval status and emit incomplete-verification telemetry findings
    if (session.historicalScopeStatus) {
      if (session.historicalScopeStatus.status === 'UNAVAILABLE') {
        findings.push(
          warning(
            'HISTORICAL_INVENTORY_UNAVAILABLE',
            `Historical scope inventory could not be verified (${session.historicalScopeStatus.error ?? 'database retrieval failed'}); duplicate screening against existing content was skipped.`,
          ),
        );
      } else if (session.historicalScopeStatus.status === 'PARTIAL') {
        findings.push(
          warning(
            'HISTORICAL_INVENTORY_PARTIAL',
            `Historical scope inventory verification is partial; inventory exceeds retrieval bounds (${session.historicalScopeStatus.recordCount} records checked, older content truncated).`,
          ),
        );
      } else if (session.historicalScopeStatus.status === 'NOT_CONFIGURED') {
        findings.push(
          warning(
            'HISTORICAL_INVENTORY_NOT_CONFIGURED',
            `Historical scope inventory could not be verified; world "${worldKey ?? ''}" or scope "${scopeKey ?? ''}" is not configured in database catalog.`,
          ),
        );
      }

      if (
        session.historicalScopeStatus.scopeKey &&
        scopeKey &&
        session.historicalScopeStatus.scopeKey !== scopeKey
      ) {
        findings.push(
          warning(
            'HISTORICAL_INVENTORY_SCOPE_MISMATCH',
            `Historical inventory loaded for "${session.historicalScopeStatus.scopeKey}" does not match target scope "${scopeKey}".`,
          ),
        );
      }
    } else if (scopeKey || session.scopeKey) {
      // Scope was specified or targeted, but loadHistoricalScope was never called
      findings.push(
        warning(
          'HISTORICAL_INVENTORY_UNAVAILABLE',
          'Historical scope inventory was not loaded; duplicate screening against existing content was skipped.',
        ),
      );
    }

    const candidateInput: RawContentItemInput = {
      scopeKey,
      worldKey,
      prompt: draft.prompt as any,
      answerPayload: (draft.answerPayload ?? {}) as any,
      mechanicPayload: draft.mechanicPayload as any,
      media: draft.media as any,
      revealMedia: draft.revealMedia as any,
      metadata: candidateIdentityMetadata(draft, authoring) as any,
      pictureSubject: questionPictureSubjectOf(authoring),
    };

    const candidateIdentity = extractContentIdentity(candidateInput);
    const candidateContentHash = contentVersionHash(
      draft,
      candidateInput.metadata as Record<string, unknown>,
    );

    const allHistorical = [
      ...session.historicalRecords,
      ...(options?.historicalRecords ?? []),
    ];
    const seenHistIds = new Set<string>();
    let subjectiveComparisonInconclusive = false;

    for (const record of allHistorical) {
      if (seenHistIds.has(record.id)) continue;
      seenHistIds.add(record.id);

      if (options?.candidateId && record.id === options.candidateId) continue;
      // Another challenge's item is another question, whatever its answer
      // (owner, 2026-12-16): no finding at all. Nor is one the engine dropped
      // before anybody saw it.
      if (isOtherChallenge(options?.mechanicKey, record.mechanicKeys)) continue;
      if (record.engineDropped) continue;

      const recordIdentity =
        record.identity ??
        extractContentIdentity({
          scopeKey: record.scopeKey,
          worldKey: record.worldKey,
          prompt: record.draft.prompt as any,
          answerPayload: (record.draft.answerPayload ?? {}) as any,
          mechanicPayload: record.draft.mechanicPayload as any,
          media: record.draft.media as any,
          revealMedia: record.draft.revealMedia as any,
          metadata: candidateIdentityMetadata(record.draft) as any,
        });

      const comparison = applyDuplicateRule(
        options?.mechanicKey,
        candidateIdentity,
        recordIdentity,
        compareContentIdentities(candidateIdentity, recordIdentity),
      );

      if (comparison.result === 'INCONCLUSIVE') {
        subjectiveComparisonInconclusive = true;
        continue;
      }

      if (comparison.isCrossScope) {
        if (
          comparison.result === 'DUPLICATE' ||
          comparison.result === 'POTENTIAL_OVERLAP'
        ) {
          findings.push(
            warning(
              'CROSS_SCOPE_ADVISORY',
              `Cross-Scope match with ${record.id} (${record.scopeKey ?? 'external'}): ${comparison.explanation}`,
            ),
          );
        }
        continue;
      }

      if (comparison.result === 'DUPLICATE') {
        // A question the owner rejected, or left undecided, is a repeat worth
        // seeing — not a blocker. Rejections carry no reason the screen can
        // read, so a question rejected over its picture must stay regenerable.
        if (record.sourceType === 'SETTLED_CANDIDATE') {
          findings.push(
            warning(
              'REPEAT_OF_UNAPPROVED_CANDIDATE',
              `Same question as candidate ${record.id}, which was generated for this Scope before and not approved: ${comparison.explanation}`,
            ),
          );
          continue;
        }
        const code =
          record.sourceType === 'CANONICAL_READY'
            ? 'DUPLICATE_HISTORICAL_CONTENT'
            : record.sourceType === 'CANONICAL_DRAFT'
              ? 'DUPLICATE_HISTORICAL_DRAFT'
              : 'DUPLICATE_APPROVED_CANDIDATE';
        findings.push(
          blocking(
            code,
            `Duplicate of ${record.sourceType} item ${record.id}: ${comparison.explanation}`,
          ),
        );
      } else if (comparison.result === 'POTENTIAL_OVERLAP') {
        if (record.sourceType === 'SETTLED_CANDIDATE') {
          // Same answer, different question: not a repeat (D-007, «same
          // answer is fine»). Marked «مكرر» it sent the reviewer looking for a
          // duplicate that is not there (staging batch 6b15ab57: RYO ultimate
          // questions against old Bomb pictures of the same hero).
          if (comparison.reasonCode === 'UNCERTAIN_FACTUAL_RELATIONSHIP')
            continue;
          findings.push(
            warning(
              'REPEAT_OF_UNAPPROVED_CANDIDATE',
              `Close to candidate ${record.id}, generated for this Scope before and not approved: ${comparison.explanation}`,
            ),
          );
          continue;
        }
        const code =
          record.sourceType === 'CANONICAL_READY'
            ? 'POTENTIAL_OVERLAP_HISTORICAL_CONTENT'
            : record.sourceType === 'CANONICAL_DRAFT'
              ? 'POTENTIAL_OVERLAP_HISTORICAL_DRAFT'
              : 'POTENTIAL_OVERLAP_APPROVED_CANDIDATE';
        findings.push(
          withOverlapEvidence(
            warning(
              code,
              `Potential overlap with ${record.sourceType} item ${record.id}: ${comparison.explanation}`,
            ),
            buildOverlapEvidence({
              code,
              candidateContentHash,
              reasonCode: comparison.reasonCode ?? null,
              reference: {
                kind: record.sourceType,
                id: record.id,
                contentHash:
                  record.contentHash ??
                  contentVersionHash(
                    record.draft,
                    candidateIdentityMetadata(record.draft),
                  ),
              },
            }),
          ),
        );
      }
    }

    if (subjectiveComparisonInconclusive) {
      findings.push(
        deferred(
          'SUBJECTIVE_COMPARISON_INCONCLUSIVE',
          'Some subjective comparisons could not be conclusively evaluated; no actionable overlap was established.',
        ),
      );
    }
    return findings;
  }

  /**
   * Complete mechanic-aware deduplication screen:
   * 1. Screens against bounded historical records (canonical READY, DRAFT, approved candidates).
   * 2. Screens against previously evaluated candidates in the current batch.
   */
  private screenDeduplication(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
    options?: ScreenOptions,
  ): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    const session = this.getActiveSession(options);
    const scopeKey = options?.scopeKey ?? session.scopeKey;
    const worldKey = options?.worldKey ?? session.worldKey;

    const candidateInput: RawContentItemInput = {
      scopeKey,
      worldKey,
      prompt: draft.prompt as any,
      answerPayload: (draft.answerPayload ?? {}) as any,
      mechanicPayload: draft.mechanicPayload as any,
      media: draft.media as any,
      revealMedia: draft.revealMedia as any,
      metadata: candidateIdentityMetadata(draft, authoring) as any,
      pictureSubject: questionPictureSubjectOf(authoring),
    };

    const candidateIdentity = extractContentIdentity(candidateInput);
    const candidateContentHash = contentVersionHash(
      draft,
      candidateInput.metadata as Record<string, unknown>,
    );

    // 1. Screen against Historical Records
    findings.push(...this.screenHistoricalOnly(draft, authoring, options));

    // 2. Screen against In-Batch Candidates
    let batchComparisonInconclusive = false;
    for (const prev of session.seenBatchCandidates) {
      if (options?.candidateId && prev.candidateId === options.candidateId) {
        continue;
      }

      const comparison = applyDuplicateRule(
        options?.mechanicKey,
        candidateIdentity,
        prev.identity,
        compareContentIdentities(candidateIdentity, prev.identity),
      );

      if (comparison.result === 'INCONCLUSIVE') {
        batchComparisonInconclusive = true;
        continue;
      }

      if (comparison.isCrossScope) {
        if (
          comparison.result === 'DUPLICATE' ||
          comparison.result === 'POTENTIAL_OVERLAP'
        ) {
          findings.push(
            warning(
              'CROSS_SCOPE_ADVISORY',
              `Cross-Scope match with batch candidate ${prev.candidateId ?? 'item'}: ${comparison.explanation}`,
            ),
          );
        }
        continue;
      }

      if (comparison.result === 'DUPLICATE') {
        if (comparison.reasonCode === 'SAME_PUZZLE_CONFLICTING_ANSWER') {
          findings.push(
            blocking(
              'CONFLICTING_ANSWER_KEY_IN_BATCH',
              'another candidate offers this same puzzle with a different correct answer',
            ),
          );
        } else {
          findings.push(
            blocking(
              'DUPLICATE_IN_BATCH',
              'another candidate asks the same thing',
            ),
          );
        }
        break;
      } else if (comparison.result === 'POTENTIAL_OVERLAP') {
        // The first of the two stands and this one is dropped: the batch is
        // refilled, so the owner is never asked to choose between them.
        const overlap = blocking(
          'POTENTIAL_OVERLAP_IN_BATCH',
          `another candidate in this batch potentially overlaps: ${comparison.explanation}`,
        );
        // Without a stable sibling identity the overlap cannot be revalidated
        // later, so it carries no acknowledgeable evidence and stays blocking.
        findings.push(
          prev.candidateId && prev.contentHash
            ? withOverlapEvidence(
                overlap,
                buildOverlapEvidence({
                  code: 'POTENTIAL_OVERLAP_IN_BATCH',
                  candidateContentHash,
                  reasonCode: comparison.reasonCode ?? null,
                  reference: {
                    kind: 'BATCH_CANDIDATE',
                    id: prev.candidateId,
                    contentHash: prev.contentHash,
                  },
                }),
              )
            : overlap,
        );
        break;
      }
    }

    if (batchComparisonInconclusive) {
      findings.push(
        deferred(
          'SUBJECTIVE_BATCH_COMPARISON_INCONCLUSIVE',
          'Some subjective comparisons within the batch were inconclusive; no actionable overlap was established.',
        ),
      );
    }

    // Record candidate in batch tracking
    const promptText = ((draft.prompt as { ar?: string })?.ar ?? '').trim();
    const payload = draft.answerPayload as any;
    const correctOption = payload?.options?.find(
      (opt: any) => opt.id === payload?.correctOptionId,
    );
    const correctLabel = correctOption?.label?.ar ?? '';

    session.seenBatchCandidates.push({
      candidateId: options?.candidateId,
      contentHash: candidateContentHash,
      identity: candidateIdentity,
      correctLabel,
      rawPrompt: promptText,
    });

    return findings;
  }

  /**
   * A candidate that reuses an exemplar's subject.
   */
  private exemplarImitation(
    prompt: string,
    rationale: unknown[],
    options?: ScreenOptions,
  ): ScreenFinding[] {
    const session = this.getActiveSession(options);
    if (!session.exemplarPhrases.length) return [];
    const extra = rationale
      .filter((value): value is string => typeof value === 'string')
      .join(' ');
    const candidate = words(`${prompt} ${extra}`);
    if (candidate.length < 4) return [];
    const candidateSet = new Set(candidate);
    for (const phrase of session.exemplarPhrases) {
      if (phrase.length < 4) continue;
      const shared = phrase.filter((word) => candidateSet.has(word)).length;
      if (shared / phrase.length >= EXEMPLAR_OVERLAP_THRESHOLD) {
        return [
          warning(
            'CANDIDATE_RESEMBLES_EXEMPLAR',
            'this closely matches a worked example; exemplar subjects are retired and must not be reused',
          ),
        ];
      }
    }
    return [];
  }

  /**
   * Phrases that mark an answer as a moving target.
   */
  private timeStability(prompt: string): ScreenFinding[] {
    const folded = foldForNowWords(prompt);
    const hit = findNowWord(folded);
    return hit
      ? [
          warning(
            'ANSWER_MAY_BE_TIME_UNSTABLE',
            `"${hit}" suggests a value that changes after authoring; confirm the answer is fixed`,
          ),
        ]
      : [];
  }

  /**
   * Repeat prompts inside one batch.
   */
  private batchDuplicate(
    draft: Record<string, unknown>,
    options?: ScreenOptions,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const session = this.getActiveSession(options);
    const identities = closestBatchIdentities(draft, authoring);
    if (identities.some((identity) => session.seenInBatch.has(identity))) {
      return [
        blocking(
          'DUPLICATE_PROMPT_IN_BATCH',
          'another candidate in this batch asks the same question',
        ),
      ];
    }
    for (const identity of identities) session.seenInBatch.set(identity, '');
    return [];
  }

  /**
   * RYO authoring rationale: structure only.
   *
   * What is checked here is mechanical — that a rationale points at a real
   * incorrect option, exactly once, and that the confidence band is one of the
   * five. What is **not** checked is whether the rationale is any good or the
   * band is accurate: confidence is an authoring hypothesis about a table, not
   * measured player performance, and no deterministic rule can confirm it. A
   * band outside the mechanic's useful range is reported as the model's own
   * declaration, never as a verdict.
   *
   * Silent on candidates that carry no rationale at all, so content generated
   * before these fields existed screens exactly as it did before.
   */
  private ryoRationale(
    options: { id?: string }[],
    correctOptionId: string | undefined,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    if (!authoring) return [];
    const findings: ScreenFinding[] = [];
    const correct = (correctOptionId ?? '').trim();
    const optionIds = new Set(
      options.map((option) => (option.id ?? '').trim()).filter(Boolean),
    );

    const rationale = authoring.distractorRationale;
    if (Array.isArray(rationale)) {
      const seen = new Set<string>();
      for (const entry of rationale as {
        optionId?: unknown;
        why?: unknown;
      }[]) {
        const optionId = String(entry?.optionId ?? '').trim();
        if (!optionId || !optionIds.has(optionId)) {
          findings.push(
            blocking(
              'RYO_DISTRACTOR_RATIONALE_UNKNOWN_OPTION',
              `distractor rationale names "${optionId}", which is not an option on this item`,
            ),
          );
          continue;
        }
        if (optionId === correct) {
          findings.push(
            blocking(
              'RYO_DISTRACTOR_RATIONALE_NAMES_ANSWER',
              `distractor rationale names "${optionId}", which is the correct answer`,
            ),
          );
          continue;
        }
        if (seen.has(optionId)) {
          findings.push(
            blocking(
              'RYO_DISTRACTOR_RATIONALE_DUPLICATE',
              `option "${optionId}" has more than one rationale`,
            ),
          );
          continue;
        }
        seen.add(optionId);
        if (!String(entry?.why ?? '').trim()) {
          findings.push(
            blocking(
              'RYO_DISTRACTOR_RATIONALE_EMPTY',
              `option "${optionId}" has a rationale entry with no reason in it`,
            ),
          );
        }
      }
      // Incomplete coverage is a quality gap, not an invalid item: a reviewer
      // decides whether an unexplained option earns its place.
      const distractors = [...optionIds].filter((id) => id !== correct);
      const missing = distractors.filter((id) => !seen.has(id));
      if (missing.length && seen.size) {
        findings.push(
          warning(
            'RYO_DISTRACTOR_RATIONALE_INCOMPLETE',
            `no rationale for ${missing.length} of ${distractors.length} incorrect options (${missing.join(', ')})`,
          ),
        );
      }
    }

    const confidence = authoring.estimatedConfidence as
      { band?: unknown } | undefined;
    if (confidence) {
      const band = String(confidence.band ?? '').trim();
      if (!RYO_CONFIDENCE_BANDS.includes(band as RyoConfidenceBand)) {
        findings.push(
          blocking(
            'RYO_CONFIDENCE_BAND_INVALID',
            `"${band}" is not one of ${RYO_CONFIDENCE_BANDS.join(', ')}`,
          ),
        );
      } else if (
        !RYO_TARGET_CONFIDENCE_BANDS.includes(band as RyoConfidenceBand)
      ) {
        findings.push(
          warning(
            'RYO_CONFIDENCE_OUTSIDE_TARGET_BAND',
            `the author's own estimate is "${band}"; at that extreme the Steal/Trust decision answers itself`,
          ),
        );
      }
    }

    return findings;
  }

  /**
   * A composed family is drawn by the engine, or it is not playable: the
   * question is about the picture, so an item of one without its picture —
   * or one a model wrote into a composed slot — is blocked.
   */
  private composedPictureFindings(
    draft: Record<string, unknown>,
    authoring?: Record<string, unknown> | null,
  ): ScreenFinding[] {
    const assignedFamily = (
      authoring?.assignedSlot as { familyKey?: unknown } | undefined
    )?.familyKey;
    const composed = authoring?.composedVisual as
      { failureReason?: unknown; recordedFact?: unknown } | undefined;
    const family =
      typeof assignedFamily === 'string' ? assignedFamily : undefined;
    // A fact family is composed from a recorded final and draws nothing, so
    // «في أي ملعب صار نهائي 2012؟» has no picture and was never meant to.
    // Demanding one refused three of the owner's first five Champions League
    // cards on 2026-11-30. The composer already marks these `recordedFact`,
    // so the evidence was here and unread.
    if (composed?.recordedFact === true) return [];
    // An FC card question is worded by the model and drawn by the engine:
    // its family is not a composed one, but its picture is the engine's and
    // the question is about it.
    // So is a Minecraft crafting grid (D-127), and any recipe the recipe
    // compositor draws.
    // And a Bomb text card, whose text the engine draws (D-140).
    const fcDrawn = Boolean(
      authoring?.fcCard ||
      authoring?.craftingGrid ||
      authoring?.recipeImage ||
      authoring?.bombTextCard,
    );
    if (family && !composedFamilyDraws(family) && !fcDrawn) return [];
    if (!composed && !isComposedFamily(family)) {
      return [];
    }
    const assets = (draft.media as { type?: unknown; assets?: unknown })
      ?.assets;
    const hasPicture =
      (draft.media as { type?: unknown } | undefined)?.type === 'image' &&
      Array.isArray(assets) &&
      assets.some(
        (asset) =>
          typeof (asset as { url?: unknown })?.url === 'string' &&
          Boolean((asset as { url: string }).url.trim()),
      );
    if (composed && !composed.failureReason && hasPicture) return [];
    return [
      blocking(
        'COMPOSED_VISUAL_MISSING',
        `this item is a picture the engine draws, and it has none${
          composed?.failureReason ? ` (${String(composed.failureReason)})` : ''
        }`,
      ),
    ];
  }

  /** The checks no screen can perform yet, named rather than skipped. */
  private deferredNotes(): ScreenFinding[] {
    const findings: ScreenFinding[] = [];
    findings.push(
      deferred(
        'FACTUAL_VERIFICATION_PENDING',
        'claims are verified in Phase 1c',
      ),
    );
    findings.push(
      deferred(
        'NOVELTY_COVERAGE_LIMITED',
        'the concept history is small and not Scope-keyed; a non-match is not evidence of novelty',
      ),
    );

    return findings;
  }

  /**
   * Token-based answer leakage detector.
   * Prevents false positives on single-letter options embedded in unrelated words (e.g. 'ع' in 'مساعدة')
   * while strictly catching whole-word / phrase leakage (e.g. 'العصفور' in prompt).
   */
  detectAnswerLeakage(prompt: string, answerLabel: string): boolean {
    if (!prompt || !answerLabel) return false;
    const rawAnswer = answerLabel.trim();
    if (!rawAnswer) return false;

    // Single-character answer: only match if it appears as an isolated token
    if (rawAnswer.length === 1 || normalizeAnswer(rawAnswer).length === 1) {
      const singleChar = normalizeAnswer(rawAnswer).trim();
      const tokens = prompt
        .split(/[^\p{L}\p{N}]+/gu)
        .map((t) => normalizeAnswer(t).trim())
        .filter(Boolean);
      return tokens.includes(singleChar);
    }

    // Multi-character answer: normalize and tokenize
    const normAnswer = normalizeAnswer(rawAnswer).trim();
    if (!normAnswer) return false;

    const promptTokens = prompt
      .split(/[^\p{L}\p{N}]+/gu)
      .map((t) => normalizeAnswer(t).trim())
      .filter(Boolean);

    const answerTokens = normAnswer
      .split(/[^\p{L}\p{N}]+/gu)
      .map((t) => t.trim())
      .filter(Boolean);

    if (answerTokens.length === 0) return false;

    const stripAl = (token: string): string =>
      token.startsWith('ال') && token.length > 3 ? token.slice(2) : token;

    // Single word answer
    if (answerTokens.length === 1) {
      const at = answerTokens[0];
      const atBase = stripAl(at);
      return promptTokens.some((pt) => {
        const ptBase = stripAl(pt);
        return pt === at || (atBase.length >= 3 && ptBase === atBase);
      });
    }

    // Multi-word phrase answer: search for contiguous matching sub-sequence
    for (let i = 0; i <= promptTokens.length - answerTokens.length; i++) {
      let match = true;
      for (let j = 0; j < answerTokens.length; j++) {
        const pt = promptTokens[i + j];
        const at = answerTokens[j];
        const ptBase = stripAl(pt);
        const atBase = stripAl(at);
        if (pt !== at && !(atBase.length >= 3 && ptBase === atBase)) {
          match = false;
          break;
        }
      }
      if (match) return true;
    }

    return false;
  }

  /**
   * Mathematical multiset letter validation for anagrams and letter-rearrangement challenges.
   * Catches hallucinated / impossible answers where clue letters do not match answer letters.
   */
  checkAnagramLetterConsistency(
    prompt: string,
    answerLabel: string,
  ): ScreenFinding | null {
    if (!prompt || !answerLabel) return null;

    const isAnagram =
      /(?:كون|تكوين|رتب|ترتيب|أعد ترتيب|اعد ترتيب|تجميع)\s+(?:كلمة|الحروف|حروف)/i.test(
        prompt,
      ) || /(?:الحروف التالية|من الحروف)/i.test(prompt);

    if (!isAnagram) return null;

    let letterRegion = '';
    const colonMatch = prompt.match(/:\s*([^\n\.\?؟!]+)/);
    if (colonMatch) {
      letterRegion = colonMatch[1];
    } else {
      const parenMatch = prompt.match(/[\(（\[]([^\)）\]]+)[\)）\]]/);
      if (parenMatch) {
        letterRegion = parenMatch[1];
      } else {
        letterRegion = prompt;
      }
    }

    const rawTokens = letterRegion.split(/[^\p{L}]+/gu).filter(Boolean);
    const singleLetters = rawTokens.filter(
      (t) => t.length === 1 && /[\u0621-\u064A]/.test(t),
    );
    if (singleLetters.length < 2) return null;

    const normalizeLetter = (ch: string): string => {
      if (/[أإآٱ]/.test(ch)) return 'ا';
      if (ch === 'ة') return 'ه';
      if (ch === 'ى') return 'ي';
      return ch;
    };

    const clueNorm = singleLetters.map(normalizeLetter);
    const answerNorm = answerLabel
      .replace(/[^\u0621-\u064A]/g, '')
      .split('')
      .map(normalizeLetter);

    const countMap = (arr: string[]): Record<string, number> => {
      const m: Record<string, number> = {};
      for (const c of arr) m[c] = (m[c] || 0) + 1;
      return m;
    };

    const clueMap = countMap(clueNorm);
    const ansMap = countMap(answerNorm);

    const allKeys = new Set([...Object.keys(clueMap), ...Object.keys(ansMap)]);
    for (const k of allKeys) {
      if ((clueMap[k] || 0) !== (ansMap[k] || 0)) {
        return blocking(
          'ANAGRAM_LETTER_MULTISET_MISMATCH',
          `clue letters do not match the answer letters (mismatch on letter "${k}")`,
        );
      }
    }

    return null;
  }
}
