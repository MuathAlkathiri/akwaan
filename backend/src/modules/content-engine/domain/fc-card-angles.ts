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
 *   1 masked-player-card · marhala · card-profile     (4 options, D-123)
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
    'أرقامه قدامك… مين هو؟',
  ],
  walkout: ['مين هذا اللاعب؟'],
  'hidden-playstyle': [
    'وش الـPlayStyle+ حق هالبطاقة؟',
    'هالبطاقة لها PlayStyle+ واحد… وش هو؟',
    'وش الـPlayStyle+ اللي مميّز هالبطاقة؟',
    'من أرقامه، وش تتوقع الـPlayStyle+ حقه؟',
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
    'من أرقامه، وين يلعب؟',
  ],
  'hidden-stat': [
    'كم {STAT} في هالبطاقة؟',
    '{STAT} حق هالبطاقة… كم؟',
    'قدّر {STAT} حق هالبطاقة',
    'من باقي الأرقام، كم تتوقع {STAT}؟',
  ],
  'between-cards': [
    '{STAT} هالبطاقة وين تجي بين {A} و{B}؟',
    'أقوى من {A} في {STAT}؟ وين تحطه {A_BETWEEN} وبين {B}؟',
    '{A} {A_HAS} {a} و{B} {B_HAS} {b}… كم {STAT} هالبطاقة؟',
    'أسرع من {A} ولا أبطأ؟ حط سرعته {A_BETWEEN} وبين {B}',
  ],
};

/**
 * The same phrasings in the feminine, for a women's card (REVIEW.md round 1:
 * «شالوا وجهه… مين هو؟» on Alexia Putellas). Angles whose wording names no
 * person keep their one list. القنبلة's fixed question has its feminine
 * twin (ANGLES.md v2), carried to the screen as the slot's fixed prompt.
 */
export const FC_ANGLE_TEMPLATES_FEMALE: Partial<
  Record<FcAngle, readonly string[]>
> = {
  walkout: ['مين هذي اللاعبة؟'],
  'card-profile': [
    'مين هذي اللاعبة؟',
    'هالبطاقة لمين؟',
    'مين صاحبة هالأرقام؟',
    'أرقامها قدامك… مين هي؟',
  ],
  'hidden-playstyle': [
    'وش الـPlayStyle+ حق هالبطاقة؟',
    'هالبطاقة لها PlayStyle+ واحد… وش هو؟',
    'وش الـPlayStyle+ اللي مميّز هالبطاقة؟',
    'من أرقامها، وش تتوقع الـPlayStyle+ حقها؟',
  ],
  'hidden-stars': [
    'كم نجمة مهارات (Skill Moves) عند هالبطاقة؟',
    'قدمها الضعيفة (Weak Foot) كم نجمة؟',
    'لو بتسوي فيها مهارات… كم نجمة عندها؟',
    'تسدد بالثانية؟ كم نجمة قدمها الضعيفة؟',
  ],
  'hidden-position': [
    'وش المركز الأساسي لهالبطاقة؟',
    'لو تحطها بمركزها الأصلي في التشكيلة… وين؟',
    'من أرقامها، وين تلعب؟',
  ],
  'between-cards': [
    '{STAT} هالبطاقة وين تجي بين {A} و{B}؟',
    'أقوى من {A} في {STAT}؟ وين تحطها {A_BETWEEN} وبين {B}؟',
    '{A} {A_HAS} {a} و{B} {B_HAS} {b}… كم {STAT} هالبطاقة؟',
    'أسرع من {A} ولا أبطأ؟ حط سرعتها {A_BETWEEN} وبين {B}',
  ],
};

/** How each stat is named to a player: Arabic word and the card's code. */
export const FC_STAT_NAMES: Record<
  FcStatSlot,
  { ar: string; code: string; stem: string }
> = {
  pac: { ar: 'السرعة', code: 'PAC', stem: 'سرع' },
  sho: { ar: 'التسديد', code: 'SHO', stem: 'تسديد' },
  pas: { ar: 'التمرير', code: 'PAS', stem: 'تمرير' },
  dri: { ar: 'المراوغة', code: 'DRI', stem: 'مراوغ' },
  def: { ar: 'الدفاع', code: 'DEF', stem: 'دفاع' },
  phy: { ar: 'البدنية', code: 'PHY', stem: 'بدني' },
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

export const fcPlayStyleLabel = (key: string): string | undefined =>
  FC_PLAYSTYLES[key] ? `${FC_PLAYSTYLES[key].name}+` : undefined;

/**
 * The outfield positions an FC27 card can carry. CF, LWB and RWB were
 * removed in FC 25 and appear on none of our FC27 cards (REVIEW.md round 1),
 * so they are never offered.
 */
export const FC27_POSITIONS = [
  'ST',
  'LW',
  'RW',
  'CAM',
  'LM',
  'RM',
  'CM',
  'CDM',
  'LB',
  'RB',
  'CB',
] as const;

/**
 * Plausible wrong answers for a position, nearest first. A card's own
 * alternate positions are removed before any is offered (ANGLES.md angle 5:
 * a player who picked one could rightly say «it is printed on his card»).
 */
export const FC_POSITION_NEIGHBOURS: Record<string, readonly string[]> = {
  ST: ['LW', 'RW', 'CAM', 'LM', 'RM'],
  LW: ['LM', 'ST', 'RW', 'CAM'],
  RW: ['RM', 'ST', 'LW', 'CAM'],
  CAM: ['CM', 'ST', 'LM', 'RM', 'LW', 'RW'],
  LM: ['LW', 'CM', 'LB', 'RM', 'CAM'],
  RM: ['RW', 'CM', 'RB', 'LM', 'CAM'],
  CM: ['CAM', 'CDM', 'LM', 'RM'],
  CDM: ['CM', 'CB', 'CAM', 'RB', 'LB'],
  LB: ['LM', 'CB', 'RB', 'CDM'],
  RB: ['RM', 'CB', 'LB', 'CDM'],
  CB: ['CDM', 'LB', 'RB', 'CM'],
};

/** The three lines of the pitch (ANGLES.md v2, angle 5). */
const POSITION_LINE: Record<string, 'defence' | 'midfield' | 'attack'> = {
  CB: 'defence',
  LB: 'defence',
  RB: 'defence',
  CDM: 'midfield',
  CM: 'midfield',
  CAM: 'midfield',
  LM: 'midfield',
  RM: 'midfield',
  ST: 'attack',
  LW: 'attack',
  RW: 'attack',
};
const CENTRAL = new Set(['CDM', 'CM', 'CAM']);
const WIDE = new Set(['LM', 'RM', 'LW', 'RW']);
/** A full-back and the midfielder of his side play one role. */
const SAME_ROLE = new Set(['LB|LM', 'LM|LB', 'RB|RM', 'RM|RB']);

/**
 * Why a card's main position is in doubt (ANGLES.md v2 angle 5): (أ) a
 * central midfielder, (ب) a wide player, (ج) an alternate position on
 * another line. Empty: the position is obvious (Müller, Puskás, Haaland).
 */
export function positionDoubtReasons(card: FcCardRecord): string[] {
  const reasons: string[] = [];
  if (CENTRAL.has(card.position)) reasons.push('central');
  if (WIDE.has(card.position)) reasons.push('wide');
  const line = POSITION_LINE[card.position];
  if (
    card.altPositions.some(
      (alt) =>
        POSITION_LINE[alt] &&
        POSITION_LINE[alt] !== line &&
        !SAME_ROLE.has(`${card.position}|${alt}`),
    )
  )
    reasons.push('other-line-alt');
  return reasons;
}

export const positionInDoubt = (card: FcCardRecord): boolean =>
  positionDoubtReasons(card).length > 0;

/**
 * The Arabic name an angle-7 slider end shows (ANGLES.md v2: «مبابي 96»),
 * from Data's fc27-ar-names.json. Undefined: the end keeps its Latin name
 * and the model names the card in Arabic in the question. Display only —
 * never an accepted answer (the forms are formal, «رود خوليت»).
 */
export const fcArabicName = (card: FcCardRecord): string | undefined => {
  const recorded = (card as { arName?: unknown }).arName;
  return typeof recorded === 'string' && recorded.trim()
    ? recorded.trim()
    : undefined;
};

/** Angle 7's position groups (ANGLES.md v2). */
export type FcPositionGroup =
  'forward' | 'wide' | 'midfield' | 'full-back' | 'centre-back';

const POSITION_GROUP: Record<string, FcPositionGroup> = {
  ST: 'forward',
  LW: 'wide',
  RW: 'wide',
  LM: 'wide',
  RM: 'wide',
  CDM: 'midfield',
  CM: 'midfield',
  CAM: 'midfield',
  LB: 'full-back',
  RB: 'full-back',
  CB: 'centre-back',
};

export const fcPositionGroup = (
  position: string,
): FcPositionGroup | undefined => POSITION_GROUP[position];

/** Stats with no meaning in a group get no list: a striker's DEF, a defender's SHO. */
const GROUP_STATS: Record<FcPositionGroup, readonly FcStatSlot[]> = {
  forward: ['pac', 'sho', 'pas', 'dri', 'phy'],
  wide: ['pac', 'sho', 'pas', 'dri', 'phy'],
  midfield: ['pac', 'sho', 'pas', 'dri', 'def', 'phy'],
  'full-back': ['pac', 'pas', 'dri', 'def', 'phy'],
  'centre-back': ['pac', 'pas', 'def', 'phy'],
};

export type FcReferenceLists = Partial<
  Record<FcPositionGroup, Partial<Record<FcStatSlot, FcCardRecord[]>>>
>;

/**
 * Who may stand on a slider end: a known card under the owner's sealed rule
 * (Icon or 85+), in every group alike (OWNER_ANSWERS.md §3).
 */
export function isReferenceFamous(
  card: FcCardRecord,
  group: FcPositionGroup,
): boolean {
  void group;
  return isRecognisable(card);
}

const referenceCache = new WeakMap<readonly FcCardRecord[], FcReferenceLists>();

/**
 * Pass A of angle 7: per position group × stat, five to eight known cards
 * spread across the group's range, built from the deck before any target is
 * chosen (so the slider never depends on the answer). Fewer than five known
 * cards, no list.
 */
export function fcStatReferenceLists(
  deck: readonly FcCardRecord[],
): FcReferenceLists {
  const cached = referenceCache.get(deck);
  if (cached) return cached;
  const lists: FcReferenceLists = {};
  const shortNameCount = new Map<string, number>();
  for (const card of deck) {
    const key = normalizeAnswer(card.name);
    shortNameCount.set(key, (shortNameCount.get(key) ?? 0) + 1);
  }
  for (const group of Object.keys(GROUP_STATS) as FcPositionGroup[]) {
    // A slider end is named in Arabic, and by a name only one card answers
    // to (two Chawingas are no reference — REVIEW.md round 3).
    const members = deck.filter(
      (card) =>
        fcPositionGroup(card.position) === group &&
        isReferenceFamous(card, group) &&
        Boolean(fcArabicName(card)) &&
        (shortNameCount.get(normalizeAnswer(card.name)) ?? 0) === 1,
    );
    for (const stat of GROUP_STATS[group]) {
      const sorted = [...members].sort(
        (a, b) =>
          a.stats[stat] - b.stats[stat] || a.cardId.localeCompare(b.cardId),
      );
      if (sorted.length < 5) continue;
      const take = Math.min(8, sorted.length);
      const picked = Array.from(
        new Set(
          Array.from({ length: take }, (_, i) =>
            Math.round((i * (sorted.length - 1)) / (take - 1)),
          ),
        ),
      ).map((index) => sorted[index]);
      (lists[group] ??= {})[stat] = picked;
    }
  }
  referenceCache.set(deck, lists);
  return lists;
}

/**
 * Pass B of angle 7: the pairs of a list that frame the target — at least
 * two points inside each end, 6 to 25 apart, and not on the middle (or a
 * point from it), so a slider left in the centre does not win.
 */
export function referencePairs(
  list: readonly FcCardRecord[],
  target: FcCardRecord,
  stat: FcStatSlot,
): Array<[FcCardRecord, FcCardRecord]> {
  const value = target.stats[stat];
  const pairs: Array<[FcCardRecord, FcCardRecord]> = [];
  for (const low of list)
    for (const high of list) {
      if (low.cardId === target.cardId || high.cardId === target.cardId)
        continue;
      const min = low.stats[stat];
      const max = high.stats[stat];
      const span = max - min;
      if (span < 6 || span > 25) continue;
      if (value < min + 2 || value > max - 2) continue;
      if (Math.abs(value - (min + max) / 2) <= 1) continue;
      pairs.push([low, high]);
    }
  return pairs;
}

/** Whether a card's stat is printed on some angle-7 slider of this deck. */
export function isStatReference(
  deck: readonly FcCardRecord[],
  card: FcCardRecord,
  stat: FcStatSlot,
): boolean {
  const group = fcPositionGroup(card.position);
  const list = group ? fcStatReferenceLists(deck)[group]?.[stat] : undefined;
  return Boolean(list?.some((ref) => ref.cardId === card.cardId));
}

const BACK_LINE = new Set(['CB', 'LB', 'RB']);
const FRONT_OR_TEN = new Set(['ST', 'LW', 'RW', 'CAM']);

/** A card whose positions join the back line to the front line or the No. 10 (Gullit). */
export const playsEverywhere = (card: FcCardRecord): boolean => {
  const all = [card.position, ...card.altPositions];
  return (
    all.some((p) => BACK_LINE.has(p)) && all.some((p) => FRONT_OR_TEN.has(p))
  );
};

/**
 * A card of the full FC27 Icon list (fc27-icons-list.json): flag, position
 * and rating only, no stats. It joins the twin check, not the fingerprints.
 */
export interface FcComparisonCard {
  cardId: string;
  rarity: string;
  nationId: string;
  position: string;
  rating: number;
  /** Present on the FC27 Icon list since round 3: the stat fingerprints use them. */
  stats?: Record<FcStatSlot, number>;
  skillMoves?: number;
  weakFoot?: number;
  altPositions?: string[];
}

/**
 * Angle 1's comparison set within our deck: every known card and every
 * Icon (ANGLES.md v2: the player knows the game, not our pool).
 */
export const fcComparisonDeck = (deck: readonly FcCardRecord[]) =>
  deck.filter((card) => isRecognisable(card) || card.rarity === 'icon');

/** What sets one known card apart from the others (ANGLES.md v2.1 angle 1). */
export interface FcIdentityFit {
  /** Another known card shares the flag and the main position. */
  twin: boolean;
  /** The visible clue that names the card among its position, if any. */
  fingerprint: string | null;
  bands: FcBand[];
}

/**
 * Angle 1's checks against the comparison set (every known card and every
 * Icon; the full Icon list, which has no stats, joins the twin check only):
 *  - twin: another card of the same rarity with the same flag and main
 *    position (a Gold frame never passes for an Icon: Ronaldo's Gold is
 *    no twin of Eusébio — REVIEW.md round 2);
 *  - fingerprint, against the known cards of the same main position:
 *    (أ) the highest in a stat, 90+, two clear of the next; (ب) 5★ skills
 *    and 5★ weak foot, which no other has; (ج) plays everywhere, which no
 *    other does.
 * Bands: easy = known, no twin; medium = known with a fingerprint (flag
 * hidden); hard = known twin without one, or mid without a twin. Obscure,
 * and mid with a twin, are never asked.
 */
export function fcIdentityFit(
  card: FcCardRecord,
  known: readonly FcCardRecord[],
  listed: readonly FcComparisonCard[] = [],
): FcIdentityFit {
  const others = known.filter((other) => other.cardId !== card.cardId);
  // The player knows the game, not our pool: every FC27 Icon counts.
  const twin = [...others, ...listed].some(
    (other) =>
      other.cardId !== card.cardId &&
      other.rarity === card.rarity &&
      other.nationId === card.nationId &&
      other.position === card.position,
  );
  // Peers: every comparison card of the same main position. A listed Icon
  // that is also in the deck counts once; a check runs only over the peers
  // that carry what it compares.
  const peerMap = new Map<string, FcComparisonCard>();
  for (const other of [...listed, ...others])
    if (other.cardId !== card.cardId && other.position === card.position)
      peerMap.set(other.cardId, other);
  const peers = [...peerMap.values()];
  let fingerprint: string | null = null;
  if (peers.length) {
    // (أ) the top of a stat only, 90 or more and two clear: nobody knows a
    // card as «the slowest full-back» (ANGLES.md v2.1, Reiten).
    const withStats = peers.filter((peer) => peer.stats);
    for (const stat of FC_STAT_ORDER) {
      if (!withStats.length) break;
      const best = Math.max(...withStats.map((peer) => peer.stats![stat]));
      if (card.stats[stat] >= 90 && card.stats[stat] >= best + 2) {
        fingerprint = `top-${stat}`;
        break;
      }
    }
    // (ب) 5★ skills with a 5★ weak foot, the one pill set FUT talks about.
    const fiveFive = (c: FcComparisonCard) =>
      c.skillMoves === 5 && c.weakFoot === 5;
    if (!fingerprint && fiveFive(card) && !peers.some(fiveFive))
      fingerprint = 'five-five';
    // (ج) plays everywhere: the back line with the front line or the No. 10.
    const everywhere = (c: FcComparisonCard) =>
      Boolean(c.altPositions) && playsEverywhere(c as FcCardRecord);
    if (!fingerprint && playsEverywhere(card) && !peers.some(everywhere))
      fingerprint = 'plays-everywhere';
  }
  const fame = fcFame(card);
  const bands: FcBand[] = [];
  if (fame === 'known' && !twin) bands.push('easy');
  if (fame === 'known' && fingerprint) bands.push('medium');
  if ((fame === 'known' && twin && !fingerprint) || (fame === 'mid' && !twin))
    bands.push('hard');
  return { twin, fingerprint, bands };
}

/**
 * The women's cards of the first FC27 set (Sinclair, Prinz, Sawa, Morgan,
 * Alexia Putellas). Read only where a card carries no recorded gender:
 * Data records `gender` per card, and that wins.
 */
export const FC_WOMEN_FIRST_SET: readonly string[] = [
  'fc27:226359',
  'fc27:275276',
  'fc27:227006',
  'fc27:226301',
  'fc27:227203',
];

export type FcGender = 'female' | 'male';
/**
 * How well our players know a card, in ANGLES.md's words: `known` (معروف),
 * `mid` (متوسط), `obscure` (مغمور).
 */
export type FcFame = 'known' | 'mid' | 'obscure';

type CardWithData = FcCardRecord & {
  gender?: unknown;
  fameTier?: unknown;
  audienceFame?: unknown;
  extra?: { gender?: unknown; fameTier?: unknown; audienceFame?: unknown };
};

/** The card's gender as Data recorded it, else the first-set list. */
export function fcGender(card: FcCardRecord): FcGender {
  const data = card as CardWithData;
  const recorded = data.gender ?? data.extra?.gender;
  if (recorded === 'female' || recorded === 'male') return recorded;
  return FC_WOMEN_FIRST_SET.includes(card.cardId) ? 'female' : 'male';
}

/**
 * Data's `fameTier` (fc27-card-meta.json) in ANGLES.md's words: household →
 * known, known → mid, niche → obscure. ANGLES' own `audienceFame` is read
 * as written.
 */
const FAME_TIER: Record<string, FcFame> = {
  household: 'known',
  known: 'mid',
  niche: 'obscure',
};
const AUDIENCE_FAME: Record<string, FcFame> = {
  known: 'known',
  mid: 'mid',
  obscure: 'obscure',
};

/** How well our players know the card, as Data recorded it; null if not. */
export function fcRecordedFame(card: FcCardRecord): FcFame | null {
  const data = card as CardWithData;
  const tier = data.fameTier ?? data.extra?.fameTier;
  if (typeof tier === 'string' && FAME_TIER[tier]) return FAME_TIER[tier];
  const fame = data.audienceFame ?? data.extra?.audienceFame;
  if (typeof fame === 'string' && AUDIENCE_FAME[fame])
    return AUDIENCE_FAME[fame];
  return null;
}

/**
 * How well our players know the card. The owner's sealed rule
 * (OWNER_ANSWERS.md §3, 2026-12-04): an Icon or a card rated 85+ is known,
 * and no other card is used for an identity angle. Women follow the same
 * rule. Data's fameTier is read (fcRecordedFame) and reported, not used.
 */
export function fcFame(card: FcCardRecord): FcFame {
  return card.rarity === 'icon' || card.rating >= 85 ? 'known' : 'obscure';
}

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
      references?: Array<{
        cardId: string;
        name: string;
        /** Arabic display name; absent, the model names the card in Arabic. */
        arName?: string;
        value: number;
        gender: FcGender;
      }>;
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
  /** القنبلة's one fixed question for this card (D-023), by its gender. */
  fixedPrompt?: string;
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
 * A card most of our players would know by its numbers (fame `known`).
 * Identity, PlayStyle, star and position questions need one; any card is
 * fit for estimating a number (angles 6–7).
 */
export const isRecognisable = (card: FcCardRecord): boolean =>
  fcFame(card) === 'known';

const plusStyles = (card: FcCardRecord) =>
  card.playStyles.filter((style) => style.plus);
const ordinaryStyles = (card: FcCardRecord) =>
  card.playStyles.filter((style) => !style.plus);

/** The last word of a full name: «Putellas», «Henry», «Salah». */
const surnameOf = (card: FcCardRecord): string | undefined => {
  const words = (card.fullName ?? '').trim().split(/\s+/);
  return words.length > 1 ? words[words.length - 1] : undefined;
};

/**
 * The name a player would type, as a set of forms the engine guarantees.
 * A short form is kept only if no other card we hold answers to it: Rico
 * Henry is a card too, so «Henry» alone names neither and the full name is
 * the answer (OWNER_ANSWERS.md §1.2).
 */
function nameForms(card: FcCardRecord, pool: readonly FcCardRecord[]) {
  const others = pool.filter((other) => other.cardId !== card.cardId);
  const taken = new Set(
    others.flatMap((other) =>
      [other.name, surnameOf(other) ?? '']
        .filter(Boolean)
        .map((form) => normalizeAnswer(form)),
    ),
  );
  const full = card.fullName?.trim();
  const forms = [full, card.name, surnameOf(card)].filter(
    (form): form is string => Boolean(form),
  );
  const required: string[] = [];
  const ambiguous: string[] = [];
  forms.forEach((form, index) => {
    const key = normalizeAnswer(form);
    // The full name always identifies; a short form only when no other
    // askable card answers to it.
    if (!(index === 0 && full) && taken.has(key)) {
      if (!ambiguous.includes(key)) ambiguous.push(key);
      return;
    }
    if (!required.some((kept) => normalizeAnswer(kept) === key))
      required.push(form);
  });
  return { required: required.length ? required : [card.name], ambiguous };
}

/**
 * Angle 1's options (D-123/D-124): the card's name and the names of other
 * known cards close to it — same gender, same position group — nearest
 * first by rating, stats and position, and the band decides how near the
 * three wrong ones sit: hard draws the closest, easy those a player who
 * knows the card tells apart at once.
 *
 * All four are the name as the card prints it, in Latin script (owner,
 * 2026-12-05), so the script gives nothing away. A short name another card
 * shares is written in full. Null when fewer than three neighbours qualify.
 */
export function identityChoices(
  card: FcCardRecord,
  deck: readonly FcCardRecord[],
  band: FcBand,
): {
  correct: string;
  distractorPool: string[];
  script: 'latin';
} | null {
  const group = fcPositionGroup(card.position);
  if (!group) return null;
  const shortTaken = (c: FcCardRecord) =>
    deck.some(
      (other) =>
        other.cardId !== c.cardId &&
        normalizeAnswer(other.name) === normalizeAnswer(c.name),
    );
  const latinOf = (c: FcCardRecord) =>
    shortTaken(c) ? (c.fullName?.trim() ?? c.name) : c.name;
  const distance = (c: FcCardRecord) =>
    Math.abs(c.rating - card.rating) * 2 +
    FC_STAT_ORDER.reduce(
      (sum, stat) => sum + Math.abs(c.stats[stat] - card.stats[stat]),
      0,
    ) /
      FC_STAT_ORDER.length +
    (c.position === card.position ? 0 : 3) +
    (c.rarity === card.rarity ? 0 : 4);
  const neighbours = deck
    .filter(
      (c) =>
        c.cardId !== card.cardId &&
        isRecognisable(c) &&
        fcGender(c) === fcGender(card) &&
        fcPositionGroup(c.position) === group,
    )
    .map((c) => ({ c, d: distance(c) }))
    .sort((a, b) => a.d - b.d || a.c.cardId.localeCompare(b.c.cardId))
    .map((entry) => entry.c);
  const build = (labelOf: (c: FcCardRecord) => string | undefined) => {
    const correct = labelOf(card);
    if (!correct) return null;
    const seen = new Set([normalizeAnswer(correct)]);
    const labels: string[] = [];
    for (const c of neighbours) {
      const label = labelOf(c);
      if (!label) continue;
      const key = normalizeAnswer(label);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      labels.push(label);
    }
    if (labels.length < 3) return null;
    // Six to choose from, as every choice angle offers: the nearest six for
    // hard, a step out for medium, further still for easy.
    const start = band === 'hard' ? 0 : band === 'medium' ? 3 : 8;
    const from = Math.max(0, Math.min(start, labels.length - 6));
    return { correct, distractorPool: labels.slice(from, from + 6) };
  };
  const latin = build(latinOf);
  return latin ? { ...latin, script: 'latin' } : null;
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
  /** The full FC27 Icon list, for angle 1's twin check. */
  iconList?: readonly FcComparisonCard[];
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
  const identity = IDENTITY_ANGLES.has(angle);
  // A card asked «who is this?» is never shown with its face and name in
  // another angle of the same batch, nor the other way round: the other
  // question would print the answer (REVIEW.md round 1, Baggio in 5 of 6).
  const deck = input.deck.filter((card) =>
    identity
      ? !input.taken.has(`shown:${card.cardId}`)
      : !input.taken.has(`identity:${card.cardId}`),
  );
  const fresh = (pool: FcCardRecord[]) => {
    const unused = pool.filter(
      (card) => !input.taken.has(`${angle}:${card.cardId}`),
    );
    return unused.length ? unused : pool;
  };
  const mark = (card: FcCardRecord) => {
    input.taken.add(`${angle}:${card.cardId}`);
    input.taken.add(`${identity ? 'identity' : 'shown'}:${card.cardId}`);
  };
  const choose = (pool: FcCardRecord[]) => {
    const card = pick(fresh(pool), `${input.seed}:${angle}`);
    if (card) mark(card);
    return card;
  };
  // Women at most half of a batch in angles 3 and 5 (REVIEW.md round 3),
  // unless no man's card is left to ask.
  const womenCapped =
    angle === 'hidden-playstyle' || angle === 'hidden-position';
  const balanced = <T>(items: T[], cardOf: (item: T) => FcCardRecord): T[] => {
    if (!womenCapped) return items;
    if (
      countIn(input.taken, `${angle}:women`) <
      countIn(input.taken, `${angle}:men`) + 1
    )
      return items;
    const men = items.filter((item) => fcGender(cardOf(item)) === 'male');
    return men.length ? men : items;
  };
  const tally = (card: FcCardRecord) => {
    if (womenCapped)
      bumpIn(
        input.taken,
        `${angle}:${fcGender(card) === 'female' ? 'women' : 'men'}`,
      );
  };
  const base = {
    angle,
    familyKey: FC_ANGLE_HOME[angle].familyKey,
    mechanicKey: input.mechanicKey,
    band: input.band,
  };
  const source = (card: FcCardRecord) => `${card.source} (read ${card.readAt})`;

  if (angle === 'card-profile') {
    // ANGLES.md v2: the band follows fame and two checks the engine runs
    // against every known card (the comparison set), never the rating.
    // Women's cards are judged by fame like any other.
    const known = fcComparisonDeck(input.deck);
    const listed = input.iconList ?? [];
    // D-123: answered by choosing, so a card is asked only when three other
    // known cards sit close enough to it to be wrong options.
    const pool = deck.filter((card) => {
      const fit = fcIdentityFit(card, known, listed);
      return (
        fit.bands.includes(input.band) &&
        identityChoices(card, input.deck, input.band) !== null
      );
    });
    const card = choose(pool);
    if (!card) return null;
    const fit = fcIdentityFit(card, known, listed);
    const choices = identityChoices(card, input.deck, input.band)!;
    const sets = FC_MASK_SETS['who-is-the-player'];
    // The flag comes off only a card with a fingerprint (ANGLES.md: a card
    // with neither flag nor fingerprint is a lottery).
    const hide = input.band === 'medium' ? sets.medium : sets.easy;
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [...hide],
      answer: {
        kind: 'choice',
        correct: choices.correct,
        distractorPool: choices.distractorPool,
      },
      factualClaims: [
        `${card.cardId} is the FC27 ${card.rarity} card of ${card.fullName ?? card.name}: ${card.position} ${card.rating}, ${statLine(card)} — ${source(card)}`,
      ],
      notes: {
        fullNameRecorded: Boolean(card.fullName),
        gender: fcGender(card),
        fame: fcFame(card),
        dataFameTier: fcRecordedFame(card),
        twin: fit.twin,
        fingerprint: fit.fingerprint,
        optionScript: choices.script,
        // Which cards each check ran against: the deck, plus the full FC27
        // Icon list where it was given (with its stats, round 3).
        comparisonSet: {
          twin: listed.length ? 'deck+fc27-icon-list' : 'deck',
          fingerprint: listed.some((icon) => icon.stats)
            ? 'deck+fc27-icon-list'
            : 'deck',
        },
      },
    };
  }

  if (angle === 'walkout') {
    // Gold only (ANGLES.md): an Icon's club and league are the same for all
    // twenty and identify nobody. Known cards only, men's and women's alike;
    // a woman's card is asked «مين هذي اللاعبة؟» (ANGLES.md v2). Uniqueness
    // is judged on every card held.
    const pool = deck.filter(
      (card) =>
        card.rarity === 'gold-rare' &&
        isRecognisable(card) &&
        walkoutIsUnique(card, input.deck),
    );
    const card = choose(pool);
    if (!card) return null;
    return {
      ...base,
      cardId: card.cardId,
      card,
      fixedPrompt: (fcGender(card) === 'female'
        ? (FC_ANGLE_TEMPLATES_FEMALE.walkout ?? FC_ANGLE_TEMPLATES.walkout)
        : FC_ANGLE_TEMPLATES.walkout)[0],
      hide: [...FC_MASK_SETS.walkout],
      answer: {
        kind: 'name',
        ...nameForms(card, input.deck),
      },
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
    // ANGLES.md angle 3: a distractor the player owns as an ordinary
    // PlayStyle opens a dispute, so a card is asked only once Data has
    // recorded its ordinary ones (the D-119 Golds have not yet).
    const pool = deck.filter(
      (card) =>
        isRecognisable(card) &&
        ordinaryStyles(card).length > 0 &&
        plusStyles(card).length === 1 &&
        Boolean(FC_PLAYSTYLES[plusStyles(card)[0].key]),
    );
    const card = choose(balanced(pool, (c) => c));
    if (!card) return null;
    tally(card);
    const key = plusStyles(card)[0].key;
    const owned = new Set(card.playStyles.map((style) => style.key));
    const distractorPool = rankPlayStyleDistractors(card, key, owned);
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
    // One answer at most three times in a batch (REVIEW.md round 3: 4★ was
    // the answer 5 of 8): the slot's own pick first, the other count of the
    // same card next, then another card.
    const preferred: 'skillMoves' | 'weakFoot' =
      hash(`${input.seed}:stars`) % 2 === 0 ? 'skillMoves' : 'weakFoot';
    const other: 'skillMoves' | 'weakFoot' =
      preferred === 'skillMoves' ? 'weakFoot' : 'skillMoves';
    const room = (n: number) =>
      countIn(input.taken, `${angle}:answer:${n}`) < 3;
    const options = fresh(pool).flatMap((c) =>
      ([preferred, other] as const)
        .filter((which) => room(c[which]))
        .slice(0, 1)
        .map((which) => ({ card: c, starsOf: which })),
    );
    const chosen =
      pick(options, `${input.seed}:${angle}`) ??
      (() => {
        const c = pick(fresh(pool), `${input.seed}:${angle}`);
        return c ? { card: c, starsOf: preferred } : undefined;
      })();
    if (!chosen) return null;
    const { card, starsOf } = chosen;
    mark(card);
    const value = card[starsOf];
    bumpIn(input.taken, `${angle}:answer:${value}`);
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
    // ANGLES.md v2: only a card whose position is in real doubt, and only
    // the eleven FC27 positions. The engine fixes the three wrong options,
    // so one option set is never repeated in a batch.
    const options = deck
      .filter(
        (card) =>
          fcFame(card) !== 'obscure' &&
          positionInDoubt(card) &&
          positionDistractors(card).length >= 3,
      )
      .map((card) => {
        const wrong = fcShuffle(
          positionDistractors(card).slice(0, 5),
          `${input.seed}:positions:${card.cardId}`,
        );
        // The first three of a seeded order whose set is new to the batch.
        const sets = [0, 1, 2, 3, 4]
          .map((offset) =>
            [0, 1, 2]
              .map((i) => wrong[(i + offset) % wrong.length])
              .filter((v, i, all) => all.indexOf(v) === i),
          )
          .filter(
            (set) =>
              set.length === 3 &&
              set.some((position) => isAnchorPosition(card, position)),
          );
        const set = sets.find(
          (candidate) =>
            !input.taken.has(
              `position-set:${[card.position, ...candidate].sort().join('|')}`,
            ),
        );
        return set ? { card, set } : null;
      })
      .filter((entry): entry is { card: FcCardRecord; set: string[] } =>
        Boolean(entry),
      );
    const unused = balanced(options, (entry) => entry.card).filter(
      ({ card }) => !input.taken.has(`${angle}:${card.cardId}`),
    );
    const chosen = pick(
      unused.length ? unused : options,
      `${input.seed}:${angle}`,
    );
    if (!chosen) return null;
    const { card, set } = chosen;
    mark(card);
    tally(card);
    input.taken.add(`position-set:${[card.position, ...set].sort().join('|')}`);
    return {
      ...base,
      cardId: card.cardId,
      card,
      hide: [...FC_MASK_SETS['hidden-position']],
      answer: {
        kind: 'choice',
        correct: card.position,
        distractorPool: set,
      },
      factualClaims: [
        `${card.cardId} (${card.name}) is a ${card.position} card; its alternate positions are ${card.altPositions.join(', ') || 'none'} — ${source(card)}`,
      ],
      notes: {
        altPositionsExcluded: card.altPositions,
        doubt: positionDoubtReasons(card),
      },
    };
  }

  if (angle === 'hidden-stat') {
    // A (card, stat) printed as a reference on an angle-7 slider is never
    // asked here: the library would show its answer (REVIEW.md round 1).
    const options = deck.flatMap((card) =>
      FC_STAT_ORDER.filter(
        (stat) =>
          hiddenStatFits(card.stats[stat]) &&
          !isStatReference(input.deck, card, stat),
      ).map((stat) => ({ card, stat })),
    );
    // A card not yet used in this batch first; then a stat not yet asked.
    const pool = freshOptions(options, input.taken, angle);
    const chosen = pick(pool.length ? pool : options, `${input.seed}:${angle}`);
    if (!chosen) return null;
    const { card, stat } = chosen;
    input.taken.add(`${angle}:${card.cardId}:${stat}`);
    mark(card);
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

  // between-cards («أسرع من فلان؟», ANGLES.md v2): two known cards of the
  // target's position group, drawn from the group's fixed reference list.
  const references = fcStatReferenceLists(input.deck);
  const used = (key: string) =>
    [1, 2].filter((n) => input.taken.has(`ref:${key}:${n}`)).length;
  const options = deck.flatMap((card) => {
    const group = fcPositionGroup(card.position);
    if (!group) return [];
    return FC_STAT_ORDER.flatMap((stat) => {
      const list = references[group]?.[stat];
      if (!list || list.some((ref) => ref.cardId === card.cardId)) return [];
      const pairs = referencePairs(list, card, stat).filter(
        ([low, high]) =>
          used(low.cardId) < 2 &&
          used(high.cardId) < 2 &&
          used(`${low.cardId}+${high.cardId}`) < 2,
      );
      return pairs.length ? [{ card, stat, pairs }] : [];
    });
  });
  const pool = freshOptions(options, input.taken, angle);
  const chosen = pick(pool.length ? pool : options, `${input.seed}:${angle}`);
  if (!chosen) return null;
  const { card, stat } = chosen;
  const [low, high] = pick(chosen.pairs, `${input.seed}:${angle}:pair`)!;
  input.taken.add(`${angle}:${card.cardId}:${stat}`);
  for (const key of [low.cardId, high.cardId, `${low.cardId}+${high.cardId}`])
    input.taken.add(`ref:${key}:${used(key) + 1}`);
  mark(card);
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
        leftAnchor: fcArabicName(low) ?? low.name,
        rightAnchor: fcArabicName(high) ?? high.name,
      },
      references: [
        {
          cardId: low.cardId,
          name: low.name,
          arName: fcArabicName(low),
          value: low.stats[stat],
          gender: fcGender(low),
        },
        {
          cardId: high.cardId,
          name: high.name,
          arName: fcArabicName(high),
          value: high.stats[stat],
          gender: fcGender(high),
        },
      ],
    },
    factualClaims: [
      `${card.cardId} (${card.name}) has ${FC_STAT_NAMES[stat].code} ${card.stats[stat]} — ${source(card)}`,
      `${low.cardId} (${low.name}) has ${FC_STAT_NAMES[stat].code} ${low.stats[stat]} — ${source(low)}`,
      `${high.cardId} (${high.name}) has ${FC_STAT_NAMES[stat].code} ${high.stats[stat]} — ${source(high)}`,
    ],
    notes: { stat, group: fcPositionGroup(card.position) },
  };
}

const IDENTITY_ANGLES = new Set<FcAngle>(['card-profile', 'walkout']);

/** A per-batch counter kept in the batch's `taken` set. */
function countIn(taken: Set<string>, key: string): number {
  let n = 0;
  while (taken.has(`count:${key}:${n + 1}`)) n += 1;
  return n;
}
function bumpIn(taken: Set<string>, key: string): void {
  taken.add(`count:${key}:${countIn(taken, key) + 1}`);
}

/**
 * PlayStyles of sheer strength: offered only to a card strong there, even
 * beside a physical answer (Quick Step+ is physical; Bruiser+ is no doubt
 * for Mbappé).
 */
const STRENGTH_STYLES = new Set(['bruiser', 'enforcer']);

/** Long Throw+ is a full-back's: nobody picks it for Baresi (REVIEW.md round 2). */
const throwsIn = (card: FcCardRecord) =>
  [card.position, ...card.altPositions].some((p) => p === 'LB' || p === 'RB');

/** Which of the card's six stats speaks for each PlayStyle group. */
const GROUP_STAT: Record<string, FcStatSlot> = {
  shooting: 'sho',
  passing: 'pas',
  control: 'dri',
  defending: 'def',
  physical: 'phy',
};

/**
 * Wrong PlayStyle+ answers, most tempting for this card first: a group
 * ranks by the card's own stat for it, the answer's group gets a nudge, and
 * a defending or physical PlayStyle is offered only to a card strong there
 * (no Bruiser+ for Mbappé — REVIEW.md round 1). Never one the card owns.
 */
export function rankPlayStyleDistractors(
  card: FcCardRecord,
  answerKey: string,
  owned: ReadonlySet<string>,
): string[] {
  const answerGroup = FC_PLAYSTYLES[answerKey]?.group;
  const score = (group: string) =>
    card.stats[GROUP_STAT[group]] + (group === answerGroup ? 5 : 0);
  const allowed = (key: string, group: string) =>
    key === 'longthrow'
      ? throwsIn(card)
      : STRENGTH_STYLES.has(key)
        ? card.stats.phy >= 80
        : group === answerGroup ||
          (group !== 'defending' && group !== 'physical') ||
          card.stats[GROUP_STAT[group]] >= 80;
  return Object.entries(FC_PLAYSTYLES)
    .filter(
      ([key, info]) =>
        key !== answerKey && !owned.has(key) && allowed(key, info.group),
    )
    .sort(
      ([a, x], [b, y]) => score(y.group) - score(x.group) || a.localeCompare(b),
    )
    .map(([key]) => fcPlayStyleLabel(key)!);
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

const LINE_ORDER = { defence: 0, midfield: 1, attack: 2 } as const;
const lineOf = (position: string) => POSITION_LINE[position];

/**
 * Whether the card's numbers make a position on a nearby line tempting
 * (ANGLES.md v2.1 angle 5): a fast dribbler gets the wings, a shooter the
 * front line, a passer the middle, a defender the back and the holding
 * role. Its own line always
 * is; a line two away never.
 */
function positionTempts(card: FcCardRecord, position: string): boolean {
  const own = lineOf(card.position);
  const line = lineOf(position);
  if (!own || !line) return false;
  const s = card.stats;
  // The holding role tempts only a card that defends, on its own line too:
  // a CAM like Messi or a winger like Chiesa is never «maybe a CDM»
  // (REVIEW.md round 2).
  if (position === 'CDM') return s.def >= 70;
  if (line === own) return true;
  if (Math.abs(LINE_ORDER[line] - LINE_ORDER[own]) > 1) return false;
  if (WIDE.has(position)) return s.pac >= 75 && s.dri >= 75;
  if (line === 'attack') return s.sho >= 75;
  if (line === 'midfield') return s.pas >= 75;
  return s.def >= 70;
}

/**
 * A wrong position that anchors the options: on the card's own line, or
 * one of its two nearest neighbours.
 */
export const isAnchorPosition = (card: FcCardRecord, position: string) =>
  lineOf(position) === lineOf(card.position) ||
  (FC_POSITION_NEIGHBOURS[card.position] ?? []).slice(0, 2).includes(position);

/**
 * Wrong positions a card may be offered, nearest first: the eleven FC27
 * positions only, never one printed on the card, and off its own line
 * only where its numbers make the position tempting.
 */
export function positionDistractors(card: FcCardRecord): string[] {
  const banned = new Set([card.position, ...card.altPositions]);
  const near = FC_POSITION_NEIGHBOURS[card.position] ?? [];
  return [...near, ...FC27_POSITIONS.filter((p) => !near.includes(p))].filter(
    (position) => !banned.has(position) && positionTempts(card, position),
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
    `WHAT THE PLAYER SEES: rating, position, stats, SM/WF/foot, club, league, flag${visible('nationFlag') ? '' : ' (not the flag)'} — minus what is listed next.`,
    `NOT DRAWN (D-113, left empty): ${plan.hide.join(', ')}. These are the answer's hiding place, not the question's subject: the prompt must NOT mention them, nor that anything is missing, removed, hidden, empty or taken away (never «شالوا», «انشال», «مخفي», «فاضية», «بدون اسم»). Ask about what IS drawn (fifa/WORDING.md).`,
  );
  const templates = templatesFor(plan);
  const answer = plan.answer;
  if (fcGender(card) === 'female')
    lines.push(
      'THE PLAYER ON THE CARD IS A WOMAN: words that describe HER are feminine (هي، ـها، اللاعبة، صاحبة). Words addressed to the person answering stay as they always are (اكتب، قدّر، حط، عرفت): the card’s gender never changes how we speak to the table.',
    );
  if (plan.angle === 'card-profile') {
    lines.push(
      `المرحلة: marhalaDifficulty MUST be "${plan.band}". The prompt must not name, hint or spell the player.`,
    );
  }
  if (plan.angle === 'walkout' && answer.kind === 'name') {
    lines.push(
      `QUESTION: القنبلة walkout — the prompt is fixed as «${plan.fixedPrompt ?? templates[0]}», word for word. acceptedAnswers: the player's name as our players would type it at speed — Arabic first (common Saudi spelling), then the Latin surname and the full name. The engine adds ${answer.required.map((form) => `«${form}»`).join(', ')} itself.${answer.ambiguous.length ? ` Do NOT list the bare short name «${card.name}» on its own: another FC27 card shares it.` : ''}`,
    );
  } else if (answer.kind === 'choice') {
    const what =
      plan.angle === 'hidden-stars'
        ? plan.starsOf === 'skillMoves'
          ? 'how many Skill Moves stars the card has (ask about Skill Moves, not Weak Foot)'
          : 'how many Weak Foot stars the card has (ask about Weak Foot, not Skill Moves)'
        : plan.angle === 'hidden-position'
          ? "the card's main position (the one under the rating)"
          : plan.angle === 'card-profile'
            ? 'who the player is'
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
        `SLIDER: numeric-references (the engine sets both ends; the app shows each name with its number). ${answer.references
          .map(
            (ref, index) =>
              `${index ? 'rightAnchor' : 'leftAnchor'} «${ref.arName ?? ref.name}» (${ref.name}, ${ref.value}${ref.gender === 'female' ? ', a woman' : ''})`,
          )
          .join(
            ', ',
          )}. Both play the card's position group: the question compares the card with them («أسرع من فلان؟»), naming them in Arabic${answer.references.every((ref) => ref.arName) ? ' exactly as the anchors write them' : ' (write the Arabic for any end shown in Latin)'}. Put the three values in factualClaims.`,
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
/** Wording that narrates the hiding instead of asking (fifa/WORDING.md). */
const DESCRIBES_REMOVAL =
  /شالو|انشال|مخفي|فاضي|(?:بدون|بلا)\s+(?:ال)?(?:اسم|وجه)/;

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
  if (plan.angle === 'walkout') {
    const fixed = plan.fixedPrompt ?? templatesFor(plan)[0];
    return {
      prompt: fixed,
      source: 'template',
      ...(text(written) && text(written) !== fixed
        ? { reason: 'PROMPT_FIXED' }
        : {}),
    };
  }
  const prompt = text(written);
  if (!prompt) return fallback('PROMPT_EMPTY');
  if (prompt.length > 140) return fallback('PROMPT_TOO_LONG');
  // fifa/WORDING.md (owner, 2026-12-06): a prompt shows what is left on the
  // card and never tells that something was taken off it.
  if (DESCRIBES_REMOVAL.test(prompt))
    return fallback('PROMPT_DESCRIBES_REMOVAL');
  const folded = normalizeAnswer(prompt);
  const answer = plan.answer;
  const leaks: string[] =
    answer.kind === 'name'
      ? [plan.card.name, plan.card.fullName ?? '', ...answer.required]
      : answer.kind === 'choice'
        ? plan.angle === 'hidden-stars'
          ? []
          : plan.angle === 'card-profile'
            ? [plan.card.name, plan.card.fullName ?? '', answer.correct]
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
    const others = FC_STAT_ORDER.filter((stat) => stat !== answer.stat);
    // «سرعته» names the pace as well as «السرعة» does.
    const names = (stat: FcStatSlot) =>
      prompt.includes(FC_STAT_NAMES[stat].stem) ||
      new RegExp(`\\b${FC_STAT_NAMES[stat].code}\\b`).test(
        prompt.toUpperCase(),
      );
    if (!names(answer.stat)) return fallback('PROMPT_MISSING_STAT');
    if (others.some(names)) return fallback('PROMPT_NAMES_ANOTHER_STAT');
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
  const all =
    (fcGender(plan.card) === 'female'
      ? FC_ANGLE_TEMPLATES_FEMALE[plan.angle]
      : undefined) ?? FC_ANGLE_TEMPLATES[plan.angle];
  if (plan.angle === 'between-cards' && plan.answer.kind === 'value') {
    // «أسرع من…» asks about pace alone.
    const stat = plan.answer.stat;
    return all.filter((template) => stat === 'pac' || !/أسرع/.test(template));
  }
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
  const [low, high] = plan.answer.references ?? [];
  const has = (gender?: FcGender) => (gender === 'female' ? 'عندها' : 'عنده');
  const fill: Record<string, string> = {
    '{STAT}': `${name.ar} (${name.code})`,
    '{A}': plan.answer.slider.leftAnchor ?? '',
    '{B}': plan.answer.slider.rightAnchor ?? '',
    '{a}': low ? String(low.value) : '',
    '{b}': high ? String(high.value) : '',
    '{A_HAS}': has(low?.gender),
    // «حطها بينه وبين…»: the card's pronoun follows the card, «بينه» the
    // player named first (REVIEW.md round 3: Julve between Yamal and…).
    '{A_BETWEEN}': low?.gender === 'female' ? 'بينها' : 'بينه',
    '{B_HAS}': has(high?.gender),
  };
  return Object.entries(fill).reduce(
    (out, [key, value]) => out.split(key).join(value),
    template,
  );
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
  // The fallback draws three of the six most tempting by the seed, so two
  // cards of one group do not get the same four options (D-004).
  const wrong = modelOk
    ? unique.map((label) => allowed.get(label)!)
    : fcShuffle(answer.distractorPool.slice(0, 6), `${seed}:distractors`).slice(
        0,
        3,
      );
  const laid = fcShuffle([answer.correct, ...wrong], seed);
  const options = laid.map((label, index) => ({ id: ids[index], label }));
  return {
    options,
    correctOptionId: options.find((o) => o.label === answer.correct)!.id,
    source: modelOk ? 'model' : 'engine',
  };
}

/** Latin labels fold to letters, digits and ★; Arabic ones as grading does. */
const foldLabel = (label: string): string =>
  label.toLowerCase().replace(/[^a-z0-9★]/g, '') || normalizeAnswer(label);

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
  /** fc27-card-meta.json (Data): `female` | `male`. */
  gender?: string;
  /** fc27-card-meta.json (Data): `household` | `known` | `niche`. */
  fameTier?: string;
  /** fc27-card-meta.json (Data): English-Wikipedia daily views. */
  wikiAvgDailyViews?: number;
  /** Arabic display name, where Data records one. */
  arName?: string;
  /** fc27-ar-names.json (Data): the cleaned display form, or null. */
  arNameClean?: string | null;
  /** fc27-ar-names.json (Data): the form fans say («لامين يامال»); wins. */
  arNameFan?: string | null;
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
  // Several files may speak for one card; later rows fill what earlier
  // ones left out.
  const byId = new Map<string, FcCardEnrichment>();
  for (const row of enrichment) {
    if (!row?.cardId) continue;
    const before = byId.get(row.cardId);
    byId.set(row.cardId, {
      ...row,
      ...(before ?? {}),
      playStylesOrdinary: [
        ...(before?.playStylesOrdinary ?? []),
        ...(row.playStylesOrdinary ?? []),
      ],
    });
  }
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
      playStyles: [
        ...card.playStyles,
        ...ordinary.filter(
          (style, index) =>
            ordinary.findIndex((other) => other.key === style.key) === index,
        ),
      ],
      ...(extra.gender === 'female' || extra.gender === 'male'
        ? { gender: extra.gender }
        : {}),
      ...(typeof extra.fameTier === 'string' && extra.fameTier
        ? { fameTier: extra.fameTier }
        : {}),
      ...(typeof extra.wikiAvgDailyViews === 'number'
        ? { wikiAvgDailyViews: extra.wikiAvgDailyViews }
        : {}),
      // fc27-ar-names.json: `arNameClean` is the display form; its raw
      // `arName` (an article title) is not shown. Never an accepted answer.
      ...(() => {
        const ar =
          extra.arNameFan ??
          ('arNameClean' in extra ? extra.arNameClean : extra.arName);
        return typeof ar === 'string' && ar.trim() ? { arName: ar.trim() } : {};
      })(),
    };
  });
}
