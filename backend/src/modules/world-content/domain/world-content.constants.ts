import { CLIP_MAX_DURATION_MS } from '../../../common/uploads/mp4-clip';

/**
 * Domain vocabulary for the World Content architecture
 * (World -> Scope -> ChallengeType -> ContentItem).
 *
 * Every rule the roadmap states as a number lives here as a named constant so
 * board composition, readiness, and match selection never restate a literal.
 */

import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';

export enum WorldContentStatus {
  DRAFT = 'draft',
  ACTIVE = 'active',
  ARCHIVED = 'archived',
}

export enum ContentItemStatus {
  DRAFT = 'draft',
  READY = 'ready',
  ARCHIVED = 'archived',
}

export enum ChallengeFamily {
  SIGNATURE = 'signature',
  RYO = 'ryo',
  COOP = 'coop',
  RELATIONAL = 'relational',
}

export enum ChallengeItemStructure {
  /** Three discrete items played in sequence. */
  DISCRETE_TRIPLE = 'discrete_triple',
  /** One continuous unit that still consumes a three-item slot budget. */
  CONTINUOUS = 'continuous',
}

export enum ChallengeAnswerMode {
  RYO = 'ryo',
  MULTIPLE_CHOICE = 'multiple_choice',
  CLOSEST = 'closest',
  MATCH = 'match',
  VOTE = 'vote',
  SPLIT = 'split',
  TOP_5 = 'top_5',
  /** القطعة الدخيلة: one photograph of a real vehicle with one part swapped in; the team points at it. */
  ODD_PIECE = 'odd_piece',
  /** Progressive five-clue wrapper; ContentItems keep a MATCH answer payload. */
  ONE_CLUE = 'one_clue',
  /**
   * "ركّبها" wraps a machine-checkable prompt the way RYO does: the mechanic
   * supplies the private split, and the item keeps whichever answer contract it
   * already had.
   */
  RAKKIBHA = 'rakkibha',
  /**
   * Movies Signature "القطها": a five-clue race whose ContentItems keep a MATCH
   * answer payload; each clue may be text, image, or audio.
   */
  LAQATHA = 'laqatha',
  /** Music Signature auction; ContentItems retain a MATCH answer payload. */
  FIRST_NOTE = 'first_note',
  /**
   * Celebrities Signature "اكشفني": six authored reveal regions over one
   * celebrity image. The mechanic owns the regions; the ContentItem keeps the
   * MATCH answer payload that names the celebrity.
   */
  EKSHIFNI = 'ekshifni',
  /**
   * Food Signature "لا تحرقها": eight ingredient cards per dish, of which five
   * are canonically correct. The five correct ingredients *are* the answer, so
   * the item carries no free-text answer payload at all — the same shape القطعة
   * الدخيلة uses, for the same reason.
   */
  LA_TAHRIQHA = 'la_tahriqha',
  /**
   * Countries Signature «رسالة من المسافر»: one hidden place per item. The
   * position is the answer, so the item carries no free-text answer payload.
   */
  TRAVEL_CALL = 'travel_call',
  /**
   * «كشكول» Signature «رسمسح»: one word, drawn live while a rival erases it. The
   * word lives in the mechanic payload, where nothing public reads it.
   */
  ERASER = 'eraser',
  /**
   * Puzzles Signature: a 3×3 board played through puzzles. The item keeps its
   * own answer contract — the mechanic only needs a binary verdict from it.
   */
  MOVING_XO = 'moving_xo',
}

/** A generic board position. Gameplay meaning comes from its Challenge Type. */
export enum WorldChallengeSlotKey {
  SLOT_1 = 'slot_1',
  SLOT_2 = 'slot_2',
  SLOT_3 = 'slot_3',
  SLOT_4 = 'slot_4',
}

export const WORLD_BOARD_SLOT_KEYS: readonly WorldChallengeSlotKey[] = [
  WorldChallengeSlotKey.SLOT_1,
  WorldChallengeSlotKey.SLOT_2,
  WorldChallengeSlotKey.SLOT_3,
  WorldChallengeSlotKey.SLOT_4,
];

export enum ContentMediaType {
  NONE = 'none',
  IMAGE = 'image',
  AUDIO = 'audio',
  VIDEO = 'video',
}

export enum VoteConsensusRule {
  EXACT = 'exact',
  MAJORITY = 'majority',
  TEAM_MATCH = 'team_match',
}

/** Every World board has exactly four generic positions. */
export const WORLD_BOARD_SLOT_COUNT = 4;

/** Items per challenge slot (roadmap 3.3). Pacing only; not enforced here. */
export const CHALLENGE_ITEMS_PER_SLOT = 3;

/** Match-level selection (roadmap 3). */
export const MATCH_WORLD_SELECTION_COUNT = 3;
export const MATCH_MINIMUM_RELATIONAL_CHALLENGE_COUNT = 1;

/**
 * "أفضل 5" (top-5): ten names on screen, five real ranked ones and five that
 * are not. Since 2026-12-31 it is played as «ازرعوا الفخ».
 */
export const TOP5_SLUG = 'top-5';
/**
 * The content shape's stored name. It outlived the rules it was named after:
 * every live item carries it, so it stays.
 */
export const TOP5_VARIANT = 'keep-or-give';
/** Every Top 5 challenge plays exactly this many entries. */
export const TOP5_ENTRY_COUNT = 10;
/** Exactly five of them carry an authoritative rank. */
export const TOP5_RANKED_COUNT = 5;
/** The ranks those five must hold, exactly once each. */
export const TOP5_RANKS: readonly number[] = [1, 2, 3, 4, 5];
/** The remaining five are the wrong names. */
export const TOP5_TRAP_COUNT = TOP5_ENTRY_COUNT - TOP5_RANKED_COUNT;
/** The topics every challenge plays, and the third that settles a level one. */
export const TOP5_TOPIC_COUNT = 2;
export const TOP5_MAX_TOPIC_COUNT = 3;
/** The traps each team plants on every topic. */
export const TOP5_TRAPS_PER_TEAM = 3;
/** The most cards one team may hold; both teams always end with five. */
export const TOP5_TEAM_PLACES = TOP5_ENTRY_COUNT / 2;
/** Seconds one team has to decide keep-or-give on the card in front of it. */
/** Each card waits this long; on expiry it stays with the team deciding it. */
export const TOP5_TURN_SECONDS = Number(process.env.TOP5_TURN_SECONDS ?? 30);

/** «اقرأ خصمك», the one challenge that plays a video clip before its question. */
export const READ_YOUR_OPPONENT_SLUG = 'read-your-opponent';
/** Where the clip upload stores its files, and so where a clip must come from. */
export const CONTENT_VIDEO_DIRECTORY = [
  'world-content',
  'content-items',
  'video',
];
/** The longest clip a question may open with. */
export const RYO_CLIP_MAX_DURATION_MS = CLIP_MAX_DURATION_MS;
export const isRyoClipDuration = (value: unknown): value is number =>
  typeof value === 'number' &&
  Number.isInteger(value) &&
  value > 0 &&
  value <= RYO_CLIP_MAX_DURATION_MS;

/**
 * "ركّبها" — asymmetric visual assembly. Each puzzle has one private reference
 * view and two-or-three private candidate views; exactly one candidate holder
 * owns the matching piece, and the team races another team by describing what
 * each privately sees and selecting the correct candidate.
 */
export const RAKKIBHA_SLUG = 'rakkibha';
export const RAKKIBHA_VARIANT = 'visual-assembly';
/** Exactly three puzzles per challenge launch. */
export const RAKKIBHA_ITEM_COUNT = 3;
/** Two or three connected players per team; no solo and no four in V1. */
export const RAKKIBHA_TEAM_SIZES = [2, 3] as const;
/** A wrong answer locks that team's input for exactly this long. */
export const RAKKIBHA_LOCK_MS = 5_000;
/**
 * The whole race. Derived from the Co-op family budget (45s per item) across the
 * three puzzles rather than invented: 3 x 45 = 135.
 */
export const RAKKIBHA_TIMER_SECONDS = 135;

/**
 * Mechanics that are switched off: their source, plugin, launcher and tests stay,
 * but nothing new may enter them — no board slot is ready while it holds one, no
 * Match launches one, and an author is not offered one. A runtime already started
 * still resolves.
 *
 * ركّبها — owner decision, 2026-12-05: «ركّبها خلاص تكنسلت لا تسوي فيها شي ،
 * اعزلها عن الكود بس لاتحذفها ممكن بعدين نستفيد منها». Production carries it
 * under the legacy ChallengeType slug `distributed-information`, so both are
 * listed. To switch it back on, delete its two entries here and the matching
 * entries in the frontend's `RETIRED_MECHANIC_KEYS` (challenge-identity.ts).
 * The flip does not restore three hand-edited spots; put ركّبها back there too
 * if the product still wants it: `frontend/src/app/worlds/page.tsx:28` (the
 * signature sentence), `how-to-play-details.tsx:292` (the same sentence), and
 * `product-visuals.tsx:38` (the mockup tile, now اكشفني).
 */
export const RETIRED_MECHANIC_SLUGS: readonly string[] = [
  // ركّبها, retired 2026-12-05.
  RAKKIBHA_SLUG,
  'distributed-information',
];

/** Exact match, like the launcher registry: no slug is normalised into another. */
export function isRetiredMechanic(slug: string): boolean {
  return RETIRED_MECHANIC_SLUGS.includes(slug);
}

/** "بدليل واحد": a core mechanic that wraps deterministic text matching. */
export const ONE_CLUE_SLUG = 'one-clue';
/** The Anime Signature: two Runs of four rising-stage questions. */
export const COMBO_SLUG = 'combo';

export const BOMB_SLUG = 'bomb';

/** Puzzles Signature: a 3×3 board played through fresh puzzles on demand. */
export const MOVING_XO_SLUG = 'moving-xo';

/**
 * Animals special challenge «خمّن المخفي»: a hidden animal found through a
 * shared table of clues. It plays from a reviewed list in code and consumes no
 * content items.
 */
export const QASSA_ATHAR_SLUG = 'qassa-athar';

/**
 * The two binary answer contracts Moving XO can consume (§23.11 V1).
 *
 * This list is shared by READY enforcement, runtime compatibility and the
 * contract drift spec. Keeping the enum values here makes the compatibility
 * map below a projection of the canonical list instead of a second mutable
 * declaration.
 */
export const MOVING_XO_AUTHORING_ANSWER_MODES = [
  ChallengeAnswerMode.MATCH,
  ChallengeAnswerMode.MULTIPLE_CHOICE,
] as const;

/** The six approved forward Puzzles Scope slugs. */
export const FORWARD_PUZZLE_SCOPE_SLUGS = [
  'observation-illusions',
  'wordplay-letters',
  'numbers-estimation',
  'assembly-rotation',
  'paths-motion',
  'spot-the-error',
] as const;

/** Scopes whose puzzle is definitionally visual and requires resolved media. */
export const VISUAL_PUZZLE_SCOPE_SLUGS = [
  'observation-illusions',
  'assembly-rotation',
  'paths-motion',
] as const;

export const MARHALA_SLUG = 'marhala';
/** المرحلة's multiple-choice items carry exactly four authored options. */
export const MARHALA_OPTION_COUNT = 4;
/**
 * Transition: while المرحلة's ChallengeType answer mode stays MATCH it consumes
 * both its legacy typed items and the new multiple-choice ones. Consulted only
 * where the type slug is MARHALA_SLUG. Never widen
 * ANSWER_MODE_COMPATIBLE_ITEM_MODES[MATCH]: Bomb and the other MATCH mechanics
 * would start drawing multiple-choice items.
 */
export const MARHALA_CONSUMABLE_ITEM_MODES: readonly ChallengeAnswerMode[] = [
  ChallengeAnswerMode.MATCH,
  ChallengeAnswerMode.MULTIPLE_CHOICE,
];
/** Cars Signature: القطعة الدخيلة. */
export const ODD_PIECE_SLUG = 'odd-piece';
export const ONE_CLUE_ITEM_COUNT = 3;
export const ONE_CLUE_STAGE_SECONDS = 7;
export const ONE_CLUE_VALUES = [5, 4, 3, 2, 1] as const;

/** Movies Signature: القطها. */
export const LAQATHA_SLUG = 'laqatha';
/** Exactly three movie questions per challenge launch. */
export const LAQATHA_ITEM_COUNT = 3;
/** Reward per revealed clue, hardest (5) to easiest (1). */
export const LAQATHA_VALUES = [5, 4, 3, 2, 1] as const;
/** A new clue becomes available every ten seconds. */
export const LAQATHA_REVEAL_SECONDS = 10;
/** The player who claims gets twenty-five seconds to submit the movie title. */
export const LAQATHA_CLAIM_SECONDS = 25;
/** A resolved movie's reveal holds this long before play moves on by itself. */
export const LAQATHA_REVEAL_HOLD_SECONDS = 20;

/**
 * Celebrities Signature: اكشفني.
 *
 * Transliterated like every other Arabic-named mechanic in the catalog
 * (`marhala`, `laqatha`, `rakkibha`), so the runtime key reads the same way the
 * room says it.
 */
export const EKSHIFNI_SLUG = 'ekshifni';
/** Exactly three celebrity images per challenge launch. */
export const EKSHIFNI_ITEM_COUNT = 3;
/** Exactly six authored reveal regions per image. */
export const EKSHIFNI_REGION_COUNT = 6;
/**
 * What an image is worth as regions come off it: 5 before any reveal, then one
 * point per reveal down to a floor of 1.
 *
 * The floor is the point of the sixth region — it stays revealable after the
 * value has bottomed out, so a team can still buy information it cannot pay for
 * twice.
 */
export const EKSHIFNI_VALUES = [5, 4, 3, 2, 1] as const;
/**
 * The authored role of each region, in authoring order.
 *
 * These are content-authoring vocabulary and are **never** player-facing: the
 * runtime projects neutral numbers 1..6, because the role of a region is itself
 * a clue about the celebrity.
 */
export const EKSHIFNI_REGION_ROLES = [
  'eyes',
  'hair-head',
  'mouth-facial-hair',
  'outfit',
  'background',
  'distinctive-detail',
] as const;
export type EkshifniRegionRole = (typeof EKSHIFNI_REGION_ROLES)[number];
/**
 * Technical safety timeout for one image, in seconds.
 *
 * **Not a Product balance rule.** اكشفني has no designed answer clock; this
 * exists only so the canonical runtime lifecycle converges when a room stalls,
 * and it is deliberately long enough never to be part of play. Tune it as
 * playtest configuration, not as design.
 */
export const EKSHIFNI_IMAGE_SAFETY_SECONDS = 180;

/**
 * Food Signature: لا تحرقها.
 *
 * Transliterated like every other Arabic-named mechanic in the catalog
 * (`marhala`, `laqatha`, `rakkibha`, `ekshifni`), so the runtime key reads the
 * way the room says it.
 */
export const LA_TAHRIQHA_SLUG = 'la-tahriqha';
/** Exactly three dishes per challenge launch; one ContentItem is one dish. */
export const LA_TAHRIQHA_DISH_COUNT = 3;
/** Exactly eight ingredient cards per dish. */
export const LA_TAHRIQHA_INGREDIENT_COUNT = 8;
/** Five of the eight belong in the dish. */
export const LA_TAHRIQHA_CORRECT_COUNT = 5;
/** The other three are plausible, which is what makes the choice a choice. */
export const LA_TAHRIQHA_DISTRACTOR_COUNT = 3;
/** A team must commit to at least three ingredients for the dish to count. */
export const LA_TAHRIQHA_MIN_SELECTION = 3;
/** And may never lock more than five: five correct picks is the full dish (a typed dish may hold more true ingredients, §10.2). */
export const LA_TAHRIQHA_MAX_SELECTION = 5;
/**
 * The extra paid for naming the exact recipe.
 *
 * Three correct is worth three and four is worth four, so the ladder is flat
 * until the last card: five correct pays 5 + 2 = 7. That step is the mechanic —
 * the fifth ingredient is the only one that buys more than it costs, and it is
 * also the one most likely to burn the dish.
 */
export const LA_TAHRIQHA_PERFECT_BONUS = 2;
/**
 * The baseline dish window, in seconds.
 *
 * Product baseline, not a hard-coded rule: an authored dish may carry its own
 * `timerSeconds`, and this is only what a dish that says nothing gets.
 */
export const LA_TAHRIQHA_DEFAULT_DISH_SECONDS = 30;

/** The window for one typed dish: the captain types, so it gets longer than the card baseline. */
export const LA_TAHRIQHA_TYPED_DISH_SECONDS = 60;

/**
 * Kitchen staples every dish quietly assumes, and the common spices. Naming one proves nothing about
 * the dish and can never be one of its five, so a typed pick of one is refused
 * rather than burned. Stored as `normalizeAnswer` forms because pantry keys
 * (the Food answer library's canonicalKeys) are compared in that form.
 */
export const LA_TAHRIQHA_STAPLE_KEYS: readonly string[] = [
  'ملح',
  'ماء',
  'زيت',
  'سمن',
  'زبدة',
  'سكر',
  'فلفل أسود',
  'بهارات مشكلة',
  'بصل',
  'ثوم',
  // Common spices and flavourings (owner, 2026-12-27): in so many dishes that
  // one fixed set of them filled most of a Scope. Refused in every dish alike,
  // so a refusal never says whether this dish has it.
  'قرفة',
  'هيل',
  'كمون',
  'كركم',
  'قرنفل',
  'زنجبيل',
  'بابريكا',
  'ورق غار',
  'كزبرة',
  'كزبرة ناشفة',
  'فلفل حار',
  'شطة',
  'ليمون',
  'مرق',
].map((staple) => normalizeAnswer(staple));

/** Refusal copy for a staple or common-spice pick. */
export const LA_TAHRIQHA_STAPLE_MESSAGE_AR =
  'هذا يدخل في أطباق كثيرة، اختر غيره';

/**
 * Near-same ingredients (owner, 2026-12-27): a team may hold one of a group,
 * and the reveal shows a group once. A general word is paired with each of its
 * kinds rather than grouped with all of them, so «جبن» is the same pick as
 * «جبن موزاريلا» while موزاريلا and بارميزان stay two different ingredients.
 */
export const LA_TAHRIQHA_NEAR_SAME_GROUPS: readonly (readonly string[])[] = [
  ['لحم', 'لحم غنم', 'لحم بقر', 'لحم مفروم', 'لحم حاشي'],
  ['طماطم', 'صلصة طماطم'],
  ['زبادي', 'لبن'],
  ['دقيق', 'دقيق بر', 'دقيق ذرة', 'عجين'],
  ['كريمة', 'قشطة'],
  ['قمح', 'جريش'],
  ...['رقاق', 'تورتيلا'].map((kind) => ['خبز', kind]),
  ...[
    'جبن موزاريلا',
    'جبن بارميزان',
    'جبن شيدر',
    'جبن كريمي',
    'جبن فيتا',
    'جبن أبيض',
    'جبن حلوم',
    'جبن قشقوان',
    'جبن جودة',
    'جبن بري',
    'جبن قريش',
    'ريكوتا',
  ].map((kind) => ['جبن', kind]),
  ...['لوز', 'صنوبر', 'كاجو', 'جوز', 'فستق', 'بندق', 'بيكان', 'فول سوداني'].map(
    (kind) => ['مكسرات', kind],
  ),
].map((group) => group.map((key) => normalizeAnswer(key)));

/** Refusal copy for a pick near-same to one the team already holds. */
export const LA_TAHRIQHA_NEAR_SAME_MESSAGE_AR = 'اخترتوا مثله، اختر غيره';

/** Refusal copy for an ingredient already named in the dish title. */
export const LA_TAHRIQHA_NAME_KEY_MESSAGE_AR = 'مذكور في اسم الطبق، اختر غيره';

/** Refusal copy for a real but non-essential ingredient of the dish. */
export const LA_TAHRIQHA_EXTRA_KEY_MESSAGE_AR =
  'هذا مو أساسي في الطبق، اختر غيره';

/** Countries Signature: «رسالة من المسافر». */
export const TRAVEL_CALL_SLUG = 'travel-call';
/** Three rounds per launch; one ContentItem is one place. */
export const TRAVEL_CALL_ROUND_COUNT = 3;
/** What a round asks for: a whole country, or one landmark in a famous one. */
export const TRAVEL_CALL_ANSWERS = ['country', 'landmark'] as const;
export type TravelCallAnswer = (typeof TRAVEL_CALL_ANSWERS)[number];
/** The character's messages per place, hard to easy. */
export const TRAVEL_CALL_CLUE_COUNT = 3;
export const TRAVEL_CALL_MIN_FORBIDDEN = 3;
export const TRAVEL_CALL_MAX_FORBIDDEN = 5;
/** Traveller form: the whole round. */
export const TRAVEL_CALL_ROUND_SECONDS = 45;
/** Character form: one clue every 12 s, and 12 s after the last. */
export const TRAVEL_CALL_CLUE_SECONDS = 12;
export const TRAVEL_CALL_REVEAL_HOLD_SECONDS = 10;
/** How long a traveller who dropped has to be back before a teammate goes. */
export const TRAVEL_CALL_TAKEOVER_SECONDS = 5;
/** What a traveller may write in one round. */
export const TRAVEL_CALL_MAX_MESSAGES = 5;
export const TRAVEL_CALL_MESSAGE_CHARACTERS = 60;
/** The same words again this soon are one message sent twice by the network. */
export const TRAVEL_CALL_REPEAT_SECONDS = 3;
/** How long a round waits for each team's second player, and how often it looks. */
export const TRAVEL_CALL_GATHER_SECONDS = 15;
export const TRAVEL_CALL_GATHER_CHECK_SECONDS = 3;
/** The longest the clock waits for the two travellers' photos. */
export const TRAVEL_CALL_BRIEFING_SECONDS = 10;
/** How long a round waits for رائد to read what the players wrote. */
export const TRAVEL_CALL_READING_SECONDS = 10;
/** A round that turns gives its players this long to see that it has. */
export const TRAVEL_CALL_TURN_SECONDS = 4;
export const TRAVEL_CALL_DESCRIBE_REVEAL_SECONDS = 14;

/** «كشكول» Signature: «رسمسح». */
export const ERASER_SLUG = 'eraser';
/** Teams alternate, so each draws twice. */
export const ERASER_ROUND_COUNT = 4;
/** The drawer picks one of two. */
export const ERASER_WORDS_PER_ROUND = 2;
export const ERASER_WORD_COUNT = ERASER_ROUND_COUNT * ERASER_WORDS_PER_ROUND;
export const ERASER_CHOICE_SECONDS = 12;
/** With a character drawing there is nothing to pick; the room only reads it. */
export const ERASER_CHARACTER_READY_SECONDS = 4;
export const ERASER_ROUND_SECONDS = 60;
/** The last second that pays 3, then 2. Later pays 1. */
export const ERASER_THREE_POINT_SECONDS = 25;
export const ERASER_TWO_POINT_SECONDS = 45;
/**
 * When the room sees the word's first letter and how long the word is, both
 * for the first time. `null` gives no hint at all.
 */
export const ERASER_LETTER_SECONDS: number | null = 55;
export const ERASER_TAKEOVER_SECONDS = 8;
/** A drawer lost later than this is not replaced: the drawing goes on. */
export const ERASER_RESTART_SECONDS = 15;
export const ERASER_REVEAL_HOLD_SECONDS = 12;
export const ERASER_GATHER_SECONDS = 15;
export const ERASER_GATHER_CHECK_SECONDS = 3;
export const ERASER_GUESS_CHARACTERS = 40;
/** Two guesses of one player are at least this far apart. */
export const ERASER_GUESS_GAP_MS = 400;
/** An end found later than this means the server was away for part of it. */
export const ERASER_INTERRUPTED_SECONDS = 5;
export const ERASER_WORD_CHARACTERS = 30;
export const ERASER_DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type EraserDifficulty = (typeof ERASER_DIFFICULTIES)[number];

/** Music Signature: من أول نغمة. */
export const FIRST_NOTE_SLUG = 'first-note';
export const FIRST_NOTE_ITEM_COUNT = 3;
export const FIRST_NOTE_MIN_BID_SECONDS = 1;
/**
 * The lowest an *opening* bid may go.
 *
 * Without it, a team that does not recognise the artist can open at the
 * minimum and end the auction before its opponent ever bids: nobody can
 * outbid 1, the clip is a second long, and a song the opponent would have
 * won becomes nothing for either side. That denial costs the opener nothing,
 * which makes it the correct play whenever they are ignorant — and the
 * auction stops being about how few seconds you need. An opening bid is an
 * invitation to compete, so it may not also be a door closing.
 */
export const FIRST_NOTE_OPENING_MIN_BID_SECONDS = 8;
export const FIRST_NOTE_MAX_BID_SECONDS = 15;
/**
 * How long a team has to answer once its clip has ended, and the same again
 * for a steal after its own clip (owner decision 2026-12-26).
 */
export const FIRST_NOTE_ANSWER_SECONDS = 60;
/**
 * How long a resolved song's reveal holds before play moves on by itself.
 *
 * A reveal hold, not the answer clock above. The navigator's phone or the host
 * can move on sooner.
 */
export const FIRST_NOTE_REVEAL_HOLD_SECONDS = Number(
  process.env.FIRST_NOTE_REVEAL_HOLD_SECONDS ?? 20,
);

export type ContentPattern =
  | 'generic'
  | 'top_5'
  | 'rakkibha'
  | 'one_clue'
  | 'odd_piece'
  | 'laqatha'
  | 'first_note'
  | 'ekshifni'
  | 'la_tahriqha'
  | 'travel_call'
  | 'eraser';

/** Mechanic-owned authoring structure, distinct from its answer contract. */
export function contentPatternForChallengeAnswerMode(
  mode: ChallengeAnswerMode,
): ContentPattern {
  if (mode === ChallengeAnswerMode.TOP_5) return 'top_5';
  if (mode === ChallengeAnswerMode.RAKKIBHA) return 'rakkibha';
  if (mode === ChallengeAnswerMode.ONE_CLUE) return 'one_clue';
  if (mode === ChallengeAnswerMode.ODD_PIECE) return 'odd_piece';
  if (mode === ChallengeAnswerMode.LAQATHA) return 'laqatha';
  if (mode === ChallengeAnswerMode.FIRST_NOTE) return 'first_note';
  if (mode === ChallengeAnswerMode.EKSHIFNI) return 'ekshifni';
  if (mode === ChallengeAnswerMode.LA_TAHRIQHA) return 'la_tahriqha';
  if (mode === ChallengeAnswerMode.TRAVEL_CALL) return 'travel_call';
  if (mode === ChallengeAnswerMode.ERASER) return 'eraser';
  // Moving XO is deliberately absent: it owns no authoring structure. Its items
  // are ordinary match / multiple_choice content, so they stay `generic` and the
  // mechanic adds no second content shape.
  return 'generic';
}

/**
 * Per-item pacing budget per family (roadmap 3.4). A mechanic inherits its
 * family's timer instead of an author inventing one; Signature mechanics define
 * their own pacing, so they have no default.
 */
export const FAMILY_DEFAULT_TIMER_SECONDS: Readonly<
  Record<ChallengeFamily, number | null>
> = {
  [ChallengeFamily.SIGNATURE]: null,
  [ChallengeFamily.RYO]: 25,
  [ChallengeFamily.COOP]: 45,
  [ChallengeFamily.RELATIONAL]: 25,
};

/**
 * Families are only allowed to declare answer modes that the family can
 * actually resolve automatically (roadmap 6.5). Signature mechanics declare
 * their own structure, so every mode stays open to them.
 */
export const FAMILY_ALLOWED_ANSWER_MODES: Readonly<
  Record<ChallengeFamily, readonly ChallengeAnswerMode[]>
> = {
  [ChallengeFamily.SIGNATURE]: Object.values(ChallengeAnswerMode),
  [ChallengeFamily.RYO]: [ChallengeAnswerMode.RYO],
  [ChallengeFamily.COOP]: [
    ChallengeAnswerMode.ONE_CLUE,
    ChallengeAnswerMode.RAKKIBHA,
    ChallengeAnswerMode.SPLIT,
    ChallengeAnswerMode.MATCH,
    ChallengeAnswerMode.MULTIPLE_CHOICE,
    ChallengeAnswerMode.CLOSEST,
  ],
  [ChallengeFamily.RELATIONAL]: [
    ChallengeAnswerMode.VOTE,
    ChallengeAnswerMode.MATCH,
    ChallengeAnswerMode.MULTIPLE_CHOICE,
  ],
};

/**
 * Which content answer payloads a challenge answer mode can consume. RYO wraps
 * a multiple-choice or numeric-estimate prompt (roadmap 6.1), so a plain
 * multiple-choice item is playable through an RYO challenge without being
 * rewritten.
 */
export const ANSWER_MODE_COMPATIBLE_ITEM_MODES: Readonly<
  Record<ChallengeAnswerMode, readonly ChallengeAnswerMode[]>
> = {
  [ChallengeAnswerMode.RYO]: [
    ChallengeAnswerMode.RYO,
    ChallengeAnswerMode.MULTIPLE_CHOICE,
    ChallengeAnswerMode.CLOSEST,
  ],
  [ChallengeAnswerMode.MULTIPLE_CHOICE]: [ChallengeAnswerMode.MULTIPLE_CHOICE],
  [ChallengeAnswerMode.CLOSEST]: [ChallengeAnswerMode.CLOSEST],
  [ChallengeAnswerMode.MATCH]: [ChallengeAnswerMode.MATCH],
  [ChallengeAnswerMode.VOTE]: [ChallengeAnswerMode.VOTE],
  [ChallengeAnswerMode.SPLIT]: [ChallengeAnswerMode.SPLIT],
  [ChallengeAnswerMode.TOP_5]: [ChallengeAnswerMode.TOP_5],
  [ChallengeAnswerMode.ODD_PIECE]: [ChallengeAnswerMode.ODD_PIECE],
  [ChallengeAnswerMode.ONE_CLUE]: [ChallengeAnswerMode.MATCH],
  [ChallengeAnswerMode.LAQATHA]: [ChallengeAnswerMode.MATCH],
  [ChallengeAnswerMode.FIRST_NOTE]: [ChallengeAnswerMode.MATCH],
  [ChallengeAnswerMode.EKSHIFNI]: [ChallengeAnswerMode.MATCH],
  [ChallengeAnswerMode.ERASER]: [ChallengeAnswerMode.ERASER],
  // The five correct ingredients are the answer, so the item answers in its own
  // mode rather than borrowing MATCH — exactly as القطعة الدخيلة does.
  [ChallengeAnswerMode.LA_TAHRIQHA]: [ChallengeAnswerMode.LA_TAHRIQHA],
  // The hidden position is the answer, so a place answers in its own mode.
  [ChallengeAnswerMode.TRAVEL_CALL]: [ChallengeAnswerMode.TRAVEL_CALL],
  // Moving XO needs a binary result — correct earns one board move, wrong earns
  // none — so V1 consumes only the two modes that give one. `closest` is an
  // estimate and is deliberately absent (§23.11); leaving it out of this map is
  // what keeps it out of selection, with no mechanic-specific filter anywhere.
  [ChallengeAnswerMode.MOVING_XO]: MOVING_XO_AUTHORING_ANSWER_MODES,
  [ChallengeAnswerMode.RAKKIBHA]: [
    ChallengeAnswerMode.MATCH,
    ChallengeAnswerMode.MULTIPLE_CHOICE,
    ChallengeAnswerMode.CLOSEST,
  ],
};

/**
 * Relational content survives repeated sessions because the answer changes with
 * the group (roadmap 6.4). Everything else is consumed on use.
 */
export const SESSION_REUSE_EXEMPT_FAMILIES: readonly ChallengeFamily[] = [
  ChallengeFamily.RELATIONAL,
];
