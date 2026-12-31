export const CLOSEST_VOICE_MIMIC_MODE = "voice-mimic" as const;
export const CLOSEST_VOICE_MIMIC_MAX_ATTEMPTS = 2;
/**
 * The longest «تقليد الصوت» clip the room hears, and the longest take a player
 * records (owner, 2026-12-16). Mirrors the backend's constant of this name; an
 * item authored with a longer recording still plays at this length.
 */
export const CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS = 4;
export const CLOSEST_VOICE_MIMIC_DEFAULT_MAX_RECORD_SECONDS =
  CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS;

/** The authored slider of a مين أقرب item, as the server projects it. */
export interface ClosestSlider {
  mode: "numeric-range" | "between-anchors" | "colour-hue" | "voice-mimic";
  min: number;
  max: number;
  step?: number;
  unit?: string;
  /** What 3 to 10 of the unit are called («7 دول»); only with `unit`. */
  unitPlural?: string;
  /** Authored reading of the number; absent means an ordinary quantity. */
  displayFormat?: "number" | "calendar-year";
  leftAnchor?: string;
  rightAnchor?: string;
  /** `numeric-range` only: seconds the picture is shown, then taken away. */
  pictureSeconds?: number;
  /** `voice-mimic` only: whether the target clip is spoken dialogue or a sound effect. */
  clipKind?: "speech" | "sound-effect";
  /** `voice-mimic` only: maximum recording length per take in seconds (default 4, never more than 4 in play). */
  maxRecordSeconds?: number;
  /** `voice-mimic` only: optional phrase hint shown for speech clips. */
  targetTranscript?: string;
  /** `voice-mimic` only: measured length of the reference clip. */
  clipSeconds?: number;
}

/**
 * The unit beside one number: «7 دول» but «11 دولة». Arabic counts 3 to 10 with
 * the plural, so an item that authored one uses it for those whole numbers. An
 * item that did not is written as before.
 */
export function closestUnitFor(
  value: number,
  slider?: Pick<ClosestSlider, "unit" | "unitPlural">,
): string | undefined {
  if (!slider?.unit) return undefined;
  return slider.unitPlural &&
    Number.isInteger(value) &&
    value >= 3 &&
    value <= 10
    ? slider.unitPlural
    : slider.unit;
}

/**
 * How one مين أقرب number is written, everywhere it is written.
 *
 * A calendar year is a value, not an amount: it takes no unit and no thousands
 * separator, because «1930 سنة» reads as a duration and «١٬٩٣٠» reads as a
 * quantity, and the question asked for neither. Ordinary quantities keep the
 * grouped locale formatting and their authored unit.
 *
 * The distinction is read from the item's authored `displayFormat` and never
 * guessed from magnitude: a count of 1930 and the year 1930 are the same number,
 * so nothing about the value itself can tell them apart. An item that authored
 * nothing is a quantity, which is what every item written before this field
 * existed meant.
 */
export function formatClosestValue(
  value: number,
  slider?: ClosestSlider,
): string {
  if (slider?.mode === CLOSEST_VOICE_MIMIC_MODE) {
    return `${Math.round(value)}%`;
  }
  if (
    slider?.mode === "numeric-range" &&
    slider.displayFormat === "calendar-year"
  )
    return new Intl.NumberFormat("en-US", { useGrouping: false }).format(value);
  const number = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 4,
  }).format(value);
  const unit = closestUnitFor(value, slider);
  return unit ? `${number} ${unit}` : number;
}
