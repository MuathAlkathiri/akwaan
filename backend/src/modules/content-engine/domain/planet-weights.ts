/**
 * «وزنك هناك كم؟»: a weight on Earth times the gravity NASA gives, as a share
 * of the Earth's (owner, 2026-12-28). Read 2026-12-29.
 *
 * Saturn is left out: 0.92 at its equator and 1.06 on average, so whether you
 * are lighter there depends on the page.
 */
export const PLANET_GRAVITY_SOURCE = {
  name: 'NASA Planetary Fact Sheet',
  url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/planet_table_ratio.html',
} as const;

const BODIES = [
  { key: 'moon', name: 'القمر', gravity: 0.166, level: 'easy', lift: true },
  { key: 'mars', name: 'المريخ', gravity: 0.377, level: 'easy', lift: true },
  { key: 'jupiter', name: 'المشتري', gravity: 2.36, level: 'easy' },
  {
    key: 'mercury',
    name: 'عطارد',
    gravity: 0.378,
    level: 'medium',
    lift: true,
  },
  { key: 'venus', name: 'الزهرة', gravity: 0.907, level: 'medium' },
  { key: 'uranus', name: 'أورانوس', gravity: 0.889, level: 'medium' },
  { key: 'neptune', name: 'نبتون', gravity: 1.12, level: 'medium' },
  { key: 'pluto', name: 'بلوتو', gravity: 0.071, level: 'medium', lift: true },
] as const;

const WEIGHTS = [100, 70];
const LIFTED = 40;

export interface PlanetWeight {
  key: string;
  variant: 'your-weight' | 'you-lift';
  kilos: number;
  body: string;
  value: number;
  difficulty: 'easy' | 'medium';
  quote: string;
}

export function planetWeights(): PlanetWeight[] {
  return BODIES.flatMap((one) => {
    const at = {
      body: one.name,
      difficulty: one.level,
      quote: `Gravity, ratio to Earth: ${one.key} ${one.gravity}`,
    };
    return [
      ...WEIGHTS.map((kilos) => ({
        ...at,
        key: `${one.key}-weight-${kilos}`,
        variant: 'your-weight' as const,
        kilos,
        value: Math.round(kilos * one.gravity),
      })),
      // What lifts 40 kilos here lifts the same force there. Only where there
      // is ground to stand on.
      ...('lift' in one
        ? [
            {
              ...at,
              key: `${one.key}-lift-${LIFTED}`,
              variant: 'you-lift' as const,
              kilos: LIFTED,
              value: Math.round(LIFTED / one.gravity),
            },
          ]
        : []),
    ];
  });
}
