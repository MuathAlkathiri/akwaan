import type { OddPieceMediaIntent } from './media-acquisition.ports';

export const VEHICLE_PHOTO_KIND = 'vehicle-photo' as const;

export const VEHICLE_PHOTO_VIEWS = [
  'exterior-front',
  'exterior-rear',
  'exterior-side',
  'interior-cockpit',
] as const;

export type VehiclePhotoView = (typeof VEHICLE_PHOTO_VIEWS)[number];

/**
 * Odd-piece editable car part keys currently allowed across Cars scopes
 * (including `rear-diffuser` for sports cars).
 */
export const VEHICLE_PHOTO_VISIBLE_PARTS = [
  'front-grille',
  'headlights-pair',
  'taillights-pair',
  'wheel-rim',
  'steering-wheel',
  'infotainment-screen',
  'gear-selector',
  'rear-diffuser',
] as const;

export type VehiclePhotoVisiblePart =
  (typeof VEHICLE_PHOTO_VISIBLE_PARTS)[number];

export const VEHICLE_PHOTO_TAG_STATUSES = ['tagged', 'rejected'] as const;
export type VehiclePhotoTagStatus = (typeof VEHICLE_PHOTO_TAG_STATUSES)[number];

export const VEHICLE_PHOTO_MAX_ZIP_BYTES = 40 * 1024 * 1024;
export const VEHICLE_PHOTO_MAX_IMAGES = 40;
export const VEHICLE_PHOTO_MAX_LONG_SIDE = 1600;
export const VEHICLE_PHOTO_MAX_SINGLE_RAW_BYTES = 25 * 1024 * 1024;
export const VEHICLE_PHOTO_MAX_TOTAL_UNCOMPRESSED_BYTES = 120 * 1024 * 1024;

export const VEHICLE_PHOTO_ALLOWED_EXTENSIONS = [
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
] as const;

export interface EngineMediaLibraryVehicle {
  make: string;
  model: string;
  generation: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  identityKey: string;
  view: VehiclePhotoView | null;
  visibleParts: VehiclePhotoVisiblePart[];
  tagStatus: VehiclePhotoTagStatus;
  tagReason: string;
  taggedBy: 'vision';
  taggedAt: string;
}

export interface EngineMediaLibraryProvenance {
  provider: string;
  uploadedBy?: string;
  originalFilename?: string;
  /** Where a picture saved from an approved question was found. */
  sourceUrl?: string;
  licenceNote?: string;
}

export interface VehiclePhotoMatchQuery {
  targetVehicleIdentity: string;
  targetVehicleLabel?: string;
  viewType: OddPieceMediaIntent['viewType'];
  intruderPartIdentity: string;
}

export interface VehiclePhotoMatchScore {
  viewRank: number;
  generationScore: number;
  modelOverlap: number;
}

const VALID_VIEWS = new Set<string>(VEHICLE_PHOTO_VIEWS);
const VALID_PARTS = new Set<string>(VEHICLE_PHOTO_VISIBLE_PARTS);
const YEAR_TOKEN_RE = /^(?:19|20)\d\d$/;

const GENERIC_MODEL_TOKENS = new Set([
  'series',
  'class',
  'model',
  'car',
  'sedan',
  'coupe',
  'suv',
  'hatchback',
  'wagon',
  'convertible',
  'roadster',
  'truck',
  'pickup',
]);

const GENERATION_FILLER_TOKENS = new Set([
  'gen',
  'generation',
  'mk',
  'mark',
  'series',
  'facelift',
  'lci',
]);

const HAS_DIGIT_RE = /\d/;

export function vehiclePhotoEntryName(sha256: string): string {
  return `${VEHICLE_PHOTO_KIND}:${sha256.toLowerCase().slice(0, 16)}`;
}

export function isValidVehiclePhotoView(
  value: unknown,
): value is VehiclePhotoView {
  return typeof value === 'string' && VALID_VIEWS.has(value.trim());
}

export function normalizeVisibleParts(
  raw: readonly unknown[] | null | undefined,
): VehiclePhotoVisiblePart[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<VehiclePhotoVisiblePart>();
  const result: VehiclePhotoVisiblePart[] = [];
  for (const item of raw) {
    if (typeof item !== 'string') continue;
    const normalized = item.trim().toLowerCase();
    if (
      VALID_PARTS.has(normalized) &&
      !seen.has(normalized as VehiclePhotoVisiblePart)
    ) {
      const part = normalized as VehiclePhotoVisiblePart;
      seen.add(part);
      result.push(part);
    }
  }
  return result;
}

const kebabSegment = (raw: string): string =>
  raw
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');

/**
 * Canonical lowercase kebab identity key: `make-model[-generation]`,
 * e.g. `ford-f-150-13th-gen`, `chevrolet-corvette-c7`.
 */
export function buildVehicleIdentityKey(
  make: string | null | undefined,
  model: string | null | undefined,
  generation?: string | null,
): string {
  const makeSlug = kebabSegment(make ?? '');
  const modelSlug = kebabSegment(model ?? '');
  if (!makeSlug || !modelSlug) return '';
  const genSlug = kebabSegment(generation ?? '');
  if (!genSlug) return `${makeSlug}-${modelSlug}`;
  if (
    modelSlug === genSlug ||
    modelSlug.endsWith(`-${genSlug}`) ||
    modelSlug.includes(`-${genSlug}-`)
  ) {
    return `${makeSlug}-${modelSlug}`;
  }
  return `${makeSlug}-${modelSlug}-${genSlug}`;
}

export function tokenizeVehicleText(raw: string): string[] {
  return (raw ?? '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/**
 * Compatible stored photo views for a requested odd-piece viewType, ordered by
 * preference (exact view first, then three-quarter-compatible views).
 *
 * Three-quarter photos are tagged by their dominant end (`exterior-front` or
 * `exterior-rear`), so an `exterior-side` request (e.g. `wheel-rim`) can use a
 * front or rear three-quarter photo when `visibleParts` confirms the part is
 * visible. `interior-cockpit` is strictly interior.
 */
export function compatibleVehicleViews(
  viewType: VehiclePhotoView,
): readonly VehiclePhotoView[] {
  switch (viewType) {
    case 'exterior-front':
      return ['exterior-front', 'exterior-side'];
    case 'exterior-rear':
      return ['exterior-rear', 'exterior-side'];
    case 'exterior-side':
      return ['exterior-side', 'exterior-front', 'exterior-rear'];
    case 'interior-cockpit':
      return ['interior-cockpit'];
  }
}

function matchLeadingMake(
  entryMakeTokens: readonly string[],
  targetTokens: readonly string[],
): string[] | null {
  if (entryMakeTokens.length === 0 || targetTokens.length === 0) return null;

  if (
    targetTokens.length >= entryMakeTokens.length &&
    entryMakeTokens.every((token, idx) => targetTokens[idx] === token)
  ) {
    return targetTokens.slice(entryMakeTokens.length);
  }

  // Handle Mercedes-Benz <-> Mercedes-AMG tagging differences while keeping
  // make matching strict for every other manufacturer.
  if (
    entryMakeTokens.length === 2 &&
    entryMakeTokens[0] === 'mercedes' &&
    (entryMakeTokens[1] === 'benz' || entryMakeTokens[1] === 'amg') &&
    targetTokens.length >= 2 &&
    targetTokens[0] === 'mercedes' &&
    (targetTokens[1] === 'benz' || targetTokens[1] === 'amg')
  ) {
    return targetTokens.slice(1);
  }

  return null;
}

function buildTokenLookup(tokens: readonly string[]): Set<string> {
  const lookup = new Set<string>(tokens);
  for (let i = 0; i + 1 < tokens.length; i += 1) {
    lookup.add(`${tokens[i]}${tokens[i + 1]}`);
  }
  return lookup;
}

function matchModelTokens(
  entryModelTokens: readonly string[],
  remainingTargetTokens: readonly string[],
): { matched: boolean; overlap: number } {
  if (entryModelTokens.length === 0 || remainingTargetTokens.length === 0) {
    return { matched: false, overlap: 0 };
  }

  const targetLookup = buildTokenLookup(remainingTargetTokens);
  const entryLookup = buildTokenLookup(entryModelTokens);

  let matchedUnits = 0;
  let totalUnits = 0;
  let distinctiveMatched = 0;
  let unmatchedCodeToken = false;

  let i = 0;
  while (i < entryModelTokens.length) {
    const token = entryModelTokens[i];
    const next = entryModelTokens[i + 1];
    const pair = next ? `${token}${next}` : '';

    if (targetLookup.has(token)) {
      totalUnits += 1;
      matchedUnits += 1;
      if (!GENERIC_MODEL_TOKENS.has(token)) distinctiveMatched += 1;
      i += 1;
      continue;
    }

    // Joined pair match: e.g. entry `F-150` (`f`, `150`) vs target `f150`
    if (pair && targetLookup.has(pair)) {
      totalUnits += 1;
      matchedUnits += 1;
      distinctiveMatched += 1;
      i += 2;
      continue;
    }

    // Reverse joined match: e.g. entry `f150` vs target `f` + `150` already
    // covered by `targetLookup` above.
    totalUnits += 1;
    if (HAS_DIGIT_RE.test(token) || token.length === 1) {
      unmatchedCodeToken = true;
    }
    i += 1;
  }

  if (distinctiveMatched === 0 || unmatchedCodeToken) {
    return { matched: false, overlap: 0 };
  }

  // Also ensure the target's leading model code (e.g. `m4` vs `m3`, `5` in
  // `5-series`) isn't contradicted when the entry didn't include all target
  // tokens. If every unit of the entry matched, we're good. Otherwise require
  // at least half of entry units matched (handles extra trim words like
  // "Corvette Stingray" matching "chevrolet-corvette-c7").
  if (matchedUnits < totalUnits && matchedUnits * 2 < totalUnits) {
    return { matched: false, overlap: 0 };
  }

  // Guard against target having a different single-letter/numeric series code
  // right after make (e.g. entry "Class" or "AMG" matching wrong model):
  // already blocked by `distinctiveMatched === 0`. Extra sanity check: if the
  // first remaining target token is a model code (contains a digit) and entry
  // does not contain it (even collapsed), reject unless entry matched a later
  // multi-char model word AND didn't mismatch a numeric code.
  const leadTarget = remainingTargetTokens[0];
  if (
    leadTarget &&
    HAS_DIGIT_RE.test(leadTarget) &&
    !entryLookup.has(leadTarget)
  ) {
    return { matched: false, overlap: 0 };
  }

  return { matched: true, overlap: matchedUnits / Math.max(1, totalUnits) };
}

function computeGenerationScore(
  vehicle: EngineMediaLibraryVehicle,
  targetNonYearTokens: readonly string[],
  targetYears: readonly number[],
): number {
  let score = 0;

  if (vehicle.generation) {
    const genTokens = tokenizeVehicleText(vehicle.generation).filter(
      (t) => !GENERATION_FILLER_TOKENS.has(t),
    );
    if (genTokens.length > 0) {
      const targetLookup = buildTokenLookup(targetNonYearTokens);
      const genMatched = genTokens.every((token) => targetLookup.has(token));
      if (genMatched) {
        score += 2;
      }
    }
  }

  if (
    targetYears.length > 0 &&
    (vehicle.yearFrom !== null || vehicle.yearTo !== null)
  ) {
    const from = vehicle.yearFrom ?? vehicle.yearTo!;
    const to = vehicle.yearTo ?? vehicle.yearFrom!;
    const inRange = targetYears.some((year) => year >= from && year <= to);
    const farOutside = targetYears.every(
      (year) => year < from - 1 || year > to + 1,
    );
    if (inRange) {
      score += 1;
    } else if (farOutside) {
      score -= 1;
    }
  }

  return score;
}

/**
 * Evaluates whether a tagged `vehicle-photo` matches an odd-piece media intent,
 * returning its ranking tuple or `null` if incompatible.
 */
export function scoreVehiclePhotoMatch(
  vehicle: EngineMediaLibraryVehicle | null | undefined,
  query: VehiclePhotoMatchQuery,
): VehiclePhotoMatchScore | null {
  if (!vehicle || vehicle.tagStatus !== 'tagged') return null;
  if (!vehicle.view) return null;

  const views = compatibleVehicleViews(query.viewType);
  const viewRank = views.indexOf(vehicle.view);
  if (viewRank === -1) return null;

  const requiredPart = query.intruderPartIdentity.trim().toLowerCase();
  if (!requiredPart) return null;
  const visible = vehicle.visibleParts.map((part) => part.trim().toLowerCase());
  if (!visible.includes(requiredPart)) return null;

  const rawIdentityTokens = tokenizeVehicleText(query.targetVehicleIdentity);
  const labelTokens = tokenizeVehicleText(query.targetVehicleLabel ?? '');
  const targetYears = [...rawIdentityTokens, ...labelTokens]
    .filter((token) => YEAR_TOKEN_RE.test(token))
    .map((token) => Number(token));

  const targetNonYearTokens = rawIdentityTokens.filter(
    (token) => !YEAR_TOKEN_RE.test(token),
  );
  const labelNonYearTokens = labelTokens.filter(
    (token) => !YEAR_TOKEN_RE.test(token),
  );

  const entryMakeTokens = tokenizeVehicleText(vehicle.make);
  const entryModelTokens = tokenizeVehicleText(vehicle.model);
  if (entryMakeTokens.length === 0 || entryModelTokens.length === 0) {
    return null;
  }

  const remaining =
    matchLeadingMake(entryMakeTokens, targetNonYearTokens) ??
    matchLeadingMake(entryMakeTokens, labelNonYearTokens);
  if (!remaining) return null;

  // Combine remaining tokens from identity and label for generation/model matching
  const combinedRemaining = [
    ...remaining,
    ...labelNonYearTokens.filter((token) => !remaining.includes(token)),
  ];

  const modelMatch = matchModelTokens(entryModelTokens, combinedRemaining);
  if (!modelMatch.matched) return null;

  const generationScore = computeGenerationScore(
    vehicle,
    [...targetNonYearTokens, ...labelNonYearTokens],
    targetYears,
  );

  return {
    viewRank,
    generationScore,
    modelOverlap: modelMatch.overlap,
  };
}

/**
 * Filters and ranks `vehicle-photo` library entries for an odd-piece intent:
 * 1. Exact view before three-quarter-compatible view.
 * 2. Matching generation / year range before generic or mismatched era.
 * 3. Unused photos before photos already referenced by another candidate.
 * 4. Higher model token overlap first.
 */
export function rankVehiclePhotoEntries<
  T extends {
    vehicle?: EngineMediaLibraryVehicle | null;
    asset: { url: string };
  },
>(
  entries: readonly T[],
  query: VehiclePhotoMatchQuery,
  usedAssetUrls?: ReadonlySet<string>,
): T[] {
  const scored: Array<{ entry: T; score: VehiclePhotoMatchScore; used: number }> =
    [];

  for (const entry of entries) {
    const score = scoreVehiclePhotoMatch(entry.vehicle, query);
    if (!score) continue;
    const used = usedAssetUrls?.has(entry.asset.url) ? 1 : 0;
    scored.push({ entry, score, used });
  }

  scored.sort((a, b) => {
    if (a.score.viewRank !== b.score.viewRank) {
      return a.score.viewRank - b.score.viewRank;
    }
    if (a.score.generationScore !== b.score.generationScore) {
      return b.score.generationScore - a.score.generationScore;
    }
    if (a.used !== b.used) {
      return a.used - b.used;
    }
    if (a.score.modelOverlap !== b.score.modelOverlap) {
      return b.score.modelOverlap - a.score.modelOverlap;
    }
    return 0;
  });

  return scored.map((item) => item.entry);
}

/** One host car the owner's photo library can supply, for the generator. */
export interface VehiclePhotoHostSummary {
  make: string;
  model: string;
  generation: string | null;
  yearFrom: number | null;
  yearTo: number | null;
  views: VehiclePhotoView[];
  parts: VehiclePhotoVisiblePart[];
  photoCount: number;
}

export const VEHICLE_PHOTO_LIBRARY_PROMPT_MAX_LINES = 200;

/**
 * Generator section listing the cars the owner already has real photos of,
 * so odd-piece hosts are chosen from them (staging batch 6b171072 picked five
 * hosts with no library photo and fell back to Commons for all of them).
 * Returns null when there is nothing to show.
 */
export function formatVehiclePhotoLibrary(
  entries: readonly VehiclePhotoHostSummary[] | null | undefined,
): string | null {
  const lines = (entries ?? [])
    .filter((entry) => entry.make && entry.model && entry.views.length)
    .slice(0, VEHICLE_PHOTO_LIBRARY_PROMPT_MAX_LINES)
    .map((entry) => {
      const years =
        entry.yearFrom || entry.yearTo
          ? `${entry.yearFrom ?? '?'}–${entry.yearTo ?? '?'}`
          : '';
      const detail = [entry.generation, years].filter(Boolean).join(', ');
      return `- ${entry.make} ${entry.model}${detail ? ` (${detail})` : ''}: views ${entry.views.join(', ')}; parts ${entry.parts.join(', ') || 'none'}`;
    });
  if (!lines.length) return null;
  return [
    '## OWNER PHOTO LIBRARY (real photos already on hand)',
    ...lines,
    'Rules:',
    '- Choose the HOST vehicle from this list whenever it contains a car that belongs to this Scope. Use the same make and model names as listed (photos are matched by name), and a host year inside the listed years.',
    '- Pick a viewType and intruderPartIdentity that the listed views and parts for that host support. Three-quarter photos are stored as exterior-front/exterior-rear; wheel-rim needs a side or three-quarter photo (viewType exterior-side), never a straight-on front or rear shot.',
    '- Only fall back to a car outside this list if the list has no car from this Scope.',
    '- Spread hosts across the list; do not reuse the same host twice in one batch.',
  ].join('\n');
}
