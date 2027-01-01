import type {
  RakkibhaPayload,
  ChallengeAnswerMode,
  ContentAnswerPayload,
  ContentItem,
  ContentItemStatus,
  ContentMediaType,
  VoteConsensusRule,
  Top5Payload,
  OneCluePayload,
  ContentPattern,
  EkshifniPayload,
  LaTahriqhaPayload,
  LaqathaPayload,
  FirstNotePayload,
  OddPieceHotspotPayload,
  OddPieceDifficulty,
} from "../types";
import {
  validateHotspotTolerance,
  validateNormalizedHotspotPolygon,
  type NormalizedHotspotPoint,
} from "./odd-piece-hotspot.geometry";

/**
 * Content Item form state and its payload builder.
 *
 * Structural validity per answer mode is decided by the backend compatibility
 * policy — the single source of truth. What lives here is only the shape of the
 * editor and the minimum presence checks needed to keep the form usable; the
 * server's issue list is what the admin ultimately sees.
 */

/**
 * What the Content Engine writes on an item's payload and this form does not
 * show: the tags that keep two questions out of one challenge, a Bomb card's
 * text, and how a picture shows its subject. An edit gives them back as they
 * were.
 */
const ENGINE_PAYLOAD_FIELDS = [
  "drawTags",
  "bombTextCard",
  "subjectPresentation",
] as const;

/**
 * The stored metadata this form does not edit, given back on every save: the
 * server replaces metadata whole, so what is left out here would be wiped.
 */
const KEPT_METADATA_FIELDS = [
  "source",
  "tags",
  "familyKey",
  "subject",
  "entityId",
] as const;

export interface ContentItemFormValues {
  scopeId: string;
  promptAr: string;
  promptEn: string;
  compatibleChallengeTypeIds: string[];
  mediaType: ContentMediaType;
  mediaUrls: string[];
  /** The video clip's length, from the server's reading of the file. */
  mediaDurationMs?: number;
  /** Where the video clip was taken from. Admin only. */
  mediaSourceUrl: string;
  revealMediaUrl: string;
  status: ContentItemStatus;
  isReusableAcrossSessions: boolean;
  notes: string;
  answer: AnswerFormState;
  top5: Top5FormState;
  rakkibha: RakkibhaFormState;
  oneClue: OneClueFormState;
  combo: ComboFormState;
  marhala: MarhalaFormState;
  oddPiece: OddPieceFormState;
  laqatha: LaqathaFormState;
  firstNote: FirstNoteFormState;
  ekshifni: EkshifniFormState;
  laTahriqha: LaTahriqhaFormState;
  /** The stored `KEPT_METADATA_FIELDS`, on an item that has metadata at all. */
  keptMetadata?: Record<string, unknown>;
  /** The stored `ENGINE_PAYLOAD_FIELDS`, when the item has any. */
  engineFields?: Record<string, unknown>;
}

export const ODD_PIECE_CHALLENGE_SLUG = "odd-piece";

export interface OddPieceHotspotImageFormState {
  url: string;
  width: string;
  height: string;
  orientation: "landscape" | "portrait" | "square";
  assetOrigin: "authentic" | "ai-edited";
  sourceUrl: string;
  licenceNote: string;
  editedRegion: string;
  editModel: string;
}

export interface OddPieceV2FormState {
  difficulty: OddPieceDifficulty | "";
  modifiedImage: OddPieceHotspotImageFormState;
  originalImage: OddPieceHotspotImageFormState;
  intruderVehicleIdentity: string;
  intruderVehicleLabel: string;
  intruderPartIdentity: string;
  intruderPartLabel: string;
  polygon: NormalizedHotspotPoint[];
  /**
   * The second changed area, carried through untouched: the form has no editor
   * for it, and dropping it on save made a tap on the second lamp score wrong.
   */
  secondaryPolygon?: NormalizedHotspotPoint[];
  tolerance: string;
}

export const ODD_PIECE_DIFFICULTIES = [
  { value: "easy", label: "سهل" },
  { value: "medium", label: "متوسط" },
  { value: "hard", label: "صعب" },
] as const;

export interface OddPieceFormState {
  enabled: boolean;
  targetVehicleIdentity: string;
  targetVehicleLabel: string;
  v2?: OddPieceV2FormState;
}

export function hasOddPieceMechanic(
  selected: ReadonlyArray<{ challengeType: { slug: string } }>,
): boolean {
  return selected.some(
    (configuration) =>
      configuration.challengeType.slug === ODD_PIECE_CHALLENGE_SLUG,
  );
}

function emptyOddPieceState(): OddPieceFormState {
  return {
    enabled: false,
    targetVehicleIdentity: "",
    targetVehicleLabel: "",
    v2: emptyOddPieceV2State(),
  };
}

function emptyHotspotImageState(): OddPieceHotspotImageFormState {
  return {
    url: "",
    width: "",
    height: "",
    orientation: "landscape",
    assetOrigin: "authentic",
    sourceUrl: "",
    licenceNote: "",
    editedRegion: "",
    editModel: "",
  };
}

export function emptyOddPieceV2State(): OddPieceV2FormState {
  return {
    difficulty: "",
    modifiedImage: emptyHotspotImageState(),
    originalImage: emptyHotspotImageState(),
    intruderVehicleIdentity: "",
    intruderVehicleLabel: "",
    intruderPartIdentity: "",
    intruderPartLabel: "",
    polygon: [],
    // 2% of the normalized image edge: about 24px on a 1200px-wide source and
    // 16px on an 800px-tall source. The field remains configurable and the
    // shared contract caps it at 0.25; authors must opt into anything larger.
    tolerance: "0.02",
  };
}

function toHotspotImageState(
  image: OddPieceHotspotPayload["modifiedImage"] | undefined,
): OddPieceHotspotImageFormState {
  if (!image) return emptyHotspotImageState();
  return {
    url: image.media?.assets?.[0]?.url ?? "",
    width: image.width ? String(image.width) : "",
    height: image.height ? String(image.height) : "",
    orientation: image.orientation ?? "landscape",
    assetOrigin: image.provenance?.assetOrigin ?? "authentic",
    sourceUrl: image.provenance?.sourceUrl ?? "",
    licenceNote: image.provenance?.licenceNote ?? "",
    editedRegion: image.provenance?.editedRegion ?? "",
    editModel: image.provenance?.editModel ?? "",
  };
}

export function toOddPieceFormState(
  payload: Partial<OddPieceHotspotPayload> | undefined,
): OddPieceFormState {
  // A record still carrying the retired four-piece payload has nothing this
  // form can edit: it opens as a blank puzzle to be authored again.
  if (payload?.variant !== "odd-piece" || payload.version !== 2)
    return emptyOddPieceState();
  return {
    enabled: true,
    targetVehicleIdentity: payload.targetVehicleIdentity ?? "",
    targetVehicleLabel: payload.targetVehicleLabel ?? "",
    v2: {
      difficulty: payload.difficulty ?? "",
      modifiedImage: toHotspotImageState(payload.modifiedImage),
      originalImage: toHotspotImageState(payload.originalImage),
      intruderVehicleIdentity: payload.intruderVehicleIdentity ?? "",
      intruderVehicleLabel: payload.intruderVehicleLabel ?? "",
      intruderPartIdentity: payload.intruderPartIdentity ?? "",
      intruderPartLabel: payload.intruderPartLabel ?? "",
      polygon: payload.hotspot?.polygon ?? [],
      ...(payload.hotspot?.secondaryPolygon?.length
        ? { secondaryPolygon: payload.hotspot.secondaryPolygon }
        : {}),
      tolerance:
        payload.hotspot?.tolerance === undefined
          ? "0.02"
          : String(payload.hotspot.tolerance),
    },
  };
}

/** A ContentItem cannot carry two different mechanic-owned payload shapes. */
export function selectCompatibleContentPattern(
  currentIds: string[],
  nextId: string,
  patternById: Record<string, ContentPattern>,
): string[] {
  const nextPattern = patternById[nextId] ?? "generic";
  return [
    ...currentIds.filter(
      (id) => (patternById[id] ?? "generic") === nextPattern,
    ),
    nextId,
  ];
}

/**
 * "صعوبة السؤال" as an author picks it, and the stage it means.
 *
 * The label is authoring copy; `stage` is the canonical value that persists. A
 * Combo run rises through these four in order, so the stage *is* the question's
 * position in the run — which is why it is Combo's own metadata and not a shared
 * `difficulty` field other mechanics would inherit a meaning for.
 */
export const COMBO_DIFFICULTIES = [
  { stage: 1, label: "متوسط" },
  { stage: 2, label: "متوسط صعب" },
  { stage: 3, label: "صعب" },
  { stage: 4, label: "صعب جدًا" },
] as const;

export type ComboStageValue = (typeof COMBO_DIFFICULTIES)[number]["stage"];

export const COMBO_CHALLENGE_SLUG = "combo";

/**
 * Whether the author has selected الكومبو.
 *
 * By slug, deliberately: Combo answers in the generic `match` mode that every
 * typed-answer mechanic shares, so neither the answer mode nor its content
 * pattern can single it out.
 */
export function hasComboMechanic(
  selected: ReadonlyArray<{ challengeType: { slug: string } }>,
): boolean {
  return selected.some(
    (configuration) =>
      configuration.challengeType.slug === COMBO_CHALLENGE_SLUG,
  );
}

export interface ComboFormState {
  enabled: boolean;
  /** Empty until the author chooses; never defaulted to a stage on their behalf. */
  stage: ComboStageValue | "";
}

function emptyComboState(): ComboFormState {
  return { enabled: false, stage: "" };
}

/** The stage on a saved item, or empty when it carries none. */
export function toComboFormState(
  payload: { comboStage?: unknown } | undefined,
): ComboFormState {
  const stage = payload?.comboStage;
  const known = COMBO_DIFFICULTIES.find((entry) => entry.stage === stage);
  return known ? { enabled: true, stage: known.stage } : emptyComboState();
}

/**
 * "صعوبة السؤال" for المرحلة, and the band it means.
 *
 * The values are the backend's own vocabulary verbatim — a team elects one of
 * these *before* the question is drawn, and the band decides how far a correct
 * answer can move them. Deliberately not Combo's stage: a stage is a position in
 * a fixed progression, a band is a risk the players choose, and sharing one field
 * would let a rebalance of either silently change the other's gameplay.
 */
export const MARHALA_DIFFICULTIES = [
  { value: "easy", label: "سهل" },
  { value: "medium", label: "متوسط" },
  { value: "hard", label: "صعب" },
] as const;

export type MarhalaDifficultyValue =
  (typeof MARHALA_DIFFICULTIES)[number]["value"];

export const MARHALA_CHALLENGE_SLUG = "marhala";

/**
 * Whether the author has selected المرحلة.
 *
 * By slug, like Combo and for the same reason: Marhala answers in the generic
 * `match` mode every typed-answer mechanic shares, so neither the answer mode nor
 * the content pattern can single it out.
 */
export function hasMarhalaMechanic(
  selected: ReadonlyArray<{ challengeType: { slug: string } }>,
): boolean {
  return selected.some(
    (configuration) =>
      configuration.challengeType.slug === MARHALA_CHALLENGE_SLUG,
  );
}

export interface MarhalaFormState {
  enabled: boolean;
  /** Empty until the author chooses; never defaulted to a band on their behalf. */
  difficulty: MarhalaDifficultyValue | "";
  /**
   * Set when the saved item carries a difficulty this contract does not define.
   *
   * Such an item is unplayable — the runtime draw reads the same predicate the
   * form does — so the author is told the stored value is unusable and asked to
   * choose. Nothing is guessed on their behalf: inventing سهل for a broken value
   * would silently change what the item does in a race.
   */
  unknownStored?: string;
}

function emptyMarhalaState(): MarhalaFormState {
  return { enabled: false, difficulty: "" };
}

/** The band on a saved item, empty when it carries none, flagged when unusable. */
export function toMarhalaFormState(
  payload: { marhalaDifficulty?: unknown } | undefined,
): MarhalaFormState {
  const raw = payload?.marhalaDifficulty;
  const known = MARHALA_DIFFICULTIES.find((entry) => entry.value === raw);
  if (known) return { enabled: true, difficulty: known.value };
  if (raw === undefined || raw === null) return emptyMarhalaState();
  return { enabled: true, difficulty: "", unknownStored: String(raw) };
}

export const ONE_CLUE_VALUES = [5, 4, 3, 2, 1] as const;
export const ONE_CLUE_PROMPT_AR = "اكتشف الإجابة المستهدفة من الأدلة";

export interface OneClueFormState {
  enabled: boolean;
  targetAnswer: string;
  clues: string[];
}

function emptyOneClueState(): OneClueFormState {
  return {
    enabled: false,
    targetAnswer: "",
    clues: ONE_CLUE_VALUES.map(() => ""),
  };
}

export const EKSHIFNI_CHALLENGE_SLUG = "ekshifni";
export const EKSHIFNI_REGION_COUNT = 6;
export const EKSHIFNI_PROMPT_AR = "من هذا المشهور؟";

/**
 * The six authored roles, in the order they are presented to the author.
 *
 * Authoring vocabulary only — a player sees the numbers 1..6, because a mask
 * labelled "the eyes" is half the answer. The order is also what turns an
 * authored region into its player-facing number, so it is stable.
 */
export const EKSHIFNI_REGION_ROLES = [
  "eyes",
  "hair-head",
  "mouth-facial-hair",
  "outfit",
  "background",
  "distinctive-detail",
] as const;

export type EkshifniRegionRole = (typeof EKSHIFNI_REGION_ROLES)[number];

export const EKSHIFNI_ROLE_LABEL: Record<EkshifniRegionRole, string> = {
  eyes: "العينان",
  "hair-head": "الشعر / الرأس",
  "mouth-facial-hair": "الفم / اللحية",
  outfit: "الملابس",
  background: "الخلفية",
  "distinctive-detail": "تفصيلة مميزة",
};

export interface EkshifniRegionFormState {
  localId: string;
  role: EkshifniRegionRole;
  /** Fractions of the image, 0..1 — never screen pixels. */
  x: string;
  y: string;
  width: string;
  height: string;
}

export interface EkshifniFormState {
  enabled: boolean;
  /** The celebrity's name — the first accepted answer. */
  targetAnswer: string;
  regions: EkshifniRegionFormState[];
}

export function hasEkshifniMechanic(
  selected: ReadonlyArray<{ challengeType: { slug: string } }>,
): boolean {
  return selected.some(
    (configuration) =>
      configuration.challengeType.slug === EKSHIFNI_CHALLENGE_SLUG,
  );
}

/** Six evenly spread starter boxes, so an author adjusts rather than invents. */
function emptyEkshifniState(): EkshifniFormState {
  return {
    enabled: false,
    targetAnswer: "",
    regions: EKSHIFNI_REGION_ROLES.map((role, index) => ({
      localId: `region-${index + 1}`,
      role,
      x: String(0.05 + (index % 3) * 0.32),
      y: index < 3 ? "0.1" : "0.55",
      width: "0.28",
      height: "0.3",
    })),
  };
}

export function toEkshifniFormState(
  payload: Partial<EkshifniPayload> | undefined,
  targetAnswer: string,
): EkshifniFormState {
  if (payload?.variant !== "ekshifni") return emptyEkshifniState();
  const empty = emptyEkshifniState();
  return {
    enabled: true,
    targetAnswer,
    regions: empty.regions.map((fallback, index) => {
      const region = payload.regions?.[index];
      if (!region) return fallback;
      return {
        localId: region.localId ?? fallback.localId,
        role: (EKSHIFNI_REGION_ROLES as readonly string[]).includes(region.role)
          ? (region.role as EkshifniRegionRole)
          : fallback.role,
        x: String(region.shape?.x ?? fallback.x),
        y: String(region.shape?.y ?? fallback.y),
        width: String(region.shape?.width ?? fallback.width),
        height: String(region.shape?.height ?? fallback.height),
      };
    }),
  };
}

/** The modes new Closest content may choose between. */
export const CLOSEST_SLIDER_MODES = [
  "numeric-range",
  "numeric-references",
  "between-anchors",
  "colour-hue",
  "voice-mimic",
] as const;

/** «تذكّر اللون»: the wheel is the range, so the author never sets these. */
export const CLOSEST_COLOUR_BOUNDS = {
  min: "0",
  max: "360",
  step: "1",
} as const;
export const CLOSEST_COLOUR_REVEAL_MAX_SECONDS = 10;

/** «تقليد الصوت»: similarity is always scored 0..100 with target fixed to 100. */
export const CLOSEST_VOICE_MIMIC_BOUNDS = {
  min: "0",
  max: "100",
  step: "1",
  correctValue: "100",
} as const;
/** Play caps every take at 4 seconds, whatever an item says. */
export const CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS = 4;
export const CLOSEST_VOICE_MIMIC_MIN_RECORD_SECONDS = 3;
export const CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS = 10;

export type ClosestVoiceClipKind = "speech" | "sound-effect";

export const CLOSEST_VOICE_CLIP_KINDS: readonly ClosestVoiceClipKind[] = [
  "speech",
  "sound-effect",
] as const;

/**
 * The hue of a `#rrggbb` colour, or undefined when it has none.
 *
 * A colour question is answered on the colour wheel alone, so a grey, a white
 * or a black — which sit at its centre, not on it — cannot be the answer. The
 * picker can hand one back; this is where the form finds out.
 */
export function hexToHue(hex: string): number | undefined {
  const match = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex.trim());
  if (!match) return undefined;
  const [r, g, b] = match.slice(1).map((part) => parseInt(part, 16) / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const spread = max - min;
  // Too close to the grey axis to name a hue anyone could aim for.
  if (spread < 0.12) return undefined;
  const raw =
    max === r
      ? ((g - b) / spread) % 6
      : max === g
        ? (b - r) / spread + 2
        : (r - g) / spread + 4;
  return Math.round((raw * 60 + 360) % 360) % 360;
}

/** The colour a hue is played as — the same formula the players' screens use. */
export function hueToHex(hue: number): string {
  const h = (((hue % 360) + 360) % 360) / 60;
  const lightness = 0.5;
  const chroma = (1 - Math.abs(2 * lightness - 1)) * 0.85;
  const x = chroma * (1 - Math.abs((h % 2) - 1));
  const [r, g, b] =
    h < 1
      ? [chroma, x, 0]
      : h < 2
        ? [x, chroma, 0]
        : h < 3
          ? [0, chroma, x]
          : h < 4
            ? [0, x, chroma]
            : h < 5
              ? [x, 0, chroma]
              : [chroma, 0, x];
  const offset = lightness - chroma / 2;
  return `#${[r, g, b]
    .map((part) =>
      Math.round((part + offset) * 255)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export type ClosestSliderMode = (typeof CLOSEST_SLIDER_MODES)[number];

/** Whether the author has actually chosen a continuum. */
export function hasClosestSliderMode(
  interaction: AnswerFormState["closestInteraction"],
): interaction is ClosestSliderMode {
  return (CLOSEST_SLIDER_MODES as readonly string[]).includes(interaction);
}

export const LA_TAHRIQHA_CHALLENGE_SLUG = "la-tahriqha";
export const LA_TAHRIQHA_INGREDIENT_COUNT = 8;
export const LA_TAHRIQHA_CORRECT_COUNT = 5;
export const LA_TAHRIQHA_DISTRACTOR_COUNT = 3;
export const LA_TAHRIQHA_PROMPT_AR = "وش مكوّنات هذا الطبق؟";

export interface LaTahriqhaIngredientFormState {
  localId: string;
  label: string;
  correct: boolean;
}

/**
 * Typed: a dish lists every true core ingredient — at least five, no upper
 * limit. Any of them counts as correct; five correct picks is the full dish.
 */
export const LA_TAHRIQHA_TYPED_MIN_KEYS = 5;

/** The typed key rows to show: the saved keys, padded with "" up to five. */
export function laTahriqhaTypedKeyRows(keys: readonly string[] | undefined): string[] {
  const rows = [...(keys ?? [])];
  while (rows.length < LA_TAHRIQHA_TYPED_MIN_KEYS) rows.push("");
  return rows;
}

export type LaTahriqhaInputMode = "cards" | "typed";

/** Name keys are typed as one line, split on a comma or «،». */
export function parseLaTahriqhaNameKeys(raw: string | undefined): string[] {
  return (raw ?? "")
    .split(/[,،]/)
    .map((key) => key.trim())
    .filter(Boolean);
}

export interface LaTahriqhaFormState {
  enabled: boolean;
  /** Absent means cards, so existing forms and saved items are unchanged. */
  inputMode?: LaTahriqhaInputMode;
  /** Typed: every core ingredient as a pantry key, ≥ 5 ("" while unpicked). */
  ingredientKeys?: string[];
  /** Typed: comma or «،» separated pantry keys named in the dish. */
  nameKeys?: string;
  /** Typed: real but non-essential pantry keys, one line like `nameKeys`. */
  extraKeys?: string;
  dishName: string;
  dishNote: string;
  /** Empty means the product baseline; an author only fills this to override. */
  timerSeconds: string;
  ingredients: LaTahriqhaIngredientFormState[];
}

export function hasLaTahriqhaMechanic(
  selected: ReadonlyArray<{ challengeType: { slug: string } }>,
): boolean {
  return selected.some(
    (configuration) =>
      configuration.challengeType.slug === LA_TAHRIQHA_CHALLENGE_SLUG,
  );
}

/**
 * Eight empty cards, the first five pre-marked as correct.
 *
 * The split is the contract, so the form starts already satisfying it and an
 * author edits labels rather than discovering the rule by breaking it. The order
 * here is authoring order only: the runtime shuffles the eight before anyone
 * sees them, which is why an author may safely keep the correct ones together.
 */
function emptyLaTahriqhaState(): LaTahriqhaFormState {
  return {
    enabled: false,
    dishName: "",
    dishNote: "",
    timerSeconds: "",
    ingredients: Array.from(
      { length: LA_TAHRIQHA_INGREDIENT_COUNT },
      (_, index) => ({
        localId: `ingredient-${index + 1}`,
        label: "",
        correct: index < LA_TAHRIQHA_CORRECT_COUNT,
      }),
    ),
  };
}

export function toLaTahriqhaFormState(
  payload: Partial<LaTahriqhaPayload> | undefined,
): LaTahriqhaFormState {
  if (payload?.variant !== "la-tahriqha") return emptyLaTahriqhaState();
  const empty = emptyLaTahriqhaState();
  return {
    enabled: true,
    ...(payload.inputMode === "typed"
      ? {
          inputMode: "typed" as const,
          ingredientKeys: laTahriqhaTypedKeyRows(payload.ingredientKeys),
          nameKeys: (payload.nameKeys ?? []).join("، "),
          extraKeys: (payload.extraKeys ?? []).join("، "),
        }
      : {}),
    dishName: payload.dishName?.ar ?? "",
    dishNote: payload.dishNote?.ar ?? "",
    timerSeconds:
      payload.timerSeconds === undefined ? "" : String(payload.timerSeconds),
    ingredients: empty.ingredients.map((fallback, index) => {
      const ingredient = payload.ingredients?.[index];
      if (!ingredient) return fallback;
      return {
        localId: ingredient.localId ?? fallback.localId,
        label: ingredient.label?.ar ?? "",
        correct: ingredient.correct === true,
      };
    }),
  };
}

export const LAQATHA_CHALLENGE_SLUG = "laqatha";
export const LAQATHA_VALUES = [5, 4, 3, 2, 1] as const;
export const LAQATHA_PROMPT_AR = "خمّن الفيلم من الأدلة الخمسة";

export type LaqathaClueModality = "text" | "image" | "audio";

export interface LaqathaClueFormState {
  modality: LaqathaClueModality;
  text: string;
  mediaUrl: string;
}

export interface LaqathaFormState {
  enabled: boolean;
  /** The canonical movie title — the first accepted answer. */
  targetAnswer: string;
  clues: LaqathaClueFormState[];
}

export function hasLaqathaMechanic(
  selected: ReadonlyArray<{ challengeType: { slug: string } }>,
): boolean {
  return selected.some(
    (configuration) =>
      configuration.challengeType.slug === LAQATHA_CHALLENGE_SLUG,
  );
}

function emptyLaqathaState(): LaqathaFormState {
  return {
    enabled: false,
    targetAnswer: "",
    clues: LAQATHA_VALUES.map(() => ({
      modality: "text" as LaqathaClueModality,
      text: "",
      mediaUrl: "",
    })),
  };
}

export const FIRST_NOTE_CHALLENGE_SLUG = "first-note";
export interface FirstNoteFormState {
  enabled: boolean;
  title: string;
  clue: string;
  clueLabel: string;
  audioUrl: string;
}
export function hasFirstNoteMechanic(
  selected: ReadonlyArray<{ challengeType: { slug: string } }>,
): boolean {
  return selected.some(
    (entry) => entry.challengeType.slug === FIRST_NOTE_CHALLENGE_SLUG,
  );
}
function emptyFirstNoteState(): FirstNoteFormState {
  return { enabled: false, title: "", clue: "", clueLabel: "", audioUrl: "" };
}
function toFirstNoteFormState(
  payload: Partial<FirstNotePayload> | undefined,
  title: string,
  audioUrl: string,
): FirstNoteFormState {
  if (payload?.variant !== "first-note") return emptyFirstNoteState();
  return {
    enabled: true,
    title,
    clue: payload.contextualClue?.ar ?? "",
    clueLabel: payload.clueLabel?.ar ?? "",
    audioUrl,
  };
}

export function toLaqathaFormState(
  payload: Partial<LaqathaPayload> | undefined,
  targetAnswer: string,
): LaqathaFormState {
  if (payload?.variant !== "laqatha") return emptyLaqathaState();
  return {
    enabled: true,
    targetAnswer,
    clues: LAQATHA_VALUES.map((_value, index) => {
      const clue = payload.clues?.[index];
      const type = clue?.media?.type;
      const modality: LaqathaClueModality =
        type === "image" ? "image" : type === "audio" ? "audio" : "text";
      return {
        modality,
        text: clue?.text?.ar ?? "",
        mediaUrl: clue?.media?.assets?.[0]?.url ?? "",
      };
    }),
  };
}

/** One of the three fixed private segments of a "ركّبها" item. */
export interface RakkibhaCandidateFormState {
  localId: string;
  canonicalIdentity: string;
  imageUrl: string;
  contentAr: string;
}
export interface RakkibhaCandidateViewFormState {
  id: string;
  contentAr: string;
  candidates: RakkibhaCandidateFormState[];
}
export interface RakkibhaFormState {
  enabled: boolean;
  instructionAr: string;
  referenceImageUrl: string;
  referenceContentAr: string;
  candidateViews: RakkibhaCandidateViewFormState[];
  correctCanonicalIdentity: string;
  safetyConfirmed: boolean;
  explanation: string;
}
function emptyRakkibhaState(): RakkibhaFormState {
  const candidates = (prefix: string): RakkibhaCandidateFormState[] =>
    [1, 2, 3].map((number) => ({
      localId: `option-${number}`,
      canonicalIdentity: `${prefix}-${number}`,
      imageUrl: "",
      contentAr: "",
    }));
  return {
    enabled: false,
    instructionAr: "واحد يشوف الشكل الناقص والباقين يشوفون قطع مختلفة.",
    referenceImageUrl: "",
    referenceContentAr: "",
    candidateViews: [
      { id: "holder-1", contentAr: "", candidates: candidates("holder-1") },
      { id: "holder-2", contentAr: "", candidates: candidates("holder-2") },
    ],
    correctCanonicalIdentity: "",
    safetyConfirmed: false,
    explanation: "",
  };
}

/** Exactly ten entries per Top 5 item: five ranked 1..5 and five traps. */
export const TOP5_ENTRY_COUNT = 10;
export const TOP5_RANKED_COUNT = 5;

export interface Top5EntryFormState {
  id: string;
  label: string;
  shortLabel: string;
  imageUrl: string;
  /** `"trap"`, or the rank as a string. There is no third state. */
  classification: "trap" | `${number}`;
}

export interface Top5FormState {
  title: string;
  instruction: string;
  rankingBasis: string;
  sourceLabel: string;
  sourceUrl: string;
  asOfDate: string;
  explanation: string;
  entries: Top5EntryFormState[];
}

function emptyTop5State(): Top5FormState {
  return {
    title: "",
    instruction: "",
    rankingBasis: "",
    sourceLabel: "",
    sourceUrl: "",
    asOfDate: "",
    explanation: "",
    entries: Array.from({ length: TOP5_ENTRY_COUNT }, (_, index) => ({
      id: `entry-${index + 1}`,
      label: "",
      shortLabel: "",
      imageUrl: "",
      classification: (index < TOP5_RANKED_COUNT
        ? String(index + 1)
        : "trap") as Top5EntryFormState["classification"],
    })),
  };
}

export interface AnswerFormState {
  mode: ChallengeAnswerMode;
  options: Array<{ id: string; label: string }>;
  correctOptionId: string;
  correctValue: string;
  acceptedTolerance: string;
  acceptedAnswers: string;
  /** «وش المثل؟» only: the words a typed proverb must hold, one a line. */
  keyWords?: string;
  consensusRule: VoteConsensusRule;
  fragments: Array<{ seat: number; clue: string }>;
  closestInteraction:
    | ""
    | "legacy"
    | "numeric-range"
    | "numeric-references"
    | "between-anchors"
    | "colour-hue"
    | "voice-mimic";
  /** Seconds the picture is shown, then taken away. Not on the form. */
  closestPictureSeconds?: number;
  /** `colour-hue` only: seconds the picture stays in colour; blank = default. */
  closestRevealSeconds: string;
  /** `voice-mimic` only: speech (tone + words) or sound-effect (tone + rhythm). */
  closestVoiceClipKind: ClosestVoiceClipKind;
  /** `voice-mimic` only: max recording duration in seconds (3–10, default 8). */
  closestVoiceMaxRecordSeconds: string;
  /** `voice-mimic` only: optional reference transcript when `clipKind === 'speech'`. */
  closestVoiceTargetTranscript: string;
  /** `voice-mimic` only: measured length of the reference clip, in seconds. */
  closestVoiceClipSeconds: string;
  /**
   * How the number is read. Explicit, never inferred from magnitude — a count of
   * 1930 and the year 1930 are the same number.
   */
  closestDisplayFormat: "number" | "calendar-year";
  closestMin: string;
  closestMax: string;
  closestStep: string;
  closestUnit: string;
  /** What 3 to 10 of the unit are called («7 دول»). Saved only beside a unit. */
  closestUnitPlural: string;
  closestLeftAnchor: string;
  closestRightAnchor: string;
  /**
   * «اسم الجواب»: the between-anchors answer in words («22 فبراير»), shown on
   * the reveal only. Empty means the reveal shows no label.
   */
  closestAnswerLabel: string;
}

export function emptyAnswerState(
  mode: ChallengeAnswerMode = "multiple_choice",
): AnswerFormState {
  return {
    mode,
    options: [
      { id: "option-1", label: "" },
      { id: "option-2", label: "" },
    ],
    correctOptionId: "option-1",
    correctValue: "",
    acceptedTolerance: "",
    acceptedAnswers: "",
    consensusRule: "majority",
    fragments: [
      { seat: 1, clue: "" },
      { seat: 2, clue: "" },
    ],
    // New Closest content chooses its own continuum. There is no default, and
    // "legacy" is not offered: it exists for the catalog authored before the
    // slider, not for anything being authored now.
    closestInteraction: "",
    closestRevealSeconds: "",
    closestVoiceClipKind: "speech",
    closestVoiceMaxRecordSeconds: String(
      CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS,
    ),
    closestVoiceTargetTranscript: "",
    closestVoiceClipSeconds: "",
    closestDisplayFormat: "number",
    closestMin: "",
    closestMax: "",
    closestStep: "",
    closestUnit: "",
    closestUnitPlural: "",
    closestLeftAnchor: "",
    closestRightAnchor: "",
    closestAnswerLabel: "",
  };
}

export function emptyContentItemForm(scopeId: string): ContentItemFormValues {
  return {
    scopeId,
    promptAr: "",
    promptEn: "",
    compatibleChallengeTypeIds: [],
    mediaType: "none",
    mediaUrls: [],
    mediaSourceUrl: "",
    revealMediaUrl: "",
    status: "draft",
    isReusableAcrossSessions: false,
    notes: "",
    answer: emptyAnswerState(),
    top5: emptyTop5State(),
    rakkibha: emptyRakkibhaState(),
    oneClue: emptyOneClueState(),
    combo: emptyComboState(),
    marhala: emptyMarhalaState(),
    oddPiece: emptyOddPieceState(),
    ekshifni: emptyEkshifniState(),
    laTahriqha: emptyLaTahriqhaState(),
    laqatha: emptyLaqathaState(),
    firstNote: emptyFirstNoteState(),
  };
}

export function toRakkibhaFormState(
  payload: RakkibhaPayload | undefined,
): RakkibhaFormState {
  if (payload?.variant !== "visual-assembly") return emptyRakkibhaState();
  return {
    enabled: true,
    instructionAr: payload.instruction?.ar ?? "",
    referenceImageUrl: payload.reference?.media?.assets?.[0]?.url ?? "",
    referenceContentAr: payload.reference?.content?.ar ?? "",
    candidateViews: (payload.candidateViews ?? []).map((view) => ({
      id: view.id,
      contentAr: view.content?.ar ?? "",
      candidates: view.candidates.map((candidate) => ({
        localId: candidate.localId,
        canonicalIdentity: candidate.canonicalIdentity,
        imageUrl: candidate.media?.assets?.[0]?.url ?? "",
        contentAr: candidate.content?.ar ?? "",
      })),
    })),
    correctCanonicalIdentity: payload.correctCanonicalIdentity ?? "",
    safetyConfirmed: payload.authorSafetyConfirmation === true,
    explanation: payload.explanation ?? "",
  };
}

export function toContentItemForm(item: ContentItem): ContentItemFormValues {
  const payload = item.answerPayload;
  const top5Payload = item.mechanicPayload as Partial<Top5Payload> | undefined;
  const emptyTop5 = emptyTop5State();
  const oneCluePayload = item.mechanicPayload as
    Partial<OneCluePayload> | undefined;
  const laqathaPayload = item.mechanicPayload as
    Partial<LaqathaPayload> | undefined;
  const firstNotePayload = item.mechanicPayload as
    Partial<FirstNotePayload> | undefined;
  // One Clue and القطها both carry `clues`; only القطها stamps a `variant`.
  const isLaqatha = laqathaPayload?.variant === "laqatha";
  const isFirstNote = firstNotePayload?.variant === "first-note";
  const isOneClue = Boolean(oneCluePayload?.clues) && !isLaqatha;
  const acceptedAnswers = payload.acceptedAnswers ?? [];
  const closestSlider = (
    item.mechanicPayload as
      | {
          closestSlider?: {
            mode?:
              | "numeric-range"
              | "between-anchors"
              | "colour-hue"
              | "voice-mimic";
            min?: number;
            max?: number;
            step?: number;
            revealSeconds?: number;
            pictureSeconds?: number;
            clipKind?: ClosestVoiceClipKind;
            maxRecordSeconds?: number;
            targetTranscript?: string;
            clipSeconds?: number;
            unit?: string;
            unitPlural?: string;
            displayFormat?: "number" | "calendar-year";
            leftAnchor?: string;
            rightAnchor?: string;
            answerLabel?: string;
          };
        }
      | undefined
  )?.closestSlider;
  const engineFields = Object.fromEntries(
    ENGINE_PAYLOAD_FIELDS.filter(
      (field) => item.mechanicPayload?.[field] !== undefined,
    ).map((field) => [field, item.mechanicPayload![field]]),
  );
  const keptMetadata = Object.fromEntries(
    KEPT_METADATA_FIELDS.filter(
      (field) => item.metadata?.[field] !== undefined,
    ).map((field) => [field, item.metadata![field]]),
  );
  const mediaDurationMs = item.media?.assets?.[0]?.durationMs;
  return {
    ...(Object.keys(engineFields).length ? { engineFields } : {}),
    ...(item.metadata ? { keptMetadata } : {}),
    scopeId: item.scopeId,
    promptAr: item.prompt.ar,
    promptEn: item.prompt.en ?? "",
    compatibleChallengeTypeIds: [...item.compatibleChallengeTypeIds],
    mediaType: item.media?.type ?? "none",
    mediaUrls: (item.media?.assets ?? []).map((asset) => asset.url),
    ...(mediaDurationMs !== undefined ? { mediaDurationMs } : {}),
    mediaSourceUrl: item.metadata?.mediaSourceUrl ?? "",
    revealMediaUrl: item.revealMedia?.assets?.[0]?.url ?? "",
    status: item.status,
    isReusableAcrossSessions: item.isReusableAcrossSessions,
    notes: item.metadata?.notes ?? "",
    combo: toComboFormState(
      item.mechanicPayload as { comboStage?: unknown } | undefined,
    ),
    marhala: toMarhalaFormState(
      item.mechanicPayload as { marhalaDifficulty?: unknown } | undefined,
    ),
    answer: {
      ...emptyAnswerState(payload.mode),
      mode: payload.mode,
      options: (payload.options ?? []).map((option) => ({
        id: option.id,
        label: option.label.ar,
      })),
      correctOptionId: payload.correctOptionId ?? "",
      correctValue:
        payload.correctValue === undefined
          ? closestSlider?.mode === "voice-mimic"
            ? CLOSEST_VOICE_MIMIC_BOUNDS.correctValue
            : ""
          : String(payload.correctValue),
      acceptedTolerance:
        payload.acceptedTolerance === undefined
          ? ""
          : String(payload.acceptedTolerance),
      ...(payload.keyWords?.length
        ? { keyWords: payload.keyWords.join("\n") }
        : {}),
      acceptedAnswers: acceptedAnswers
        .slice(isOneClue || isLaqatha || isFirstNote ? 1 : 0)
        .join("\n"),
      consensusRule: payload.consensusRule ?? "majority",
      fragments: (payload.splitPayload?.fragments ?? []).map((fragment) => ({
        seat: fragment.seat,
        clue: fragment.clue.ar,
      })),
      closestInteraction:
        closestSlider?.mode === "numeric-range" &&
        closestSlider.leftAnchor &&
        closestSlider.rightAnchor
          ? "numeric-references"
          : (closestSlider?.mode ?? "legacy"),
      closestRevealSeconds:
        closestSlider?.revealSeconds === undefined
          ? ""
          : String(closestSlider.revealSeconds),
      ...(closestSlider?.pictureSeconds === undefined
        ? {}
        : { closestPictureSeconds: closestSlider.pictureSeconds }),
      closestVoiceClipKind:
        closestSlider?.clipKind === "sound-effect" ? "sound-effect" : "speech",
      closestVoiceMaxRecordSeconds:
        closestSlider?.maxRecordSeconds === undefined
          ? String(CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS)
          : String(closestSlider.maxRecordSeconds),
      closestVoiceTargetTranscript: closestSlider?.targetTranscript ?? "",
      closestVoiceClipSeconds:
        typeof closestSlider?.clipSeconds === "number"
          ? String(closestSlider.clipSeconds)
          : "",
      closestMin:
        closestSlider?.min === undefined
          ? closestSlider?.mode === "voice-mimic"
            ? CLOSEST_VOICE_MIMIC_BOUNDS.min
            : ""
          : String(closestSlider.min),
      closestMax:
        closestSlider?.max === undefined
          ? closestSlider?.mode === "voice-mimic"
            ? CLOSEST_VOICE_MIMIC_BOUNDS.max
            : ""
          : String(closestSlider.max),
      closestStep:
        closestSlider?.step === undefined
          ? closestSlider?.mode === "voice-mimic"
            ? CLOSEST_VOICE_MIMIC_BOUNDS.step
            : ""
          : String(closestSlider.step),
      closestDisplayFormat:
        closestSlider?.displayFormat === "calendar-year"
          ? "calendar-year"
          : "number",
      closestUnit: closestSlider?.unit ?? "",
      closestUnitPlural: closestSlider?.unitPlural ?? "",
      closestLeftAnchor: closestSlider?.leftAnchor ?? "",
      closestRightAnchor: closestSlider?.rightAnchor ?? "",
      closestAnswerLabel:
        closestSlider?.mode === "between-anchors"
          ? (closestSlider.answerLabel ?? "")
          : "",
    },
    rakkibha: toRakkibhaFormState(
      item.mechanicPayload as RakkibhaPayload | undefined,
    ),
    oneClue: isOneClue
      ? {
          enabled: true,
          targetAnswer: acceptedAnswers[0] ?? "",
          clues: ONE_CLUE_VALUES.map(
            (_value, index) => oneCluePayload?.clues?.[index]?.text?.ar ?? "",
          ),
        }
      : emptyOneClueState(),
    laqatha: toLaqathaFormState(laqathaPayload, acceptedAnswers[0] ?? ""),
    firstNote: toFirstNoteFormState(
      firstNotePayload,
      acceptedAnswers[0] ?? "",
      item.media?.assets?.[0]?.url ?? "",
    ),
    oddPiece: toOddPieceFormState(
      item.mechanicPayload as Partial<OddPieceHotspotPayload> | undefined,
    ),
    ekshifni: toEkshifniFormState(
      item.mechanicPayload as Partial<EkshifniPayload> | undefined,
      acceptedAnswers[0] ?? "",
    ),
    laTahriqha: toLaTahriqhaFormState(
      item.mechanicPayload as Partial<LaTahriqhaPayload> | undefined,
    ),
    top5:
      top5Payload?.variant === "keep-or-give"
        ? {
            title: top5Payload.title ?? "",
            instruction: top5Payload.instruction ?? "",
            rankingBasis: top5Payload.rankingBasis ?? "",
            sourceLabel: top5Payload.sourceLabel ?? "",
            sourceUrl: top5Payload.sourceUrl ?? "",
            asOfDate: top5Payload.asOfDate ?? "",
            explanation: top5Payload.explanation ?? "",
            entries: Array.from({ length: TOP5_ENTRY_COUNT }, (_, index) => {
              const entry = top5Payload.entries?.[index];
              return {
                id: entry?.id ?? `entry-${index + 1}`,
                label: entry?.label ?? "",
                shortLabel: entry?.shortLabel ?? "",
                imageUrl: entry?.media?.url ?? "",
                // A stored `null` means the author said "trap"; a missing entry
                // gets the same default the empty form does.
                classification: (entry && entry.rank != null
                  ? String(entry.rank)
                  : "trap") as "trap" | `${number}`,
              };
            }),
          }
        : emptyTop5,
  };
}

function toNumber(value: string): number | undefined {
  if (!value.trim()) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function toLines(value: string): string[] {
  return value
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
}

export function buildAnswerPayload(
  answer: AnswerFormState,
): ContentAnswerPayload {
  const options = answer.options
    .filter((option) => option.label.trim())
    .map((option) => ({ id: option.id, label: { ar: option.label.trim() } }));

  switch (answer.mode) {
    case "multiple_choice":
      return {
        mode: "multiple_choice",
        options,
        correctOptionId: answer.correctOptionId,
      };
    case "closest":
      return {
        mode: "closest",
        correctValue:
          answer.closestInteraction === "voice-mimic"
            ? 100
            : (toNumber(answer.correctValue) as number),
        ...(toNumber(answer.acceptedTolerance) === undefined
          ? {}
          : { acceptedTolerance: toNumber(answer.acceptedTolerance) }),
      };
    case "match":
      return {
        mode: "match",
        acceptedAnswers: toLines(answer.acceptedAnswers),
        ...(toLines(answer.keyWords ?? "").length
          ? { keyWords: toLines(answer.keyWords ?? "") }
          : {}),
      };
    case "vote":
      return {
        mode: "vote",
        ...(options.length ? { options } : {}),
        consensusRule: answer.consensusRule,
      };
    case "split":
      return {
        mode: "split",
        splitPayload: {
          fragments: answer.fragments
            .filter((fragment) => fragment.clue.trim())
            .map((fragment) => ({
              seat: fragment.seat,
              clue: { ar: fragment.clue.trim() },
            })),
        },
        acceptedAnswers: toLines(answer.acceptedAnswers),
      };
    case "top_5":
      return { mode: "top_5" };
    case "odd_piece":
      return { mode: "odd_piece" };
    case "ryo":
    default:
      // Roadmap 6.1: an RYO prompt is multiple choice or a numeric estimate,
      // never open text.
      return options.length
        ? {
            mode: "ryo",
            options,
            correctOptionId: answer.correctOptionId,
          }
        : {
            mode: "ryo",
            options: null,
            correctValue: toNumber(answer.correctValue),
            ...(toNumber(answer.acceptedTolerance) === undefined
              ? {}
              : { acceptedTolerance: toNumber(answer.acceptedTolerance) }),
          };
  }
}

function buildHotspotImagePayload(image: OddPieceHotspotImageFormState) {
  const width = Number(image.width);
  const height = Number(image.height);
  return {
    media: {
      type: "image" as const,
      assets: [{ url: image.url.trim() }],
    },
    width,
    height,
    orientation: image.orientation,
    provenance: {
      assetOrigin: image.assetOrigin,
      sourceUrl: image.sourceUrl.trim(),
      ...(image.licenceNote.trim()
        ? { licenceNote: image.licenceNote.trim() }
        : {}),
      ...(image.editedRegion.trim()
        ? { editedRegion: image.editedRegion.trim() }
        : {}),
      ...(image.editModel.trim() ? { editModel: image.editModel.trim() } : {}),
    },
  };
}

function buildOddPieceV2Payload(
  oddPiece: OddPieceFormState,
): OddPieceHotspotPayload {
  const v2 = oddPiece.v2 ?? emptyOddPieceV2State();
  return {
    variant: "odd-piece",
    version: 2,
    difficulty: v2.difficulty as OddPieceDifficulty,
    modifiedImage: buildHotspotImagePayload(v2.modifiedImage),
    originalImage: buildHotspotImagePayload(v2.originalImage),
    targetVehicleIdentity: oddPiece.targetVehicleIdentity.trim(),
    targetVehicleLabel: oddPiece.targetVehicleLabel.trim(),
    intruderVehicleIdentity: v2.intruderVehicleIdentity.trim(),
    intruderVehicleLabel: v2.intruderVehicleLabel.trim(),
    intruderPartIdentity: v2.intruderPartIdentity.trim(),
    intruderPartLabel: v2.intruderPartLabel.trim(),
    hotspot: {
      polygon: v2.polygon,
      ...(v2.secondaryPolygon?.length
        ? { secondaryPolygon: v2.secondaryPolygon }
        : {}),
      tolerance: Number(v2.tolerance),
    },
  };
}

export function buildContentItemPayload(values: ContentItemFormValues) {
  const notes = values.notes.trim();
  const mediaSourceUrl =
    values.mediaType === "video" ? values.mediaSourceUrl.trim() : "";
  const metadata = {
    ...values.keptMetadata,
    ...(notes ? { notes } : {}),
    ...(mediaSourceUrl ? { mediaSourceUrl } : {}),
  };
  const mediaUrls = (
    values.firstNote.enabled ? [values.firstNote.audioUrl] : values.mediaUrls
  )
    .map((url) => url.trim())
    .filter(Boolean);
  const top5MechanicPayload =
    values.answer.mode === "top_5"
      ? {
          variant: "keep-or-give",
          title: values.top5.title.trim(),
          instruction: values.top5.instruction.trim(),
          rankingBasis: values.top5.rankingBasis.trim(),
          sourceLabel: values.top5.sourceLabel.trim(),
          sourceUrl: values.top5.sourceUrl.trim(),
          ...(values.top5.asOfDate ? { asOfDate: values.top5.asOfDate } : {}),
          // One list with the rank on the entry: there is no second array that
          // could disagree with it about which entries are real.
          entries: values.top5.entries.map((entry) => ({
            id: entry.id,
            label: entry.label.trim(),
            ...(entry.shortLabel.trim()
              ? { shortLabel: entry.shortLabel.trim() }
              : {}),
            ...(entry.imageUrl.trim()
              ? { media: { url: entry.imageUrl.trim() } }
              : {}),
            rank:
              entry.classification === "trap"
                ? null
                : Number(entry.classification),
          })),
          ...(values.top5.explanation.trim()
            ? { explanation: values.top5.explanation.trim() }
            : {}),
        }
      : undefined;
  const rakkibhaMechanicPayload = values.rakkibha.enabled
    ? {
        variant: "visual-assembly",
        family: "visual-assembly",
        instruction: { ar: values.rakkibha.instructionAr.trim() },
        reference: {
          ...(values.rakkibha.referenceContentAr.trim()
            ? { content: { ar: values.rakkibha.referenceContentAr.trim() } }
            : {}),
          media: {
            type: "image",
            assets: [{ url: values.rakkibha.referenceImageUrl.trim() }],
          },
        },
        candidateViews: values.rakkibha.candidateViews.map((view) => ({
          id: view.id.trim(),
          ...(view.contentAr.trim()
            ? { content: { ar: view.contentAr.trim() } }
            : {}),
          candidates: view.candidates.map((candidate) => ({
            localId: candidate.localId.trim(),
            canonicalIdentity: candidate.canonicalIdentity.trim(),
            ...(candidate.contentAr.trim()
              ? { content: { ar: candidate.contentAr.trim() } }
              : {}),
            media: {
              type: "image",
              assets: [{ url: candidate.imageUrl.trim() }],
            },
          })),
        })),
        correctCanonicalIdentity:
          values.rakkibha.correctCanonicalIdentity.trim(),
        supportedTeamSizes: [2, 3],
        authorSafetyConfirmation: values.rakkibha.safetyConfirmed,
        ...(values.rakkibha.explanation.trim()
          ? { explanation: values.rakkibha.explanation.trim() }
          : {}),
      }
    : undefined;
  const oneClueMechanicPayload = values.oneClue.enabled
    ? {
        clues: ONE_CLUE_VALUES.map((value, index) => ({
          order: index + 1,
          value,
          text: { ar: values.oneClue.clues[index]?.trim() ?? "" },
        })),
      }
    : undefined;
  // Only the canonical stage is persisted — never the Arabic label.
  const comboMechanicPayload =
    values.combo.enabled && values.combo.stage !== ""
      ? { comboStage: values.combo.stage }
      : undefined;
  // Same rule for المرحلة: the canonical band, never its Arabic label.
  const marhalaMechanicPayload =
    values.marhala.enabled && values.marhala.difficulty !== ""
      ? { marhalaDifficulty: values.marhala.difficulty }
      : undefined;
  const laqathaMechanicPayload = values.laqatha.enabled
    ? {
        variant: "laqatha" as const,
        clues: LAQATHA_VALUES.map((value, index) => {
          const clue = values.laqatha.clues[index];
          return {
            order: index + 1,
            value,
            ...(clue?.modality === "text"
              ? { text: { ar: clue?.text.trim() ?? "" } }
              : {
                  media: {
                    type: (clue?.modality ?? "image") as ContentMediaType,
                    assets: [{ url: clue?.mediaUrl.trim() ?? "" }],
                  },
                }),
          };
        }),
      }
    : undefined;
  const firstNoteMechanicPayload = values.firstNote.enabled
    ? {
        variant: "first-note" as const,
        contextualClue: { ar: values.firstNote.clue.trim() },
        ...(values.firstNote.clueLabel.trim()
          ? { clueLabel: { ar: values.firstNote.clueLabel.trim() } }
          : {}),
      }
    : undefined;
  const oddPieceMechanicPayload = values.oddPiece.enabled
    ? buildOddPieceV2Payload(values.oddPiece)
    : undefined;
  const ekshifniMechanicPayload = values.ekshifni.enabled
    ? {
        variant: "ekshifni" as const,
        regions: values.ekshifni.regions.map((region) => ({
          localId: region.localId.trim(),
          role: region.role,
          shape: {
            x: Number(region.x),
            y: Number(region.y),
            width: Number(region.width),
            height: Number(region.height),
          },
        })),
      }
    : undefined;
  const laTahriqhaTyped = values.laTahriqha.inputMode === "typed";
  const laTahriqhaNameKeys = parseLaTahriqhaNameKeys(
    values.laTahriqha.nameKeys,
  );
  const laTahriqhaExtraKeys = parseLaTahriqhaNameKeys(
    values.laTahriqha.extraKeys,
  );
  const laTahriqhaMechanicPayload = values.laTahriqha.enabled
    ? {
        variant: "la-tahriqha" as const,
        ...(laTahriqhaTyped ? { inputMode: "typed" as const } : {}),
        dishName: { ar: values.laTahriqha.dishName.trim() },
        ...(values.laTahriqha.dishNote.trim()
          ? { dishNote: { ar: values.laTahriqha.dishNote.trim() } }
          : {}),
        ...(laTahriqhaTyped
          ? {
              ingredientKeys: (values.laTahriqha.ingredientKeys ?? []).map(
                (key) => key.trim(),
              ),
              ...(laTahriqhaNameKeys.length
                ? { nameKeys: laTahriqhaNameKeys }
                : {}),
              ...(laTahriqhaExtraKeys.length
                ? { extraKeys: laTahriqhaExtraKeys }
                : {}),
            }
          : {}),
        // The backend type still requires the field; a typed dish sends none.
        ingredients: laTahriqhaTyped
          ? []
          : values.laTahriqha.ingredients.map((ingredient) => ({
              localId: ingredient.localId.trim(),
              label: { ar: ingredient.label.trim() },
              correct: ingredient.correct,
            })),
        // Absent means the product baseline, so an untouched field must not
        // become a hard-coded thirty seconds in the payload.
        ...(values.laTahriqha.timerSeconds.trim()
          ? { timerSeconds: Number(values.laTahriqha.timerSeconds) }
          : {}),
      }
    : undefined;
  /**
   * One payload holding every selected mechanic's own keys.
   *
   * An item may be compatible with more than one mechanic, and each owns a
   * different part of this object — الكومبو its stage, المرحلة its band, ركّبها its
   * segments. Merging rather than overwriting is what lets that be true: a
   * mechanic contributes its keys or contributes nothing, and no mechanic can
   * silently erase another's. The wrapper payloads remain mutually exclusive by
   * content pattern, so they never actually meet.
   */
  const mechanicPayload =
    (top5MechanicPayload ??
    rakkibhaMechanicPayload ??
    oneClueMechanicPayload ??
    comboMechanicPayload ??
    marhalaMechanicPayload ??
    oddPieceMechanicPayload ??
    laqathaMechanicPayload ??
    firstNoteMechanicPayload ??
    ekshifniMechanicPayload ??
    laTahriqhaMechanicPayload ??
    (values.answer.mode === "closest" &&
    hasClosestSliderMode(values.answer.closestInteraction)
      ? {}
      : values.engineFields))
      ? {
          ...values.engineFields,
          ...top5MechanicPayload,
          ...rakkibhaMechanicPayload,
          ...oneClueMechanicPayload,
          ...comboMechanicPayload,
          ...marhalaMechanicPayload,
          ...oddPieceMechanicPayload,
          ...laqathaMechanicPayload,
          ...firstNoteMechanicPayload,
          ...ekshifniMechanicPayload,
          ...laTahriqhaMechanicPayload,
          ...(values.answer.mode === "closest" &&
          hasClosestSliderMode(values.answer.closestInteraction)
            ? {
                closestSlider:
                  values.answer.closestInteraction === "voice-mimic"
                    ? {
                        mode: "voice-mimic" as const,
                        min: 0,
                        max: 100,
                        step: 1,
                        clipKind: values.answer.closestVoiceClipKind,
                        maxRecordSeconds:
                          toNumber(
                            values.answer.closestVoiceMaxRecordSeconds,
                          ) ?? CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS,
                        ...((toNumber(values.answer.closestVoiceClipSeconds) ??
                          0) > 0
                          ? {
                              clipSeconds: Math.min(
                                30,
                                toNumber(values.answer.closestVoiceClipSeconds)!,
                              ),
                            }
                          : {}),
                        ...(values.answer.closestVoiceClipKind === "speech" &&
                        values.answer.closestVoiceTargetTranscript.trim()
                          ? {
                              targetTranscript:
                                values.answer.closestVoiceTargetTranscript.trim(),
                            }
                          : {}),
                      }
                    : {
                        mode:
                          values.answer.closestInteraction ===
                          "numeric-references"
                            ? "numeric-range"
                            : values.answer.closestInteraction,
                        min: toNumber(values.answer.closestMin),
                        max: toNumber(values.answer.closestMax),
                        ...(toNumber(values.answer.closestStep) === undefined
                          ? {}
                          : { step: toNumber(values.answer.closestStep) }),
                        // Not on the form: kept as it came, for as long as the
                        // question still has a picture to take away.
                        ...(values.answer.closestPictureSeconds !== undefined &&
                        values.mediaType === "image" &&
                        values.answer.closestInteraction.startsWith("numeric-")
                          ? {
                              pictureSeconds:
                                values.answer.closestPictureSeconds,
                            }
                          : {}),
                        ...(values.answer.closestInteraction ===
                          "numeric-range" ||
                        values.answer.closestInteraction ===
                          "numeric-references"
                          ? values.answer.closestDisplayFormat ===
                            "calendar-year"
                            ? { displayFormat: "calendar-year" as const }
                            : values.answer.closestUnit.trim()
                              ? {
                                  unit: values.answer.closestUnit.trim(),
                                  ...(values.answer.closestUnitPlural.trim()
                                    ? {
                                        unitPlural:
                                          values.answer.closestUnitPlural.trim(),
                                      }
                                    : {}),
                                }
                              : {}
                          : values.answer.closestInteraction === "colour-hue"
                            ? toNumber(values.answer.closestRevealSeconds) ===
                              undefined
                              ? {}
                              : {
                                  revealSeconds: toNumber(
                                    values.answer.closestRevealSeconds,
                                  ),
                                }
                            : {
                                leftAnchor:
                                  values.answer.closestLeftAnchor.trim(),
                                rightAnchor:
                                  values.answer.closestRightAnchor.trim(),
                                ...(values.answer.closestInteraction ===
                                  "between-anchors" &&
                                values.answer.closestAnswerLabel.trim()
                                  ? {
                                      answerLabel:
                                        values.answer.closestAnswerLabel.trim(),
                                    }
                                  : {}),
                              }),
                        ...(values.answer.closestInteraction ===
                        "numeric-references"
                          ? {
                              leftAnchor:
                                values.answer.closestLeftAnchor.trim(),
                              rightAnchor:
                                values.answer.closestRightAnchor.trim(),
                            }
                          : {}),
                      },
              }
            : {}),
        }
      : undefined;
  const signatureTargetAnswer = values.oneClue.enabled
    ? values.oneClue.targetAnswer
    : values.laqatha.enabled
      ? values.laqatha.targetAnswer
      : values.ekshifni.enabled
        ? values.ekshifni.targetAnswer
        : values.firstNote.title;
  // لا تحرقها answers in its own mode: the five correct cards are the answer,
  // so the item carries no accepted-answer text at all.
  const answerPayload = values.laTahriqha.enabled
    ? { mode: "la_tahriqha" as const }
    : values.oneClue.enabled ||
        values.laqatha.enabled ||
        values.ekshifni.enabled ||
        values.firstNote.enabled
      ? {
          mode: "match" as const,
          acceptedAnswers: [
            signatureTargetAnswer.trim(),
            ...toLines(values.answer.acceptedAnswers),
          ].filter(Boolean),
        }
      : buildAnswerPayload(values.answer);
  return {
    scopeId: values.scopeId,
    prompt: {
      ar:
        values.promptAr.trim() ||
        (values.oneClue.enabled
          ? ONE_CLUE_PROMPT_AR
          : values.laqatha.enabled
            ? LAQATHA_PROMPT_AR
            : values.ekshifni.enabled
              ? EKSHIFNI_PROMPT_AR
              : values.laTahriqha.enabled
                ? LA_TAHRIQHA_PROMPT_AR
                : values.firstNote.enabled
                  ? "خمّن اسم الأغنية"
                  : ""),
      ...(values.promptEn.trim() ? { en: values.promptEn.trim() } : {}),
    },
    compatibleChallengeTypeIds: values.compatibleChallengeTypeIds,
    ...(!values.firstNote.enabled && values.mediaType === "none"
      ? {}
      : {
          media: {
            type: values.firstNote.enabled ? "audio" : values.mediaType,
            assets: mediaUrls.map((url) => ({
              url,
              ...(values.mediaType === "video" &&
              values.mediaDurationMs !== undefined
                ? { durationMs: values.mediaDurationMs }
                : {}),
            })),
          },
        }),
    ...(values.mediaType === "image" && values.revealMediaUrl.trim()
      ? {
          revealMedia: {
            type: "image",
            assets: [{ url: values.revealMediaUrl.trim() }],
          },
        }
      : {}),
    answerPayload,
    ...(mechanicPayload ? { mechanicPayload } : {}),
    isReusableAcrossSessions: values.isReusableAcrossSessions,
    status: values.status,
    // Sent for an item that had any even when nothing is left in it: that is how
    // the last note or link is cleared.
    ...(values.keptMetadata || Object.keys(metadata).length
      ? { metadata }
      : {}),
  };
}

/** Presence-only checks that keep the form usable before the server replies. */
/**
 * The machine-checkable half of the "ركّبها" contract, mirrored from the backend
 * policy so an author sees the problem before saving rather than after.
 */
export function findRakkibhaProblems(values: ContentItemFormValues): string[] {
  const problems: string[] = [];
  const { rakkibha } = values;
  if (!rakkibha.instructionAr.trim()) {
    problems.push("تعليمات ركّبها مطلوبة.");
  }
  if (!rakkibha.referenceImageUrl.trim()) {
    problems.push("صورة الشكل الناقص مطلوبة.");
  }
  if (
    rakkibha.candidateViews.length < 2 ||
    rakkibha.candidateViews.some(
      (view) => view.candidates.length < 2 || view.candidates.length > 3,
    )
  ) {
    problems.push("أضف حاملَي قطع على الأقل، ولكل حامل قطعتان أو ثلاث.");
  }
  const candidates = rakkibha.candidateViews.flatMap((view) => view.candidates);
  if (
    candidates.some(
      (candidate) =>
        !candidate.localId.trim() ||
        !candidate.canonicalIdentity.trim() ||
        !candidate.imageUrl.trim(),
    )
  ) {
    problems.push("كل قطعة تحتاج معرفاً محلياً وهوية وصورة.");
  }
  if (
    !rakkibha.correctCanonicalIdentity.trim() ||
    candidates.filter(
      (candidate) =>
        candidate.canonicalIdentity === rakkibha.correctCanonicalIdentity,
    ).length !== 1
  ) {
    problems.push("يجب أن تطابق قطعة واحدة فقط الهوية الصحيحة.");
  }
  if (values.status === "ready" && !rakkibha.safetyConfirmed) {
    problems.push("أكّد أنك راجعت التوزيع قبل جعل العنصر جاهزاً.");
  }
  return problems;
}

export function normalizeArabicAnswerClient(raw: string): string {
  return raw
    .normalize("NFKC")
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function normalizedIdentity(value: string): string {
  return value.toLocaleLowerCase().replace(/[^a-z0-9]+/g, "");
}

function findOddPieceV2Problems(values: ContentItemFormValues): string[] {
  const { oddPiece } = values;
  const v2 = oddPiece.v2;
  if (!v2) return ["بيانات القطعة الدخيلة V2 غير موجودة."];
  const problems: string[] = [];
  if (
    !oddPiece.targetVehicleIdentity.trim() ||
    !oddPiece.targetVehicleLabel.trim()
  )
    problems.push("هوية السيارة الأساسية واسم الكشف مطلوبان.");
  if (!v2.difficulty) problems.push("اختر صعوبة القطعة: سهل أو متوسط أو صعب.");
  if (
    !v2.intruderVehicleIdentity.trim() ||
    !v2.intruderVehicleLabel.trim() ||
    !v2.intruderPartIdentity.trim() ||
    !v2.intruderPartLabel.trim()
  )
    problems.push("هوية السيارة والقطعة الدخيلة مطلوبة.");
  if (
    oddPiece.targetVehicleIdentity.trim() &&
    v2.intruderVehicleIdentity.trim() &&
    normalizedIdentity(oddPiece.targetVehicleIdentity) ===
      normalizedIdentity(v2.intruderVehicleIdentity)
  )
    problems.push("يجب أن تختلف هوية السيارة الدخيلة عن السيارة الأساسية.");

  const images = [
    ["الصورة المعدّلة", v2.modifiedImage],
    ["الصورة الأصلية", v2.originalImage],
  ] as const;
  images.forEach(([label, image]) => {
    if (!image.url.trim()) problems.push(`${label} مطلوبة.`);
    const width = Number(image.width);
    const height = Number(image.height);
    if (
      !Number.isInteger(width) ||
      width <= 0 ||
      !Number.isInteger(height) ||
      height <= 0
    )
      problems.push(`${label} تحتاج أبعاداً صحيحة.`);
    if (!image.sourceUrl.trim()) problems.push(`مصدر ${label} مطلوب.`);
    if (
      image.assetOrigin === "ai-edited" &&
      (!image.editedRegion.trim() || !image.editModel.trim())
    )
      problems.push(`${label} المعدّلة تحتاج منطقة التعديل ونموذجه.`);
  });
  const modifiedWidth = Number(v2.modifiedImage.width);
  const modifiedHeight = Number(v2.modifiedImage.height);
  const originalWidth = Number(v2.originalImage.width);
  const originalHeight = Number(v2.originalImage.height);
  if (
    modifiedWidth > 0 &&
    modifiedHeight > 0 &&
    originalWidth > 0 &&
    originalHeight > 0 &&
    (modifiedWidth !== originalWidth || modifiedHeight !== originalHeight)
  )
    problems.push("الصورة المعدّلة والأصلية يجب أن تتطابقا في الأبعاد.");

  const identities = [
    oddPiece.targetVehicleIdentity,
    oddPiece.targetVehicleLabel,
    v2.intruderVehicleIdentity,
    v2.intruderVehicleLabel,
    v2.intruderPartIdentity,
    v2.intruderPartLabel,
  ]
    .map(normalizedIdentity)
    .filter((value) => value.length >= 3);
  const modifiedMetadata = [
    v2.modifiedImage.url,
    v2.modifiedImage.sourceUrl,
    v2.modifiedImage.licenceNote,
    v2.modifiedImage.editedRegion,
  ]
    .map(normalizedIdentity)
    .join("");
  if (identities.some((identity) => modifiedMetadata.includes(identity)))
    problems.push("بيانات الصورة المعدّلة يجب ألا تكشف هوية الإجابة.");

  const tolerance = Number(v2.tolerance);
  problems.push(...validateHotspotTolerance(tolerance));
  problems.push(...validateNormalizedHotspotPolygon(v2.polygon));
  return problems;
}

export function findLocalFormProblems(
  values: ContentItemFormValues,
  /**
   * Whether the author is creating rather than editing.
   *
   * The only rule that differs is the Closest continuum: new content must
   * choose one, existing legacy content may stay as it is. Defaulting to `false`
   * keeps every existing caller — and every saved item — behaving exactly as
   * before.
   */
  authoring: { isNewItem?: boolean; isCandidateReview?: boolean } = {},
): string[] {
  const problems: string[] = [];
  if (authoring.isCandidateReview) {
    if (values.answer.mode === "multiple_choice") {
      const options = values.answer.options ?? [];
      if (options.length < 2 || options.length > 4) {
        problems.push(
          "يجب أن يحتوي سؤال الاختيار المتعدد على خيارين إلى 4 خيارات.",
        );
      }
      const seenNormalized = new Set<string>();
      for (const option of options) {
        const text = option.label ?? "";
        const normalized = normalizeArabicAnswerClient(text);
        if (!text.trim() || !normalized) {
          problems.push(
            "جميع خيارات الإجابة يجب أن تحتوي على نص عربي غير فارغ.",
          );
        } else if (seenNormalized.has(normalized)) {
          problems.push("لا يمكن تكرار نص الخيارات بعد تطبيع النص العربي.");
        } else {
          seenNormalized.add(normalized);
        }
      }
      if (
        !values.answer.correctOptionId.trim() ||
        !options.some((opt) => opt.id === values.answer.correctOptionId)
      ) {
        problems.push("حدد الخيار الصحيح من بين الخيارات المتاحة.");
      }
    } else if (values.answer.mode === "closest") {
      const isVoiceMimic = values.answer.closestInteraction === "voice-mimic";
      const min = isVoiceMimic ? 0 : toNumber(values.answer.closestMin);
      const max = isVoiceMimic ? 100 : toNumber(values.answer.closestMax);
      const step = isVoiceMimic ? 1 : toNumber(values.answer.closestStep);
      const target = isVoiceMimic ? 100 : toNumber(values.answer.correctValue);
      if (target === undefined) {
        problems.push("القيمة الصحيحة لمين أقرب مطلوبة ويجب أن تكون رقماً.");
      }
      if (
        min !== undefined &&
        max !== undefined &&
        step !== undefined &&
        min < max &&
        step > 0 &&
        target !== undefined &&
        target >= min &&
        target <= max
      ) {
        const stepsFromMin = (target - min) / step;
        if (Math.abs(stepsFromMin - Math.round(stepsFromMin)) > 1e-6) {
          problems.push(
            "الإجابة الصحيحة يجب أن تقع على شبكة خطوات المؤشر (قابلة للوصول من الحد الأدنى بمضاعفات الخطوة).",
          );
        }
      }
    } else if (values.answer.mode === "match") {
      const answers = toLines(values.answer.acceptedAnswers);
      if (!answers.length) {
        problems.push("أضف إجابة مقبولة واحدة على الأقل.");
      }
      const normalizedSet = new Set(answers.map(normalizeArabicAnswerClient));
      if (normalizedSet.size !== answers.length) {
        problems.push("لا يمكن تكرار الإجابات المقبولة بعد التطبيع.");
      }
    }
  }
  if (values.answer.mode === "closest") {
    const interaction = values.answer.closestInteraction;
    if (authoring.isNewItem && !hasClosestSliderMode(interaction)) {
      problems.push(
        "اختر طريقة التفاعل لمين أقرب: نطاق رقمي، بين نقطتي ارتكاز، تذكّر اللون، أو تقليد الصوت.",
      );
    }
    if (hasClosestSliderMode(interaction)) {
      // The fast local half of the backend's own contract, so an author is told
      // at the form rather than by a save that fails.
      if (interaction === "voice-mimic") {
        if (
          !(CLOSEST_VOICE_CLIP_KINDS as readonly string[]).includes(
            values.answer.closestVoiceClipKind,
          )
        )
          problems.push(
            "اختر نوع المقطع الصوتي: كلام / جملة أو صرخة / صوت.",
          );
        const maxRecord = toNumber(values.answer.closestVoiceMaxRecordSeconds);
        if (
          values.answer.closestVoiceMaxRecordSeconds.trim() &&
          (maxRecord === undefined ||
            !Number.isInteger(maxRecord) ||
            maxRecord < CLOSEST_VOICE_MIMIC_MIN_RECORD_SECONDS ||
            maxRecord > CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS)
        )
          problems.push(
            `أقصى مدة تسجيل عدد صحيح من ${CLOSEST_VOICE_MIMIC_MIN_RECORD_SECONDS} إلى ${CLOSEST_VOICE_MIMIC_MAX_RECORD_SECONDS} ثوانٍ.`,
          );
        if (
          values.mediaType !== "audio" ||
          !values.mediaUrls.some((url) => url.trim())
        )
          problems.push(
            "سؤال تقليد الصوت يحتاج ملف صوت مرجعي (الوسائط: صوت).",
          );
      } else {
        const min = toNumber(values.answer.closestMin);
        const max = toNumber(values.answer.closestMax);
        const step = toNumber(values.answer.closestStep);
        const target = toNumber(values.answer.correctValue);
        if (min === undefined || max === undefined || min >= max)
          problems.push(
            "حدّد حدًّا أدنى وحدًّا أعلى صحيحين، والأدنى أقل من الأعلى.",
          );
        else if (target !== undefined && (target < min || target > max))
          problems.push("الإجابة الصحيحة يجب أن تقع داخل النطاق المحدد.");
        if (
          values.answer.closestStep.trim() &&
          (step === undefined || step <= 0)
        )
          problems.push("الخطوة يجب أن تكون رقمًا موجبًا.");
        if (
          (interaction === "numeric-range" ||
            interaction === "numeric-references") &&
          values.answer.closestDisplayFormat === "calendar-year" &&
          values.answer.closestUnit.trim()
        )
          problems.push("سؤال السنة لا يأخذ وحدة — الرقم نفسه هو السنة.");
        if (interaction === "colour-hue") {
          if (min !== 0 || max !== 360)
            problems.push("سؤال اللون يغطي دائرة الألوان كاملة: من 0 إلى 360.");
          if (target !== undefined && target >= 360)
            problems.push("اختر اللون الصحيح من منتقي الألوان.");
          const reveal = toNumber(values.answer.closestRevealSeconds);
          if (
            values.answer.closestRevealSeconds.trim() &&
            (reveal === undefined ||
              !Number.isInteger(reveal) ||
              reveal < 1 ||
              reveal > CLOSEST_COLOUR_REVEAL_MAX_SECONDS)
          )
            problems.push(
              `مدة ظهور الصورة ملوّنة عدد صحيح من 1 إلى ${CLOSEST_COLOUR_REVEAL_MAX_SECONDS} ثوانٍ.`,
            );
          if (values.mediaType !== "image")
            problems.push("سؤال اللون يحتاج صورة: اللون موجود فيها.");
        }
        if (
          interaction === "between-anchors" ||
          interaction === "numeric-references"
        ) {
          const left = values.answer.closestLeftAnchor.trim();
          const right = values.answer.closestRightAnchor.trim();
          if (!left || !right || left === right)
            problems.push("نقطتا الارتكاز مطلوبتان ويجب أن تكونا مختلفتين.");
          if (
            interaction === "numeric-references" &&
            min !== undefined &&
            max !== undefined &&
            target !== undefined &&
            !(min < target && target < max)
          )
            problems.push("القيمة المطلوبة يجب أن تقع بين المرجعين الرقميين.");
        }
      }
    }
  }
  if (
    !values.promptAr.trim() &&
    !values.oneClue.enabled &&
    !values.laqatha.enabled &&
    !values.ekshifni.enabled &&
    !values.laTahriqha.enabled &&
    !values.firstNote.enabled
  )
    problems.push("نص السؤال بالعربية مطلوب.");
  if (!values.compatibleChallengeTypeIds.length) {
    problems.push("اختر نوع تحدٍ واحداً متوافقاً على الأقل.");
  }
  if (values.rakkibha.enabled) {
    problems.push(...findRakkibhaProblems(values));
  }
  if (values.combo.enabled && values.combo.stage === "") {
    problems.push("اختر صعوبة السؤال.");
  }
  if (values.marhala.enabled && values.marhala.difficulty === "") {
    // Also the path a saved-but-unusable value takes: the author must choose one,
    // and nothing is filled in for them.
    problems.push("اختر صعوبة السؤال.");
  }
  if (values.oneClue.enabled) {
    if (!values.oneClue.targetAnswer.trim())
      problems.push("الإجابة المستهدفة مطلوبة.");
    if (
      values.oneClue.clues.length !== ONE_CLUE_VALUES.length ||
      values.oneClue.clues.some((clue) => !clue.trim())
    )
      problems.push("اكتب الأدلة الخمسة كاملة.");
    const clues = values.oneClue.clues
      .map((clue) => clue.trim())
      .filter(Boolean);
    if (new Set(clues).size !== clues.length)
      problems.push("لا يمكن تكرار نص الدليل نفسه.");
  }
  if (values.laqatha.enabled) {
    const { laqatha } = values;
    if (!laqatha.targetAnswer.trim())
      problems.push("اسم الفيلم (الإجابة المستهدفة) مطلوب.");
    if (
      laqatha.clues.length !== LAQATHA_VALUES.length ||
      laqatha.clues.some((clue) =>
        clue.modality === "text" ? !clue.text.trim() : !clue.mediaUrl.trim(),
      )
    )
      problems.push("اكتب الأدلة الخمسة كاملة (نص أو رابط وسائط).");
  }
  if (values.firstNote.enabled) {
    if (!values.firstNote.title.trim()) problems.push("اسم الأغنية مطلوب.");
    if (!values.firstNote.clue.trim()) problems.push("الدليل السياقي مطلوب.");
    if (!values.firstNote.audioUrl.trim()) problems.push("مقطع الصوت مطلوب.");
  }
  if (values.oddPiece.enabled) {
    problems.push(...findOddPieceV2Problems(values));
  }
  if (values.ekshifni.enabled) {
    const { ekshifni } = values;
    // Deliberately the same shape as the backend's `validateEkshifniPayload`:
    // this is the fast, local half of one contract, not a second one. An item
    // the Admin accepts here must not be rejected by the room on game night.
    if (!ekshifni.targetAnswer.trim()) problems.push("اسم المشهور مطلوب.");
    if (values.mediaType !== "image" || !values.mediaUrls[0]?.trim())
      problems.push("اكشفني يحتاج صورة واحدة للمشهور.");
    if (ekshifni.regions.length !== EKSHIFNI_REGION_COUNT)
      problems.push("اكشفني يحتاج ستة أجزاء بالضبط.");
    const ids = ekshifni.regions.map((region) => region.localId.trim());
    if (ids.some((id) => !id) || new Set(ids).size !== ids.length)
      problems.push("معرفات الأجزاء يجب أن تكون موجودة وفريدة.");
    const roles = ekshifni.regions.map((region) => region.role);
    if (new Set(roles).size !== roles.length)
      problems.push("لا تكرر نوع الجزء أكثر من مرة في نفس الصورة.");
    const boxes = ekshifni.regions.map((region) => ({
      x: Number(region.x),
      y: Number(region.y),
      width: Number(region.width),
      height: Number(region.height),
    }));
    const fraction = (value: number) =>
      Number.isFinite(value) && value >= 0 && value <= 1;
    if (
      boxes.some(
        (box) =>
          !fraction(box.x) ||
          !fraction(box.y) ||
          !fraction(box.width) ||
          !fraction(box.height) ||
          box.width <= 0 ||
          box.height <= 0 ||
          box.x + box.width > 1.0001 ||
          box.y + box.height > 1.0001,
      )
    )
      problems.push(
        "أبعاد الأجزاء تكون نسبة من الصورة بين 0 و 1، وداخل حدود الصورة.",
      );
  }
  if (values.laTahriqha.enabled) {
    const { laTahriqha } = values;
    // Deliberately the same shape as the backend's `validateLaTahriqhaPayload`:
    // the fast, local half of one contract rather than a second one. A dish the
    // Admin accepts here must not be refused by the room on game night.
    if (!laTahriqha.dishName.trim()) problems.push("اسم الطبق مطلوب.");
    if (laTahriqha.inputMode === "typed") {
      const keys = (laTahriqha.ingredientKeys ?? []).map((key) => key.trim());
      if (
        keys.length < LA_TAHRIQHA_TYPED_MIN_KEYS ||
        keys.some((key) => !key)
      )
        problems.push(
          `اختر ${LA_TAHRIQHA_TYPED_MIN_KEYS} مكوّنات على الأقل من المكتبة، واحذف أي صف فارغ.`,
        );
      else if (new Set(keys).size !== keys.length)
        problems.push("مكوّنات الطبق يجب أن تكون مختلفة.");
    } else {
      if (laTahriqha.ingredients.length !== LA_TAHRIQHA_INGREDIENT_COUNT)
        problems.push("لا تحرقها يحتاج ثمانية مكوّنات بالضبط.");
      const ids = laTahriqha.ingredients.map((ingredient) =>
        ingredient.localId.trim(),
      );
      if (ids.some((id) => !id) || new Set(ids).size !== ids.length)
        problems.push("معرفات المكوّنات يجب أن تكون موجودة وفريدة.");
      if (laTahriqha.ingredients.some((ingredient) => !ingredient.label.trim()))
        problems.push("كل مكوّن يحتاج اسمًا بالعربية.");
      const correct = laTahriqha.ingredients.filter(
        (ingredient) => ingredient.correct,
      ).length;
      if (correct !== LA_TAHRIQHA_CORRECT_COUNT)
        problems.push(
          `يجب اختيار ${LA_TAHRIQHA_CORRECT_COUNT} مكوّنات صحيحة بالضبط.`,
        );
      if (
        laTahriqha.ingredients.length - correct !==
        LA_TAHRIQHA_DISTRACTOR_COUNT
      )
        problems.push(
          `يجب ترك ${LA_TAHRIQHA_DISTRACTOR_COUNT} مكوّنات خاطئة محتملة.`,
        );
    }
    if (laTahriqha.timerSeconds.trim()) {
      const seconds = Number(laTahriqha.timerSeconds);
      if (!Number.isInteger(seconds) || seconds < 5)
        problems.push("وقت الطبق يكون عددًا صحيحًا من الثواني، 5 على الأقل.");
    }
  }
  // Two mechanics can ask the author for the same thing — both take a صعوبة —
  // and saying it twice reads as two different problems.
  return [...new Set(problems)];
}
