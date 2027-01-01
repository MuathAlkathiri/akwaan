/**
 * The twelve names a place is shown under. «الغربية» covers two regions
 * together on purpose: neither holy city is ever named beside a bomb.
 */
export const REGIONS = {
  riyadh: "الرياض",
  western: "الغربية",
  eastern: "الشرقية",
  qassim: "القصيم",
  hail: "حائل",
  tabuk: "تبوك",
  jawf: "الجوف",
  "northern-borders": "الحدود الشمالية",
  bahah: "الباحة",
  asir: "عسير",
  jazan: "جازان",
  najran: "نجران",
} as const;

export type RegionKey = keyof typeof REGIONS;
/** Where a visitor says they are; `null` while nobody knows. */
export type Place = RegionKey | "outside" | null;

export const REGION_KEYS = Object.keys(REGIONS) as RegionKey[];

export const isRegion = (value: unknown): value is RegionKey =>
  typeof value === "string" && (REGION_KEYS as string[]).includes(value);

export const isPlace = (value: unknown): value is Exclude<Place, null> =>
  value === "outside" || isRegion(value);

/** Vercel names a region by its ISO 3166-2 code, without the country. */
const ISO: Record<string, RegionKey> = {
  "01": "riyadh",
  "02": "western",
  "03": "western",
  "04": "eastern",
  "05": "qassim",
  "06": "hail",
  "07": "tabuk",
  "08": "northern-borders",
  "09": "jazan",
  "10": "najran",
  "11": "bahah",
  "12": "jawf",
  "14": "asir",
};

/** The first guess, from the two headers Vercel adds to a request. */
export function placeFromHeaders(headers: Headers): Place {
  const country = headers.get("x-vercel-ip-country");
  if (!country) return null;
  if (country !== "SA") return "outside";
  const code = headers.get("x-vercel-ip-country-region") ?? "";
  return ISO[code.padStart(2, "0")] ?? null;
}

/**
 * One star for each region on a 360×330 sky, by its real longitude and
 * latitude. `up` writes the name above the star where a neighbour is below.
 */
export const STARS: Record<RegionKey, { x: number; y: number; up?: true }> = {
  riyadh: { x: 241, y: 165 },
  western: { x: 88, y: 200 },
  eastern: { x: 306, y: 130, up: true },
  qassim: { x: 186, y: 132 },
  hail: { x: 136, y: 104 },
  tabuk: { x: 40, y: 84 },
  jawf: { x: 100, y: 56 },
  "northern-borders": { x: 142, y: 30, up: true },
  bahah: { x: 130, y: 240, up: true },
  asir: { x: 168, y: 262 },
  jazan: { x: 134, y: 304 },
  najran: { x: 226, y: 292, up: true },
};
