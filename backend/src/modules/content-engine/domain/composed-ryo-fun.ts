import {
  ComposedPuzzleDrawing,
  asOptions,
  frame,
  sameReason,
  seededRandom,
  shuffled,
} from './composed-kit';
import {
  DrawPlace,
  cardRow,
  nextOf,
  onceEntityId,
  thing,
} from './composed-fun-kit';

/**
 * اقرأ خصمك, easy enough that a player can doubt themselves (owner,
 * 2026-12-25): four drawn cards and one question, four choices.
 */
export const FUN_RYO_VARIANTS = {
  'odd-one-among': ['animals', 'things'],
  'odd-mover': ['how-they-move'],
  'count-the-legs': ['three-animals', 'four-animals'],
} as const;

export type FunRyoFamily = keyof typeof FUN_RYO_VARIANTS;

export const isFunRyoFamily = (
  familyKey: string | null | undefined,
): familyKey is FunRyoFamily =>
  Object.prototype.hasOwnProperty.call(FUN_RYO_VARIANTS, familyKey ?? '');

// ---------------------------------------------------------------------------
// «مين الغريب بينهم؟»
// ---------------------------------------------------------------------------

export interface OddGroup {
  /** What the three share and the odd one does not. */
  shared: string;
  members: readonly string[];
  /**
   * Close enough to doubt, and never true of `shared`. Beside it no member
   * may stand out another way: the only one that swims, the only bird.
   */
  odd: readonly string[];
}

export const ODD_GROUPS: Record<string, readonly OddGroup[]> = {
  animals: [
    {
      shared: 'طيور',
      members: ['bird', 'eagle', 'owl', 'parrot'],
      odd: ['bat', 'butterfly', 'bee'],
    },
    {
      shared: 'حشرات',
      members: ['ant', 'bee', 'beetle', 'butterfly'],
      odd: ['snail', 'mouse', 'spider', 'lizard'],
    },
    {
      shared: 'من عايلة القطط',
      members: ['lion', 'tiger', 'cat'],
      odd: ['dog', 'fox', 'bear'],
    },
    {
      shared: 'تعيش في المزرعة',
      members: ['cow', 'sheep', 'goat', 'horse'],
      odd: ['wolf', 'zebra', 'crocodile', 'panda'],
    },
    {
      shared: 'تاكل لحم',
      members: ['wolf', 'lion', 'tiger'],
      odd: ['giraffe', 'elephant', 'cow', 'rabbit'],
    },
    {
      shared: 'تعيش في الموية',
      members: ['fish', 'shark', 'dolphin', 'whale', 'octopus', 'squid'],
      odd: ['camel', 'giraffe', 'lizard'],
    },
  ],
  things: [
    {
      shared: 'آلات موسيقية',
      members: ['guitar', 'drum', 'trumpet', 'saxophone', 'piano'],
      odd: ['radio', 'headphones', 'megaphone', 'microphone'],
    },
    {
      shared: 'فواكه',
      members: ['apple', 'banana', 'strawberry', 'mango', 'pineapple'],
      odd: ['carrot', 'onion', 'broccoli', 'potato'],
    },
    {
      shared: 'عدة تصليح',
      members: ['hammer', 'screwdriver', 'wrench'],
      odd: ['toothbrush', 'pencil', 'paintbrush', 'key'],
    },
    {
      shared: 'كور',
      members: ['football', 'basketball', 'volleyball'],
      odd: ['balloon', 'orange', 'watermelon', 'globe'],
    },
    {
      shared: 'تقول لك الوقت',
      members: ['watch', 'alarm-clock', 'hourglass'],
      odd: ['compass', 'thermometer', 'scale'],
    },
    {
      shared: 'تنلبس على الراس',
      members: ['hat', 'cap', 'crown', 'graduation-cap'],
      odd: ['shoe', 'gloves', 'socks', 'ring'],
    },
    {
      shared: 'تنلبس على العيون',
      members: ['glasses', 'sunglasses', 'diving-mask'],
      odd: ['headphones', 'hat', 'camera'],
    },
    {
      shared: 'سيارات لها صفارة',
      members: ['ambulance', 'fire-truck', 'police-car'],
      odd: ['taxi', 'bus', 'truck', 'tractor'],
    },
    {
      shared: 'حالية',
      members: ['cupcake', 'doughnut', 'chocolate', 'lollipop', 'ice-cream'],
      odd: ['hot-pepper', 'onion', 'fries', 'garlic'],
    },
    {
      shared: 'تنوّر',
      members: ['candle', 'bulb', 'flashlight'],
      odd: ['magnifier', 'glasses', 'umbrella'],
    },
    {
      shared: 'ملابس',
      members: ['tshirt', 'jeans', 'coat', 'dress'],
      odd: ['bed', 'umbrella', 'luggage'],
    },
    {
      shared: 'تشتغل بالكهرباء',
      members: ['tv', 'computer', 'printer', 'keyboard'],
      odd: ['books', 'newspaper', 'candle', 'broom'],
    },
    {
      shared: 'أكل سريع',
      members: ['burger', 'pizza', 'fries', 'taco'],
      odd: ['apple', 'cucumber', 'carrot'],
    },
    {
      shared: 'للرياضة',
      members: ['football', 'tennis', 'boxing-glove', 'bowling'],
      odd: ['guitar', 'die', 'teddy', 'paintbrush'],
    },
  ],
  'how-they-move': [
    {
      shared: 'طيور تطير',
      members: ['eagle', 'owl', 'parrot', 'bird'],
      odd: ['penguin'],
    },
    {
      shared: 'تطير',
      members: ['airplane', 'helicopter', 'rocket'],
      odd: ['train', 'sailboat', 'bus', 'tractor'],
    },
    {
      shared: 'تنط',
      members: ['kangaroo', 'frog', 'rabbit'],
      odd: ['turtle', 'snail', 'crocodile'],
    },
    {
      shared: 'بعجلتين',
      members: ['bicycle', 'motorcycle', 'scooter'],
      odd: ['car', 'bus', 'train', 'tractor'],
    },
    {
      shared: 'بأربع عجلات أو أكثر',
      members: ['car', 'bus', 'taxi', 'truck', 'ambulance'],
      odd: ['motorcycle', 'bicycle', 'sailboat', 'helicopter'],
    },
    {
      shared: 'تتدحرج',
      members: ['football', 'basketball', 'volleyball'],
      odd: ['box', 'gift', 'books', 'chair'],
    },
    {
      shared: 'تركض بسرعة',
      members: ['horse', 'deer', 'zebra'],
      odd: ['turtle', 'snail', 'hippo'],
    },
    {
      shared: 'تطلع فوق',
      members: ['balloon', 'kite', 'rocket', 'airplane'],
      odd: ['anchor', 'rock', 'car'],
    },
  ],
};

interface OddItem {
  key: string;
  group: OddGroup;
  odd: string;
}

export const oddItems = (variantKey: string): OddItem[] =>
  ODD_GROUPS[variantKey].flatMap((group) =>
    group.odd.map((odd) => ({ key: `${group.members[0]}-${odd}`, group, odd })),
  );

function composeOdd(
  familyKey: string,
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`${familyKey}:${variantKey}:${seed}`);
  const { key, group, odd } = nextOf(
    oddItems(variantKey),
    `${familyKey}:${variantKey}`,
    seed,
    place,
    (item) => onceEntityId(familyKey, item.key),
    (item) => item.group.shared,
  );
  const three = shuffled(group.members, random).slice(0, 3);
  const cards = shuffled([odd, ...three], random);
  const chosen = asOptions(
    cards.map((one) => thing(one).ar),
    thing(odd).ar,
    random,
  );
  return {
    familyKey,
    variantKey,
    variant: `${variantKey}:${cards.join(',')}`,
    itemKey: key,
    prompt: 'مين الغريب بينهم؟',
    ...chosen,
    distractorRationale: sameReason(
      chosen.options,
      chosen.correctOptionId,
      `مع اثنين غيره: ${group.shared}`,
    ),
    altText: `أربع رسمات: ${cards.map((one) => thing(one).ar).join('، ')}`,
    concept: 'Find the one of four drawings that does not belong.',
    factualClaim: `Three share «${group.shared}»; ${thing(odd).ar} does not.`,
    svg: frame(cardRow(cards)),
  };
}

// ---------------------------------------------------------------------------
// «كم رجل عندهم كلهم؟»
// ---------------------------------------------------------------------------

export const LEGS: Record<string, number> = {
  ...{ snake: 0, fish: 0, shark: 0, whale: 0 },
  ...{ chicken: 2, duck: 2, penguin: 2, owl: 2, parrot: 2, flamingo: 2 },
  ...{ cow: 4, camel: 4, cat: 4, elephant: 4, giraffe: 4, sheep: 4 },
  ...{ turtle: 4, horse: 4, lion: 4 },
  ...{ ant: 6, bee: 6, beetle: 6 },
  // Not the scorpion: its claws read as two legs more.
  spider: 8,
};

export const legsOf = (animals: readonly string[]): number =>
  animals.reduce((sum, key) => sum + LEGS[key], 0);

/** Animals of different leg counts, so that nobody just multiplies. */
export function legSets(variantKey: string): string[][] {
  const size = variantKey === 'four-animals' ? 4 : 3;
  let sets: string[][] = [[]];
  for (const count of [0, 2, 4, 6, 8]) {
    const kinds = Object.keys(LEGS).filter((key) => LEGS[key] === count);
    sets = [
      ...sets,
      ...sets
        .filter((set) => set.length < size)
        .flatMap((set) => kinds.map((key) => [...set, key])),
    ];
  }
  return sets.filter((set) => set.length === size);
}

function composeLegs(
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  const random = seededRandom(`count-the-legs:${variantKey}:${seed}`);
  const keyOf = (animals: readonly string[]) => [...animals].sort().join('+');
  const drawnSet = nextOf(
    legSets(variantKey),
    `legs:${variantKey}`,
    seed,
    place,
    (set) => onceEntityId('count-the-legs', keyOf(set)),
    (set) => String(legsOf(set)),
  );
  const animals = shuffled(drawnSet, random);
  const answer = legsOf(animals);
  // Legs come in pairs: an odd number would give itself away.
  const near = shuffled(
    [answer - 2, answer + 2, answer - 4, answer + 4],
    random,
  )
    .filter((value) => value > 0)
    .slice(0, 3);
  const chosen = asOptions(
    [answer, ...near].map(String),
    String(answer),
    random,
  );
  return {
    familyKey: 'count-the-legs',
    variantKey,
    variant: `${variantKey}:${animals.join(',')}`,
    itemKey: keyOf(animals),
    prompt: 'كم رجل عندهم كلهم؟',
    ...chosen,
    distractorRationale: sameReason(
      chosen.options,
      chosen.correctOptionId,
      `المجموع ${answer}: ${animals.map((key) => `${thing(key).ar} ${LEGS[key]}`).join('، ')}`,
    ),
    altText: `رسمات: ${animals.map((key) => thing(key).ar).join('، ')}`,
    concept: 'Add up the legs of a few very different animals.',
    factualClaim: animals.map((key) => `${key} ${LEGS[key]}`).join(' + '),
    svg: frame(cardRow(animals, animals.length === 3 ? 280 : 230)),
  };
}

export function composeFunRyo(
  familyKey: FunRyoFamily,
  seed: string,
  variantKey: string,
  place?: DrawPlace,
): ComposedPuzzleDrawing {
  return familyKey === 'count-the-legs'
    ? composeLegs(seed, variantKey, place)
    : composeOdd(familyKey, seed, variantKey, place);
}
