/**
 * FC card questions: the angles approved at Gate 1 (owner, 2026-12-04) for
 * video-games/fifa, as engine configuration.
 *
 * Generation policy (SCOPE_PRODUCTION_LINE.md): the model writes the question,
 * the engine composes the card picture. So the engine chooses the card, the
 * slots it hides and the answer — every answer-critical fact comes from the
 * recorded card, never from the model — and the model only words the
 * question (and, for a typed answer, lists the forms a player would type).
 * Whatever the model returns for the answer is checked here and replaced
 * where it does not hold.
 *
 * Angles (docs/content/scopes/video-games/fifa/ANGLES.md):
 *   1 masked-player-card · marhala · card-profile
 *   2 masked-player-card · bomb    · walkout          (D-119 Golds)
 *   3 card-secrets · read-your-opponent · hidden-playstyle
 *   4 card-secrets · read-your-opponent · hidden-stars
 *   5 card-secrets · read-your-opponent · hidden-position
 *   6 card-ratings · closest · hidden-stat
 *   7 card-ratings · closest · between-cards
 */
import { createHash } from 'crypto';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  FC_MASK_SETS,
  FC_STAT_ORDER,
  type FcMaskSlot,
  type FcStatSlot,
} from './fc-card-layout';
import { fcCardProblems, type FcCardRecord } from './fc-card.policy';

/** D-117: one edition only. */
export const FC_QUESTION_EDITION = 'fc27' as const;

export const FC_CARD_FAMILY_KEYS = [
  'masked-player-card',
  'card-secrets',
  'card-ratings',
] as const;
export type FcCardFamilyKey = (typeof FC_CARD_FAMILY_KEYS)[number];

export const FC_ANGLES = [
  'card-profile',
  'walkout',
  'hidden-playstyle',
  'hidden-stars',
  'hidden-position',
  'hidden-stat',
  'between-cards',
] as const;
export type FcAngle = (typeof FC_ANGLES)[number];

/** Each angle's family and the one mechanic it is generated for (D-114). */
export const FC_ANGLE_HOME: Record<
  FcAngle,
  { familyKey: FcCardFamilyKey; mechanicKey: string }
> = {
  'card-profile': { familyKey: 'masked-player-card', mechanicKey: 'marhala' },
  walkout: { familyKey: 'masked-player-card', mechanicKey: 'bomb' },
  'hidden-playstyle': {
    familyKey: 'card-secrets',
    mechanicKey: 'read-your-opponent',
  },
  'hidden-stars': {
    familyKey: 'card-secrets',
    mechanicKey: 'read-your-opponent',
  },
  'hidden-position': {
    familyKey: 'card-secrets',
    mechanicKey: 'read-your-opponent',
  },
  'hidden-stat': { familyKey: 'card-ratings', mechanicKey: 'closest' },
  'between-cards': { familyKey: 'card-ratings', mechanicKey: 'closest' },
};

export const isFcCardFamily = (
  familyKey: string | null | undefined,
): familyKey is FcCardFamilyKey =>
  (FC_CARD_FAMILY_KEYS as readonly string[]).includes(familyKey ?? '');

export const isFcAngle = (value: unknown): value is FcAngle =>
  typeof value === 'string' && (FC_ANGLES as readonly string[]).includes(value);

/** The phrasings ANGLES.md gives each angle. The model may vary them. */
export const FC_ANGLE_TEMPLATES: Record<FcAngle, readonly string[]> = {
  'card-profile': [
    'مين هذا اللاعب؟',
    'هالبطاقة لمين؟',
    'مين صاحب هالأرقام؟',
    'شالوا وجهه واسمه… عرفته؟ مين هو؟',
  ],
  walkout: ['مين هذا اللاعب؟'],
  'hidden-playstyle': [
    'وش البلاي ستايل+ اللي انشال من هالبطاقة؟',
    'هالبطاقة فيها PlayStyle+ واحد مخفي… وش هو؟',
    'وش الـPlayStyle+ اللي مميّز هالبطاقة؟',
  ],
  'hidden-stars': [
    'كم نجمة مهارات (Skill Moves) عند هالبطاقة؟',
    'قدمه الضعيفة (Weak Foot) كم نجمة؟',
    'لو بتسوي فيه مهارات… كم نجمة عنده؟',
    'يسدد بالثانية؟ كم نجمة قدمه الضعيفة؟',
  ],
  'hidden-position': [
    'وش المركز الأساسي لهالبطاقة؟',
    'لو تحطه بمركزه الأصلي في التشكيلة… وين؟',
    'المركز اللي تحت التقييم انشال. وش كان؟',
  ],
  'hidden-stat': [
    'كم {STAT} في هالبطاقة؟',
    'خانة {STAT} فاضية… كم رقمها؟',
    'قدّر {STAT} حق هالبطاقة',
    'من باقي الأرقام، كم تتوقع {STAT}؟',
  ],
  'between-cards': [
    '{STAT} حق هالبطاقة وين تجي بين {A} و{B}؟',
    '{STAT} حقه أقرب لـ{A} ولا لـ{B}؟ حط المؤشر',
    'بين {A} و{B}… كم {STAT} هالبطاقة؟',
  ],
};

/** How each stat is named to a player: Arabic word and the card's code. */
export const FC_STAT_NAMES: Record<FcStatSlot, { ar: string; code: string }> = {
  pac: { ar: 'السرعة', code: 'PAC' },
  sho: { ar: 'التسديد', code: 'SHO' },
  pas: { ar: 'التمرير', code: 'PAS' },
  dri: { ar: 'المراوغة', code: 'DRI' },
  def: { ar: 'الدفاع', code: 'DEF' },
  phy: { ar: 'البدنية', code: 'PHY' },
};

/**
 * The 30 FC27 PlayStyles (DATA.md; content-sources/video-games/fifa/
 * fc27-fullnames-playstyles.json, fut.gg 2026-12-04), key → in-game name,
 * with a rough group used only to pick tempting distractors. fut.gg shortens
 * two names («Low Driven», «Long Ball»); the card names EA prints are kept.
 */
export const FC_PLAYSTYLES: Record<
  string,
  {
    name: string;
    group: 'shooting' | 'passing' | 'control' | 'defending' | 'physical';
  }
> = {
  finesseshot: { name: 'Finesse Shot', group: 'shooting' },
  powershot: { name: 'Power Shot', group: 'shooting' },
  chipshot: { name: 'Chip Shot', group: 'shooting' },
  deadball: { name: 'Dead Ball', group: 'shooting' },
  lowdrivenshot: { name: 'Low Driven Shot', group: 'shooting' },
  precisionheader: { name: 'Precision Header', group: 'shooting' },
  acrobatic: { name: 'Acrobatic', group: 'shooting' },
  gamechanger: { name: 'Gamechanger', group: 'shooting' },
  incisivepass: { name: 'Incisive Pass', group: 'passing' },
  pingedpass: { name: 'Pinged Pass', group: 'passing' },
  longballpass: { name: 'Long Ball Pass', group: 'passing' },
  tikitaka: { name: 'Tiki Taka', group: 'passing' },
  whippedpass: { name: 'Whipped Pass', group: 'passing' },
  inventive: { name: 'Inventive', group: 'passing' },
  technical: { name: 'Technical', group: 'control' },
  rapid: { name: 'Rapid', group: 'control' },
  firsttouch: { name: 'First Touch', group: 'control' },
  trickster: { name: 'Trickster', group: 'control' },
  pressproven: { name: 'Press Proven', group: 'control' },
  intercept: { name: 'Intercept', group: 'defending' },
  block: { name: 'Block', group: 'defending' },
  jockey: { name: 'Jockey', group: 'defending' },
  slidetackle: { name: 'Slide Tackle', group: 'defending' },
  anticipate: { name: 'Anticipate', group: 'defending' },
  aerialfortress: { name: 'Aerial Fortress', group: 'defending' },
  quickstep: { name: 'Quick Step', group: 'physical' },
  relentless: { name: 'Relentless', group: 'physical' },
  enforcer: { name: 'Enforcer', group: 'physical' },
  bruiser: { name: 'Bruiser', group: 'physical' },
  longthrow: { name: 'Long Throw', group: 'physical' },
};

/** Which group a distractor may come from, nearest first. */
const PLAYSTYLE_NEAR: Record<string, readonly string[]> = {
  shooting: ['shooting', 'control', 'physical'],
  passing: ['passing', 'control', 'shooting'],
  control: ['control', 'physical', 'passing'],
  defending: ['defending', 'physical', 'passing'],
  physical: ['physical', 'control', 'defending'],
};

export const fcPlayStyleLabel = (key: string): string | undefined =>
  FC_PLAYSTYLES[key] ? `${FC_PLAYSTYLES[key].name}+` : undefined;

/**
 * Plausible wrong answers for a position, nearest first. A card's own
 * alternate positions are removed before any is offered (ANGLES.md angle 5:
 * a player who picked one could rightly say «it is printed on his card»).
 */
export const FC_POSITION_NEIGHBOURS: Record<string, readonly string[]> = {
  ST: ['CF', 'LW', 'RW', 'CAM'],
  CF: ['ST', 'CAM', 'LW', 'RW'],
  LW: ['LM', 'ST', 'RW', 'CAM'],
  RW: ['RM', 'ST', 'LW', 'CAM'],
  CAM: ['CM', 'CF', 'ST', 'LM', 'RM'],
  LM: ['LW', 'CM', 'LB', 'RM'],
  RM: ['RW', 'CM', 'RB', 'LM'],
  CM: ['CAM', 'CDM', 'LM', 'RM'],
  CDM: ['CM', 'CB', 'CAM', 'RB'],
  LWB: ['LB', 'LM', 'CB', 'RWB'],
  RWB: ['RB', 'RM', 'CB', 'LWB'],
  LB: ['LWB', 'LM', 'CB', 'RB'],
  RB: ['RWB', 'RM', 'CB', 'LB'],
  CB: ['CDM', 'LB', 'RB', 'CM'],
};

/**
 * Angle 7: two fixed reference cards per stat, chosen once (ANGLES.md),
 * never per question — so the slider's range never depends on the answer.
 * Values are read from the deck at plan time, not copied here.
 */
export const FC_STAT_REFERENCES: Record<
  FcStatSlot,
  { low: string; high: string }
> = {
  pac: { low: 'fc27:166906', high: 'fc27:231747' },
  sho: { low: 'fc27:166906', high: 'fc27:254642' },
  pas: { low: 'fc27:239085', high: 'fc27:10535' },
  dri: { low: 'fc27:166906', high: 'fc27:231747' },
  def: { low: 'fc27:231747', high: 'fc27:166906' },
  phy: { low: 'fc27:1114', high: 'fc27:239085' },
};

/**
 * ANGLES.md, open question 5 (owner has not answered): women's cards are
 * asked only in the hard band of «مين اللاعب؟». Until he answers, this is the
 * rule. cardIds: Sinclair, Prinz, Sawa, Morgan, Alexia Putellas.
 */
export const FC_IDENTITY_HARD_ONLY: readonly string[] = [
  'fc27:226359',
  'fc27:275276',
  'fc27:227006',
  'fc27:226301',
  'fc27:227203',
];

/**
 * A women's card: by the list above, or by the gender Data recorded beside
 * a fut.gg card (D-119 Golds carry `extra.gender`).
 */
export const isHardOnlyIdentity = (card: FcCardRecord): boolean =>
  FC_IDENTITY_HARD_ONLY.includes(card.cardId) ||
  (card as { extra?: { gender?: unknown } }).extra?.gender === 'female';

/**
 * Angle 2: the badges, the rating and the position must name one card only
 * among every card we hold — Prinz/Muller, Cafu/Carlos Alberto, Bogle/
 * Justin and Bonmatí/Pedri share theirs, and a walkout that two players fit
 * has no answer.
 */
export const walkoutSignature = (card: FcCardRecord): string =>
  [card.nationId, card.clubId, card.position, card.rating].join('|');

export function walkoutIsUnique(
  card: FcCardRecord,
  deck: readonly FcCardRecord[],
): boolean {
  const signature = walkoutSignature(card);
  return !deck.some(
    (other) =>
      other.cardId !== card.cardId && walkoutSignature(other) === signature,
  );
}

/** Angle 6 slider (ANGLES.md): one continuum for all six stats. */
export const FC_STAT_SLIDER = { min: 20, max: 99, step: 1 } as const;

export type FcBand = 'easy' | 'medium' | 'hard';

export type FcAnswerPlan =
  | {
      kind: 'name';
      /** Forms the engine guarantees, before the model adds any. */
      required: string[];
      /** Normalised short names that also name another card (e.g. Henry). */
      ambiguous: string[];
    }
  | {
      kind: 'choice';
      correct: string;
      /** Wrong answers the engine allows, nearest first. */
      distractorPool: string[];
      /** Fixed options (stars): no choice is left to the model. */
      fixed?: string[];
    }
  | {
      kind: 'value';
      stat: FcStatSlot;
      value: number;
      slider: {
        min: number;
        max: number;
        step: number;
        leftAnchor?: string;
        rightAnchor?: string;
      };
      references?: Array<{ cardId: string; name: string; value: number }>;
    };

export interface FcCardItemPlan {
  angle: FcAngle;
  familyKey: FcCardFamilyKey;
  mechanicKey: string;
  band: FcBand;
  cardId: string;
  card: FcCardRecord;
  hide: FcMaskSlot[];
  /** For hidden-stars: which of the two the question asks. */
  starsOf?: 'skillMoves' | 'weakFoot';
  answer: FcAnswerPlan;
  /** Answer-critical claims, each traceable to the recorded card. */
  factualClaims: string[];
  /** Engine-side facts a reviewer may need beside the item. */
  notes: Record<string, unknown>;
}

const hash = (value: string): number =>
  parseInt(createHash('sha256').update(value).digest('hex').slice(0, 8), 16);

/** The cards a question may use: FC27, Gold Rare or Icon, valid (D-112/D-117). */
export function fcQuestionDeck(cards: readonly unknown[]): FcCardRecord[] {
  return cards
    .filter((card): card is FcCardRecord => fcCardProblems(card).length === 0)
    .filter(
      (card) =>
        card.edition === FC_QUESTION_EDITION &&
        (card.rarity === 'gold-rare' || card.rarity === 'icon'),
    )
    .sort((a, b) => a.cardId.localeCompare(b.cardId));
}

/**
 * A card most of our players would know by its numbers. The FC27 set has two
 * tiers (DATA.md): 20 Icons and 3 famous Golds at 91, then 46 Golds at 76.
 * Identity and star questions need the first tier; the second is fit only
 * for estimating a number (angles 6–7).
 */
export const isRecognisable = (card: FcCardRecord): boolean =>
  card.rarity === 'icon' || card.rating >= 85;

const plusStyles = (card: FcCardRecord) =>
  card.playStyles.filter((style) => style.plus);
const ordinaryStyles = (card: FcCardRecord) =>
  card.playStyles.filter((style) => !style.plus);

/** The name a player would type, as a set of forms the engine guarantees. */
function nameForms(card: FcCardRecord, deck: readonly FcCardRecord[]) {
  const short = normalizeAnswer(card.name);
  const sharesShortName = deck.some(
    (other) =>
      other.cardId !== card.cardId && normalizeAnswer(other.name) === short,
  );
  const required = [
    ...(card.fullName?.trim() ? [card.fullName.trim()] : []),
    // «Henry» names two different FC27 cards: the short name alone is not
    // an answer that identifies one (STATUS.md, open question «Henry»).
    ...(sharesShortName ? [] : [card.name]),
  ];
  return {
    required: required.length ? required : [card.name],
    ambiguous: sharesShortName ? [short] : [],
  };
}

function pick<T>(pool: readonly T[], seed: string): T | undefined {
  return pool.length ? pool[hash(seed) % pool.length] : undefined;
}

/** Deterministic shuffle: the same seed lays the options out the same way. */
export function fcShuffle<T>(items: readonly T[], seed: string): T[] {
  return [...items]
    .map((item, index) => ({ item, key: hash(`${seed}:${index}`) }))
    .sort((a, b) => a.key - b.key)
    .map((entry) => entry.item);
}

/** The variant a slot may carry for an FC family, defaulting by mechanic. */
export function fcAngleFor(
  familyKey: string,
  mechanicKey: string,
  variantKey?: string,
): FcAngle | undefined {
  if (
    isFcAngle(variantKey) &&
    FC_ANGLE_HOME[variantKey].familyKey === familyKey
  )
    return variantKey;
  return FC_ANGLES.find(
    (angle) =>
      FC_ANGLE_HOME[angle].familyKey === familyKey &&
      FC_ANGLE_HOME[angle].mechanicKey === mechanicKey,
  );
}

export interface PlanFcCardItemInput {
  familyKey: string;
  mechanicKey: string;
  variantKey?: string;
  band: FcBand;
  deck: readonly FcCardRecord[];
  /** Stable per item: job and ordinal. */
  seed: string;
  /** `${angle}:${cardId}` already used in this batch. */
  taken: Set<string>;
}

/**
 * Chooses the card, the hidden slots and the answer for one item, or null
 * when the angle has no usable card left (or is not approved to generate).
 */
export function planFcCardItem(
  input: PlanFcCardItemInput,
): FcCardItemPlan | null {
  const angle = fcAngleFor(
    input.familyKey,
    input.mechanicKey,
    input.variantKey,
  );
  if (!angle || FC_ANGLE_HOME[angle].mechanicKey !== input.mechanicKey)
    return null;
  const deck = input.deck;
  const fresh = (pool: FcCardRecord[]) => {
    const unused = pool.filter(
      (card) => !input.taken.has(`${angle}:${card.cardId}`),
    );
    return unused.length ? unused : pool;
  };
  const choose = (pool: FcCardRecord[]) => {
    const card = pick(fresh(pool), `${input.seed}:${angle}`);
    if (card) input.taken.add(`${angle}:${card.cardId}`);
    return card;
  };
  const base = {
    angle,
    familyKey: FC_ANGLE_HOME[angle].familyKey,
    mechanicKey: input.mechanicKey,
    band: input.band,
  };
  const source = (card: FcCardRecord) => `${card.source} (read ${card.readAt})`;

  if (angle === 'card-profile') {
    const recognisable = deck.filter(isRecognisable);
    const twin = (card: FcCardRecord) =>
      recognisable.some(
        (other) =>
          other.cardId !== card.cardId &&
          other.nationId === card.nationId &&
          other.position === card.position,
      );
    const hardOnly = isHardOnlyIdentity;
    const sets = FC_MASK_SETS['who-is-the-player'];
    let pool: FcCardRecord[];
    let hide: readonly FcMaskSlot[];
    if (input.band === 'hard') {
      // Less familiar to our players with the flag left as a clue, or a
      // famous card whose flag and position it shares with another.
      pool = recognisable.filter((card) => hardOnly(card) || twin(card));
      hide = sets.hard;
    } else {
      // A flag-and-position twin is a coin toss at easy; keep it for hard.
      pool = recognisable.filter(
        (card) => !hardOnly(card) && (input.band === 'medium' || !twin(card)),
      );
      hide = input.band === 'easy' ? sets.easy : sets.medium;
    }
    const card = choose(pool);
    if (!card) return null;
    // Twins in the hard band lose the flag too: the clue that separates them
    // is the alternate-position pill or the PlayStyle+.
    const finalHide =
      input.band === 'hard' && !hardOnly(card) ? sets.medium : hide;
    const forms = nameForms(card, deck);
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [...finalHide],
      answer: { kind: 'name', ...forms },
      factualClaims: [
        `${card.cardId} is the FC27 ${card.rarity} card of ${card.fullName ?? card.name}: ${card.position} ${card.rating}, ${statLine(card)} — ${source(card)}`,
      ],
      notes: {
        fullNameRecorded: Boolean(card.fullName),
        identityTier: hardOnly(card)
          ? 'hard-only'
          : twin(card)
            ? 'twin'
            : 'open',
      },
    };
  }

  if (angle === 'walkout') {
    // Gold only (ANGLES.md): an Icon's club and league are the same for all
    // twenty and identify nobody. Women's cards stay in the hard band of
    // angle 1 until the owner answers otherwise; القنبلة has no hard band.
    const pool = deck.filter(
      (card) =>
        card.rarity === 'gold-rare' &&
        isRecognisable(card) &&
        !isHardOnlyIdentity(card) &&
        walkoutIsUnique(card, deck),
    );
    const card = choose(pool);
    if (!card) return null;
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [...FC_MASK_SETS.walkout],
      answer: { kind: 'name', ...nameForms(card, deck) },
      factualClaims: [
        `${card.cardId} is the FC27 Gold Rare card of ${card.fullName ?? card.name}: ${card.position} ${card.rating}, nation ${card.nationId}, club ${card.clubId}, league ${card.leagueId} — ${source(card)}`,
      ],
      notes: {
        fullNameRecorded: Boolean(card.fullName),
        walkoutSignature: walkoutSignature(card),
      },
    };
  }

  if (angle === 'hidden-playstyle') {
    // Exactly one PlayStyle+ on the card: with two, hiding «the» one is
    // ambiguous and the composer hides the slot whole.
    const pool = deck.filter(
      (card) =>
        isRecognisable(card) &&
        plusStyles(card).length === 1 &&
        Boolean(FC_PLAYSTYLES[plusStyles(card)[0].key]),
    );
    const card = choose(pool);
    if (!card) return null;
    const key = plusStyles(card)[0].key;
    const owned = new Set(card.playStyles.map((style) => style.key));
    const groups = PLAYSTYLE_NEAR[FC_PLAYSTYLES[key].group];
    const distractorPool = groups.flatMap((group) =>
      Object.entries(FC_PLAYSTYLES)
        .filter(([other, info]) => info.group === group && !owned.has(other))
        .map(([other]) => fcPlayStyleLabel(other)!),
    );
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [...FC_MASK_SETS['hidden-playstyle']],
      answer: {
        kind: 'choice',
        correct: fcPlayStyleLabel(key)!,
        distractorPool,
      },
      factualClaims: [
        `${card.cardId} (${card.name}) carries the PlayStyle+ ${FC_PLAYSTYLES[key].name} (${key}) — ${source(card)}`,
      ],
      notes: {
        // DATA.md: ordinary PlayStyles are still being collected. Until a
        // card carries them, a distractor could be one the player owns.
        ordinaryPlayStylesKnown: ordinaryStyles(card).length > 0,
        excludedOwned: [...owned].filter((other) => other !== key),
      },
    };
  }

  if (angle === 'hidden-stars') {
    const pool = deck.filter(
      (card) =>
        isRecognisable(card) &&
        [card.skillMoves, card.weakFoot].every((v) => v >= 2 && v <= 5),
    );
    const card = choose(pool);
    if (!card) return null;
    const starsOf =
      hash(`${input.seed}:stars`) % 2 === 0 ? 'skillMoves' : 'weakFoot';
    const value = card[starsOf];
    const label = (n: number) => `${n}★`;
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [...FC_MASK_SETS['hidden-stars']],
      starsOf,
      answer: {
        kind: 'choice',
        correct: label(value),
        distractorPool: [2, 3, 4, 5].filter((n) => n !== value).map(label),
        fixed: [2, 3, 4, 5].map(label),
      },
      factualClaims: [
        `${card.cardId} (${card.name}) has ${starsOf === 'skillMoves' ? 'Skill Moves' : 'Weak Foot'} ${value} — ${source(card)}`,
      ],
      notes: { starsOf },
    };
  }

  if (angle === 'hidden-position') {
    const pool = deck.filter(
      (card) => isRecognisable(card) && positionDistractors(card).length >= 3,
    );
    const card = choose(pool);
    if (!card) return null;
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [...FC_MASK_SETS['hidden-position']],
      answer: {
        kind: 'choice',
        correct: card.position,
        distractorPool: positionDistractors(card),
      },
      factualClaims: [
        `${card.cardId} (${card.name}) is a ${card.position} card; its alternate positions are ${card.altPositions.join(', ') || 'none'} — ${source(card)}`,
      ],
      notes: { altPositionsExcluded: card.altPositions },
    };
  }

  if (angle === 'hidden-stat') {
    const options = deck.flatMap((card) =>
      FC_STAT_ORDER.filter((stat) => hiddenStatFits(card.stats[stat])).map(
        (stat) => ({ card, stat }),
      ),
    );
    // A card not yet used in this batch first; then a stat not yet asked.
    const pool = freshOptions(options, input.taken, angle);
    const chosen = pick(pool.length ? pool : options, `${input.seed}:${angle}`);
    if (!chosen) return null;
    const { card, stat } = chosen;
    input.taken.add(`${angle}:${card.cardId}:${stat}`);
    input.taken.add(`${angle}:${card.cardId}`);
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [stat],
      answer: {
        kind: 'value',
        stat,
        value: card.stats[stat],
        slider: { ...FC_STAT_SLIDER },
      },
      factualClaims: [
        `${card.cardId} (${card.name}) has ${FC_STAT_NAMES[stat].code} ${card.stats[stat]} — ${source(card)}`,
      ],
      notes: { stat },
    };
  }

  // between-cards
  const byId = new Map(deck.map((card) => [card.cardId, card]));
  const options = deck.flatMap((card) =>
    FC_STAT_ORDER.flatMap((stat) => {
      const refs = FC_STAT_REFERENCES[stat];
      const low = byId.get(refs.low);
      const high = byId.get(refs.high);
      if (!low || !high) return [];
      if (card.cardId === low.cardId || card.cardId === high.cardId) return [];
      const min = low.stats[stat];
      const max = high.stats[stat];
      const value = card.stats[stat];
      const middle = (min + max) / 2;
      if (!(min + 2 < value && value < max - 2)) return [];
      if (Math.abs(value - middle) <= 1) return [];
      return [{ card, stat, low, high }];
    }),
  );
  const pool = freshOptions(options, input.taken, angle);
  const chosen = pick(pool.length ? pool : options, `${input.seed}:${angle}`);
  if (!chosen) return null;
  const { card, stat, low, high } = chosen;
  input.taken.add(`${angle}:${card.cardId}:${stat}`);
  input.taken.add(`${angle}:${card.cardId}`);
  return {
    ...base,
    cardId: card.cardId,
    card,
    hide: [stat],
    answer: {
      kind: 'value',
      stat,
      value: card.stats[stat],
      slider: {
        min: low.stats[stat],
        max: high.stats[stat],
        step: 1,
        leftAnchor: low.name,
        rightAnchor: high.name,
      },
      references: [
        { cardId: low.cardId, name: low.name, value: low.stats[stat] },
        { cardId: high.cardId, name: high.name, value: high.stats[stat] },
      ],
    },
    factualClaims: [
      `${card.cardId} (${card.name}) has ${FC_STAT_NAMES[stat].code} ${card.stats[stat]} — ${source(card)}`,
      `${low.cardId} (${low.name}) has ${FC_STAT_NAMES[stat].code} ${low.stats[stat]} — ${source(low)}`,
      `${high.cardId} (${high.name}) has ${FC_STAT_NAMES[stat].code} ${high.stats[stat]} — ${source(high)}`,
    ],
    notes: { stat },
  };
}

function freshOptions<T extends { card: FcCardRecord; stat: FcStatSlot }>(
  options: T[],
  taken: Set<string>,
  angle: FcAngle,
): T[] {
  const newCard = options.filter(
    ({ card }) => !taken.has(`${angle}:${card.cardId}`),
  );
  if (newCard.length) return newCard;
  return options.filter(
    ({ card, stat }) => !taken.has(`${angle}:${card.cardId}:${stat}`),
  );
}

const statLine = (card: FcCardRecord) =>
  FC_STAT_ORDER.map((stat) => `${stat.toUpperCase()} ${card.stats[stat]}`).join(
    ' · ',
  );

/** Wrong positions a card may be offered: never one printed on it. */
export function positionDistractors(card: FcCardRecord): string[] {
  const banned = new Set([card.position, ...card.altPositions]);
  return (FC_POSITION_NEIGHBOURS[card.position] ?? []).filter(
    (position) => !banned.has(position),
  );
}

/**
 * ANGLES.md angle 6: keep the stats a player has to estimate. A stat under
 * 50 is the obvious one (an attacker's DEF, a defender's SHO); over 95 sits
 * against the end of the slider; 59–60 is the slider's middle.
 */
export const hiddenStatFits = (value: number): boolean =>
  value >= 50 && value <= 95 && Math.abs(value - 59.5) > 1;

/** What the model is told about one slot. English; the question is Arabic. */
export function fcCardBrief(plan: FcCardItemPlan): string {
  const card = plan.card;
  const visible = (slot: FcMaskSlot) => !plan.hide.includes(slot);
  const lines: string[] = [];
  lines.push(
    `ENGINE CARD (the engine draws this FC27 card itself — the picture is not yours to describe; leave every image field empty): ${card.cardId} «${card.fullName ?? card.name}», ${card.rarity === 'icon' ? 'Icon' : 'Gold Rare'}, ${card.position} ${card.rating}${card.altPositions.length ? `, alt ${card.altPositions.join('/')}` : ''}, ${statLine(card)}, SM ${card.skillMoves} · WF ${card.weakFoot} · ${card.foot === 'R' ? 'Right' : 'Left'} foot, PlayStyle+ ${
      plusStyles(card)
        .map((s) => fcPlayStyleLabel(s.key) ?? s.key)
        .join(', ') || 'none'
    }.`,
  );
  lines.push(
    `REMOVED FROM THE PICTURE (left empty, D-113): ${plan.hide.join(', ')}. Everything else is visible${visible('nationFlag') ? '' : ' except the flag'}.`,
  );
  const templates = FC_ANGLE_TEMPLATES[plan.angle];
  const answer = plan.answer;
  if (plan.angle === 'card-profile' && answer.kind === 'name') {
    lines.push(
      `QUESTION: who is the player. marhalaDifficulty MUST be "${plan.band}". The prompt must not name, hint or spell the player. acceptedAnswers: the player's name as our players would type it — Arabic first (common Saudi spelling), then the Latin surname, the full name, and a well-known nickname if any. The engine adds ${answer.required.map((form) => `«${form}»`).join(', ')} itself.${answer.ambiguous.length ? ` Do NOT list the bare short name «${card.name}» on its own: another FC27 card shares it.` : ''}`,
    );
  } else if (plan.angle === 'walkout' && answer.kind === 'name') {
    lines.push(
      `QUESTION: القنبلة walkout — the prompt is fixed as «${FC_ANGLE_TEMPLATES.walkout[0]}», word for word. acceptedAnswers: the player's name as our players would type it at speed — Arabic first (common Saudi spelling), then the Latin surname and the full name. The engine adds ${answer.required.map((form) => `«${form}»`).join(', ')} itself.${answer.ambiguous.length ? ` Do NOT list the bare short name «${card.name}» on its own: another FC27 card shares it.` : ''}`,
    );
  } else if (answer.kind === 'choice') {
    const what =
      plan.angle === 'hidden-stars'
        ? plan.starsOf === 'skillMoves'
          ? 'how many Skill Moves stars the card has (ask about Skill Moves, not Weak Foot)'
          : 'how many Weak Foot stars the card has (ask about Weak Foot, not Skill Moves)'
        : plan.angle === 'hidden-position'
          ? "the card's main position (the one under the rating)"
          : 'which PlayStyle+ was removed from the card';
    lines.push(`QUESTION: ${what}. Correct option label: «${answer.correct}».`);
    if (answer.fixed) {
      lines.push(
        `OPTIONS are fixed: ${answer.fixed.map((o) => `«${o}»`).join(', ')}, in that order.`,
      );
    } else {
      lines.push(
        `OPTIONS: the correct one plus exactly three wrong ones chosen ONLY from: ${answer.distractorPool.map((o) => `«${o}»`).join(', ')}. Choose the most tempting for this card and say why in distractorRationale. Labels exactly as written.`,
      );
    }
  } else if (answer.kind === 'value') {
    const name = FC_STAT_NAMES[answer.stat];
    lines.push(
      `QUESTION: estimate the hidden ${name.code} (${name.ar}). The prompt names the stat (${name.ar} or ${name.code}) and never states the value. correctValue ${answer.value}; slider min ${answer.slider.min}, max ${answer.slider.max}, step ${answer.slider.step}, stepsFromMin ${(answer.value - answer.slider.min) / answer.slider.step}; answerBasis "reasoning"; unit "".`,
    );
    if (answer.references) {
      lines.push(
        `SLIDER: numeric-references. leftAnchor «${answer.references[0].name}» (${answer.references[0].value}), rightAnchor «${answer.references[1].name}» (${answer.references[1].value}). Put the three values in factualClaims.`,
      );
    } else {
      lines.push('SLIDER: numeric-range; leftAnchor and rightAnchor empty.');
    }
  }
  lines.push(
    `WORDING: short Saudi dialect, Western digits. Start from one of these and vary it: ${templates.map((t) => `«${t}»`).join(' / ')}.`,
  );
  return lines.join('\n    ');
}

const text = (value: unknown): string | undefined =>
  typeof value === 'string' && value.trim() ? value.trim() : undefined;

/** The prompt the model wrote, if the engine can keep it; else a template. */
export function settleFcPrompt(
  plan: FcCardItemPlan,
  written: unknown,
  seed: string,
): { prompt: string; source: 'model' | 'template'; reason?: string } {
  const fallback = (reason: string) => ({
    prompt: fillTemplate(plan, pick(templatesFor(plan), seed)!),
    source: 'template' as const,
    reason,
  });
  // القنبلة on a person: one bare, fixed question (D-023), never reworded.
  if (plan.angle === 'walkout')
    return {
      prompt: FC_ANGLE_TEMPLATES.walkout[0],
      source: 'template',
      ...(text(written) && text(written) !== FC_ANGLE_TEMPLATES.walkout[0]
        ? { reason: 'PROMPT_FIXED' }
        : {}),
    };
  const prompt = text(written);
  if (!prompt) return fallback('PROMPT_EMPTY');
  if (prompt.length > 140) return fallback('PROMPT_TOO_LONG');
  const folded = normalizeAnswer(prompt);
  const answer = plan.answer;
  const leaks: string[] =
    answer.kind === 'name'
      ? [plan.card.name, plan.card.fullName ?? '', ...answer.required]
      : answer.kind === 'choice'
        ? plan.angle === 'hidden-stars'
          ? []
          : [answer.correct.replace(/\+$/, '')]
        : [];
  if (
    leaks
      .map((leak) => normalizeAnswer(leak))
      .some((leak) => leak.length >= 2 && folded.includes(leak))
  )
    return fallback('PROMPT_STATES_ANSWER');
  if (answer.kind === 'value') {
    if (new RegExp(`(^|\\D)${answer.value}(\\D|$)`).test(prompt))
      return fallback('PROMPT_STATES_ANSWER');
    const name = FC_STAT_NAMES[answer.stat];
    const others = FC_STAT_ORDER.filter((stat) => stat !== answer.stat);
    if (!prompt.includes(name.ar) && !prompt.toUpperCase().includes(name.code))
      return fallback('PROMPT_MISSING_STAT');
    if (
      others.some(
        (stat) =>
          prompt.includes(FC_STAT_NAMES[stat].ar) ||
          prompt.toUpperCase().includes(FC_STAT_NAMES[stat].code),
      )
    )
      return fallback('PROMPT_NAMES_ANOTHER_STAT');
  }
  if (plan.angle === 'hidden-stars') {
    const skills = /مهار|skill/i.test(prompt);
    const weak = /الضعيف|weak/i.test(prompt);
    if (plan.starsOf === 'skillMoves' ? !skills || weak : !weak || skills)
      return fallback('PROMPT_ASKS_OTHER_STARS');
  }
  return { prompt, source: 'model' };
}

function templatesFor(plan: FcCardItemPlan): readonly string[] {
  const all = FC_ANGLE_TEMPLATES[plan.angle];
  if (plan.angle !== 'hidden-stars') return all;
  return all.filter((template) =>
    plan.starsOf === 'skillMoves'
      ? /مهار/.test(template)
      : /الضعيف/.test(template),
  );
}

function fillTemplate(plan: FcCardItemPlan, template: string): string {
  if (plan.answer.kind !== 'value') return template;
  const name = FC_STAT_NAMES[plan.answer.stat];
  return template
    .replace('{STAT}', `${name.ar} (${name.code})`)
    .replace('{A}', plan.answer.slider.leftAnchor ?? '')
    .replace('{B}', plan.answer.slider.rightAnchor ?? '');
}

/**
 * The options of a choice item, settled by the engine: the correct label,
 * plus the model's three wrong ones where every one is allowed, else the
 * nearest three the engine allows. Laid out by a seeded shuffle.
 */
export function settleFcOptions(
  plan: FcCardItemPlan,
  written: unknown,
  seed: string,
): {
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  source: 'model' | 'engine';
} {
  if (plan.answer.kind !== 'choice') throw new Error('not a choice item');
  const answer = plan.answer;
  const ids = ['a', 'b', 'c', 'd'];
  if (answer.fixed) {
    const options = answer.fixed.map((label, index) => ({
      id: ids[index],
      label,
    }));
    return {
      options,
      correctOptionId: options.find((o) => o.label === answer.correct)!.id,
      source: 'engine',
    };
  }
  const allowed = new Map(
    answer.distractorPool.map((label) => [foldLabel(label), label]),
  );
  const proposed = Array.isArray(written)
    ? written
        .map((option) => text((option as { label?: unknown })?.label))
        .filter((label): label is string => Boolean(label))
        .map(foldLabel)
        .filter((label) => label !== foldLabel(answer.correct))
    : [];
  const unique = [...new Set(proposed)];
  const modelOk =
    unique.length === 3 && unique.every((label) => allowed.has(label));
  const wrong = modelOk
    ? unique.map((label) => allowed.get(label)!)
    : answer.distractorPool.slice(0, 3);
  const laid = fcShuffle([answer.correct, ...wrong], seed);
  const options = laid.map((label, index) => ({ id: ids[index], label }));
  return {
    options,
    correctOptionId: options.find((o) => o.label === answer.correct)!.id,
    source: modelOk ? 'model' : 'engine',
  };
}

const foldLabel = (label: string): string =>
  label.toLowerCase().replace(/[^a-z0-9★]/g, '');

/** Typed answers: the engine's forms first, then the model's, capped. */
export function settleFcAcceptedAnswers(
  plan: FcCardItemPlan,
  written: unknown,
  cap: number,
): string[] {
  if (plan.answer.kind !== 'name') throw new Error('not a name item');
  const ambiguous = new Set(plan.answer.ambiguous);
  const seen = new Set<string>();
  const out: string[] = [];
  const add = (value: unknown) => {
    const answer = text(value);
    if (!answer || out.length >= cap) return;
    const key = normalizeAnswer(answer);
    if (!key || seen.has(key) || ambiguous.has(key)) return;
    seen.add(key);
    out.push(answer);
  };
  plan.answer.required.forEach(add);
  if (Array.isArray(written)) written.forEach(add);
  return out;
}

/** Data's per-card additions (fullName, ordinary PlayStyles), by cardId. */
export interface FcCardEnrichment {
  cardId: string;
  fullName?: string;
  playStylesOrdinary?: string[];
}

/**
 * Lays Data's additions over the stored cards without touching what the
 * card itself records: the full name, and ordinary PlayStyles as
 * `{ plus: false }` entries (never drawn; they only keep a distractor from
 * being one the player owns).
 */
export function enrichFcCards<T extends FcCardRecord>(
  cards: readonly T[],
  enrichment: readonly FcCardEnrichment[],
): T[] {
  const byId = new Map(enrichment.map((row) => [row.cardId, row]));
  return cards.map((card) => {
    const extra = byId.get(card.cardId);
    if (!extra) return card;
    const have = new Set(card.playStyles.map((style) => style.key));
    const ordinary = (extra.playStylesOrdinary ?? [])
      .filter((key) => typeof key === 'string' && key && !have.has(key))
      .map((key) => ({ key, plus: false }));
    return {
      ...card,
      ...(!card.fullName && extra.fullName?.trim()
        ? { fullName: extra.fullName.trim() }
        : {}),
      playStyles: [...card.playStyles, ...ordinary],
    };
  });
}
