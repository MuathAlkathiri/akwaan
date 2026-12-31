import type { TravelCallMapKey } from './travel-call-maps';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  ChallengeItemStructure,
  ContentItemStatus,
  ContentMediaType,
  EkshifniRegionRole,
  EraserDifficulty,
  TravelCallAnswer,
  VoteConsensusRule,
  WorldChallengeSlotKey,
  WorldContentStatus,
} from './world-content.constants';
import type {
  QassaAtharCell,
  QassaAtharClue,
  QassaAtharColumnKind,
} from '../../live-game-sessions/domain/qassa-athar-clues';

/**
 * Plain domain views. Policies operate on these rather than on Mongoose
 * documents so every rule is unit-testable without a database, and so the
 * persistence shape can change without touching the rules.
 */

export interface LocalizedText {
  ar: string;
  en?: string;
}

export interface ContentAssetRef {
  url: string;
  path?: string;
  filename?: string;
  mimetype?: string;
  size?: number;
  altText?: string;
  /** A video clip's length, as the upload read it from the file. */
  durationMs?: number;
}

/**
 * How a mechanic presents itself. Media is deliberately absent: media belongs to
 * the ContentItem alone, so one mechanic plays text, image, audio, and video
 * content without any per-World or per-mechanic media configuration.
 */
export interface ChallengePresentation {
  inputType: string;
  timerSeconds: number | null;
  /** Optional secondary window used by Odd Piece V2's authoritative answer phase. */
  answerTimerSeconds?: number | null;
  soundPack?: string | null;
  revealStyle?: string | null;
}

/**
 * The canonical presentation shape: optional properties become explicit nulls so
 * the differentiation rule compares two Worlds on identical footing, whatever
 * route the value arrived by.
 *
 * A record written before this schema existed — or one left behind by a partial
 * migration — has no presentation at all. Such a record is invalid, not fatal:
 * the missing values are normalized to empty so ChallengePresentationPolicy
 * reports them as readiness blockers instead of the whole listing throwing.
 */
export function normalizePresentation(
  presentation: Partial<ChallengePresentation> | undefined | null,
): ChallengePresentation {
  const normalized: ChallengePresentation = {
    inputType: presentation?.inputType ?? '',
    timerSeconds: presentation?.timerSeconds ?? null,
    soundPack: presentation?.soundPack ?? null,
    revealStyle: presentation?.revealStyle ?? null,
  };
  if (presentation && 'answerTimerSeconds' in presentation) {
    normalized.answerTimerSeconds = presentation.answerTimerSeconds ?? null;
  }
  return normalized;
}

export interface WorldView {
  id: string;
  name: string;
  slug: string;
  status: WorldContentStatus;
  soundPack?: string | null;
  timerProfile?: string | null;
  toneProfile?: string | null;
}

export interface ScopeView {
  id: string;
  worldId: string;
  name: string;
  slug: string;
  status: WorldContentStatus;
  excludedChallengeTypeIds: string[];
}

export interface ChallengeTypeView {
  id: string;
  name: string;
  slug: string;
  family: ChallengeFamily;
  itemStructure: ChallengeItemStructure;
  answerMode: ChallengeAnswerMode;
  defaultPresentation: ChallengePresentation;
  scoringRuleId: string;
  status: WorldContentStatus;
}

export interface WorldChallengeConfigurationView {
  id: string;
  worldId: string;
  challengeTypeId: string;
  /** The board position this fills; the unique identity within a World. */
  slotKey: WorldChallengeSlotKey;
  /** Optional presentation overrides for this World. */
  displayName?: string;
  description?: string;
  sortOrder: number;
  isEnabled: boolean;
}

export interface ContentAnswerOption {
  id: string;
  label: LocalizedText;
}

/**
 * How a مين أقرب number is meant to be read.
 *
 * Explicit, never inferred. A quantity and a calendar year can occupy exactly
 * the same magnitude — 1930 goals is as writable as the year 1930 — so nothing
 * about the number itself can decide whether it takes a thousands separator or
 * a unit. Only the author knows, so only the author says.
 *
 * Absent means `number`, which is what every item authored before this field
 * existed meant.
 */
export const CLOSEST_VALUE_DISPLAY_FORMATS = [
  'number',
  'calendar-year',
] as const;
export type ClosestValueDisplayFormat =
  (typeof CLOSEST_VALUE_DISPLAY_FORMATS)[number];

/** Most characters of a between-anchors answer label. */
export const CLOSEST_ANSWER_LABEL_MAX_LENGTH = 40;
/** Most characters of the plural of a unit («دول»). */
export const CLOSEST_UNIT_PLURAL_MAX_LENGTH = 20;

export type ClosestSliderConfig =
  | {
      mode: 'numeric-range';
      min: number;
      max: number;
      step?: number;
      unit?: string;
      /**
       * What 3 to 10 of the unit are called: «7 دول» beside «11 دولة». Only
       * with `unit`; absent writes the unit as it is for every number.
       */
      unitPlural?: string;
      displayFormat?: ClosestValueDisplayFormat;
      /** Optional named examples at the numeric endpoints. Both are required together. */
      leftAnchor?: string;
      rightAnchor?: string;
      /**
       * «كم واحد في الصورة؟»: the seconds the question's picture is shown
       * before it is taken away. It is back at the reveal. Absent, the picture
       * stays up for the whole question.
       */
      pictureSeconds?: number;
    }
  | {
      mode: 'between-anchors';
      min: number;
      max: number;
      step?: number;
      leftAnchor: string;
      rightAnchor: string;
      /**
       * Optional: the answer in words («22 فبراير»), shown only on the reveal.
       * Absent or empty shows nothing in its place.
       */
      answerLabel?: string;
    }
  | {
      /**
       * «تذكّر اللون»: the answer is a hue on the colour wheel. The picture is
       * shown in colour for `revealSeconds`, then in grey, and each team
       * slides to the colour it remembers. `correctValue` is the hue in
       * degrees, 0 ≤ hue < 360; 0 and 360 are the same red, so the bounds are
       * fixed and distance is measured around the wheel.
       */
      mode: 'colour-hue';
      min: 0;
      max: 360;
      step?: number;
      revealSeconds?: number;
      paint?: ClosestColourPaint;
    }
  | {
      /**
       * «تقليد الصوت» (D-129): a short reference audio clip plays and each
       * team's assigned player, one team at a time, has 40 seconds to record
       * and send a take (up to 2 of them). The server scores similarity 0–100 (tone/delivery +
       * words when `clipKind === 'speech'`, tone/energy/rhythm when
       * `clipKind === 'sound-effect'`) and `correctValue` is 100.
       */
      mode: 'voice-mimic';
      min: 0;
      max: 100;
      step?: number;
      clipKind: 'speech' | 'sound-effect';
      maxRecordSeconds?: number;
      targetTranscript?: string;
      /**
       * Length of the reference clip in seconds, measured when it is uploaded.
       * The recording window opens only after the room has heard it.
       */
      clipSeconds?: number;
    };

export const CLOSEST_COLOUR_HUE_MAX = 360;
export const CLOSEST_COLOUR_REVEAL_DEFAULT_SECONDS = 4;
export const CLOSEST_COLOUR_REVEAL_MAX_SECONDS = 10;
/** The shortest and longest look at a picture that is then taken away. */
export const CLOSEST_PICTURE_SECONDS = { min: 2, max: 15 } as const;
/** The longest sound a مين أقرب reveal plays. */
export const CLOSEST_REVEAL_SOUND_MAX_SECONDS = 60;
/** The longest sound a question that asks for its length plays, uncut. */
export const CLOSEST_SOUND_LENGTH_MAX_SECONDS = 60;

export const CLOSEST_VOICE_MIMIC_MAX_SCORE = 100;
/**
 * The longest clip the room hears and the longest take a player records (owner,
 * 2026-12-16). Authored items may still say up to 10; play caps them here, so no
 * stored item had to change. The frontend mirrors it in `closest-value.ts`.
 */
export const CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS = 4;
export const CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS =
  CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS;
export const CLOSEST_VOICE_MIMIC_MIN_RECORD_SECONDS = 3;
export const CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS = 10;
/**
 * How long each team has to record and send, once the clip has played (owner,
 * 2026-12-26; it was 20). Sending a take still ends the turn at once.
 */
export const CLOSEST_VOICE_MIMIC_TIMER_SECONDS = 40;
export const CLOSEST_VOICE_MIMIC_MAX_CLIP_SECONDS = 30;
/** Slack after the clip for the screen to load and start it. */
export const CLOSEST_VOICE_MIMIC_LISTEN_BUFFER_SECONDS = 1;

/**
 * Seconds the room listens before the recording window opens: as much of the
 * clip as is played, rounded up, plus a second to load it. A clip whose length
 * was never measured gets the longest it could be.
 */
export function closestVoiceMimicListenSeconds(clipSeconds?: number): number {
  const length =
    typeof clipSeconds === 'number' &&
    Number.isFinite(clipSeconds) &&
    clipSeconds > 0
      ? Math.min(CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS, clipSeconds)
      : CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS;
  return Math.ceil(length) + CLOSEST_VOICE_MIMIC_LISTEN_BUFFER_SECONDS;
}
export const CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS = 2;
export const CLOSEST_VOICE_MIMIC_MAX_PER_CHALLENGE = 1;

/**
 * «تذكّر اللون»: somebody has looked at this picture and its asked part can be
 * painted on the phone. Its absence is the ordinary state and means the phone
 * shows a coloured circle instead. Where the part is can be guessed from the
 * answer's hue, but whether the guess is right cannot, so nothing sets this
 * without a person having seen the result.
 */
export interface ClosestColourPaint {
  /** The picture that was looked at; another picture is not approved. */
  picture: string;
  /** Polygons, in fractions of the picture, when the hue is elsewhere too. */
  outline?: [number, number][][];
  /** Degrees the part's paler and darker shades may stray from the hue. */
  spread?: number;
  /** The outline follows the part itself: paint all of it. */
  whole?: boolean;
}

export interface ClosestMechanicPayload extends Record<string, unknown> {
  closestSlider?: ClosestSliderConfig;
}

export type ContentAnswerPayload =
  | {
      mode: ChallengeAnswerMode.MULTIPLE_CHOICE;
      options: ContentAnswerOption[];
      correctOptionId: string;
    }
  | {
      mode: ChallengeAnswerMode.CLOSEST;
      correctValue: number;
      acceptedTolerance?: number;
    }
  | {
      mode: ChallengeAnswerMode.MATCH;
      acceptedAnswers: string[];
      /** إكس أو's «وش المثل؟»: the words a typed proverb must hold. */
      keyWords?: string[];
    }
  | {
      mode: ChallengeAnswerMode.VOTE;
      options?: ContentAnswerOption[];
      consensusRule: VoteConsensusRule;
    }
  | {
      mode: ChallengeAnswerMode.SPLIT;
      splitPayload: ContentSplitPayload;
      acceptedAnswers: string[];
    }
  | {
      mode: ChallengeAnswerMode.RYO;
      options: ContentAnswerOption[] | null;
      correctOptionId?: string;
      correctValue?: number;
      acceptedTolerance?: number;
    }
  | {
      mode: ChallengeAnswerMode.TOP_5;
    }
  | {
      mode: ChallengeAnswerMode.ODD_PIECE;
    }
  | {
      /**
       * "لا تحرقها" carries no free-text answer: correctness is the `correct`
       * flag on each of the eight authored ingredients, so there is exactly one
       * source of truth for what belongs in the dish.
       */
      mode: ChallengeAnswerMode.LA_TAHRIQHA;
    }
  | {
      /** «رسالة من المسافر»: the answer is the place's position. */
      mode: ChallengeAnswerMode.TRAVEL_CALL;
    }
  | {
      /** «رسمسح»: the word in the mechanic payload is the answer. */
      mode: ChallengeAnswerMode.ERASER;
    };

/**
 * Split content is structured, not free-form: each fragment is privately shown
 * to exactly one seat, and the seats must combine to the whole clue.
 */
export interface ContentSplitPayload {
  fragments: Array<{
    seat: number;
    clue: LocalizedText;
  }>;
}

export interface ContentItemMedia {
  type: ContentMediaType;
  assets: ContentAssetRef[];
}

/**
 * One playable Top 5 entry.
 *
 * `rank` is the whole correctness contract: 1..5 marks one of the five real
 * entries, `null` marks a trap. There is no second flag saying the same thing,
 * because two sources of truth for "is this a real answer" is exactly how a
 * reveal ends up disagreeing with the score.
 */
export interface Top5Entry {
  id: string;
  label: string;
  shortLabel?: string;
  media?: ContentAssetRef;
  /** 1..5 for a real Top 5 entry; null for a trap. */
  rank: number | null;
  /**
   * The figure the ranking is based on, as players read it («71 هدف»).
   * Shown only when the card is revealed. Optional: older items have none.
   */
  valueLabel?: string;
}

export interface Top5Payload {
  variant: 'keep-or-give';
  title: string;
  instruction?: string;
  rankingBasis: string;
  sourceLabel: string;
  sourceUrl?: string;
  asOfDate?: string;
  /** Exactly ten: five ranked 1..5 and five traps. */
  entries: Top5Entry[];
  explanation?: string;
}

/**
 * "ركّبها" content: one public prompt every teammate sees, three private
 * segments split between them, and the merges an author has certified as safe
 * for a two-player team.
 *
 * The answer is deliberately *not* here: it lives in `answerPayload`, the one
 * place every mechanic's machine-resolvable answer already lives, so there is
 * never a second source of truth for what is correct.
 */
export interface RakkibhaCandidate {
  localId: string;
  canonicalIdentity: string;
  content?: LocalizedText;
  media: ContentItemMedia;
}

export interface RakkibhaCandidateView {
  id: string;
  content?: LocalizedText;
  candidates: RakkibhaCandidate[];
}

export interface RakkibhaPayload {
  variant: 'visual-assembly';
  family: 'visual-assembly';
  instruction: LocalizedText;
  reference: { content?: LocalizedText; media: ContentItemMedia };
  candidateViews: RakkibhaCandidateView[];
  correctCanonicalIdentity: string;
  supportedTeamSizes: number[];
  /**
   * The author's confirmation that no single player can solve the puzzle from
   * their own segments. Structural leakage is checked automatically; this
   * judgement cannot be, so it is recorded rather than inferred.
   */
  authorSafetyConfirmation: boolean;
  explanation?: string;
}

export interface OneCluePayload {
  clues: Array<{
    order: number;
    value: number;
    text: LocalizedText;
  }>;
}

/**
 * "القطها" (Movies Signature) content: exactly five ordered clues per movie
 * question, hardest (value 5) to easiest (value 1). A clue is playable as text,
 * image, or audio — different clues within one movie may use different
 * modalities — so each carries optional localized text and optional media. The
 * canonical movie title lives in the item's MATCH `answerPayload.acceptedAnswers`
 * (no second source of truth for what is correct), exactly as One Clue does.
 */
export interface LaqathaClue {
  order: number;
  value: number;
  text?: LocalizedText;
  media?: ContentItemMedia;
}

export interface LaqathaPayload {
  variant: 'laqatha';
  clues: LaqathaClue[];
}

/** One authored song for the public, shared First Note auction. */
export interface FirstNotePayload {
  variant: 'first-note';
  contextualClue: LocalizedText;
  /** Optional player-facing label such as artist, year, album, or era. */
  clueLabel?: LocalizedText;
}

/** A normalized point used by the V2 hotspot contract. */
export interface OddPieceNormalizedPoint {
  x: number;
  y: number;
}

export type OddPieceDifficulty = 'easy' | 'medium' | 'hard';
export type OddPieceAssetOrigin = 'authentic' | 'ai-edited' | 'ai-generated';

/** Provenance recorded on every V2 image; rights remain an advisory concern. */
export interface OddPieceMediaProvenance {
  assetOrigin: OddPieceAssetOrigin;
  sourceUrl?: string;
  licenceNote?: string;
  editedRegion?: string;
  editModel?: string;
  generationModel?: string;
  generationPrompt?: string;
  generationRecord?: string;
  transformationSteps?: string;
  assetSha256?: string;
}

/** One V2 image, with the source dimensions needed to interpret normalized taps. */
export interface OddPieceHotspotImage {
  media: ContentItemMedia;
  width: number;
  height: number;
  orientation: 'landscape' | 'portrait' | 'square';
  provenance: OddPieceMediaProvenance;
}

/**
 * Cars Signature V2 authoring contract. The polygon and tolerance are server
 * owned; no answer-bearing field is projected before the puzzle is resolved.
 */
export interface OddPieceHotspotPayload {
  variant: 'odd-piece';
  version: 2;
  difficulty: OddPieceDifficulty;
  modifiedImage: OddPieceHotspotImage;
  originalImage: OddPieceHotspotImage;
  targetVehicleIdentity: string;
  targetVehicleLabel: string;
  intruderType?: 'known-donor' | 'unattributed-design';
  intruderVehicleIdentity?: string;
  intruderVehicleLabel?: string;
  intruderPartIdentity: string;
  intruderPartLabel: string;
  targetIdentityEvidence?: string;
  intruderIdentityEvidence?: string;
  intruderDesignRationale?: string;
  hotspot: {
    polygon: OddPieceNormalizedPoint[];
    secondaryPolygon?: OddPieceNormalizedPoint[];
    tolerance: number;
  };
}

/**
 * "اكشفني" (Celebrities Signature) authoring: six reveal regions over the item's
 * one canonical celebrity image.
 *
 * `role` is authoring vocabulary — it is what tells a producer the six masks
 * actually cover a face rather than six patches of background — and it is never
 * projected to a player, who sees the neutral numbers 1..6. `shape` is fractions
 * of the source image so one authored geometry lands identically on a television
 * and a phone. The celebrity's name lives in the item's MATCH
 * `answerPayload.acceptedAnswers`, exactly as القطها keeps its movie title, so
 * there is no second source of truth for what is correct.
 */
export interface EkshifniRegionAuthoring {
  /** Stable across edits: a recorded reveal must never drift onto another mask. */
  localId: string;
  role: EkshifniRegionRole;
  shape: { x: number; y: number; width: number; height: number };
}

export interface EkshifniPayload {
  variant: 'ekshifni';
  regions: EkshifniRegionAuthoring[];
}

/**
 * One ingredient card on a "لا تحرقها" dish.
 *
 * `correct` is explicit rather than inferred from position, because the eight
 * cards are shuffled for presentation and an author must be able to look at the
 * list and see which five they committed to. `localId` is stable across edits so
 * a recorded selection can never drift onto a different card.
 */
export interface LaTahriqhaIngredientAuthoring {
  localId: string;
  label: LocalizedText;
  correct: boolean;
}

/**
 * "لا تحرقها" (Food Signature) authoring: one dish and its eight ingredients.
 *
 * Five correct and three distractors, exactly — the count is the balance. The
 * dish name is player-facing from the first second; the correctness flags are
 * never projected before the dish resolves.
 */
export interface LaTahriqhaPayload {
  variant: 'la-tahriqha';
  dishName: LocalizedText;
  /** Optional producer note shown with the dish, e.g. the regional style. */
  dishNote?: LocalizedText;
  ingredients: LaTahriqhaIngredientAuthoring[];
  /** Absent means `cards`, so every existing dish stays valid. */
  inputMode?: 'cards' | 'typed';
  /**
   * Typed mode: every true core ingredient of the dish as pantry keys
   * (answer-library canonical keys, `normalizeAnswer` form) — at least five,
   * no upper limit (spec §10.2); any of them counts as correct. The
   * `ingredients` card list is ignored.
   */
  ingredientKeys?: string[];
  /** Typed mode: pantry keys (must exist in the pantry) already named in the dish title; picking one is refused. */
  nameKeys?: string[];
  /**
   * This dish's own window. Absent means the product baseline
   * (`LA_TAHRIQHA_DEFAULT_DISH_SECONDS`), so a harder dish can be given more
   * time without the number being hard-coded anywhere global.
   */
  timerSeconds?: number;
}

/**
 * «رسالة من المسافر» (Countries Signature) authoring: one hidden place, asked
 * for as a whole country or as a landmark in a very famous one.
 */
export interface TravelCallPayload {
  variant: 'travel-call';
  mapKey: TravelCallMapKey;
  answer: TravelCallAnswer;
  /** What the answer is called: the country's name, or the landmark's. */
  placeName: LocalizedText;
  country: LocalizedText;
  /** ISO 3166-1 alpha-3, one of the map's own countries. */
  countryIso3: string;
  /** Country only: the sight its photo shows, named at the reveal. */
  sight?: LocalizedText;
  /** Landmark only: its spot, and the page the spot was read from. */
  lat?: number;
  lng?: number;
  positionSource?: string;
  /** 3–5. `label` is what the traveller sees; `forms` are what is compared. */
  forbidden: { label: string; forms: string[] }[];
  /** Exactly three, hard to easy, for the character form. */
  clues: LocalizedText[];
  clueSources: string[];
}

/** «رسمسح» («كشكول» Signature) authoring: one word to draw and to guess. */
export interface EraserPayload {
  variant: 'eraser';
  word: string;
  /** Other names that count. The word itself always does. */
  accepted: string[];
  difficulty: EraserDifficulty;
}

export interface ContentItemView {
  id: string;
  scopeId: string;
  worldId: string;
  prompt: LocalizedText;
  compatibleChallengeTypeIds: string[];
  media?: ContentItemMedia;
  /** Optional answer/reveal image; never exposed by generic live projections. */
  revealMedia?: ContentItemMedia;
  answerPayload: ContentAnswerPayload;
  mechanicPayload?:
    | Record<string, unknown>
    | Top5Payload
    | RakkibhaPayload
    | OneCluePayload
    | OddPieceHotspotPayload
    | LaqathaPayload
    | EkshifniPayload
    | LaTahriqhaPayload
    | TravelCallPayload
    | EraserPayload;
  isReusableAcrossSessions: boolean;
  /** «احتياطي»: drawn only after the non-reserve unseen pool runs short. */
  isFallback?: boolean;
  /** When the item was stored, so the Admin can find older trial batches. */
  createdAt?: string;
  status: ContentItemStatus;
  metadata?: {
    source?: string;
    notes?: string;
    tags?: string[];
    /** Where a clip was taken from. Admin only: metadata never enters a game. */
    mediaSourceUrl?: string;
  };
}

/** The stored shape of a mechanic's educational demonstration. */
export interface MechanicTutorial {
  draft?: StoredTutorialScenario;
  published?: StoredTutorialScenario;
  publishedRevision: number;
  publishedAt?: Date;
  draftUpdatedAt?: Date;
}

export interface StoredRyoTutorialScenario {
  /** Absent on tutorials published before the V1 generalized contract. */
  kind?: 'ryo';
  version?: 1;
  prompt: string;
  options: { id: string; label: string }[];
  correctOptionId: string;
  answeringSelectionOptionId: string;
  opposingDecision: 'TRUST' | 'STEAL';
  caption?: string;
  outcome: {
    teamRole: 'answering' | 'opposing';
    delta: number;
    reason: string;
    correct: boolean;
  };
}

export interface StoredClosestTutorialScenario {
  kind: 'closest';
  version: 1;
  prompt: string;
  teamAEstimate: number;
  teamBEstimate: number;
  correctValue: number;
  unit?: string;
  caption?: string;
  outcome: {
    teamADistance: number;
    teamBDistance: number;
    winnerTeam: 'team-a' | 'team-b' | null;
    tie: boolean;
    /** One item win in Closest's three-item mechanic tally. */
    mechanicTallyDelta: number;
    /** One demonstrated item never awards the Match point by itself. */
    matchPointDelta: 0;
    reason: 'closest.absolute-distance';
  };
}

export interface StoredBombTutorialScenario {
  kind: 'bomb';
  version: 1;
  prompt: string;
  acceptedAnswer: string;
  nextPrompt: string;
  nextQuestion?: {
    prompt: string;
    acceptedAnswer: string;
    media?: { type: 'image'; url: string; altText: string };
  };
  returnQuestion?: {
    prompt: string;
    acceptedAnswer: string;
    media?: { type: 'image'; url: string; altText: string };
  };
  media?: { type: 'image'; url: string; altText: string };
  startingTeam: 'team-a' | 'team-b';
  correctAtSecondsRemaining: number;
  opponentExpiresAtSecondsRemaining: 0;
  caption?: string;
  outcome: {
    passedToTeam: 'team-a' | 'team-b';
    expiredTeam: 'team-a' | 'team-b';
    winnerTeam: 'team-a' | 'team-b';
    correctAnswerPassesTurn: true;
    timerResetsOnPass: false;
    matchPointDelta: 1;
    reason: 'bomb.clock-expired';
  };
}

export interface StoredOneClueTutorialScenario {
  kind: 'one-clue';
  version: 1;
  prompt: string;
  clues: Array<{
    order: 1 | 2 | 3 | 4 | 5;
    value: 5 | 4 | 3 | 2 | 1;
    text: string;
  }>;
  acceptedAnswer: string;
  firstSubmittedAnswer: string;
  secondSubmittedAnswer: string;
  caption?: string;
  outcome: {
    itemCount: 3;
    firstLockedTeam: 'team-a';
    firstLockedAtClue: 2;
    firstLockedValue: 4;
    firstAnswerCorrect: false;
    eliminatedTeam: 'team-a';
    continuingTeam: 'team-b';
    correctTeam: 'team-b';
    correctAtClue: 3;
    correctValue: 3;
    itemPoints: { 'team-a': 0; 'team-b': 3 };
    finalTotals: { 'team-a': 5; 'team-b': 7 };
    winnerTeam: 'team-b';
    matchPointDelta: 1;
    reason: 'one-clue.progressive-lock';
  };
}

export interface StoredEkshifniTutorialScenario {
  kind: 'ekshifni';
  version: 1;
  prompt: string;
  celebrityIdentity: string;
  image: {
    url: string;
    altText: string;
    sha256: string;
    provenanceNote: string;
  };
  regions: Array<{
    id: string;
    number: 1 | 2 | 3 | 4 | 5 | 6;
    shape: { x: number; y: number; width: number; height: number };
  }>;
  wrongSubmittedAnswer: string;
  correctSubmittedAnswer: string;
  caption?: string;
  outcome: {
    imageCount: 3;
    openingInitiative: ['team-a', 'team-b', 'team-a'];
    revealedRegionIds: string[];
    resolvedValue: 2;
    wrongTeam: 'team-a';
    initiativeAfterWrong: 'team-b';
    temporarilyParkedTeam: 'team-a';
    eligibilityRestoredBy: 'opponent-reveal';
    correctTeam: 'team-b';
    imagePoints: { 'team-a': 0; 'team-b': 2 };
    finalTotals: { 'team-a': 6; 'team-b': 8 };
    winnerTeam: 'team-b';
    matchPointDelta: 1;
    reason: 'ekshifni.clear-window-open-race';
  };
}

export interface StoredTop5TutorialScenario {
  kind: 'top-5';
  version: 1;
  prompt: string;
  title: string;
  rankingBasis: string;
  sourceLabel: string;
  entries: Array<{ id: string; label: string; rank: number | null }>;
  decisions: Array<{ action: 'keep' | 'give' }>;
  startingTeam: 'team-a' | 'team-b';
  instruction?: string;
  caption?: string;
  outcome: {
    entries: Array<{ id: string; label: string; rank: number | null }>;
    ownership: Array<{
      turn: number;
      entryId: string;
      actingTeam: 'team-a' | 'team-b';
      ownerTeam: 'team-a' | 'team-b';
      action: 'keep' | 'give';
    }>;
    top5Counts: Record<'team-a' | 'team-b', number>;
    trapCounts: Record<'team-a' | 'team-b', number>;
    revealOrder: string[];
    winnerTeam: 'team-a' | 'team-b';
    matchPointDelta: 1;
    reason: 'top-5.win';
  };
}

export interface StoredComboTutorialStage {
  stage: 1 | 2 | 3 | 4;
  prompt: string;
  correctAnswer: string;
  submittedAnswer: string;
}

export interface StoredComboTutorialScenario {
  kind: 'combo';
  version: 1;
  /** Compatibility summary for shared tutorial indexing; stage prompts are canonical. */
  prompt: string;
  stages: StoredComboTutorialStage[];
  caption?: string;
  outcome: {
    decision: 'continue-combo';
    breakArmedAtStage: 2 | 3;
    forcedQuestionStage: 3 | 4;
    correctStagesBeforeBreak: 2 | 3;
    unbankedPointsBeforeForcedQuestion: 2 | 3;
    forcedQuestionEarned: 0;
    bankedPoints: 0;
    endedBy: 'combo-break';
    reason: 'combo.push-your-luck';
  };
}

export interface StoredMarhalaTutorialScenario {
  kind: 'marhala';
  version: 1;
  prompt: string;
  correctAnswer: string;
  submittedAnswer: string;
  teamAPosition: number;
  teamBPosition: number;
  activeTeam: 'team-a' | 'team-b';
  difficulty: 'easy' | 'medium' | 'hard';
  movement: number;
  baseLanding: number;
  tile: 'normal' | 'boost' | 'trap' | 'finish';
  finalLanding: number;
  caption?: string;
  outcome: {
    teamAPosition: number;
    teamBPosition: number;
    activeTeam: 'team-a' | 'team-b';
    difficulty: 'easy' | 'medium' | 'hard';
    movement: number;
    baseLanding: number;
    tile: 'normal' | 'boost' | 'trap' | 'finish';
    finalLanding: number;
    correct: true;
    matchPointDelta: 0;
    reason: 'marhala.tutorial-turn';
  };
}

export interface StoredLaqathaTutorialClue {
  order: 1 | 2 | 3 | 4 | 5;
  value: 5 | 4 | 3 | 2 | 1;
  text: string;
}

export interface StoredLaqathaTutorialScenario {
  kind: 'laqatha';
  version: 1;
  prompt: string;
  title: string;
  clues: StoredLaqathaTutorialClue[];
  acceptedAnswers: string[];
  firstSubmittedAnswer: string;
  secondSubmittedAnswer: string;
  caption?: string;
  outcome: {
    questionCount: 3;
    firstClaimTeam: 'team-a';
    firstClaimAtClue: 2;
    firstClaimReward: 4;
    firstClaimFailed: true;
    secondClaimTeam: 'team-b';
    secondClaimAtClue: 3;
    secondClaimReward: 3;
    winnerTeam: 'team-b';
    points: { 'team-a': 0; 'team-b': 3 };
    reason: 'laqatha.claim-race';
  };
}

export interface StoredFirstNoteTutorialScenario {
  kind: 'first-note';
  version: 1;
  prompt: string;
  title: string;
  clueLabel?: string;
  audioUrl?: string;
  contextualClue: string;
  bids: Array<{ team: 'team-a' | 'team-b'; seconds: number }>;
  acceptedAnswers: string[];
  firstSubmittedAnswer: string;
  stealSubmittedAnswer: string;
  caption?: string;
  outcome: {
    songCount: 3;
    bids: Array<{ team: 'team-a' | 'team-b'; seconds: number }>;
    finalBidSeconds: 3;
    auctionWinner: 'team-a';
    firstAnswerTeam: 'team-a';
    firstAnswerFailed: true;
    stealTeam: 'team-b';
    stolen: true;
    firstCorrectReward: number;
    stealReward: number;
    points: { 'team-a': 0; 'team-b': number };
    reason: 'first-note.auction-steal';
  };
}

export interface StoredLaTahriqhaTutorialScenario {
  kind: 'la-tahriqha';
  version: 1;
  prompt: string;
  dishWindowSeconds: number;
  dishes: Array<{
    id: string;
    name: string;
    ingredients: Array<{ id: string; label: string; correct: boolean }>;
    teamASelection: string[];
    teamBSelection: string[];
  }>;
  captainRotation: { teamA: string[]; teamB: string[] };
  caption?: string;
  outcome: {
    dishCount: 3;
    dishResults: Array<{
      dishIndex: number;
      dishId: string;
      dishName: string;
      captains: { teamA: string; teamB: string };
      teamA: {
        selected: string[];
        correctIds: string[];
        wrongIds: string[];
        points: number;
        burned: boolean;
        perfect: boolean;
        understaffed: boolean;
      };
      teamB: {
        selected: string[];
        correctIds: string[];
        wrongIds: string[];
        points: number;
        burned: boolean;
        perfect: boolean;
        understaffed: boolean;
      };
    }>;
    finalTotals: { 'team-a': number; 'team-b': number };
    winnerTeam: 'team-a' | 'team-b' | null;
    tie: boolean;
    matchPointDelta: 0 | 1;
    reason: 'la-tahriqha.challenge-win';
  };
}

export interface StoredOddPieceV2TutorialScenario {
  kind: 'odd-piece';
  version: 2;
  prompt: string;
  targetVehicleIdentity: string;
  targetVehicleLabel: string;
  intruderVehicleIdentity: string;
  intruderVehicleLabel: string;
  intruderPartIdentity: string;
  intruderPartLabel: string;
  modifiedImage: OddPieceHotspotImage;
  originalImage: OddPieceHotspotImage;
  tutorialRevealMode?: 'original-comparison' | 'hotspot-detail';
  tutorialMediaDisclosure?: string;
  team1Tap?: { x: number; y: number };
  team2Tap?: { x: number; y: number };
  hotspot: { polygon: Array<{ x: number; y: number }>; tolerance: number };
  wrongPoint: { x: number; y: number };
  correctPoint: { x: number; y: number };
  caption?: string;
  outcome: {
    firstClaimTeam: 'team-a';
    firstClaimPieceId: string;
    firstClaimCorrect: false;
    handoffTeam: 'team-b';
    secondClaimPieceId: string;
    secondClaimCorrect: true;
    winnerTeam: 'team-b';
    points: { 'team-a': 0; 'team-b': 1 };
    matchPointDelta: 1;
    intruderPieceId: string;
    targetVehicleLabel: string;
    targetReveal: { imageUrl: string; altText: string };
    puzzleCount: 3;
    reason: 'odd-piece.claim-handoff';
  };
}

export type StoredOddPieceTutorialScenario = StoredOddPieceV2TutorialScenario;

/**
 * «خمّن المخفي»: the editor picks the hidden animal and the guesses; every other
 * field is derived on the server from the live animal list, in the exact
 * shapes the game's own table projects (`rowsJson`, `cluesJson`,
 * `columnsJson`), so the explainer and the match draw from one screen.
 */
export interface StoredQassaAtharTutorialScenario {
  kind: 'qassa-athar';
  version: 1;
  hiddenAnimalId: string;
  guesses: Array<{ team: 'team-a' | 'team-b'; animalId: string }>;
  caption?: string;
  columns: Array<{
    key: string;
    labelAr: string;
    kind: QassaAtharColumnKind;
  }>;
  hiddenAnimalNameAr: string;
  rows: Array<{
    kind: 'guess';
    guessNumber: number;
    team: 'team-a' | 'team-b';
    animalId: string;
    nameAr: string;
    correct: boolean;
    cells: QassaAtharCell[];
  }>;
  /** Everything the table had established before the winning guess. */
  clues: QassaAtharClue[];
  outcome: {
    winnerTeam: 'team-a' | 'team-b';
    guessNumber: number;
    points: number;
    matchPointDelta: number;
    reason: 'qassa-athar.found';
  };
}

/** «رسالة من المسافر»: one traveller round, and what the rules made of it. */
export interface StoredTravelCallTutorialScenario {
  kind: 'travel-call';
  version: 1;
  place: {
    mapKey: string;
    name: string;
    country: string;
    lat: number;
    lng: number;
    photoUrl: string;
    forbidden: Array<{ label: string; forms: string[] }>;
  };
  travellers: Array<{
    team: 'team-a' | 'team-b';
    messages: string[];
    /** The message a forbidden word stopped. */
    blocked?: string;
    pin: { lat: number; lng: number };
  }>;
  caption?: string;
  outcome: {
    teams: Array<{
      team: 'team-a' | 'team-b';
      km: number;
      basePoints: number;
      penalty: number;
      points: number;
      blockedWord: string | null;
    }>;
    winnerTeam: 'team-a' | 'team-b' | null;
    reason: 'travel-call.closest-pin';
  };
}

export type StoredTutorialScenario =
  | StoredRyoTutorialScenario
  | StoredClosestTutorialScenario
  | StoredBombTutorialScenario
  | StoredOneClueTutorialScenario
  | StoredEkshifniTutorialScenario
  | StoredTop5TutorialScenario
  | StoredComboTutorialScenario
  | StoredMarhalaTutorialScenario
  | StoredLaqathaTutorialScenario
  | StoredFirstNoteTutorialScenario
  | StoredLaTahriqhaTutorialScenario
  | StoredOddPieceTutorialScenario
  | StoredQassaAtharTutorialScenario
  | StoredTravelCallTutorialScenario;

/** Uniform issue shape for every validation and readiness surface. */
export interface WorldContentIssue {
  code: string;
  message: string;
  details?: Record<string, unknown>;
}

export type ReadinessLevel = 'ready' | 'limited' | 'not_ready';

export interface ReadinessReport {
  readiness: ReadinessLevel;
  /** Issues that block activation. */
  blockers: WorldContentIssue[];
  /** Issues that permit activation but should be surfaced to the admin. */
  warnings: WorldContentIssue[];
}

export function buildReadinessReport(
  blockers: WorldContentIssue[],
  warnings: WorldContentIssue[] = [],
): ReadinessReport {
  return {
    readiness: blockers.length
      ? 'not_ready'
      : warnings.length
        ? 'limited'
        : 'ready',
    blockers,
    warnings,
  };
}
