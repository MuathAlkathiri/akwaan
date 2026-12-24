/**
 * The eight region maps of «رسالة من المسافر», one per Scope of «عالم الدول».
 *
 * `frontend/scripts/build-travel-call-maps.mjs` reads this file to decide which
 * countries a map draws as its own land, so the drawn region and the scored one
 * cannot drift apart. Keep it free of imports.
 */
export const TRAVEL_CALL_MAP_KEYS = [
  'arab-countries',
  'western-europe',
  'eastern-europe',
  'east-asia',
  'central-south-asia',
  'africa',
  'north-america',
  'south-america',
] as const;

export type TravelCallMapKey = (typeof TRAVEL_CALL_MAP_KEYS)[number];

/** Farthest distance, in kilometres, that still pays 3, 2 and 1 points. */
export const TRAVEL_CALL_DISTANCES_KM: Record<
  TravelCallMapKey,
  readonly [number, number, number]
> = {
  // 150 km in the approved table, but on a 360 px phone that is only 6 px of
  // the widest region we draw. 200 km is the smallest round ring a finger hits.
  'arab-countries': [200, 400, 800],
  'western-europe': [150, 500, 1200],
  'eastern-europe': [150, 500, 1200],
  'east-asia': [300, 900, 2000],
  'central-south-asia': [300, 900, 2000],
  africa: [200, 600, 1400],
  'north-america': [300, 900, 2000],
  'south-america': [300, 900, 2000],
};

/**
 * Drawn like any other, and never asked about, whole or by a landmark: the owner
 * has not decided on the first two (2026-12-24), and the last one's is disputed.
 */
export const TRAVEL_CALL_NOT_ASKED: readonly string[] = ['PSE', 'IRN', 'TWN'];

/** ISO 3166-1 alpha-3. `XKX` is Kosovo. Each country is in one map only. */
export const TRAVEL_CALL_COUNTRIES: Record<
  TravelCallMapKey,
  readonly string[]
> = {
  // prettier-ignore
  'arab-countries': [
    'SAU', 'ARE', 'KWT', 'QAT', 'BHR', 'OMN', 'YEM', 'IRQ', 'SYR', 'LBN', 'JOR',
    'PSE', 'EGY', 'SDN', 'LBY', 'TUN', 'DZA', 'MAR', 'MRT', 'SOM', 'DJI', 'COM',
  ],
  // prettier-ignore
  'western-europe': [
    'GBR', 'IRL', 'FRA', 'ESP', 'PRT', 'ITA', 'DEU', 'NLD', 'BEL', 'LUX', 'CHE',
    'AUT', 'DNK', 'NOR', 'SWE', 'FIN', 'ISL', 'GRC', 'AND', 'MCO', 'SMR', 'LIE',
    'MLT', 'VAT', 'CYP',
  ],
  // prettier-ignore
  'eastern-europe': [
    'RUS', 'UKR', 'BLR', 'MDA', 'POL', 'CZE', 'SVK', 'HUN', 'ROU', 'BGR', 'SRB',
    'MNE', 'XKX', 'MKD', 'ALB', 'BIH', 'HRV', 'SVN', 'EST', 'LVA', 'LTU',
  ],
  // prettier-ignore
  'east-asia': [
    'CHN', 'JPN', 'KOR', 'PRK', 'MNG', 'TWN', 'HKG', 'MAC', 'VNM', 'LAO', 'KHM',
    'THA', 'MMR', 'MYS', 'SGP', 'IDN', 'BRN', 'PHL', 'TLS',
  ],
  // prettier-ignore
  'central-south-asia': [
    'TUR', 'GEO', 'ARM', 'AZE', 'IRN', 'KAZ', 'UZB', 'TKM', 'KGZ', 'TJK', 'AFG',
    'PAK', 'IND', 'NPL', 'BTN', 'BGD', 'LKA', 'MDV',
  ],
  // prettier-ignore
  africa: [
    'KEN', 'TZA', 'UGA', 'RWA', 'BDI', 'ETH', 'ERI', 'SSD', 'COD', 'COG', 'GAB',
    'GNQ', 'CMR', 'CAF', 'TCD', 'NER', 'NGA', 'BEN', 'TGO', 'GHA', 'CIV', 'BFA',
    'MLI', 'SEN', 'GMB', 'GNB', 'GIN', 'SLE', 'LBR', 'CPV', 'STP', 'AGO', 'ZMB',
    'MWI', 'MOZ', 'ZWE', 'BWA', 'NAM', 'ZAF', 'LSO', 'SWZ', 'MDG', 'MUS', 'SYC',
  ],
  // prettier-ignore
  'north-america': [
    'USA', 'CAN', 'MEX', 'GTM', 'BLZ', 'HND', 'SLV', 'NIC', 'CRI', 'PAN', 'CUB',
    'JAM', 'HTI', 'DOM', 'PRI', 'BHS', 'TTO', 'BRB', 'LCA', 'VCT', 'GRD', 'DMA',
    'ATG', 'KNA',
  ],
  // `GUF` is French Guiana, a part of France that sits in this region.
  // prettier-ignore
  'south-america': [
    'BRA', 'ARG', 'CHL', 'PER', 'COL', 'VEN', 'ECU', 'BOL', 'PRY', 'URY', 'GUY',
    'SUR', 'GUF',
  ],
};
