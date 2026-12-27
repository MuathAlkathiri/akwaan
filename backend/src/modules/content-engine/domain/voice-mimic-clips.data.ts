import { createHash } from 'crypto';

/**
 * Pinned «تقليد الصوت» clips for the Music, Anime and Movies Worlds.
 *
 * A model asked for a voice-mimic item names a song from memory, and the
 * enricher then guesses where the part sits inside a 30-second store
 * preview. Both guesses fail in the same way: a song nobody chose, cut at a
 * moment nobody heard. A clip listed here was chosen by a person who listened
 * to it: one iconic vocal moment (a scream, a maqam run, a vocal hook, a
 * catchphrase) of 2–4 seconds, at an exact second of one exact recording.
 *
 * A Scope with clips here gets its voice-mimic items from this list, with no
 * model call (Bank-Direct), and each clip is cut at its own window with
 * nothing searched or located. A Scope with none is generated as before.
 *
 * The list is the owner's curated list (2026-12-14), copied verbatim from
 * the verified file: every key, video, second and line is as the owner's
 * listening fixed it. Nothing here may be invented or retimed.
 */

/** The Music Scopes a clip can belong to. */
export const MUSIC_SCOPE_KEYS = [
  'saudi-music',
  'gulf-music',
  'egyptian-music',
  'levantine-music',
  'iraqi-music',
  'maghreb-music',
  'sheilat',
  'zaman-al-tayyibin',
  'international-music',
  'spacetoon',
] as const;
export type MusicScopeKey = (typeof MUSIC_SCOPE_KEYS)[number];

/** The Anime Scopes a pinned voice-mimic clip can belong to. */
export const ANIME_SCOPE_KEYS = [
  'attack-on-titan',
  'bleach',
  'demon-slayer',
  'dragon-ball',
  'jujutsu-kaisen',
  'naruto',
  'one-piece',
] as const;
export type AnimeScopeKey = (typeof ANIME_SCOPE_KEYS)[number];

/** The Movies Scopes a pinned voice-mimic clip can belong to (2026-12-14). */
export const MOVIES_SCOPE_KEYS = [
  'superheroes',
  'fantasy',
  'disney-pixar',
  'movies-mix',
] as const;
export type MoviesScopeKey = (typeof MOVIES_SCOPE_KEYS)[number];

/** The Animals Scopes a pinned voice-mimic clip can belong to (2026-12-20). */
export const ANIMALS_SCOPE_KEYS = [
  'wild',
  'marine',
  'birds',
  'desert',
] as const;
export type AnimalsScopeKey = (typeof ANIMALS_SCOPE_KEYS)[number];

/** Every Scope a pinned clip may name: no key is shared between Worlds. */
export const PINNED_VOICE_MIMIC_SCOPE_KEYS = [
  ...MUSIC_SCOPE_KEYS,
  ...ANIME_SCOPE_KEYS,
  ...MOVIES_SCOPE_KEYS,
  ...ANIMALS_SCOPE_KEYS,
] as const;
export type PinnedVoiceMimicScopeKey =
  (typeof PINNED_VOICE_MIMIC_SCOPE_KEYS)[number];

/** A clip lasts at least this long: shorter is not a moment anyone can copy. */
export const PINNED_CLIP_MIN_SECONDS = 2;
/** A clip lasts at most this long: one moment, not a line of the song. */
export const PINNED_CLIP_MAX_SECONDS = 4;
/** How long a player may record, bounds included. */
export const PINNED_RECORD_MIN_SECONDS = 4;
export const PINNED_RECORD_MAX_SECONDS = 8;

export interface PinnedVoiceMimicClip {
  /** Unique kebab-case key, e.g. `saudi-music-al-amaken-aah`. */
  key: string;
  /** One of the Music, Anime or Movies Scopes. */
  scopeKey: string;
  /** The question as players read it, in lively Saudi Arabic. */
  promptAr: string;
  /** The artist, song or show, in Arabic. */
  characterOrSource: string;
  clipKind: 'speech' | 'sound-effect';
  /** The short sung or spoken line, or the vocal cue, the AI scores against. */
  referenceTranscript: string;
  /** How long a player may record (4–8 seconds; 5–6 recommended). */
  maxRecordSeconds: number;
  /**
   * The one recording the clip is cut from; at least one id. When both are
   * given the YouTube video is used, and `startSeconds` is timed on it.
   */
  source: {
    youtubeVideoId?: string;
    itunesTrackId?: number;
    /** Direct open-licence audio file URL (Freesound / Wikimedia Commons). */
    directAudioUrl?: string;
    /** Human-readable source page URL for attribution. */
    pageUrl?: string;
    /** Licence summary recorded into media provenance. */
    licenceNote?: string;
  };
  /**
   * Where the moment starts, in seconds, inside that recording. For an
   * `itunesTrackId` source it is inside the store's 30-second preview.
   */
  startSeconds: number;
  /** How long the moment lasts: 2–4 seconds. */
  durationSeconds: number;
  /** Kept for its source, and not asked until a clearer clip is chosen. */
  awaitsClearerClip?: true;
}

/**
 * The owner's curated clips (2026-12-14), in the verified file's order; every
 * entry must pass `validatePinnedVoiceMimicClips`.
 */
export const VOICE_MIMIC_CLIPS: readonly PinnedVoiceMimicClip[] = [
  {
    key: 'vm-sa-abdu-alamaken',
    scopeKey: 'saudi-music',
    promptAr: 'قلّد طلعة محمد عبده في «الأماكن كلها مشتاقة لك»!',
    characterOrSource: 'محمد عبده — الأماكن',
    clipKind: 'speech',
    referenceTranscript: 'الأماكن كلها مشتاقة لك',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: '6QBoGiGiTwE' },
    startSeconds: 115.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-sa-rashid-almusafir',
    scopeKey: 'saudi-music',
    promptAr: 'قلّد راشد الماجد في «مدري باكر هالمدينة وش تكون»!',
    characterOrSource: 'راشد الماجد — المسافر',
    clipKind: 'speech',
    referenceTranscript: 'مدري باكر هالمدينة وش تكون',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'Zu8A0YikPGo' },
    startSeconds: 314.5,
    durationSeconds: 3,
  },
  {
    key: 'vm-sa-ayed-lammah',
    scopeKey: 'saudi-music',
    promptAr: 'قلّد عايض في «ما بيبقى سر فيني ما فضحته»!',
    characterOrSource: 'عايض — لمّاح',
    clipKind: 'speech',
    referenceTranscript: 'ما بيبقى سر فيني ما فضحته',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'OXC9M3mrdmM' },
    startSeconds: 179,
    durationSeconds: 4,
  },
  {
    key: 'vm-sa-abdulmajeed-halabesh',
    scopeKey: 'saudi-music',
    promptAr: 'قلّد دخلة عبدالمجيد عبدالله في «هلا بش»!',
    characterOrSource: 'عبدالمجيد عبدالله — هلا بش',
    clipKind: 'speech',
    referenceTranscript: 'هلا بش حي من عاكس اتجاه الريح',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'p813VMNozZo' },
    startSeconds: 40.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-gf-nabeel-ma-arwaak',
    scopeKey: 'gulf-music',
    promptAr: 'قلّد طبقة نبيل شعيل العالية في «ما أروعك»!',
    characterOrSource: 'نبيل شعيل — ما أروعك',
    clipKind: 'speech',
    referenceTranscript: 'ما أروعك',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'KlgEN3A_jsU' },
    startSeconds: 113,
    durationSeconds: 4,
  },
  {
    key: 'vm-gf-jassmi-wallah-ma-yeswa',
    scopeKey: 'gulf-music',
    promptAr: 'قلّد إحساس حسين الجسمي في «والله ما يسوى»!',
    characterOrSource: 'حسين الجسمي — والله ما يسوى',
    clipKind: 'speech',
    referenceTranscript: 'والله ما يسوى أعيش الدنيا دونك',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'ULUKy9KlL_U' },
    startSeconds: 33.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-gf-bader-bravo-aleik',
    scopeKey: 'gulf-music',
    promptAr: 'قلّد بدر الشعيبي في «برافو عليك هناني كأني ما أعاني»!',
    characterOrSource: 'بدر الشعيبي — برافو عليك',
    clipKind: 'speech',
    referenceTranscript: 'برافو عليك هناني كأني ما أعاني',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'zygO-arIA4I' },
    startSeconds: 127.5,
    durationSeconds: 3,
  },
  {
    key: 'vm-gf-jassmi-bilbunt',
    scopeKey: 'gulf-music',
    promptAr: 'قلّد حسين الجسمي في «آه لقيت الطبطبة»!',
    characterOrSource: 'حسين الجسمي — بالبنط العريض',
    clipKind: 'speech',
    referenceTranscript: 'آه لقيت الطبطبة',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'M3sxUE4eIac' },
    startSeconds: 35.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-iq-kazem-zidini',
    scopeKey: 'iraqi-music',
    promptAr: 'قلّد صرخة كاظم الساهر في «زيديني عشقاً»!',
    characterOrSource: 'كاظم الساهر — زيديني عشقاً',
    clipKind: 'speech',
    referenceTranscript: 'زيديني عشقاً زيديني',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'ACXtwSqQOxw' },
    startSeconds: 40,
    durationSeconds: 4,
  },
  {
    key: 'vm-iq-hatem-mawal-oof',
    scopeKey: 'iraqi-music',
    promptAr: 'قلّد حاتم العراقي في «شعلومه وين الحلو من يومه»!',
    characterOrSource: 'حاتم العراقي — شعلومه',
    clipKind: 'speech',
    referenceTranscript: 'شعلومه وين الحلو من يومه',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: '5xhDG3uRjjc' },
    startSeconds: 11.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-iq-mahmoud-ashiq-majnoon',
    scopeKey: 'iraqi-music',
    promptAr: 'قلّد قفلة محمود التركي في «عاشق مجنون»!',
    characterOrSource: 'محمود التركي — عاشق مجنون',
    clipKind: 'speech',
    referenceTranscript: 'عاشق مجنون',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'mbrjP5UDL64' },
    startSeconds: 52.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-iq-saif-momken',
    scopeKey: 'iraqi-music',
    promptAr: 'قلّد طلعة سيف نبيل في دويتو «ممكن»!',
    characterOrSource: 'سيف نبيل وبلقيس — ممكن',
    clipKind: 'speech',
    referenceTranscript: 'ممكن',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'Lex4NKotiw4' },
    startSeconds: 33,
    durationSeconds: 4,
  },
  {
    key: 'vm-eg-sherine-ah-ya-leil',
    scopeKey: 'egyptian-music',
    promptAr: 'قلّد آهة شيرين الشهيرة في «آه يا ليل»!',
    characterOrSource: 'شيرين — آه يا ليل',
    clipKind: 'speech',
    referenceTranscript: 'آه يا ليل',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'lCaX2-MK_D8' },
    startSeconds: 24,
    durationSeconds: 4,
  },
  {
    key: 'vm-eg-amr-noor-elein',
    scopeKey: 'egyptian-music',
    promptAr: 'قلّد دخلة عمرو دياب في «حبيبي يا نور العين»!',
    characterOrSource: 'عمرو دياب — نور العين',
    clipKind: 'speech',
    referenceTranscript: 'حبيبي يا نور العين',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'KLJA-srM_yM' },
    startSeconds: 105,
    durationSeconds: 4,
  },
  {
    key: 'vm-eg-saad-eh-elyoum',
    scopeKey: 'egyptian-music',
    promptAr: 'قلّد صرخة أحمد سعد في «إيه اليوم الحلو ده»!',
    characterOrSource: 'أحمد سعد — إيه اليوم الحلو ده',
    clipKind: 'speech',
    referenceTranscript: 'إيه اليوم الحلو ده',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'gfB1exz-Suk' },
    startSeconds: 94.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-eg-wegz-elbakht',
    scopeKey: 'egyptian-music',
    promptAr: 'قلّد ويجز في «سحرتني ولا سحرت لي»!',
    characterOrSource: 'ويجز — البخت',
    clipKind: 'speech',
    referenceTranscript: 'سحرتني ولا سحرت لي',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: '_RHIECWv728' },
    startSeconds: 91.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-lv-wassouf-khesirt',
    scopeKey: 'levantine-music',
    promptAr: 'قلّد بحة جورج وسوف في «خسرت كل الناس علشانه»!',
    characterOrSource: 'جورج وسوف — خسرت كل الناس',
    clipKind: 'speech',
    referenceTranscript: 'خسرت كل الناس علشانه',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'A5vuRMyFXZo' },
    startSeconds: 50.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-lv-fayrouz-nassam',
    scopeKey: 'levantine-music',
    promptAr: 'قلّد طبقة فيروز الصافية في «نسم علينا الهوى»!',
    characterOrSource: 'فيروز — نسم علينا الهوى',
    clipKind: 'speech',
    referenceTranscript: 'نسم علينا الهوى',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'PY1Ue0ykOrA' },
    startSeconds: 48,
    durationSeconds: 4,
  },
  {
    key: 'vm-ma-khaled-didi',
    scopeKey: 'maghreb-music',
    promptAr: 'قلّد صرخة الشاب خالد في «ديدي ديدي واه»!',
    characterOrSource: 'الشاب خالد — ديدي',
    clipKind: 'speech',
    referenceTranscript: 'ديدي ديدي واه',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'tTcnIYYeZI8' },
    startSeconds: 27,
    durationSeconds: 3,
  },
  {
    key: 'vm-ma-mami-desert-rose',
    scopeKey: 'maghreb-music',
    promptAr: 'قلّد عُربة الشاب مامي الأسطورية في «Desert Rose»!',
    characterOrSource: 'الشاب مامي — Desert Rose',
    clipKind: 'speech',
    referenceTranscript: 'يا ليلي يا ليل',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'C3lWwBslWqg' },
    startSeconds: 139,
    durationSeconds: 4,
  },
  {
    key: 'vm-ma-saad-lm3allem',
    scopeKey: 'maghreb-music',
    promptAr: 'قلّد قفلة سعد لمجرد في «لمعلم»!',
    characterOrSource: 'سعد لمجرد — لمعلم',
    clipKind: 'speech',
    referenceTranscript: 'أنت معلم وإحنا منك نتعلم',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: '_Fwf45pIAtM' },
    startSeconds: 51.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-ma-balti-ya-lili',
    scopeKey: 'maghreb-music',
    promptAr: 'قلّد لازمة «يا ليلي ويا ليلا» لبلطي وحمودة!',
    characterOrSource: 'بلطي — يا ليلي',
    clipKind: 'speech',
    referenceTranscript: 'يا ليلي ويا ليلا',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'IJHPpTYtIqk' },
    startSeconds: 67.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-sh-fahad-hatha-alsaudi',
    scopeKey: 'sheilat',
    promptAr: 'قلّد صرخة فهد بن فصلا في «هذا السعودي فوق فوق»!',
    characterOrSource: 'فهد بن فصلا — هذا السعودي فوق فوق',
    clipKind: 'speech',
    referenceTranscript: 'هذا السعودي فوق فوق',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'sow0QGLrQ6E' },
    startSeconds: 82,
    durationSeconds: 4,
  },
  {
    key: 'vm-sh-bader-zalzala',
    scopeKey: 'sheilat',
    promptAr: 'قلّد صرخة «زلزلة» الحماسية لبدر الشعيفاني!',
    characterOrSource: 'بدر الشعيفاني — زلزلة',
    clipKind: 'speech',
    referenceTranscript: 'زلزلة',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'buS0Pj_MQsc' },
    startSeconds: 3,
    durationSeconds: 3,
  },
  {
    key: 'vm-int-queen-bohemian',
    scopeKey: 'international-music',
    promptAr: 'قلّد صرخة فريدي ميركوري الأسطورية «Mamaaa, ooooh»!',
    characterOrSource: 'Queen — Bohemian Rhapsody',
    clipKind: 'speech',
    referenceTranscript: 'Mama ooh',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'fJ9rUzIMcZQ' },
    startSeconds: 84.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-int-adele-hello',
    scopeKey: 'international-music',
    promptAr: 'قلّد طلعة أديل القوية في «Hello from the other side»!',
    characterOrSource: 'Adele — Hello',
    clipKind: 'speech',
    referenceTranscript: 'Hello from the other side',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'YQHsXMglC9A' },
    startSeconds: 142,
    durationSeconds: 4,
  },
  {
    key: 'vm-int-gaga-bruno-smile',
    scopeKey: 'international-music',
    promptAr: 'قلّد طلعة «If the world was ending» في Die With A Smile!',
    characterOrSource: 'Lady Gaga & Bruno Mars — Die With A Smile',
    clipKind: 'speech',
    referenceTranscript: 'If the world was ending',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'kPa7bsKwL-c' },
    startSeconds: 44.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-sp-hxh-qad-lamaat',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد طلعة شارة القناص «قد لمعت عيناه»!',
    characterOrSource: 'شارة القناص — رشا رزق',
    clipKind: 'speech',
    referenceTranscript: 'قد لمعت عيناه',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'vBmusw7a8fc' },
    startSeconds: 4.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-sp-hazeem-abriqi',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد حماسة شارة هزيم الرعد «أبرقي أرعدي أبطالاً»!',
    characterOrSource: 'شارة هزيم الرعد — طارق العربي طرقان',
    clipKind: 'speech',
    referenceTranscript: 'أبرقي أرعدي أبطالا',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'lU3CnE7GxZc' },
    startSeconds: 24,
    durationSeconds: 4,
  },
  {
    key: 'vm-sp-digimon-fakh',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد دخلة شارة أبطال الديجيتال «في فخ غريب وقعنا»!',
    characterOrSource: 'شارة أبطال الديجيتال — رشا رزق',
    clipKind: 'speech',
    referenceTranscript: 'في فخ غريب وقعنا',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: '-DH8UAlS5io' },
    startSeconds: 29.5,
    durationSeconds: 4,
  },
  {
    key: 'vm-sp-ahd-hilmuna',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد بداية شارة عهد الأصدقاء «حلمنا نهار»!',
    characterOrSource: 'شارة عهد الأصدقاء — رشا رزق',
    clipKind: 'speech',
    referenceTranscript: 'حلمنا نهار نهارنا عمل',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'BYmcd8I4qcQ' },
    startSeconds: 12,
    durationSeconds: 4,
  },

  // ── spacetoon: funny shouts and the channel's voice (owner 2026-12-27) ──
  // Families approved; the seconds come from captions (باتمان, سندباد, the
  // channel's voice) or loudness (the rest) and nobody has heard them yet. The
  // owner hears each in review before it goes live. «سبيستون، قناة شباب
  // المستقبل» waits for its seconds.
  {
    key: 'vm-sp-batman-shout',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد صرخة شارة باتمان',
    characterOrSource: 'شارة باتمان',
    clipKind: 'speech',
    referenceTranscript: 'باتمان',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'MHMLKfpwpaE' },
    startSeconds: 57,
    durationSeconds: 4,
  },
  {
    key: 'vm-sp-sindbad-call',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد نداء شارة سندباد',
    characterOrSource: 'شارة سندباد',
    clipKind: 'speech',
    referenceTranscript: 'سندباد',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'YjP72KZqhqQ' },
    startSeconds: 33.9,
    durationSeconds: 3.9,
  },
  {
    key: 'vm-sp-woody-laugh',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد ضحكة نقار الخشب',
    characterOrSource: 'نقار الخشب',
    clipKind: 'sound-effect',
    referenceTranscript: 'ضحكة نقار الخشب',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'JEjXkCZVtMg' },
    startSeconds: 0.2,
    durationSeconds: 3.4,
  },
  {
    key: 'vm-sp-gargamel-laugh',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد ضحكة شرشبيل',
    characterOrSource: 'شرشبيل من السنافر',
    clipKind: 'sound-effect',
    referenceTranscript: 'ضحكة شرشبيل',
    maxRecordSeconds: 4,
    source: { youtubeVideoId: 'fYW3qypTExk' },
    startSeconds: 0,
    durationSeconds: 2,
  },
  {
    key: 'vm-sp-pikachu',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد صوت بيكاتشو',
    characterOrSource: 'بيكاتشو من بوكيمون',
    clipKind: 'sound-effect',
    referenceTranscript: 'بيكا بيكا',
    maxRecordSeconds: 4,
    source: { youtubeVideoId: 'Ma_YkTqHh2w' },
    startSeconds: 1,
    durationSeconds: 2.1,
  },
  {
    key: 'vm-sp-channel-back-soon',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد القناة وهي تقول «سنعود بعد قليل»',
    characterOrSource: 'صوت قناة سبيستون',
    clipKind: 'speech',
    referenceTranscript: 'سنعود بعد قليل',
    maxRecordSeconds: 4,
    source: { youtubeVideoId: 'AcVXdvVGt5Y' },
    startSeconds: 1.2,
    durationSeconds: 2,
  },
  {
    key: 'vm-sp-channel-back',
    scopeKey: 'spacetoon',
    promptAr: 'قلّد القناة وهي تقول «عدنا»',
    characterOrSource: 'صوت قناة سبيستون',
    clipKind: 'speech',
    referenceTranscript: 'عدنا',
    maxRecordSeconds: 4,
    source: { youtubeVideoId: 'AcVXdvVGt5Y' },
    startSeconds: 5.3,
    durationSeconds: 2,
  },

  // ── Anime: attack-on-titan (owner curated 2026-12-15) ───────────────────
  {
    key: 'vm-aot-erwin-sasageyo',
    scopeKey: 'attack-on-titan',
    promptAr: 'قلّد صرخة إيروين سميث الأسطورية «شينزو وو ساساغيو!»',
    characterOrSource: 'إيروين سميث — هجوم العمالقة',
    clipKind: 'speech',
    referenceTranscript: 'Shinzou wo sasageyo!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'mui-x9s7DQU' },
    startSeconds: 31,
    durationSeconds: 4,
  },
  {
    key: 'vm-aot-levi-kenny',
    scopeKey: 'attack-on-titan',
    promptAr: 'قلّد صرخة ليفاي أكرمان الشهيرة «كينييي!»',
    characterOrSource: 'ليفاي أكرمان — هجوم العمالقة',
    clipKind: 'speech',
    referenceTranscript: 'Kenny!',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'kpwtHgo_Cd4' },
    startSeconds: 1,
    durationSeconds: 3,
  },
  {
    key: 'vm-aot-eren-tatakae',
    scopeKey: 'attack-on-titan',
    promptAr: 'قلّد إيرين ييغر وهو يقول «تاتاكاي! تاتاكاي!»',
    characterOrSource: 'إيرين ييغر — هجوم العمالقة',
    clipKind: 'speech',
    referenceTranscript: 'Tatakae! Tatakae!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'CxiF9Mahu8g' },
    startSeconds: 10,
    durationSeconds: 4,
  },

  // ── Anime: naruto (owner curated 2026-12-15) ────────────────────────────
  {
    key: 'vm-naruto-pain-shinra-tensei',
    scopeKey: 'naruto',
    promptAr: 'قلّد باين وهو يطلق «شينرا تينسي!»',
    characterOrSource: 'باين — ناروتو شيبودن',
    clipKind: 'speech',
    referenceTranscript: 'Shinra Tensei!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'zfnY6MAgExw' },
    startSeconds: 38,
    durationSeconds: 4,
  },
  {
    key: 'vm-naruto-rasengan',
    scopeKey: 'naruto',
    promptAr: 'قلّد صرخة ناروتو الشهيرة «راسينغان!»',
    characterOrSource: 'ناروتو أوزوماكي — ناروتو',
    clipKind: 'speech',
    referenceTranscript: 'Rasengan!',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'R0ClAZz1gZs' },
    startSeconds: 7,
    durationSeconds: 3,
  },
  {
    key: 'vm-naruto-madara-laugh',
    scopeKey: 'naruto',
    promptAr: 'قلّد ضحكة مادارا أوتشيها الشريرة!',
    characterOrSource: 'مادارا أوتشيها — ناروتو شيبودن',
    clipKind: 'sound-effect',
    referenceTranscript: 'Madara Uchiha evil laugh',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: '7wnkSJyrCME' },
    startSeconds: 6,
    durationSeconds: 4,
  },
  {
    key: 'vm-naruto-guy-dynamic-entry',
    scopeKey: 'naruto',
    promptAr: 'قلّد دخلة مايت غاي الحماسية «دايناميك إنتري!»',
    characterOrSource: 'مايت غاي — ناروتو',
    clipKind: 'speech',
    referenceTranscript: 'Dynamic Entry!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'DkN0nSzRRag' },
    startSeconds: 3,
    durationSeconds: 4,
  },

  // ── Anime: one-piece (owner curated 2026-12-15) ─────────────────────────
  {
    key: 'vm-op-blackbeard-zehahaha',
    scopeKey: 'one-piece',
    promptAr: 'قلّد ضحكة اللحية السوداء الأيقونية «زيهاهاهاها!»',
    characterOrSource: 'مارشال دي تيتش (اللحية السوداء) — ون بيس',
    clipKind: 'sound-effect',
    referenceTranscript: 'Zehahahaha!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'vC7Z1uxgBQ8' },
    startSeconds: 0,
    durationSeconds: 4,
  },
  {
    key: 'vm-op-brook-yohohoho',
    scopeKey: 'one-piece',
    promptAr: 'قلّد ضحكة بروك الشهيرة «يوهوهوهوهو!»',
    characterOrSource: 'بروك — ون بيس',
    clipKind: 'sound-effect',
    referenceTranscript: 'Yohohohoho!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'dxbjHLCJB74' },
    startSeconds: 0,
    durationSeconds: 4,
  },
  {
    key: 'vm-op-luffy-kaizoku-ou',
    scopeKey: 'one-piece',
    promptAr: 'قلّد لوفي وهو يصرخ «كايزوكو أو ني أوري وا نارو!»',
    characterOrSource: 'مونكي دي لوفي — ون بيس',
    clipKind: 'speech',
    referenceTranscript: 'Kaizoku ou ni ore wa naru!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'DU2hkgUp-G8' },
    startSeconds: 1,
    durationSeconds: 4,
  },
  {
    key: 'vm-op-whitebeard-one-piece',
    scopeKey: 'one-piece',
    promptAr: 'قلّد صرخة اللحية البيضاء «ون بيس وا جيتسوزاي سورو!»',
    characterOrSource: 'إدوارد نيوجيت (اللحية البيضاء) — ون بيس',
    clipKind: 'speech',
    referenceTranscript: 'One Piece wa jitsuzai suru!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'Cshu4gPOBMI' },
    startSeconds: 6,
    durationSeconds: 4,
  },
  {
    key: 'vm-op-doflamingo-laugh',
    scopeKey: 'one-piece',
    promptAr: 'قلّد ضحكة دوفلامينغو الشريرة «فوفوفوفوفو!»',
    characterOrSource: 'دونكيهوتي دوفلامينغو — ون بيس',
    clipKind: 'sound-effect',
    referenceTranscript: 'Fufufufufu!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'nqBxdF7chCQ' },
    startSeconds: 3,
    durationSeconds: 4,
  },

  // ── Anime: dragon-ball (owner curated 2026-12-15) ───────────────────────
  {
    key: 'vm-db-vegeta-final-flash',
    scopeKey: 'dragon-ball',
    promptAr: 'قلّد صرخة فيجيتا الشهيرة «فاينال فلاش!»',
    characterOrSource: 'فيجيتا — دراغون بول زد',
    clipKind: 'speech',
    referenceTranscript: 'Final Flash!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'CQQH913Xfic' },
    startSeconds: 0,
    durationSeconds: 4,
  },
  {
    key: 'vm-db-frieza-laugh',
    scopeKey: 'dragon-ball',
    promptAr: 'قلّد ضحكة فريزا المتعجرفة «أوهوهوهوهو!»',
    characterOrSource: 'فريزا — دراغون بول',
    clipKind: 'sound-effect',
    referenceTranscript: 'Ohohohoho!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'V4gMCLN6Emo' },
    startSeconds: 3,
    durationSeconds: 4,
  },

  // ── Anime: jujutsu-kaisen (owner curated 2026-12-15) ────────────────────
  {
    key: 'vm-jjk-gojo-muryokusho',
    scopeKey: 'jujutsu-kaisen',
    promptAr: 'قلّد غوجو ساتورو وهو يفتح مجاله «ريويكي تينكاي: موريوكوشو!»',
    characterOrSource: 'غوجو ساتورو — جوجوتسو كايسن',
    clipKind: 'speech',
    referenceTranscript: 'Ryoiki Tenkai: Muryokusho!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'nmvkhLz8t7I' },
    startSeconds: 17,
    durationSeconds: 4,
  },
  {
    key: 'vm-jjk-sukuna-fukuma-mizushi',
    scopeKey: 'jujutsu-kaisen',
    promptAr: 'قلّد سوكونا وهو يفتح مجاله «ريويكي تينكاي: فوكوما ميزوشي!»',
    characterOrSource: 'ريومن سوكونا — جوجوتسو كايسن',
    clipKind: 'speech',
    referenceTranscript: 'Ryoiki Tenkai: Fukuma Mizushi!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'jJKJ0dfyqcE' },
    startSeconds: 2,
    durationSeconds: 4,
  },
  {
    key: 'vm-jjk-todo-besto-friendo',
    scopeKey: 'jujutsu-kaisen',
    promptAr: 'قلّد صرخة آوي تودو الحماسية «ماي بيستو فريندو!»',
    characterOrSource: 'آوي تودو — جوجوتسو كايسن',
    clipKind: 'speech',
    referenceTranscript: 'My besto friendo!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'gqE0mXna89Q' },
    startSeconds: 1,
    durationSeconds: 4,
  },
  {
    key: 'vm-jjk-gojo-daijoubu',
    scopeKey: 'jujutsu-kaisen',
    promptAr: 'قلّد ثقة غوجو ساتورو وهو يقول «دايجوبو، بوكو سايكيو داكارا!»',
    characterOrSource: 'غوجو ساتورو — جوجوتسو كايسن',
    clipKind: 'speech',
    referenceTranscript: 'Daijoubu, boku saikyou dakara!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'TVh6KOhZV0M' },
    startSeconds: 0,
    durationSeconds: 4,
  },

  // ── Anime: demon-slayer (owner curated 2026-12-15) ──────────────────────
  {
    key: 'vm-ds-rengoku-umai',
    scopeKey: 'demon-slayer',
    promptAr: 'قلّد رينغوكو وهو يأكل ويصرخ «أوماااي!»',
    characterOrSource: 'كيوجورو رينغوكو — قاتل الشياطين',
    clipKind: 'speech',
    referenceTranscript: 'Umai!',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'Ez84zH5Hh94' },
    startSeconds: 2,
    durationSeconds: 3,
  },
  {
    key: 'vm-ds-zenitsu-nezuko',
    scopeKey: 'demon-slayer',
    promptAr: 'قلّد صرخة زينيتسو وهو ينادي «نيزوكو تشاااان!»',
    characterOrSource: 'زينيتسو أغاتسوما — قاتل الشياطين',
    clipKind: 'speech',
    referenceTranscript: 'Nezuko-chan!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'I6fq-hBjp2A' },
    startSeconds: 8,
    durationSeconds: 4,
  },
  {
    key: 'vm-ds-tanjiro-hinokami',
    scopeKey: 'demon-slayer',
    promptAr: 'قلّد تانجيرو وهو يطلق «هينوكامي كاغورا!»',
    characterOrSource: 'تانجيرو كامادو — قاتل الشياطين',
    clipKind: 'speech',
    referenceTranscript: 'Hinokami Kagura!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'h9DMv7ChSHo' },
    startSeconds: 9,
    durationSeconds: 4,
  },

  // ── Anime: bleach (owner curated 2026-12-15) ────────────────────────────
  {
    key: 'vm-bleach-ichigo-getsuga',
    scopeKey: 'bleach',
    promptAr: 'قلّد صرخة إيتشيغو الشهيرة «غيتسوغا تينشو!»',
    characterOrSource: 'إيتشيغو كوروساكي — بليتش',
    clipKind: 'speech',
    referenceTranscript: 'Getsuga Tenshou!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'c1l0kupv2kM' },
    startSeconds: 11,
    durationSeconds: 4,
  },
  {
    key: 'vm-bleach-ikkaku-bankai',
    scopeKey: 'bleach',
    promptAr: 'قلّد صرخة إيكاكو المجنونة «باااانكاااااي!»',
    characterOrSource: 'إيكاكو مادارامي — بليتش',
    clipKind: 'speech',
    referenceTranscript: 'Bankai!',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'qPm3lEerKEQ' },
    startSeconds: 7,
    durationSeconds: 4,
  },
  {
    key: 'vm-bleach-aizen-yare-yare',
    scopeKey: 'bleach',
    promptAr: 'قلّد آيزن بصوته الهادئ الواثق وهو يقول «ياري ياري...»',
    characterOrSource: 'سوسكي آيزن — بليتش',
    clipKind: 'speech',
    referenceTranscript: 'Yare yare',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: 'eb4x0oAFtCg' },
    startSeconds: 6,
    durationSeconds: 4,
  },

  // Movies (2026-12-14), from movies-voice-mimic-clips-pinned.json.
  {
    key: 'vm-mv-ironman-iam',
    scopeKey: 'superheroes',
    promptAr: 'قلّد مقولة توني ستارك الأسطورية «I am Iron Man»!',
    characterOrSource: 'Iron Man — توني ستارك',
    clipKind: 'speech',
    referenceTranscript: 'I am Iron Man',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'dD12aw5KYug' },
    startSeconds: 8,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-joker-serious',
    scopeKey: 'superheroes',
    promptAr: 'قلّد نبرة الجوكر المرعبة «Why so serious?»!',
    characterOrSource: 'The Dark Knight — الجوكر',
    clipKind: 'speech',
    referenceTranscript: 'Why so serious',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: '7Uzm30LroAs' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-wakanda-forever',
    scopeKey: 'superheroes',
    promptAr: 'قلّد صرخة «Wakanda Forever!»!',
    characterOrSource: 'Black Panther — تي تشالا',
    clipKind: 'speech',
    referenceTranscript: 'Wakanda Forever',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'y_pQlttBPS8' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-avengers-assemble',
    scopeKey: 'superheroes',
    promptAr: 'قلّد نداء كابتن أمريكا «Avengers, Assemble!»!',
    characterOrSource: 'Avengers: Endgame — كابتن أمريكا',
    clipKind: 'speech',
    referenceTranscript: 'Avengers Assemble',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'ZRFkfBTHiWs' },
    startSeconds: 0,
    durationSeconds: 4,
  },
  {
    key: 'vm-mv-gandalf-pass',
    scopeKey: 'fantasy',
    promptAr: 'قلّد صرخة غاندالف «You shall not pass!»!',
    characterOrSource: 'سيد الخواتم — غاندالف',
    clipKind: 'speech',
    referenceTranscript: 'You shall not pass',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: '3xYXUeSmb-Y' },
    startSeconds: 0,
    durationSeconds: 4,
  },
  {
    key: 'vm-mv-gollum-precious',
    scopeKey: 'fantasy',
    promptAr: 'قلّد صوت غولوم الشهير «My precious!»!',
    characterOrSource: 'سيد الخواتم — غولوم',
    clipKind: 'speech',
    referenceTranscript: 'My precious',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'eZaVEqqZB9c' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-hagrid-wizard',
    scopeKey: 'fantasy',
    promptAr: "قلّد جملة هاغريد الشهيرة «You're a wizard, Harry!»!",
    characterOrSource: 'هاري بوتر — هاغريد',
    clipKind: 'speech',
    referenceTranscript: 'You are a wizard Harry',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'VU__Y3mUA1M' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-voldemort-avada',
    scopeKey: 'fantasy',
    promptAr: 'قلّد صرخة فولدمورت «Avada Kedavra!»!',
    characterOrSource: 'هاري بوتر — فولدمورت',
    clipKind: 'speech',
    referenceTranscript: 'Avada Kedavra',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'Iooyl5WxPqA' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-buzz-infinity',
    scopeKey: 'disney-pixar',
    promptAr: 'قلّد صرخة باز يطير «إلى اللانهائية وما بعدها!»!',
    characterOrSource: 'حكاية لعبة — باز يطير',
    clipKind: 'speech',
    referenceTranscript: 'إلى اللانهائية وما بعدها',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'u3Gb2gO3_Zk' },
    startSeconds: 10,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-mike-shalabi',
    scopeKey: 'disney-pixar',
    promptAr: 'قلّد صوت مارد وشوشني (هنيدي) في شركة المرعبين!',
    characterOrSource: 'شركة المرعبين المحدودة — مارد وشوشني',
    clipKind: 'speech',
    referenceTranscript: 'شلبي سوليفان',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'keF2FO2wVh8' },
    startSeconds: 3,
    durationSeconds: 4,
  },
  {
    key: 'vm-mv-300-sparta',
    scopeKey: 'movies-mix',
    promptAr: 'قلّد صرخة ليونيداس الأسطورية «This is Sparta!»!',
    characterOrSource: '300 — ليونيداس',
    clipKind: 'speech',
    referenceTranscript: 'This is Sparta',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'iLh_23U20iE' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-terminator-back',
    scopeKey: 'movies-mix',
    promptAr: "قلّد نبرة أرنولد الشهيرة «I'll be back»!",
    characterOrSource: 'The Terminator — أرنولد',
    clipKind: 'speech',
    referenceTranscript: 'I will be back',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'U2DpkvsArTk' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-gladiator-entertained',
    scopeKey: 'movies-mix',
    promptAr: 'قلّد صرخة ماكسيموس «Are you not entertained?!»!',
    characterOrSource: 'Gladiator — ماكسيموس',
    clipKind: 'speech',
    referenceTranscript: 'Are you not entertained',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: '6PQPMlGDGDI' },
    startSeconds: 1.5,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-scarface-friend',
    scopeKey: 'movies-mix',
    promptAr: 'قلّد صرخة توني مونتانا «Say hello to my little friend!»!',
    characterOrSource: 'Scarface — توني مونتانا',
    clipKind: 'speech',
    referenceTranscript: 'Say hello to my little friend',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'IxJjIQ8xBO0' },
    startSeconds: 0,
    durationSeconds: 4,
  },
  {
    key: 'vm-mv-interstellar-murph',
    scopeKey: 'movies-mix',
    promptAr:
      'قلّد صرخة كوبر المؤثرة في Interstellar «Don’t let me leave, Murph!»!',
    characterOrSource: 'Interstellar — كوبر',
    clipKind: 'speech',
    referenceTranscript: 'Do not let me leave Murph',
    maxRecordSeconds: 6,
    source: { youtubeVideoId: '_ZnOfdpOEZQ' },
    startSeconds: 6,
    durationSeconds: 4,
  },
  {
    key: 'vm-mv-frozone-supersuit',
    scopeKey: 'disney-pixar',
    promptAr: 'قلّد صرخة فروزون الشهيرة «Where is my super suit?!»!',
    characterOrSource: 'The Incredibles — فروزون',
    clipKind: 'speech',
    referenceTranscript: 'Where is my super suit',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'NNODtHky0Uo' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-cars-kachow',
    scopeKey: 'disney-pixar',
    promptAr: 'قلّد لازمة برق بنزين الشهيرة «Ka-chow!»!',
    characterOrSource: 'Cars — برق بنزين',
    clipKind: 'speech',
    referenceTranscript: 'Kachow',
    maxRecordSeconds: 4,
    source: { youtubeVideoId: 'dJZhtcwpsl8' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  {
    key: 'vm-mv-scar-long-live',
    scopeKey: 'disney-pixar',
    promptAr: 'قلّد نبرة سكار الشريرة «Long live the king!»!',
    characterOrSource: 'The Lion King — سكار',
    clipKind: 'speech',
    referenceTranscript: 'Long live the king',
    maxRecordSeconds: 5,
    source: { youtubeVideoId: 'Egr_lZb_ol0' },
    startSeconds: 0,
    durationSeconds: 3,
  },
  // Animals World — 28 open-licence 2–4s clips (owner, 2026-12-20)
  {
    key: "vm-animal-wild-lion-roar",
    scopeKey: "wild",
    promptAr: "اسمع زئير الأسد وقلّده بأقرب نبرة وقوة!",
    characterOrSource: "زئير الأسد — الأسد",
    clipKind: 'sound-effect',
    referenceTranscript: "زئير الأسد",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/7/7d/Lion_raring-sound1TamilNadu178.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Lion_raring-sound1TamilNadu178.ogg",
      licenceNote: "Public domain (wikimedia-commons · Public domain (Wikimedia Commons))",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
  },
  {
    key: "vm-animal-wild-wolf-howl",
    scopeKey: "wild",
    promptAr: "اسمع عواء الذئب وقلّده بنفس المدّة والنبرة!",
    characterOrSource: "عواء الذئب — الذئب",
    clipKind: 'sound-effect',
    referenceTranscript: "عواء الذئب",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/429/429109_7312716-hq.mp3",
      pageUrl: "https://freesound.org/people/cazadordoblekatana/sounds/429109",
      licenceNote: "CC0 1.0 (freesound · cazadordoblekatana)",
    },
    startSeconds: 0,
    durationSeconds: 3.4,
  },
  {
    key: "vm-animal-wild-elephant-trumpet",
    scopeKey: "wild",
    promptAr: "اسمع نفخة الفيل وقلّدها بأقرب صوت!",
    characterOrSource: "نفخة الفيل — الفيل",
    clipKind: 'sound-effect',
    referenceTranscript: "نفخة الفيل",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/527/527845_11431915-hq.mp3",
      pageUrl: "https://freesound.org/people/D.jones/sounds/527845",
      licenceNote: "CC0 1.0 (freesound · D.jones)",
    },
    startSeconds: 0,
    durationSeconds: 2,
  },
  {
    key: "vm-animal-wild-hyena-laugh",
    scopeKey: "wild",
    promptAr: "اسمع ضحكة الضبع وقلّد إيقاعها ونبرتها!",
    characterOrSource: "ضحكة الضبع — الضبع",
    clipKind: 'sound-effect',
    referenceTranscript: "ضحكة الضبع",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/680/680843_9938123-hq.mp3",
      pageUrl: "https://freesound.org/people/sounagix/sounds/680843",
      licenceNote: "CC0 1.0 (freesound · sounagix)",
    },
    startSeconds: 0,
    durationSeconds: 2.5,
  },
  {
    key: "vm-animal-wild-tiger-roar",
    scopeKey: "wild",
    promptAr: "اسمع زمجرة النمر وقلّدها بنفس الحدة والقوة!",
    characterOrSource: "زمجرة النمر — النمر",
    clipKind: 'sound-effect',
    referenceTranscript: "زمجرة النمر",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/559/559270_2632997-hq.mp3",
      pageUrl: "https://freesound.org/people/KristopherTiberiusHaven/sounds/559270",
      licenceNote: "CC0 1.0 (freesound · KristopherTiberiusHaven)",
    },
    startSeconds: 0,
    durationSeconds: 2.5,
  },
  {
    key: "vm-animal-wild-bear-growl",
    scopeKey: "wild",
    promptAr: "اسمع زئير الدب وقلّد بحّته وعمقه!",
    characterOrSource: "زئير الدب — الدب",
    clipKind: 'sound-effect',
    referenceTranscript: "زئير الدب",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/416/416859_5387364-hq.mp3",
      pageUrl: "https://freesound.org/people/tbsounddesigns/sounds/416859",
      licenceNote: "CC BY 4.0 (freesound · tbsounddesigns)",
    },
    startSeconds: 0,
    durationSeconds: 2.7,
  },
  {
    key: "vm-animal-wild-giraffe-grunt",
    scopeKey: "wild",
    promptAr: "اسمع صوت الزرافة النادر وقلّده بأقرب نبرة!",
    characterOrSource: "صوت الزرافة — الزرافة",
    clipKind: 'sound-effect',
    referenceTranscript: "صوت الزرافة",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/3/3b/Giraffe_grunt.oga",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Giraffe_grunt.oga",
      licenceNote: "CC BY-SA 4.0 (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 2,
  },
  {
    key: "vm-animal-wild-zebra-bray",
    scopeKey: "wild",
    promptAr: "اسمع صوت الحمار الوحشي وقلّد إيقاعه!",
    characterOrSource: "نهيق الحمار الوحشي — الحمار الوحشي",
    clipKind: 'sound-effect',
    referenceTranscript: "نهيق الحمار الوحشي",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/8/8a/Gr%C3%A9vys_zebra_%28Sound_Effects%29.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Gr%C3%A9vys_zebra_(Sound_Effects).ogg",
      licenceNote: "CC BY-SA (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 3.0,
  },
  {
    key: "vm-animal-marine-dolphin-whistle",
    scopeKey: "marine",
    promptAr: "اسمع صفير الدلفين وقلّده بأقرب نغمة!",
    characterOrSource: "صفير الدلفين — الدلفين",
    clipKind: 'sound-effect',
    referenceTranscript: "صفير الدلفين",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/456/456151_9126235-hq.mp3",
      pageUrl: "https://freesound.org/people/jfournier18/sounds/456151",
      licenceNote: "CC0 1.0 (freesound · jfournier18)",
    },
    startSeconds: 0,
    durationSeconds: 2.6,
  },
  {
    key: "vm-animal-marine-dolphin-squeak",
    scopeKey: "marine",
    promptAr: "اسمع نداء الدلفين السريع وقلّد إيقاعه!",
    characterOrSource: "نداء الدلفين — الدلفين",
    clipKind: 'sound-effect',
    referenceTranscript: "نداء الدلفين",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/382/382021_7110145-hq.mp3",
      pageUrl: "https://freesound.org/people/nosegrind/sounds/382021",
      licenceNote: "CC BY (freesound · nosegrind)",
    },
    startSeconds: 0,
    durationSeconds: 2.8,
  },
  {
    key: "vm-animal-marine-seal-bark",
    scopeKey: "marine",
    promptAr: "اسمع نباح الفقمة وقلّد نبرته المتقطعة!",
    characterOrSource: "نباح الفقمة — الفقمة",
    clipKind: 'sound-effect',
    referenceTranscript: "نباح الفقمة",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/340/340990_4438873-hq.mp3",
      pageUrl: "https://freesound.org/people/BuytheField/sounds/340990",
      licenceNote: "CC0 1.0 (freesound · BuytheField)",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
  },
  {
    key: "vm-animal-marine-blue-whale-song",
    scopeKey: "marine",
    promptAr: "اسمع صوت الحوت الأزرق العميق وقلّد رنّته!",
    characterOrSource: "صوت الحوت الأزرق — الحوت الأزرق",
    clipKind: 'sound-effect',
    referenceTranscript: "صوت الحوت الأزرق",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/b/b2/Blue_whale_atlantic2.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Blue_whale_atlantic2.ogg",
      licenceNote: "Public domain (wikimedia-commons · NOAA / Public domain)",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
  },
  {
    key: "vm-animal-marine-humpback-whale-song",
    scopeKey: "marine",
    promptAr: "اسمع غناء الحوت الأحدب وقلّد تموّج الصوت!",
    characterOrSource: "غناء الحوت الأحدب — الحوت الأحدب",
    clipKind: 'sound-effect',
    referenceTranscript: "غناء الحوت الأحدب",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/171/171945_3206712-hq.mp3",
      pageUrl: "https://freesound.org/people/RebekahDay/sounds/171945",
      licenceNote: "CC0 1.0 (freesound · RebekahDay)",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
  },
  {
    key: "vm-animal-birds-rooster-crow",
    scopeKey: "birds",
    promptAr: "اسمع صياح الديك وقلّده بنفس المدّة والطبقة!",
    characterOrSource: "صياح الديك — الديك",
    clipKind: 'sound-effect',
    referenceTranscript: "صياح الديك",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/43/43382_50975-hq.mp3",
      pageUrl: "https://freesound.org/people/AGFX/sounds/43382",
      licenceNote: "CC0 1.0 (freesound · AGFX)",
    },
    startSeconds: 0,
    durationSeconds: 3.0,
  },
  {
    key: "vm-animal-birds-rooster-morning",
    scopeKey: "birds",
    promptAr: "اسمع صيحة الديك السريعة وقلّدها بأقرب نغمة!",
    characterOrSource: "أذان الديك السريع — الديك",
    clipKind: 'sound-effect',
    referenceTranscript: "أذان الديك السريع",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/476/476158_1661766-hq.mp3",
      pageUrl: "https://freesound.org/people/felix.blume/sounds/476158",
      licenceNote: "CC0 1.0 (freesound · felix.blume)",
    },
    startSeconds: 0,
    durationSeconds: 2.1,
  },
  {
    key: "vm-animal-birds-eagle-screech",
    scopeKey: "birds",
    promptAr: "اسمع صرخة النسر وقلّد حدّتها!",
    characterOrSource: "صرخة النسر — النسر",
    clipKind: 'sound-effect',
    referenceTranscript: "صرخة النسر",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/5/59/Bald_Eagle_Yellowstone_National_Park.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Bald_Eagle_Yellowstone_National_Park.ogg",
      licenceNote: "Public domain (wikimedia-commons · National Park Service)",
    },
    startSeconds: 0,
    durationSeconds: 2.5,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-raven-caw",
    scopeKey: "birds",
    promptAr: "اسمع نعيب الغراب وقلّد خشونة صوته!",
    characterOrSource: "نعيب الغراب — الغراب",
    clipKind: 'sound-effect',
    referenceTranscript: "نعيب الغراب",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/0/0b/Forest_Raven_Call.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Forest_Raven_Call.ogg",
      licenceNote: "CC BY-SA 3.0 (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 3.7,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-duck-quack",
    scopeKey: "birds",
    promptAr: "اسمع بطبطة البطة وقلّد إيقاعها السريع!",
    characterOrSource: "بطبطة البطة — البطة",
    clipKind: 'sound-effect',
    referenceTranscript: "بطبطة البطة",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/f/fa/Anas_platyrhynchos_-_Mallard_-_XC62258.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Anas_platyrhynchos_-_Mallard_-_XC62258.ogg",
      licenceNote: "CC BY-SA 3.0 (wikimedia-commons · Xeno-canto / Wikimedia Commons)",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-peacock-call",
    scopeKey: "birds",
    promptAr: "اسمع صيحة الطاووس المميزة وقلّدها بأقرب صوت!",
    characterOrSource: "صيحة الطاووس — الطاووس",
    clipKind: 'sound-effect',
    referenceTranscript: "صيحة الطاووس",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/9/9e/Peacock2.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Peacock2.ogg",
      licenceNote: "CC BY-SA 3.0 (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 2.8,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-seagull-call",
    scopeKey: "birds",
    promptAr: "اسمع صياح النورس على البحر وقلّده!",
    characterOrSource: "صياح النورس — النورس",
    clipKind: 'sound-effect',
    referenceTranscript: "صياح النورس",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/6/62/Larus_marinus.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Larus_marinus.ogg",
      licenceNote: "CC BY-SA 3.0 (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 3.6,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-woodpecker-drum",
    scopeKey: "birds",
    promptAr: "اسمع إيقاع نقّار الخشب وقلّد سرعة النقر!",
    characterOrSource: "نقر نقّار الخشب — نقّار الخشب",
    clipKind: 'sound-effect',
    referenceTranscript: "نقر نقّار الخشب",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/a/a2/Picidae_pecking_on_wood.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Picidae_pecking_on_wood.ogg",
      licenceNote: "CC BY-SA 3.0 (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 2.5,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-swan-call",
    scopeKey: "birds",
    promptAr: "اسمع نداء البجع البوقي وقلّد نبرته!",
    characterOrSource: "نداء البجع — البجع",
    clipKind: 'sound-effect',
    referenceTranscript: "نداء البجع",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/5/5c/Cygnus_buccinator_-_Trumpeter_Swan_XC96531.mp3",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Cygnus_buccinator_-_Trumpeter_Swan_XC96531.mp3",
      licenceNote: "CC BY-SA 3.0 (wikimedia-commons · Xeno-canto / Wikimedia Commons)",
    },
    startSeconds: 0,
    durationSeconds: 3.1,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-parrot-scream",
    scopeKey: "birds",
    promptAr: "اسمع صيحة الببغاء وقلّد نبرتها العالية!",
    characterOrSource: "صيحة الببغاء — الببغاء",
    clipKind: 'sound-effect',
    referenceTranscript: "صيحة الببغاء",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://cdn.freesound.org/previews/456/456802_9159316-hq.mp3",
      pageUrl: "https://freesound.org/people/Breviceps/sounds/456802",
      licenceNote: "CC0 1.0 (freesound · Breviceps)",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-birds-owl-hoot",
    scopeKey: "birds",
    promptAr: "اسمع نعيق البومة بالليل وقلّد هديره!",
    characterOrSource: "نعيق البومة — البومة",
    clipKind: 'sound-effect',
    referenceTranscript: "نعيق البومة",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/b/bf/Strix_aluco_male.oga",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Strix_aluco_male.oga",
      licenceNote: "CC BY-SA 4.0 (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
    awaitsClearerClip: true,
  },
  {
    key: "vm-animal-desert-horse-neigh",
    scopeKey: "desert",
    promptAr: "اسمع صهيل الحصان وقلّده بنفس الحماس والمدّة!",
    characterOrSource: "صهيل الحصان — الحصان",
    clipKind: 'sound-effect',
    referenceTranscript: "صهيل الحصان",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/7/7a/Mares-Prefer-the-Voices-of-Highly-Fertile-Stallions-pone.0118468.s004.oga",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Mares-Prefer-the-Voices-of-Highly-Fertile-Stallions-pone.0118468.s004.oga",
      licenceNote: "CC BY 4.0 (wikimedia-commons · PLOS ONE / Wikimedia Commons)",
    },
    startSeconds: 0,
    durationSeconds: 3.4,
  },
  {
    key: "vm-animal-desert-sheep-bleat",
    scopeKey: "desert",
    promptAr: "اسمع ثغاء الخروف وقلّد اهتزاز الصوت!",
    characterOrSource: "ثغاء الخروف — الخروف",
    clipKind: 'sound-effect',
    referenceTranscript: "ثغاء الخروف",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/1/13/Sheep_bleating.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Sheep_bleating.ogg",
      licenceNote: "Public domain (wikimedia-commons · Public domain)",
    },
    startSeconds: 0,
    durationSeconds: 3.5,
  },
  {
    key: "vm-animal-desert-rattlesnake-rattle",
    scopeKey: "desert",
    promptAr: "اسمع صوت تحذير الأفعى وقلّد إيقاعه السريع!",
    characterOrSource: "خشخشة الأفعى — الأفعى",
    clipKind: 'sound-effect',
    referenceTranscript: "خشخشة الأفعى",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/2/22/Rattlesnake.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Rattlesnake.ogg",
      licenceNote: "Public domain (wikimedia-commons · Public domain)",
    },
    startSeconds: 0,
    durationSeconds: 3.0,
  },
  {
    key: "vm-animal-desert-fox-bark",
    scopeKey: "desert",
    promptAr: "اسمع نباح الثعلب بالليل وقلّد نبرته الحادة!",
    characterOrSource: "نباح الثعلب — الثعلب",
    clipKind: 'sound-effect',
    referenceTranscript: "نباح الثعلب",
    maxRecordSeconds: 5,
    source: {
      directAudioUrl: "https://upload.wikimedia.org/wikipedia/commons/f/f3/Bellender_Fuchs.ogg",
      pageUrl: "https://commons.wikimedia.org/wiki/File:Bellender_Fuchs.ogg",
      licenceNote: "CC BY-SA 3.0 (wikimedia-commons · Wikimedia Commons contributor)",
    },
    startSeconds: 0,
    durationSeconds: 3.0,
  },
];

const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** YouTube video ids are 11 characters of [A-Za-z0-9_-]. */
const YOUTUBE_VIDEO_ID = /^[A-Za-z0-9_-]{11}$/;

const filled = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;

const finite = (value: unknown): value is number =>
  typeof value === 'number' && Number.isFinite(value);

/**
 * Every rule a clip breaks, as `<key>: <rule>` lines; empty when the list is
 * usable. A list with any error is not used at all: a wrong second or a
 * missing source is a curation mistake, not something to generate around.
 */
export function validatePinnedVoiceMimicClips(
  clips: readonly PinnedVoiceMimicClip[],
): string[] {
  const errors: string[] = [];
  const keys = new Set<string>();
  clips.forEach((clip, index) => {
    const at = filled(clip?.key) ? clip.key : `clips[${index}]`;
    if (!filled(clip?.key) || !KEY.test(clip.key)) {
      errors.push(`${at}: key must be kebab-case`);
    } else if (keys.has(clip.key)) {
      errors.push(`${at}: key is not unique`);
    } else {
      keys.add(clip.key);
    }
    if (
      !PINNED_VOICE_MIMIC_SCOPE_KEYS.includes(
        clip?.scopeKey as PinnedVoiceMimicScopeKey,
      )
    ) {
      errors.push(`${at}: scopeKey must be a supported pinned Scope`);
    }
    for (const field of [
      'promptAr',
      'characterOrSource',
      'referenceTranscript',
    ] as const) {
      if (!filled(clip?.[field])) errors.push(`${at}: ${field} is empty`);
    }
    if (clip?.clipKind !== 'speech' && clip?.clipKind !== 'sound-effect') {
      errors.push(`${at}: clipKind must be speech or sound-effect`);
    }
    if (
      !finite(clip?.durationSeconds) ||
      clip.durationSeconds < PINNED_CLIP_MIN_SECONDS ||
      clip.durationSeconds > PINNED_CLIP_MAX_SECONDS
    ) {
      errors.push(
        `${at}: durationSeconds must be ${PINNED_CLIP_MIN_SECONDS}–${PINNED_CLIP_MAX_SECONDS}`,
      );
    }
    if (!finite(clip?.startSeconds) || clip.startSeconds < 0) {
      errors.push(`${at}: startSeconds must be 0 or more`);
    }
    if (
      !finite(clip?.maxRecordSeconds) ||
      clip.maxRecordSeconds < PINNED_RECORD_MIN_SECONDS ||
      clip.maxRecordSeconds > PINNED_RECORD_MAX_SECONDS
    ) {
      errors.push(
        `${at}: maxRecordSeconds must be ${PINNED_RECORD_MIN_SECONDS}–${PINNED_RECORD_MAX_SECONDS}`,
      );
    }
    const youtube = clip?.source?.youtubeVideoId;
    const itunes = clip?.source?.itunesTrackId;
    const direct = clip?.source?.directAudioUrl;
    if (youtube === undefined && itunes === undefined && direct === undefined) {
      errors.push(
        `${at}: source needs a youtubeVideoId, an itunesTrackId, or a directAudioUrl`,
      );
    }
    if (youtube !== undefined && !YOUTUBE_VIDEO_ID.test(String(youtube))) {
      errors.push(`${at}: youtubeVideoId is not a YouTube video id`);
    }
    if (
      itunes !== undefined &&
      !(Number.isInteger(itunes) && (itunes as number) > 0)
    ) {
      errors.push(`${at}: itunesTrackId must be a positive integer`);
    }
    if (direct !== undefined && !/^https:\/\//i.test(String(direct))) {
      errors.push(`${at}: directAudioUrl must be an https URL`);
    }
  });
  return errors;
}

/**
 * The Scope's pinned clips, in list order. Empty for a Scope with none, and
 * for any list that breaks a rule (see `validatePinnedVoiceMimicClips`).
 */
export function pinnedVoiceMimicClipsForScope(
  scopeKey: string,
  clips: readonly PinnedVoiceMimicClip[] = VOICE_MIMIC_CLIPS,
): PinnedVoiceMimicClip[] {
  if (validatePinnedVoiceMimicClips(clips).length) return [];
  return clips.filter(
    (clip) => clip.scopeKey === scopeKey && !clip.awaitsClearerClip,
  );
}

/** The library identity of a pinned clip, so it is never asked twice. */
export function pinnedVoiceMimicEntityId(key: string): string {
  return `voice-mimic-clip:${key}`;
}

/**
 * One unused clip per ordinal, in an order seeded by the job, never the same
 * clip twice in a batch and never one the library already holds. Ordinals
 * the Scope has no unused clip left for are returned in `unplanned`; the
 * caller leaves those to the model.
 */
export function planPinnedVoiceMimicClips(input: {
  clips: readonly PinnedVoiceMimicClip[];
  ordinals: readonly number[];
  seed: string;
  usedEntityIds?: readonly string[];
}): { plans: Map<number, PinnedVoiceMimicClip>; unplanned: number[] } {
  const used = new Set(input.usedEntityIds ?? []);
  const open = input.clips
    .filter((clip) => !used.has(pinnedVoiceMimicEntityId(clip.key)))
    .map((clip) => ({
      clip,
      rank: createHash('sha256')
        .update(`${input.seed}:${clip.key}`)
        .digest('hex'),
    }))
    .sort((a, b) => a.rank.localeCompare(b.rank))
    .map(({ clip }) => clip);
  const plans = new Map<number, PinnedVoiceMimicClip>();
  const unplanned: number[] = [];
  input.ordinals.forEach((ordinal, index) => {
    const clip = open[index];
    if (clip) plans.set(ordinal, clip);
    else unplanned.push(ordinal);
  });
  return { plans, unplanned };
}

/** Where a pinned clip comes from, as a page a person can open. */
export function pinnedVoiceMimicSourceUrl(clip: PinnedVoiceMimicClip): string {
  if (clip.source.youtubeVideoId) {
    return `https://www.youtube.com/watch?v=${clip.source.youtubeVideoId}`;
  }
  if (clip.source.pageUrl) return clip.source.pageUrl;
  if (clip.source.directAudioUrl) return clip.source.directAudioUrl;
  return `https://music.apple.com/song/${clip.source.itunesTrackId}`;
}
