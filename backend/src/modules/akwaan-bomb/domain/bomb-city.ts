/**
 * The cities the page may name, by the key the site sends
 * (`frontend/src/features/akwaan-bomb/cities.ts` has their Arabic names).
 * Makkah and Madinah are left out on purpose: they read «واحد غريب».
 */
export const BOMB_CITIES = [
  'riyadh',
  'jeddah',
  'dammam',
  'abha',
  'tabuk',
  'hail',
  'buraydah',
  'jazan',
  'najran',
  'yanbu',
  'ahsa',
  'sakaka',
  'bahah',
  'arar',
] as const;
export type BombCity = (typeof BOMB_CITIES)[number];

export function bombCity(key: unknown): BombCity | undefined {
  return BOMB_CITIES.find((city) => city === key);
}
