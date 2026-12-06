import { createHash } from 'crypto';
import {
  SOURCED_NUMBER_ENTITY_PREFIX,
  sourcedSlug,
} from './content-identity.policy';
import type {
  FactVerificationResult,
  RetrievedFactEvidence,
} from './fact-verification.types';

/**
 * Numbers the engine takes from a sourced dataset, never from a model.
 *
 * Staging batch 6b12ad7f… asked «مين أقرب» about GTA Online prices from model
 * memory: Coquette came back 500,000 against a true 138,000, Sultan 400,000
 * against 12,000, and the fact check passed every one. So for a family that
 * names a dataset here, the engine picks the record and fixes the answer, and
 * the model only words the question — the pattern of the FC card questions.
 *
 * Only `confidence: "verified"` records are ever used: two independent sources
 * agree on the value (and on the store, where both name one). `single` and
 * `disputed` stay in the file for Data's next pass and never reach a player.
 */

export interface SourcedNumberSource {
  name: string;
  url: string;
}

/** One row of a Data-owned dataset (DATA.md). */
export interface SourcedNumberRecord {
  game: string;
  subject_en: string;
  subject_ar?: string | null;
  metric: string;
  value: number;
  unit?: string | null;
  store?: string | null;
  note?: string | null;
  sources: SourcedNumberSource[];
  retrieved?: string | null;
  confidence: string;
}

/** How one metric is asked, shown and claimed. */
export interface SourcedMetricSpec {
  /** Shown on the slider; at most 40 characters (the screen's rule). */
  unit: string;
  /** The question when the model's wording cannot be kept. */
  template: (record: SourcedNumberRecord) => string;
  /** Words the question must carry, each as a set of accepted spellings. */
  mustMention: (record: SourcedNumberRecord) => string[][];
  /** What the model is told the question is about. */
  brief: (record: SourcedNumberRecord) => string;
}

export interface SourcedNumberFamily {
  scopeKey: string;
  familyKey: string;
  /** Repository-relative, read at runtime beside the authoring files. */
  datasetPath: string;
  /** The mechanic whose answer is a number on a slider. */
  mechanicKey: string;
  /** Used when a slot names no template (plans made before templates). */
  defaultVariant: string;
  /** Template → the metrics its records may come from. */
  variants: Record<string, string[]>;
  metrics: Record<string, SourcedMetricSpec>;
}

const ONLINE = [
  'GTA Online',
  'جي تي اي اونلاين',
  'جي تي أي أونلاين',
  'أونلاين',
  'اونلاين',
  'Online',
];
const PRICE = ['سعر', 'بكم', 'كم يكلف', 'تكلف'];

const MINECRAFT = ['Minecraft', 'ماينكرافت', 'ماين كرافت', 'ماينكرفت'];
// Numbers differ between editions (Wither, strongholds): the question says Java.
const JAVA = ['Java', 'جافا'];
const HEALTH_POINTS = [
  'نقطة صحة',
  'نقاط صحة',
  'نقاط الصحة',
  'نقطة الصحة',
  'Health Points',
  'HP',
];
const LEVEL = ['مستوى', 'لفل', 'Level'];
const SECONDS = ['ثانية', 'ثواني', 'ثوان'];
const NETHER = ['Nether', 'النذر', 'نذر'];
const OVERWORLD = ['Overworld', 'الأوفرورلد', 'اوفرورلد', 'العالم العادي'];
const SLOTS = ['خانة', 'خانات', 'Slot'];

/**
 * Minecraft's fixed facts are each their own sentence («Strongholds per
 * world», «Creeper fuse»): one template cannot word them all. Keyed by the
 * record's `subject_en`; each question says Minecraft Java, and `mention`
 * holds what the model's own wording must keep besides the game and edition.
 * A record not listed here is asked by the metric's plain template.
 */
interface MinecraftFact {
  ask: string;
  mention: string[][];
  brief: string;
}

const MINECRAFT_FACTS: Record<string, MinecraftFact> = {
  'Overworld highest buildable layer (Y)': {
    ask: 'في Minecraft Java، كم رقم الطبقة Y لأعلى بلوك تقدر تحطه في الـOverworld؟',
    mention: [OVERWORLD, ['أعلى', 'اعلى'], ['طبقة', 'الطبقة', 'Y']],
    brief:
      'the Y layer number of the highest block a player can place in the Overworld',
  },
  'Overworld total build height': {
    ask: 'كم طبقة بلوك ارتفاع البناء الكامل في الـOverworld من أسفل العالم لأعلاه في Minecraft Java؟',
    mention: [OVERWORLD, ['ارتفاع', 'طبقة', 'طبقات']],
    brief:
      'the total build height of the Overworld, from the bottom of the world to the top, counted in block layers',
  },
  'Nether height': {
    ask: 'كم بلوك ارتفاع عالم الـNether من أرضيته لين سقفه في Minecraft Java؟',
    mention: [NETHER, ['ارتفاع', 'طبقة', 'طبقات']],
    brief: 'the height of the Nether, floor to bedrock roof, in blocks',
  },
  'Overworld sea level (Y)': {
    ask: 'كم رقم الطبقة Y لمستوى البحر في الـOverworld في Minecraft Java؟',
    mention: [
      ['البحر', 'بحر', 'Sea Level'],
      ['طبقة', 'الطبقة', 'Y'],
    ],
    brief: 'the Y layer number of sea level in the Overworld',
  },
  'Default world border half-width': {
    ask: 'كم بلوك يبعد حد العالم (World Border) الافتراضي عن مركز الخريطة في Minecraft Java؟',
    mention: [
      ['World Border', 'حد العالم', 'حدود العالم'],
      ['مركز', 'المركز', 'Spawn'],
    ],
    brief:
      'how many blocks the default World Border lies from the centre of the map (along X or Z), in blocks',
  },
  'Nether to Overworld horizontal distance ratio': {
    ask: 'كل بلوك تمشيه في الـNether كم بلوك يعادل في الـOverworld في Minecraft Java؟',
    mention: [NETHER, OVERWORLD],
    brief:
      'how many Overworld blocks one block walked horizontally in the Nether is worth',
  },
  'Strongholds per world (Java)': {
    ask: 'كم Stronghold في العالم الواحد في Minecraft Java؟',
    mention: [['Stronghold', 'سترونغهولد', 'سترونقهولد']],
    brief: 'how many Strongholds one world holds in total',
  },
  'End portal frames in a complete portal': {
    ask: 'كم End Portal Frame تحتاج بوابة الـEnd الكاملة في Minecraft Java؟',
    mention: [['End Portal', 'بوابة الإند', 'بوابة الـEnd', 'بوابة End']],
    brief: 'how many End Portal Frames a complete End portal has',
  },
  'Bookshelves for maximum enchanting': {
    ask: 'كم Bookshelf تحتاج حول طاولة التطوير (Enchanting Table) عشان توصل لأعلى مستوى في Minecraft Java؟',
    mention: [['Bookshelf', 'Bookshelves', 'رف', 'رفوف', 'مكتبة']],
    brief:
      'how many Bookshelves around an Enchanting Table give the highest enchanting level',
  },
  'Beacon level 4 pyramid base blocks': {
    ask: 'كم بلوك يحتاج هرم الـBeacon الكامل بأربع طبقات في Minecraft Java؟',
    mention: [
      ['Beacon', 'بيكون'],
      ['هرم', 'طبقات', 'Pyramid'],
    ],
    brief:
      'how many base blocks (iron, gold, diamond …) a full four-layer Beacon pyramid needs',
  },
  'Large chest slots': {
    ask: 'كم خانة في الصندوق الكبير (Large Chest) في Minecraft Java؟',
    mention: [
      [
        'Large Chest',
        'Double Chest',
        'الصندوق الكبير',
        'صندوق كبير',
        'الصندوق المزدوج',
        'صندوق مزدوج',
        'صندوقين',
      ],
      SLOTS,
    ],
    brief: 'how many slots a large (double) chest has',
  },
  'Small chest slots': {
    ask: 'كم خانة في الصندوق العادي الصغير (Chest) في Minecraft Java؟',
    mention: [
      [
        'Small Chest',
        'Single Chest',
        'الصندوق الصغير',
        'صندوق صغير',
        'الصندوق العادي',
        'صندوق عادي',
        'صندوق واحد',
      ],
      SLOTS,
    ],
    brief: 'how many slots a single (small) chest has',
  },
  'Hotbar slots': {
    ask: 'كم خانة في الـHotbar تحت الشاشة في Minecraft Java؟',
    mention: [['Hotbar', 'هوت بار', 'الهوتبار'], SLOTS],
    brief: 'how many slots the hotbar has',
  },
  'Full day-night cycle': {
    ask: 'كم ثانية حقيقية يستمر اليوم الكامل (نهار وليل) في Minecraft Java؟',
    mention: [['اليوم الكامل', 'يوم كامل', 'دورة'], SECONDS],
    brief:
      'how long one full Minecraft day (day and night together) lasts in real seconds',
  },
  Daytime: {
    ask: 'كم ثانية يستمر النهار (بدون الشروق والغروب) في Minecraft Java؟',
    mention: [['النهار', 'نهار'], SECONDS],
    brief:
      'how long daytime lasts in real seconds, not counting sunrise and sunset',
  },
  Nighttime: {
    ask: 'كم ثانية يستمر الليل في Minecraft Java؟',
    mention: [['الليل', 'ليل'], SECONDS],
    brief: 'how long the night lasts in real seconds',
  },
  Sunset: {
    ask: 'كم ثانية يستمر الغروب في Minecraft Java؟',
    mention: [['الغروب', 'غروب', 'Sunset'], SECONDS],
    brief: 'how long sunset lasts in real seconds',
  },
  'Primed TNT fuse': {
    ask: 'بعد ما تشعل TNT، كم ثانية لين ينفجر في Minecraft Java؟',
    mention: [['TNT', 'تي ان تي'], SECONDS],
    brief:
      'how many seconds a lit TNT block (lit by fire or redstone, not by another explosion) takes to explode',
  },
  'Creeper fuse': {
    ask: 'من أول ما يبدأ الـCreeper يهسهس، كم Tick لين ينفجر في Minecraft Java؟',
    mention: [
      ['Creeper', 'كريبر'],
      ['Tick', 'تك', 'تيك'],
    ],
    brief:
      'how many game ticks pass from the moment a Creeper starts hissing until it explodes, in ticks (not seconds)',
  },
  'Furnace smelting time per item': {
    ask: 'كم ثانية ياخذ الـFurnace العادي عشان يصهر قطعة وحدة في Minecraft Java؟',
    mention: [['Furnace', 'الفرن', 'فرن'], SECONDS],
    brief:
      'how many seconds an ordinary Furnace (not a Blast Furnace or Smoker) takes to smelt one item',
  },
  'Blast furnace smelting time per item': {
    ask: 'كم ثانية ياخذ الـBlast Furnace عشان يصهر قطعة وحدة في Minecraft Java؟',
    mention: [['Blast Furnace', 'بلاست فرنس'], SECONDS],
    brief: 'how many seconds a Blast Furnace takes to smelt one item',
  },
  'Smoker cooking time per item': {
    ask: 'كم ثانية ياخذ الـSmoker عشان يطبخ أكلة وحدة في Minecraft Java؟',
    mention: [['Smoker', 'سموكر'], SECONDS],
    brief: 'how many seconds a Smoker takes to cook one food item',
  },
  'Campfire cooking time per item': {
    ask: 'كم ثانية تاخذ الأكلة عشان تنطبخ على الـCampfire في Minecraft Java؟',
    mention: [['Campfire', 'كامب فاير', 'نار المخيم'], SECONDS],
    brief: 'how many seconds one food item takes to cook on a Campfire',
  },
  'Brewing stand brewing time': {
    ask: 'كم ثانية تاخذ الجرعة عشان تنطبخ في الـBrewing Stand في Minecraft Java؟',
    mention: [['Brewing Stand', 'منصة التخمير', 'البروينق'], SECONDS],
    brief: 'how many seconds one brew takes in a Brewing Stand',
  },
  'Time standing in a Nether portal (Survival)': {
    ask: 'في وضع Survival، كم ثانية لازم توقف داخل بوابة الـNether قبل ما تنتقل في Minecraft Java؟',
    mention: [NETHER, ['بوابة', 'Portal'], SECONDS],
    brief:
      'how many seconds a Survival player must stand inside a Nether portal before being teleported',
  },
  'Totem of Undying Regeneration II duration': {
    ask: 'لما يشتغل Totem of Undying، كم ثانية يعطيك تأثير Regeneration في Minecraft Java؟',
    mention: [['Totem', 'توتم'], SECONDS],
    brief:
      'how many seconds of Regeneration II a Totem of Undying gives when it activates',
  },
  'Ender pearl use cooldown': {
    ask: 'كم ثانية الانتظار (Cooldown) بين رمية Ender Pearl والرمية اللي بعدها في Minecraft Java؟',
    mention: [['Ender Pearl', 'إندر بيرل', 'اندر بيرل'], SECONDS],
    brief: 'the cooldown in seconds between two Ender Pearl throws',
  },
  'Dropped item despawn time': {
    ask: 'كم ثانية يبقى الغرض اللي طاح على الأرض قبل ما يختفي في Minecraft Java؟',
    mention: [['يختفي', 'تختفي', 'Despawn'], SECONDS],
    brief:
      'how many seconds a dropped item stays on the ground (in a loaded chunk) before it despawns',
  },
  'Enchanting table maximum enchantment level': {
    ask: 'كم أعلى مستوى تعطيك إياه طاولة التطوير (Enchanting Table) في Minecraft Java؟',
    mention: [['Enchanting Table', 'طاولة التطوير', 'طاولة الإنشانت']],
    brief:
      'the highest enchantment level the Enchanting Table offers (with full bookshelves)',
  },
};

/**
 * A Minecraft fact metric: the question from `MINECRAFT_FACTS`, else a plain
 * template that names the subject as Data wrote it.
 */
function minecraftFactMetric(unit: string): SourcedMetricSpec {
  return {
    unit,
    template: (r) =>
      MINECRAFT_FACTS[r.subject_en]?.ask ??
      `كم ${r.subject_en} في Minecraft Java؟`,
    mustMention: (r) => [
      ...(MINECRAFT_FACTS[r.subject_en]?.mention ?? [[r.subject_en]]),
      MINECRAFT,
      JAVA,
    ],
    brief: (r) => {
      const what = MINECRAFT_FACTS[r.subject_en]?.brief ?? `"${r.subject_en}"`;
      return `${what} in Minecraft Java Edition${unit ? ` (answer in ${unit})` : ''}. The prompt says Minecraft Java and asks exactly this, with its unit`;
    },
  };
}

/**
 * The families whose numbers come from a dataset. A Scope joins by adding a
 * row here and a dataset beside it; nothing else in the engine changes.
 */
export const SOURCED_NUMBER_FAMILIES: readonly SourcedNumberFamily[] = [
  {
    scopeKey: 'gta',
    familyKey: 'gameplay-numbers',
    datasetPath: 'content-sources/video-games/gta/gameplay-numbers.json',
    mechanicKey: 'closest',
    defaultVariant: 'vehicle-price',
    variants: {
      'vehicle-price': ['store_price'],
      // No verified record yet (top speeds are single-source): the variant is
      // paused in the catalog, and listed here so it starts the day Data
      // verifies one.
      'vehicle-performance': ['top_speed_measured'],
      'world-measure': ['max_wanted_stars', 'playable_protagonists'],
    },
    metrics: {
      store_price: {
        unit: '$',
        template: (r) =>
          `كم سعر ${r.subject_en} الأساسي في متجر ${r.store} في GTA Online؟`,
        mustMention: (r) => [
          [r.subject_en],
          ONLINE,
          PRICE,
          ...(r.store ? [[r.store, ...storeWords(r.store)]] : []),
        ],
        brief: (r) =>
          `the BASE store price of "${r.subject_en}" at ${r.store} in GTA Online (not the GTA V story mode, not a trade price, sale or upgrade). The prompt names "${r.subject_en}" in Latin script, says GTA Online, names the store ${r.store}, and asks for the base price in in-game dollars`,
      },
      top_speed_measured: {
        unit: 'mph',
        template: (r) =>
          `كم السرعة القصوى المقاسة لـ ${r.subject_en} في ${r.game} بالميل في الساعة؟`,
        mustMention: (r) => [[r.subject_en], [r.game], ['سرعة', 'السرعة']],
        brief: (r) =>
          `the measured top speed of "${r.subject_en}" in ${r.game}, in mph`,
      },
      max_wanted_stars: {
        unit: 'نجوم',
        template: (r) => `كم أقصى عدد نجوم مطلوب في ${r.game}؟`,
        mustMention: (r) => [[r.game], ['نجم', 'نجوم']],
        brief: (r) => `the maximum wanted level, in stars, in ${r.game}`,
      },
      playable_protagonists: {
        unit: '',
        template: (r) => `كم عدد الأبطال اللي تلعب فيهم في قصة ${r.game}؟`,
        mustMention: (r) => [[r.game], ['بطل', 'أبطال', 'شخصي']],
        brief: (r) =>
          `how many protagonists the player controls in the story of ${r.game}`,
      },
    },
  },
  {
    scopeKey: 'minecraft',
    familyKey: 'gameplay-numbers',
    datasetPath: 'content-sources/video-games/minecraft/gameplay-numbers.json',
    mechanicKey: 'closest',
    defaultVariant: 'health-or-damage',
    variants: {
      // Health only: the dataset holds no verified damage number yet.
      'health-or-damage': ['mob_max_health'],
      'distance-or-height': [
        'world_height',
        'count_fixed',
        'world_border_distance',
      ],
      duration: ['duration_seconds', 'duration_ticks'],
    },
    metrics: {
      mob_max_health: {
        unit: 'نقطة صحة',
        template: (r) =>
          r.subject_en === 'Player'
            ? 'كم نقطة صحة (Health) عند اللاعب (Player) في Minecraft Java؟ نقاط الصحة لا القلوب'
            : `كم نقطة صحة (Health) عند ${r.subject_en} في Minecraft Java؟ نقاط الصحة لا القلوب`,
        mustMention: (r) => [[r.subject_en], MINECRAFT, JAVA, HEALTH_POINTS],
        brief: (r) =>
          `the maximum health of "${r.subject_en}" in Minecraft Java Edition, in HEALTH POINTS (not hearts: one heart is two points). The prompt names "${r.subject_en}" in Latin script, says Minecraft Java, and asks for health points (نقاط الصحة), saying plainly that it is points and not hearts`,
      },
      world_height: minecraftFactMetric('بلوك'),
      count_fixed: minecraftFactMetric(''),
      world_border_distance: minecraftFactMetric('بلوك'),
      duration_seconds: minecraftFactMetric('ثانية'),
      duration_ticks: minecraftFactMetric('Tick'),
    },
  },
  {
    scopeKey: 'minecraft',
    familyKey: 'enchantment-effects',
    datasetPath: 'content-sources/video-games/minecraft/gameplay-numbers.json',
    mechanicKey: 'closest',
    defaultVariant: 'max-level',
    variants: {
      'max-level': ['enchant_max_level'],
    },
    metrics: {
      enchant_max_level: {
        unit: 'مستوى',
        template: (r) =>
          MINECRAFT_FACTS[r.subject_en]?.ask ??
          `كم أعلى مستوى لـ ${r.subject_en} في Minecraft Java؟`,
        mustMention: (r) => [
          ...(MINECRAFT_FACTS[r.subject_en]?.mention ?? [[r.subject_en]]),
          MINECRAFT,
          JAVA,
          LEVEL,
        ],
        brief: (r) =>
          MINECRAFT_FACTS[r.subject_en]?.brief ??
          `the highest level the enchantment "${r.subject_en}" reaches in Minecraft Java Edition (as in Sharpness V). The prompt names "${r.subject_en}" in Latin script, says Minecraft Java, and asks for its maximum level`,
      },
    },
  },
  {
    scopeKey: 'god-of-war',
    familyKey: 'gameplay-numbers',
    datasetPath: 'content-sources/video-games/god-of-war/gameplay-numbers.json',
    mechanicKey: 'closest',
    defaultVariant: 'edition-total',
    variants: {
      // Collectible totals and trophy lists share one template: the planner
      // has no per-template share, and as two templates it would alternate
      // them and spend half a batch on five trophy records. In one pool the
      // draw is by record, so trophies take about 5 slots in 25.
      'edition-total': ['collectible_total', 'trophy_count'],
      // Listed so they start once the catalog lifts their pause; see the
      // catalog for why each is paused.
      'collectible-in-region': ['collectible_in_region'],
      'release-year': ['release_year'],
    },
    metrics: {
      collectible_total: {
        unit: '',
        template: (r) =>
          `كم عدد ${gowSubject(r)}${gowQualifier(r)} في ${gowGame(r.game)}؟`,
        mustMention: (r) => [
          [gowSubject(r)],
          gowEdition(r.game),
          ['كم', 'عدد'],
          ...gowQualifierMention(r),
        ],
        brief: (r) =>
          `the total number of ${r.subject_en} in ${r.game} (the base game, every region together). The prompt names "${gowSubject(r)}" in Latin script and the game exactly as "${gowGame(r.game)}" (not another God of War)`,
      },
      collectible_in_region: {
        unit: '',
        template: (r) =>
          `كم ${gowSubject(r)} في منطقة ${gowRegion(r)} في ${gowGame(r.game)}؟`,
        mustMention: (r) => [
          [gowSubject(r)],
          [gowRegion(r)],
          gowEdition(r.game),
        ],
        brief: (r) =>
          `how many ${gowSubject(r)} are in the region ${gowRegion(r)} of ${r.game}. The prompt names "${gowSubject(r)}" and "${gowRegion(r)}" in Latin script and the game exactly as "${gowGame(r.game)}"`,
      },
      release_year: {
        unit: '',
        template: (r) => `في أي سنة صدرت ${gowGame(r.game)} لأول مرة؟`,
        mustMention: (r) => [gowEdition(r.game), ['سنة', 'عام']],
        brief: (r) => `the year ${r.game} was first released`,
      },
      trophy_count: {
        unit: 'تروفي',
        template: (r) =>
          isValhalla(r.game)
            ? `كم عدد تروفيات توسعة Valhalla في ${gowGame(r.game)}؟`
            : `كم عدد تروفيات ${gowGame(r.game)}${trophyEdition(r.game)} مع البلاتينية؟`,
        mustMention: (r) => [
          gowEdition(r.game),
          ['تروفي', 'trophy', 'trophies'],
          ...(isValhalla(r.game)
            ? [['Valhalla', 'فالهالا']]
            : [['بلاتين', 'Platinum'], ...trophyEditionMention(r.game)]),
        ],
        brief: (r) =>
          isValhalla(r.game)
            ? `how many trophies the free Valhalla DLC of God of War Ragnarök adds (its own list, not the base game's). The prompt says Valhalla and God of War Ragnarök`
            : `how many trophies the base game ${r.game} has, the Platinum included${r.game === 'God of War III' ? ' (the original PS3 release, not God of War III Remastered)' : r.game === 'God of War Ragnarök' ? ' (without the Valhalla DLC)' : ''}. The prompt names the game exactly as "${gowGame(r.game)}" and says the Platinum is counted`,
      },
    },
  },
];

/** The game as a question names it: the edition is always explicit. */
function gowGame(game: string): string {
  return isValhalla(game) ? 'God of War Ragnarök' : game;
}

function isValhalla(game: string): boolean {
  return /Valhalla/.test(game);
}

/**
 * Accepted spellings of the edition. «God of War» alone is five games: the
 * 2018 game must carry its year, Ragnarök its name, the Greek games their
 * numeral or subtitle.
 */
function gowEdition(game: string): string[] {
  if (/Ragnar/.test(game))
    return ['Ragnarök', 'Ragnarok', 'راغناروك', 'راجناروك'];
  return [game];
}

/** The collectible's name, without the dataset's own notes or region. */
function gowSubject(r: SourcedNumberRecord): string {
  return r.subject_en
    .replace(/ in .*$/, '')
    .replace(/\s*\([^)]*\)\s*$/, '')
    .trim();
}

/** What a count depends on beyond the name (nine Valkyries with Sigrun). */
function gowQualifier(r: SourcedNumberRecord): string {
  return /Sigrun/.test(r.subject_en) ? ' مع ملكتهن Sigrun' : '';
}

function gowQualifierMention(r: SourcedNumberRecord): string[][] {
  return /Sigrun/.test(r.subject_en) ? [['Sigrun', 'سيغرون', 'سيجرون']] : [];
}

/** The region, or the whole realm where the record counts all of it. */
function gowRegion(r: SourcedNumberRecord): string {
  return (r.store ?? '').replace(/\s*\(realm\)\s*$/, '').trim();
}

/** God of War III's 36 is the PS3 original; the remaster has 35. */
function trophyEdition(game: string): string {
  if (game === 'God of War III') return ' الأصلية (لا Remastered)';
  if (game === 'God of War Ragnarök') return ' الأساسية (بدون Valhalla)';
  return '';
}

function trophyEditionMention(game: string): string[][] {
  if (game === 'God of War III') return [['الاصلي', 'Remastered']];
  if (game === 'God of War Ragnarök')
    return [['Valhalla', 'فالهالا', 'الاساسي']];
  return [];
}

/** The distinctive words of a store name, so «Legendary» counts as naming it. */
function storeWords(store: string): string[] {
  return store
    .split(/[^A-Za-z]+/)
    .filter(
      (word) =>
        word.length >= 5 && !/^(Super|Autos|Travel|Cache|Carry)$/i.test(word),
    );
}

export function sourcedNumberFamilyOf(
  scopeKey: string | null | undefined,
  familyKey: string | null | undefined,
  mechanicKey?: string | null,
): SourcedNumberFamily | undefined {
  return SOURCED_NUMBER_FAMILIES.find(
    (family) =>
      family.scopeKey === scopeKey &&
      family.familyKey === familyKey &&
      (mechanicKey === undefined || family.mechanicKey === mechanicKey),
  );
}

/** The rows a question may use: verified, finite, positive, fully sourced. */
export function usableSourcedRecords(rows: unknown): SourcedNumberRecord[] {
  const list = Array.isArray(rows)
    ? rows
    : Array.isArray((rows as { records?: unknown })?.records)
      ? (rows as { records: unknown[] }).records
      : [];
  return (list as SourcedNumberRecord[]).filter(
    (row) =>
      row &&
      row.confidence === 'verified' &&
      typeof row.subject_en === 'string' &&
      row.subject_en.trim() !== '' &&
      typeof row.game === 'string' &&
      typeof row.metric === 'string' &&
      typeof row.value === 'number' &&
      Number.isFinite(row.value) &&
      Number.isInteger(row.value) &&
      row.value > 0 &&
      Array.isArray(row.sources) &&
      row.sources.length >= 2,
  );
}

/**
 * The item's identity: the same record asked twice is the same question, so
 * the overlap check recognises it in any later batch.
 */
export function sourcedNumberEntityId(
  family: Pick<SourcedNumberFamily, 'scopeKey'>,
  record: Pick<SourcedNumberRecord, 'game' | 'metric' | 'subject_en'>,
): string {
  return `${SOURCED_NUMBER_ENTITY_PREFIX}${family.scopeKey}:${sourcedSlug(record.game)}:${record.metric}:${sourcedSlug(record.subject_en)}`;
}

export interface SourcedSlider {
  min: number;
  max: number;
  step: number;
}

export interface SourcedNumberPlan {
  familyKey: string;
  variantKey: string;
  record: SourcedNumberRecord;
  entityId: string;
  slider: SourcedSlider;
  unit: string;
  templatePrompt: string;
  mustMention: string[][];
  brief: string;
  datasetPath: string;
}

const hash = (value: string): number =>
  parseInt(createHash('sha256').update(value).digest('hex').slice(0, 8), 16);

/** A uniform number in [0, 1) from a seed: the same job draws the same item. */
const unit = (seed: string): number => hash(seed) / 0x1_0000_0000;

const ROUND = [
  1_000_000, 500_000, 100_000, 50_000, 10_000, 5_000, 1_000, 500, 100, 50, 10,
  5, 1,
];

/**
 * A slider the answer sits on, never in the middle of it.
 *
 * The step is the roundest one the value lands on, so the target is
 * reachable; the ends are rounder still. The width is 1.6–2.8 times the
 * value and the value sits in the outer parts of it — a team that drops the
 * marker in the centre without thinking does not win the round.
 */
export function sourcedNumberSlider(
  value: number,
  seed: string,
): SourcedSlider {
  const step =
    ROUND.filter((r) => r <= 1_000).find((r) => value % r === 0) ?? 1;
  const grid = Math.max(step, ROUND.find((r) => r <= value / 4) ?? 1);
  const width =
    Math.ceil((value * (1.6 + unit(`${seed}:width`) * 1.2)) / grid) * grid;
  let fraction = 0.2 + unit(`${seed}:place`) * 0.44;
  if (fraction >= 0.42) fraction += 0.16;
  let min = Math.max(0, Math.floor((value - fraction * width) / grid) * grid);
  let max = min + width;
  if (max <= value) max = (Math.floor(value / grid) + 1) * grid;
  if (min >= value) min = Math.max(0, (Math.ceil(value / grid) - 1) * grid);
  const centred = () => {
    const at = (value - min) / (max - min);
    return at > 0.42 && at < 0.58;
  };
  for (let guard = 0; centred() && guard < 50; guard += 1) max += grid;
  return { min, max, step };
}

/**
 * One item for one slot, seeded by the job and ordinal. Records already in
 * this batch (`taken`) or in the Scope's library (`used`, entity ids) are
 * skipped; none left is `null`, and the caller refuses the batch rather than
 * let a model guess.
 */
export function planSourcedNumberItem(input: {
  family: SourcedNumberFamily;
  variantKey?: string | null;
  records: readonly SourcedNumberRecord[];
  seed: string;
  taken: Set<string>;
  used?: ReadonlySet<string>;
}): SourcedNumberPlan | null {
  const { family } = input;
  const variantKey =
    input.variantKey && family.variants[input.variantKey]
      ? input.variantKey
      : family.defaultVariant;
  const metrics = family.variants[variantKey] ?? [];
  const pool = input.records
    .filter(
      (record) =>
        metrics.includes(record.metric) && family.metrics[record.metric],
    )
    .map((record) => ({
      record,
      entityId: sourcedNumberEntityId(family, record),
    }))
    .filter(
      ({ entityId }) =>
        !input.taken.has(entityId) && !input.used?.has(entityId),
    )
    .sort((a, b) => a.entityId.localeCompare(b.entityId));
  if (!pool.length) return null;
  const { record, entityId } = pool[hash(input.seed) % pool.length];
  input.taken.add(entityId);
  const spec = family.metrics[record.metric];
  return {
    familyKey: family.familyKey,
    variantKey,
    record,
    entityId,
    slider: sourcedNumberSlider(record.value, input.seed),
    unit: spec.unit,
    templatePrompt: spec.template(record),
    mustMention: spec.mustMention(record),
    brief: spec.brief(record),
    datasetPath: family.datasetPath,
  };
}

/** What the model is told for the slot: wording only, never the number. */
export function sourcedNumberBrief(plan: SourcedNumberPlan): string {
  return [
    `ENGINE-FIXED ITEM from a sourced dataset. The question is about ${plan.brief}.`,
    'Write ONLY the Arabic prompt (and a one-line concept). Do not state, hint at or round any number; do not invent a price, speed or count from memory.',
    'Whatever you return for correctValue, the slider, the unit or the reasoning is discarded: the engine sets the answer and the slider from the dataset.',
  ].join(' ');
}

const fold = (value: string) =>
  value
    .toLowerCase()
    .replace(/[إأآ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه');

/**
 * The model's wording, kept only when it names what the answer depends on and
 * states no number; otherwise the template. A question that forgets the game
 * or the store asks for a different price (the Buzzard costs one thing in the
 * story and another online).
 */
export function settleSourcedNumberPrompt(
  plan: SourcedNumberPlan,
  written: unknown,
): { prompt: string; source: 'model' | 'template'; reason?: string } {
  const fallback = (reason: string) => ({
    prompt: plan.templatePrompt,
    source: 'template' as const,
    reason,
  });
  const prompt = typeof written === 'string' ? written.trim() : '';
  if (!prompt) return fallback('PROMPT_EMPTY');
  if (prompt.length > 140) return fallback('PROMPT_TOO_LONG');
  const folded = fold(prompt);
  for (const options of plan.mustMention) {
    if (!options.some((option) => option && folded.includes(fold(option))))
      return fallback(`PROMPT_MISSING:${options[0]}`);
  }
  // Names may carry digits («9F», «PCJ 600»); nothing else may.
  let rest = prompt;
  for (const name of [
    plan.record.subject_en,
    plan.record.store ?? '',
    plan.record.game,
  ])
    if (name) rest = rest.split(name).join(' ');
  if (/[0-9٠-٩]/.test(rest)) return fallback('PROMPT_STATES_A_NUMBER');
  return { prompt, source: 'model' };
}

/** The claim the fact check and the reviewer read, with both sources. */
export function sourcedNumberClaim(plan: SourcedNumberPlan): string {
  const r = plan.record;
  return `${r.subject_en} — ${r.metric} in ${r.game}${r.store ? ` (${r.store})` : ''}: ${r.value}${plan.unit ? ` ${plan.unit}` : ''}. Sources: ${r.sources.map((s) => `${s.name} ${s.url}`).join('; ')}${r.retrieved ? ` (retrieved ${r.retrieved})` : ''}.`;
}

/** What a generated item records about its record (`authoring.sourcedNumber`). */
export interface SourcedNumberStamp {
  dataset?: string;
  game?: string;
  subject?: string;
  metric?: string;
  value?: number;
  store?: string;
}

/**
 * The fact check for an item whose answer came from a dataset: the record
 * itself is the evidence. SUPPORTED only when the record is still in the
 * dataset as verified, with two sources, and the item's answer is the
 * record's value; an answer that differs from it is CONTRADICTED by it.
 * `null` when the item names no record this dataset holds — the ordinary
 * retrieval then decides.
 */
export function verifySourcedNumber(input: {
  stamp: SourcedNumberStamp | null | undefined;
  correctValue: unknown;
  claim: string;
  records: readonly SourcedNumberRecord[];
}): FactVerificationResult | null {
  const { stamp } = input;
  if (!stamp?.subject || !stamp.metric || !stamp.game) return null;
  const record = input.records.find(
    (row) =>
      row.game === stamp.game &&
      row.metric === stamp.metric &&
      row.subject_en === stamp.subject &&
      (row.store ?? undefined) === (stamp.store ?? undefined),
  );
  if (!record || record.confidence !== 'verified' || record.sources.length < 2)
    return null;
  const matches =
    stamp.value === record.value && input.correctValue === record.value;
  const evidence: RetrievedFactEvidence[] = record.sources.map((source) => ({
    sourceId: `dataset:${source.url}`,
    sourceName: source.name,
    url: source.url,
    excerpt: `${record.subject_en} — ${record.metric} in ${record.game}${record.store ? ` (${record.store})` : ''}: ${record.value}. Verified record of ${stamp.dataset ?? 'the Scope dataset'}.`,
    retrievedAt: record.retrieved ?? '',
    relation: matches ? 'supports' : 'contradicts',
  }));
  const state = matches ? 'SUPPORTED' : 'CONTRADICTED';
  return {
    state,
    claims: [
      {
        claim: input.claim,
        state,
        evidence,
        attempts: 0,
        reason: matches
          ? 'SOURCED_DATASET_VERIFIED_RECORD'
          : 'SOURCED_VALUE_DIFFERS_FROM_RECORD',
      },
    ],
    automaticAdvance: matches,
  };
}
