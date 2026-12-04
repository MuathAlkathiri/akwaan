/** The authored slider of a مين أقرب item, as the server projects it. */
export interface ClosestSlider {
  mode: "numeric-range" | "between-anchors" | "colour-hue";
  min: number;
  max: number;
  step?: number;
  unit?: string;
  /** Authored reading of the number; absent means an ordinary quantity. */
  displayFormat?: "number" | "calendar-year";
  leftAnchor?: string;
  rightAnchor?: string;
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
  if (
    slider?.mode === "numeric-range" &&
    slider.displayFormat === "calendar-year"
  )
    return new Intl.NumberFormat("en-US", { useGrouping: false }).format(value);
  const number = new Intl.NumberFormat("en-US", {
    maximumFractionDigits: 4,
  }).format(value);
  return slider?.unit ? `${number} ${slider.unit}` : number;
}
