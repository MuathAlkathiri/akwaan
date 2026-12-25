/**
 * «تذكّر اللون» — a مين أقرب question whose answer is a colour.
 *
 * The value that travels is a hue in degrees. Everything a player sees is drawn
 * from that one number at a fixed saturation and lightness, so the swatch on the
 * phone, the marker on the reveal and the track itself can never disagree about
 * what "210" looks like.
 */
export const CLOSEST_COLOUR_MODE = "colour-hue" as const;

const SATURATION = 85;
const LIGHTNESS = 50;

/** The colour a hue stands for, wrapped onto the wheel. */
export function hueColour(hue: number): string {
  const wrapped = ((hue % 360) + 360) % 360;
  return `hsl(${Math.round(wrapped)} ${SATURATION}% ${LIGHTNESS}%)`;
}

const lightOf = (rgb: readonly number[]) =>
  0.3 * rgb[0]! + 0.59 * rgb[1]! + 0.11 * rgb[2]!;

/**
 * `hueColour` at every brightness a grey pixel can have, as 256 RGB triples:
 * the hue and its strength stay, the pixel's own light is kept (the W3C
 * «color» blend).
 */
export function hueRamp(hue: number): Uint8ClampedArray {
  const reach =
    (SATURATION / 100) * Math.min(LIGHTNESS / 100, 1 - LIGHTNESS / 100);
  const base = [0, 8, 4].map((offset) => {
    const at = (offset + (((hue % 360) + 360) % 360) / 30) % 12;
    const share = Math.max(-1, Math.min(at - 3, 9 - at, 1));
    return 255 * (LIGHTNESS / 100 - reach * share);
  });
  const ramp = new Uint8ClampedArray(256 * 3);
  for (let light = 0; light < 256; light++) {
    const shift = light - lightOf(base);
    let rgb = base.map((value) => value + shift);
    const low = Math.min(...rgb);
    if (low < 0)
      rgb = rgb.map((v) => light + ((v - light) * light) / (light - low));
    const high = Math.max(...rgb);
    if (high > 255)
      rgb = rgb.map(
        (v) => light + ((v - light) * (255 - light)) / (high - light),
      );
    ramp.set(rgb, light * 3);
  }
  return ramp;
}

/**
 * The slider's track: the whole wheel laid flat, red at both ends.
 *
 * Seven stops, not two — a two-stop gradient between the same red is a single
 * flat colour.
 */
export const HUE_TRACK = `linear-gradient(to right, ${[
  0, 60, 120, 180, 240, 300, 360,
]
  .map((hue) => hueColour(hue === 360 ? 0 : hue))
  .join(", ")})`;

/** Degrees between two hues, the short way round. */
export function hueDistance(a: number, b: number): number {
  const around = Math.abs(a - b) % 360;
  return Math.min(around, 360 - around);
}
