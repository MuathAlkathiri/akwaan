import { createHash } from 'crypto';
import {
  CanonicalFamily,
  CanonicalFamilyCatalog,
  CatalogAudioSource,
  CATALOG_AUDIO_SOURCES,
  CatalogPictureSubject,
  CatalogUnpicturableKind,
  CLOSEST_SLIDER_MODES,
  ClosestSliderMode,
  FAMILY_GENERATION_STATUSES,
  FamilyGenerationStatus,
  ExtractedTableFamily,
  FamilyParityDrift,
  FamilyParityReport,
  FamilyResolutionError,
  MECHANIC_FIT_RATINGS,
  MechanicFitRating,
  FamilyVariant,
  FAMILY_EVIDENCE_TYPES,
  FamilyEvidenceType,
  FAMILY_IMAGE_ACQUISITIONS,
  FamilyImageAcquisition,
  parseRecipeImage,
} from './canonical-family.types';
import { FamilyAnswerEntry, parseFamilyAnswers } from './catalog-answers';
import { parseFactRecipe, type FactRecipe } from './fact-recipe';
import { FamilyBankEntry, parseFamilyBank } from './family-bank';

export * from './canonical-family.types';

/**
 * Fenced code block delimiter for canonical family catalogs.
 *
 * Follows the established `akwaan-rules` convention: strictly JSON inside
 * a designated fenced code block adjacent to canonical human-readable prose.
 */
const FAMILY_BLOCK = /```akwaan-families\s*\n([\s\S]*?)\n```/g;

const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/**
 * Column headers a Scope's mechanic matrix may use, mapped to runtime keys.
 *
 * A board is the World's own Signature plus the Shared Core (roadmap §3.1), so
 * the fourth column differs from World to World: عالم الألغاز heads it «Moving
 * XO», كرة القدم heads it «أفضل 5», الأنمي «الكومبو». A header this map does not
 * know is silently dropped, which would leave the family looking as though it
 * fits no Signature at all — so every Signature in §16.2, §16.5 and §16.7 is
 * listed here, in English and in Arabic, whether or not its mechanic is built.
 */
const MECHANIC_HEADER_MAP: Record<string, string> = {
  // Shared Core — on every World's board
  ryo: 'read-your-opponent',
  'read-your-opponent': 'read-your-opponent',
  'read your opponent': 'read-your-opponent',
  'اقرأ خصمك': 'read-your-opponent',
  bomb: 'bomb',
  القنبلة: 'bomb',
  closest: 'closest',
  'مين أقرب': 'closest',
  // Signatures — one World each
  'moving xo': 'moving-xo',
  'moving-xo': 'moving-xo',
  'إكس أو المتحركة': 'moving-xo',
  'top 5': 'top-5',
  'top-5': 'top-5',
  'أفضل 5': 'top-5',
  combo: 'combo',
  الكومبو: 'combo',
  marhala: 'marhala',
  المرحلة: 'marhala',
  'odd piece': 'odd-piece',
  'odd-piece': 'odd-piece',
  'القطعة الدخيلة': 'odd-piece',
  laqatha: 'laqatha',
  القطها: 'laqatha',
  ekshifni: 'ekshifni',
  اكشفني: 'ekshifni',
  'first note': 'first-note',
  'first-note': 'first-note',
  'من أول نغمة': 'first-note',
  'la tahriqha': 'la-tahriqha',
  'la-tahriqha': 'la-tahriqha',
  'لا تحرقها': 'la-tahriqha',
  'travel call': 'travel-call',
  'travel-call': 'travel-call',
  'رسالة من المسافر': 'travel-call',
  // Animals Signature (D-136). Shown as «خمّن المخفي» since 2026-12-11; the
  // key and the earlier name «قصّ الأثر» did not change. It draws no family,
  // but a Scope table may still carry its column.
  'qassa athar': 'qassa-athar',
  'qassa-athar': 'qassa-athar',
  'خمّن المخفي': 'qassa-athar',
  'خمن المخفي': 'qassa-athar',
  'قصّ الأثر': 'qassa-athar',
  'قص الأثر': 'qassa-athar',
  // Still in the runtime, no longer a forward Signature (§16.5)
  'one clue': 'one-clue',
  'one-clue': 'one-clue',
  'بدليل واحد': 'one-clue',
  rakkibha: 'rakkibha',
  ركّبها: 'rakkibha',
};

const cleanCell = (cell: string): string => cell.replace(/[`*]/g, '').trim();

const asRecord = (value: unknown): Record<string, unknown> | undefined =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : undefined;

/**
 * Parses one family block from markdown text.
 * Fails closed if the block is malformed or invalid.
 */
export function parseFamilyBlock(
  text: string,
  source: string,
  context: { worldKey: string; scopeKey: string },
): CanonicalFamily[] {
  FAMILY_BLOCK.lastIndex = 0;
  const matches = [...text.matchAll(FAMILY_BLOCK)];
  if (!matches.length) return [];

  const families: CanonicalFamily[] = [];
  const seenKeys = new Set<string>();

  for (const match of matches) {
    const rawJson = match[1].trim();
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawJson);
    } catch (error) {
      throw new FamilyResolutionError(
        'MALFORMED_JSON',
        source,
        error instanceof Error ? error.message : String(error),
      );
    }

    const record = asRecord(parsed);
    if (!record) {
      throw new FamilyResolutionError(
        'INVALID_CATALOG_SHAPE',
        source,
        'family block must be a JSON object',
      );
    }

    if (record.version !== 1) {
      throw new FamilyResolutionError(
        'UNSUPPORTED_VERSION',
        source,
        `expected version: 1, got: ${String(record.version)}`,
      );
    }

    if (typeof record.scope === 'string' && record.scope.trim()) {
      const declaredScope = record.scope.trim();
      const validScopes = [
        context.scopeKey,
        `${context.worldKey}/${context.scopeKey}`,
        `${context.worldKey}.${context.scopeKey}`,
      ];
      if (!validScopes.includes(declaredScope)) {
        throw new FamilyResolutionError(
          'SCOPE_MISMATCH',
          source,
          `family catalog declares scope "${declaredScope}", but resolved context is "${context.worldKey}/${context.scopeKey}"`,
        );
      }
    }

    if (!Array.isArray(record.families)) {
      throw new FamilyResolutionError(
        'INVALID_FAMILIES_ARRAY',
        source,
        'catalog must contain a "families" array',
      );
    }

    for (let i = 0; i < record.families.length; i += 1) {
      const item = asRecord(record.families[i]);
      if (!item) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_OBJECT',
          source,
          `family at index ${i} is not a JSON object`,
        );
      }

      const familyKey = (
        typeof item.familyKey === 'string' ? item.familyKey : ''
      ).trim();
      if (!familyKey) {
        throw new FamilyResolutionError(
          'FAMILY_KEY_REQUIRED',
          source,
          `family at index ${i} is missing "familyKey"`,
        );
      }

      if (!SLUG_PATTERN.test(familyKey)) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_KEY',
          source,
          `familyKey "${familyKey}" at index ${i} must be a valid kebab-case slug (/^[a-z0-9]+(-[a-z0-9]+)*$/)`,
        );
      }

      if (seenKeys.has(familyKey)) {
        throw new FamilyResolutionError(
          'DUPLICATE_FAMILY_KEY',
          source,
          `familyKey "${familyKey}" is declared more than once in this scope`,
        );
      }
      seenKeys.add(familyKey);

      const name = (typeof item.name === 'string' ? item.name : '').trim();
      if (!name) {
        throw new FamilyResolutionError(
          'FAMILY_NAME_REQUIRED',
          source,
          `family "${familyKey}" is missing required "name"`,
        );
      }

      const description = (
        typeof item.description === 'string' ? item.description : ''
      ).trim();
      if (!description) {
        throw new FamilyResolutionError(
          'FAMILY_DESCRIPTION_REQUIRED',
          source,
          `family "${familyKey}" is missing required "description"`,
        );
      }

      const playerSolve = (
        typeof item.playerSolve === 'string' ? item.playerSolve : ''
      ).trim();

      const modality = (
        typeof item.modality === 'string' ? item.modality : ''
      ).trim();
      if (
        item.evidenceType !== undefined &&
        !FAMILY_EVIDENCE_TYPES.includes(item.evidenceType as FamilyEvidenceType)
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_EVIDENCE_TYPE',
          source,
          `evidenceType on family "${familyKey}" must be none, image or audio`,
        );
      }
      if (
        item.imageAcquisition !== undefined &&
        !FAMILY_IMAGE_ACQUISITIONS.includes(
          item.imageAcquisition as FamilyImageAcquisition,
        )
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_IMAGE_ACQUISITION',
          source,
          `imageAcquisition on family "${familyKey}" must be retrieve or upload`,
        );
      }
      if (
        item.closestSliderMode !== undefined &&
        !(CLOSEST_SLIDER_MODES as readonly string[]).includes(
          String(item.closestSliderMode),
        )
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_SLIDER_MODE',
          source,
          `closestSliderMode on family "${familyKey}" must be one of ${CLOSEST_SLIDER_MODES.join(', ')}`,
        );
      }
      if (
        item.imagePartCount !== undefined &&
        (typeof item.imagePartCount !== 'number' ||
          !Number.isInteger(item.imagePartCount) ||
          item.imagePartCount < 2 ||
          item.imagePartCount > 9 ||
          item.evidenceType !== 'image' ||
          item.imageAcquisition !== 'upload')
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_IMAGE_PART_COUNT',
          source,
          `imagePartCount on family "${familyKey}" must be 2..9 and requires image evidence with imageAcquisition upload`,
        );
      }

      if (
        item.recipeImage !== undefined &&
        (parseRecipeImage(item.recipeImage) === null ||
          item.evidenceType !== 'image')
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_RECIPE_IMAGE',
          source,
          `recipeImage on family "${familyKey}" must be { dataset: "content-sources/….json", hidden: "input" | "result" } on an image family`,
        );
      }

      // A presentation is a claim that the family's items are a different
      // question from another family's items with the same answer, so it is
      // read only where that is decided: a picture asked for its name.
      if (
        item.subjectPresentation !== undefined &&
        (typeof item.subjectPresentation !== 'string' ||
          !SLUG_PATTERN.test(item.subjectPresentation) ||
          item.evidenceType !== 'image' ||
          !Array.isArray(item.answerModes) ||
          item.answerModes.length !== 1 ||
          item.answerModes[0] !== 'match')
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_SUBJECT_PRESENTATION',
          source,
          `subjectPresentation on family "${familyKey}" must be a kebab-case key, on an image family whose only answer mode is match`,
        );
      }

      const scalability = (
        typeof item.scalability === 'string' ? item.scalability : ''
      ).trim();

      let mechanicFit: Record<string, MechanicFitRating> | undefined;
      if (item.mechanicFit !== undefined) {
        const fitRecord = asRecord(item.mechanicFit);
        if (!fitRecord) {
          throw new FamilyResolutionError(
            'INVALID_MECHANIC_FIT',
            source,
            `mechanicFit on family "${familyKey}" must be an object`,
          );
        }
        mechanicFit = {};
        for (const [mKey, rating] of Object.entries(fitRecord)) {
          if (
            typeof rating !== 'string' ||
            !MECHANIC_FIT_RATINGS.includes(rating as MechanicFitRating)
          ) {
            throw new FamilyResolutionError(
              'INVALID_MECHANIC_FIT_RATING',
              source,
              `mechanicFit rating "${String(rating)}" for mechanic "${mKey}" on family "${familyKey}" must be one of: ${MECHANIC_FIT_RATINGS.join(', ')}`,
            );
          }
          mechanicFit[mKey] = rating as MechanicFitRating;
        }
      }

      let mechanicAngles: Record<string, string> | undefined;
      if (item.mechanicAngles !== undefined) {
        const angleRecord = asRecord(item.mechanicAngles);
        if (!angleRecord) {
          throw new FamilyResolutionError(
            'INVALID_MECHANIC_ANGLES',
            source,
            `mechanicAngles on family "${familyKey}" must be an object`,
          );
        }
        mechanicAngles = {};
        for (const [mKey, angle] of Object.entries(angleRecord)) {
          if (typeof angle !== 'string' || angle.trim().length === 0) {
            throw new FamilyResolutionError(
              'INVALID_MECHANIC_ANGLE',
              source,
              `mechanicAngles["${mKey}"] on family "${familyKey}" must be a non-empty string`,
            );
          }
          mechanicAngles[mKey] = angle.trim();
        }
      }

      let answerModes: string[] | undefined;
      if (item.answerModes !== undefined) {
        if (
          !Array.isArray(item.answerModes) ||
          item.answerModes.some(
            (mode) => typeof mode !== 'string' || !mode.trim(),
          )
        ) {
          throw new FamilyResolutionError(
            'INVALID_ANSWER_MODES',
            source,
            `answerModes on family "${familyKey}" must be an array of non-empty strings`,
          );
        }
        answerModes = item.answerModes.map((m) => m.trim());
      }

      let status: FamilyGenerationStatus | undefined;
      if (item.status !== undefined) {
        if (
          typeof item.status !== 'string' ||
          !FAMILY_GENERATION_STATUSES.includes(
            item.status as FamilyGenerationStatus,
          )
        ) {
          throw new FamilyResolutionError(
            'INVALID_FAMILY_STATUS',
            source,
            `status "${String(item.status)}" on family "${familyKey}" must be one of: ${FAMILY_GENERATION_STATUSES.join(', ')}`,
          );
        }
        status = item.status as FamilyGenerationStatus;
      }

      const pausedReason = (
        typeof item.pausedReason === 'string' ? item.pausedReason : ''
      ).trim();

      let pausedFor: string[] | undefined;
      if (item.pausedFor !== undefined) {
        if (
          !Array.isArray(item.pausedFor) ||
          item.pausedFor.some(
            (mechanic) => typeof mechanic !== 'string' || !mechanic.trim(),
          )
        ) {
          throw new FamilyResolutionError(
            'INVALID_PAUSED_FOR',
            source,
            `pausedFor on family "${familyKey}" must be an array of mechanic keys`,
          );
        }
        pausedFor = (item.pausedFor as string[]).map((m) => m.trim()).sort();
      }

      let variants: FamilyVariant[] | undefined;
      if (item.variants !== undefined) {
        const raw = item.variants as unknown;
        const valid =
          Array.isArray(raw) &&
          raw.every(
            (entry) =>
              entry &&
              typeof entry === 'object' &&
              typeof (entry as FamilyVariant).key === 'string' &&
              /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test((entry as FamilyVariant).key) &&
              typeof (entry as FamilyVariant).name === 'string' &&
              Boolean((entry as FamilyVariant).name.trim()) &&
              typeof (entry as FamilyVariant).brief === 'string' &&
              Boolean((entry as FamilyVariant).brief.trim()) &&
              ((entry as FamilyVariant).prompt === undefined ||
                (typeof (entry as FamilyVariant).prompt === 'string' &&
                  Boolean((entry as FamilyVariant).prompt?.trim()))) &&
              ((entry as FamilyVariant).evidenceType === undefined ||
                FAMILY_EVIDENCE_TYPES.includes(
                  (entry as FamilyVariant).evidenceType as FamilyEvidenceType,
                )) &&
              ((entry as FamilyVariant).imageAcquisition === undefined ||
                FAMILY_IMAGE_ACQUISITIONS.includes(
                  (entry as FamilyVariant)
                    .imageAcquisition as FamilyImageAcquisition,
                )) &&
              ((entry as FamilyVariant).imagePartCount === undefined ||
                (Number.isInteger((entry as FamilyVariant).imagePartCount) &&
                  (entry as FamilyVariant).imagePartCount! >= 2 &&
                  (entry as FamilyVariant).imagePartCount! <= 9 &&
                  ((entry as FamilyVariant).evidenceType ??
                    item.evidenceType) === 'image' &&
                  ((entry as FamilyVariant).imageAcquisition ??
                    item.imageAcquisition) === 'upload')) &&
              ((entry as FamilyVariant).recipeImage === undefined ||
                (parseRecipeImage((entry as FamilyVariant).recipeImage) !==
                  null &&
                  ((entry as FamilyVariant).evidenceType ??
                    item.evidenceType) === 'image')) &&
              ((entry as FamilyVariant).closestSliderMode === undefined ||
                (CLOSEST_SLIDER_MODES as readonly string[]).includes(
                  String((entry as FamilyVariant).closestSliderMode),
                )) &&
              ((entry as FamilyVariant).share === undefined ||
                (typeof (entry as FamilyVariant).share === 'number' &&
                  (entry as FamilyVariant).share! > 0 &&
                  (entry as FamilyVariant).share! < 1)) &&
              ((entry as FamilyVariant).batchShare === undefined ||
                (typeof (entry as FamilyVariant).batchShare === 'number' &&
                  (entry as FamilyVariant).batchShare! > 0 &&
                  (entry as FamilyVariant).batchShare! <= 1)) &&
              ((entry as FamilyVariant).pictureFraming === undefined ||
                ((entry as FamilyVariant).pictureFraming === 'detail' &&
                  ((entry as FamilyVariant).evidenceType ??
                    item.evidenceType) === 'image')) &&
              ((entry as FamilyVariant).status === undefined ||
                FAMILY_GENERATION_STATUSES.includes(
                  (entry as FamilyVariant).status as FamilyGenerationStatus,
                )) &&
              ((entry as FamilyVariant).pausedReason === undefined ||
                typeof (entry as FamilyVariant).pausedReason === 'string') &&
              ((entry as FamilyVariant).pausedFor === undefined ||
                (Array.isArray((entry as FamilyVariant).pausedFor) &&
                  (entry as FamilyVariant).pausedFor?.every(
                    (mechanic) =>
                      typeof mechanic === 'string' && Boolean(mechanic.trim()),
                  ))) &&
              ((entry as FamilyVariant).capacity === undefined ||
                (Number.isInteger((entry as FamilyVariant).capacity) &&
                  (entry as FamilyVariant).capacity! >= 1)),
          );
        const keys = valid
          ? (raw as FamilyVariant[]).map((entry) => entry.key)
          : [];
        if (!valid || new Set(keys).size !== keys.length) {
          throw new FamilyResolutionError(
            'INVALID_FAMILY_VARIANTS',
            source,
            `variants on family "${familyKey}" must have unique kebab-case keys and valid evidence, slider, share, pause and capacity fields`,
          );
        }
        variants = (raw as FamilyVariant[]).map((entry) => ({
          key: entry.key,
          name: entry.name.trim(),
          brief: entry.brief.trim(),
          ...(entry.prompt?.trim() ? { prompt: entry.prompt.trim() } : {}),
          ...(entry.evidenceType ? { evidenceType: entry.evidenceType } : {}),
          ...(entry.imageAcquisition
            ? { imageAcquisition: entry.imageAcquisition }
            : {}),
          ...(entry.imagePartCount
            ? { imagePartCount: entry.imagePartCount }
            : {}),
          ...(entry.recipeImage
            ? { recipeImage: parseRecipeImage(entry.recipeImage)! }
            : {}),
          ...(entry.closestSliderMode
            ? { closestSliderMode: entry.closestSliderMode }
            : {}),
          ...(entry.share !== undefined ? { share: entry.share } : {}),
          ...(entry.batchShare !== undefined
            ? { batchShare: entry.batchShare }
            : {}),
          ...(entry.pictureFraming
            ? { pictureFraming: entry.pictureFraming }
            : {}),
          ...(entry.status ? { status: entry.status } : {}),
          ...(entry.pausedReason?.trim()
            ? { pausedReason: entry.pausedReason.trim() }
            : {}),
          ...(entry.pausedFor?.length
            ? {
                pausedFor: [...entry.pausedFor].map((key) => key.trim()).sort(),
              }
            : {}),
          ...(entry.capacity !== undefined ? { capacity: entry.capacity } : {}),
        }));
      }

      let capacity: number | undefined;
      if (item.capacity !== undefined) {
        if (
          typeof item.capacity !== 'number' ||
          !Number.isInteger(item.capacity) ||
          item.capacity < 1
        ) {
          throw new FamilyResolutionError(
            'INVALID_FAMILY_CAPACITY',
            source,
            `capacity on family "${familyKey}" must be a positive whole number`,
          );
        }
        capacity = item.capacity;
      }

      const variantKeys = (variants ?? []).map((variant) => variant.key);
      // A picture family's answers and accepted names (catalog-answers.ts):
      // read only on an image family answered by name.
      let answers: FamilyAnswerEntry[] | undefined;
      if (item.answers !== undefined) {
        const parsed =
          item.evidenceType === 'image' &&
          answerModes?.length === 1 &&
          answerModes[0] === 'match'
            ? parseFamilyAnswers(item.answers, { variantKeys })
            : { error: 'answers belong on an image family answered by match' };
        if ('error' in parsed) {
          throw new FamilyResolutionError(
            'INVALID_FAMILY_ANSWERS',
            source,
            `answers on family "${familyKey}": ${parsed.error}`,
          );
        }
        answers = parsed.entries;
      }
      let answersFor: string[] | undefined;
      if (item.answersFor !== undefined) {
        const keys: unknown[] = Array.isArray(item.answersFor)
          ? item.answersFor
          : [];
        if (
          !answers ||
          !keys.length ||
          keys.some((key) => typeof key !== 'string' || !key.trim())
        ) {
          throw new FamilyResolutionError(
            'INVALID_FAMILY_ANSWERS',
            source,
            `answersFor on family "${familyKey}" must list the mechanic keys its answers hold in`,
          );
        }
        answersFor = keys as string[];
      }
      // The family's fixed items (family-bank.ts).
      let bank: FamilyBankEntry[] | undefined;
      if (item.bank !== undefined) {
        const parsed = parseFamilyBank(item.bank, { answerModes, variantKeys });
        if ('error' in parsed) {
          throw new FamilyResolutionError(
            'INVALID_FAMILY_BANK',
            source,
            `bank on family "${familyKey}": ${parsed.error}`,
          );
        }
        bank = parsed.entries;
      }
      let factRecipe: FactRecipe | undefined;
      if (item.factRecipe !== undefined) {
        const parsed = parseFactRecipe(item.factRecipe, {
          answerModes,
          variantKeys,
        });
        if ('error' in parsed) {
          throw new FamilyResolutionError(
            'INVALID_FAMILY_FACT_RECIPE',
            source,
            `factRecipe on family "${familyKey}": ${parsed.error}`,
          );
        }
        factRecipe = parsed.recipe;
      }
      if (
        item.photographOnly !== undefined &&
        (item.photographOnly !== true || item.evidenceType !== 'image')
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_PHOTOGRAPH_ONLY',
          source,
          `photographOnly on family "${familyKey}" must be true, on an image family`,
        );
      }
      if (
        item.realPicture !== undefined &&
        (item.realPicture !== true ||
          item.evidenceType !== 'image' ||
          item.photographOnly !== undefined)
      ) {
        throw new FamilyResolutionError(
          'INVALID_FAMILY_REAL_PICTURE',
          source,
          `realPicture on family "${familyKey}" must be true, on an image family without photographOnly`,
        );
      }

      families.push({
        familyKey,
        name,
        description,
        ...(playerSolve ? { playerSolve } : {}),
        scopeKey: context.scopeKey,
        worldKey: context.worldKey,
        ...(modality ? { modality } : {}),
        ...(item.evidenceType
          ? { evidenceType: item.evidenceType as FamilyEvidenceType }
          : {}),
        ...(item.imageAcquisition
          ? {
              imageAcquisition: item.imageAcquisition as FamilyImageAcquisition,
            }
          : {}),
        ...(item.imagePartCount
          ? { imagePartCount: item.imagePartCount as number }
          : {}),
        ...(item.recipeImage
          ? { recipeImage: parseRecipeImage(item.recipeImage)! }
          : {}),
        ...(item.subjectPresentation
          ? { subjectPresentation: item.subjectPresentation as string }
          : {}),
        ...(item.closestSliderMode
          ? {
              closestSliderMode: item.closestSliderMode as ClosestSliderMode,
            }
          : {}),
        ...(scalability ? { scalability } : {}),
        ...(mechanicFit ? { mechanicFit } : {}),
        ...(mechanicAngles ? { mechanicAngles } : {}),
        ...(answerModes ? { answerModes } : {}),
        ...(status ? { status } : {}),
        ...(pausedReason ? { pausedReason } : {}),
        ...(pausedFor?.length ? { pausedFor } : {}),
        ...(variants?.length ? { variants } : {}),
        ...(capacity !== undefined ? { capacity } : {}),
        ...(answers ? { answers } : {}),
        ...(answersFor ? { answersFor } : {}),
        ...(bank ? { bank } : {}),
        ...(factRecipe ? { factRecipe } : {}),
        ...(item.photographOnly === true ? { photographOnly: true } : {}),
        ...(item.realPicture === true ? { realPicture: true } : {}),
        source,
      });
    }
  }

  return families;
}

/**
 * Computes a deterministic SHA-256 digest over normalized family definitions.
 */
export function computeFamilyCatalogDigest(
  families: CanonicalFamily[],
): string {
  const normalized = families.map((f) => ({
    familyKey: f.familyKey,
    name: f.name,
    description: f.description,
    playerSolve: f.playerSolve ?? null,
    scopeKey: f.scopeKey,
    worldKey: f.worldKey,
    modality: f.modality ?? null,
    ...(f.evidenceType ? { evidenceType: f.evidenceType } : {}),
    ...(f.imageAcquisition ? { imageAcquisition: f.imageAcquisition } : {}),
    ...(f.imagePartCount ? { imagePartCount: f.imagePartCount } : {}),
    // Added only when set, so every catalog without it keeps its digest.
    ...(f.recipeImage ? { recipeImage: f.recipeImage } : {}),
    // Added only when set, so every catalog without it keeps its digest.
    ...(f.subjectPresentation
      ? { subjectPresentation: f.subjectPresentation }
      : {}),
    ...(f.closestSliderMode ? { closestSliderMode: f.closestSliderMode } : {}),
    scalability: f.scalability ?? null,
    mechanicFit: f.mechanicFit ?? null,
    answerModes: f.answerModes ?? null,
    source: f.source,
    // Pausing a family changes what a plan may draw, so it changes the plan.
    // Added only when set, so a catalog that pauses nothing keeps the digest
    // it had before this field existed.
    ...(f.status === 'paused' ? { status: f.status } : {}),
    ...(f.pausedFor?.length ? { pausedFor: f.pausedFor } : {}),
    // Templates and capacity shape a plan the same way, and are added the
    // same way: only when set.
    ...(f.variants?.length ? { variants: f.variants } : {}),
    ...(f.capacity !== undefined ? { capacity: f.capacity } : {}),
    // What the engine writes over the model's, and what a picture must be:
    // added only when set, so every other catalog keeps its digest.
    ...(f.answers?.length ? { answers: f.answers } : {}),
    ...(f.answersFor?.length ? { answersFor: f.answersFor } : {}),
    ...(f.bank?.length ? { bank: f.bank } : {}),
    ...(f.factRecipe ? { factRecipe: f.factRecipe } : {}),
    ...(f.photographOnly ? { photographOnly: true } : {}),
    ...(f.realPicture ? { realPicture: true } : {}),
  }));

  return createHash('sha256')
    .update(JSON.stringify(normalized), 'utf8')
    .digest('hex');
}

/**
 * Extracts markdown tables with header and rows.
 */
export function parseMarkdownTables(
  text: string,
): Array<{ header: string[]; rows: string[][] }> {
  const lines = text.split('\n');
  const tables: Array<{ header: string[]; rows: string[][] }> = [];
  let currentHeader: string[] | null = null;
  let currentRows: string[][] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i].trim();
    if (line.startsWith('|') && line.endsWith('|')) {
      const cells = line
        .slice(1, -1)
        .split('|')
        .map((c) => c.trim());
      if (!currentHeader) {
        currentHeader = cells;
      } else if (
        currentRows.length === 0 &&
        cells.every((c) => /^:?-+:?$/.test(c))
      ) {
        // Divider row, skip
      } else {
        currentRows.push(cells);
      }
    } else {
      if (currentHeader && currentRows.length > 0) {
        tables.push({ header: currentHeader, rows: currentRows });
      }
      currentHeader = null;
      currentRows = [];
    }
  }
  if (currentHeader && currentRows.length > 0) {
    tables.push({ header: currentHeader, rows: currentRows });
  }
  return tables;
}

/**
 * Extracts canonical family rows from markdown tables (e.g. Scope Approved Families or
 * Mechanic Compatibility Matrix).
 */
export function extractFamilyTables(
  text: string,
  source: string,
): ExtractedTableFamily[] {
  const tables = parseMarkdownTables(text);
  const extracted: ExtractedTableFamily[] = [];

  for (const table of tables) {
    const slugIdx = table.header.findIndex((h) =>
      /^(family(\s+slug)?|slug)$/i.test(h.trim()),
    );
    if (slugIdx === -1) continue;

    const nameIdx = table.header.findIndex((h) =>
      /^(arabic(\s+name)?|name)$/i.test(h.trim()),
    );
    const mediaIdx = table.header.findIndex((h) =>
      /^(primary\s+media|media)$/i.test(h.trim()),
    );
    const answerModesIdx = table.header.findIndex((h) =>
      /^(answer\s+modes?|modes?)$/i.test(h.trim()),
    );

    const mechanicCols: Array<{ colIdx: number; mechanicKey: string }> = [];
    table.header.forEach((h, idx) => {
      const norm = h.replace(/[`*]/g, '').trim().toLowerCase();
      if (MECHANIC_HEADER_MAP[norm]) {
        mechanicCols.push({
          colIdx: idx,
          mechanicKey: MECHANIC_HEADER_MAP[norm],
        });
      }
    });

    for (let r = 0; r < table.rows.length; r += 1) {
      const row = table.rows[r];
      if (row.length <= slugIdx) continue;
      const slug = cleanCell(row[slugIdx]);
      if (!slug || !SLUG_PATTERN.test(slug)) continue;

      const name =
        nameIdx !== -1 && row[nameIdx] ? cleanCell(row[nameIdx]) : '';
      const media =
        mediaIdx !== -1 && row[mediaIdx] ? cleanCell(row[mediaIdx]) : undefined;
      const rawModes =
        answerModesIdx !== -1 && row[answerModesIdx]
          ? cleanCell(row[answerModesIdx])
          : undefined;
      const answerModes = rawModes
        ? rawModes
            .split(/[,/]/)
            .map((m) => m.trim())
            .filter(Boolean)
        : undefined;

      let mechanicFit: Record<string, MechanicFitRating> | undefined;
      if (mechanicCols.length > 0) {
        mechanicFit = {};
        for (const col of mechanicCols) {
          if (row[col.colIdx]) {
            const rawRating = cleanCell(row[col.colIdx]);
            if (MECHANIC_FIT_RATINGS.includes(rawRating as MechanicFitRating)) {
              mechanicFit[col.mechanicKey] = rawRating as MechanicFitRating;
            }
          }
        }
      }

      extracted.push({
        index: r + 1,
        familyKey: slug,
        name,
        ...(media ? { media } : {}),
        ...(answerModes ? { answerModes } : {}),
        ...(mechanicFit && Object.keys(mechanicFit).length > 0
          ? { mechanicFit }
          : {}),
        source,
      });
    }
  }

  return extracted;
}

/**
 * Validates parity between the machine-readable CanonicalFamilyCatalog and the
 * human-readable markdown tables across provided authoring sections.
 *
 * Explicitly surfaces limitations:
 * - Free prose descriptions cannot be compared via brittle exact equality.
 * - Arabic labels in column-constrained markdown tables may be abbreviated relative to catalog names.
 */
export function validateFamilyCatalogParity(
  catalog: CanonicalFamilyCatalog,
  sections: Array<{ slot: string; source: string; text: string }>,
): FamilyParityReport {
  const drifts: FamilyParityDrift[] = [];
  const limitations = [
    'Narrative prose descriptions and player-solve summaries cannot be compared by string equality without brittle failures across editorial formatting.',
    'Markdown table columns frequently use abbreviated Arabic labels (e.g. table header column limits); name validation checks non-empty presence but does not enforce full phrase equality.',
    'Primary media column in tables contains authoring guidance strings rather than runtime enums; runtime answerModes are verified where present.',
  ];

  const sourceTables: Array<{
    source: string;
    families: ExtractedTableFamily[];
  }> = [];

  for (const s of sections) {
    const extracted = extractFamilyTables(s.text, s.source);
    if (extracted.length > 0) {
      sourceTables.push({ source: s.source, families: extracted });
    }
  }

  if (sourceTables.length === 0) {
    return {
      valid: true,
      driftCount: 0,
      drifts: [],
      tablesFound: 0,
      authoritativeFamilyCount: 0,
      catalogFamilyCount: catalog.families.length,
      verifiedFields: [],
      limitations,
    };
  }

  // Cross-check tables if multiple human-readable sources carry family tables
  if (sourceTables.length > 1) {
    const baseSet = new Set(sourceTables[0].families.map((f) => f.familyKey));
    for (let i = 1; i < sourceTables.length; i += 1) {
      const otherSet = new Set(
        sourceTables[i].families.map((f) => f.familyKey),
      );
      for (const k of baseSet) {
        if (!otherSet.has(k)) {
          drifts.push({
            type: 'SOURCE_TABLE_MISMATCH',
            familyKey: k,
            detail: `Family "${k}" is present in "${sourceTables[0].source}" table but missing from "${sourceTables[i].source}" table`,
            source: sourceTables[i].source,
          });
        }
      }
      for (const k of otherSet) {
        if (!baseSet.has(k)) {
          drifts.push({
            type: 'SOURCE_TABLE_MISMATCH',
            familyKey: k,
            detail: `Family "${k}" is present in "${sourceTables[i].source}" table but missing from "${sourceTables[0].source}" table`,
            source: sourceTables[0].source,
          });
        }
      }
    }
  }

  // Build aggregated authoritative table map
  const tableMap = new Map<string, ExtractedTableFamily>();
  for (const st of sourceTables) {
    for (const f of st.families) {
      const existing = tableMap.get(f.familyKey);
      if (!existing) {
        tableMap.set(f.familyKey, { ...f });
      } else {
        if (f.mechanicFit) {
          existing.mechanicFit = {
            ...existing.mechanicFit,
            ...f.mechanicFit,
          };
        }
        if (f.answerModes) {
          existing.answerModes = f.answerModes;
        }
      }
    }
  }

  const catalogMap = new Map(catalog.families.map((f) => [f.familyKey, f]));

  // 1. Missing in catalog
  for (const [key, tFam] of tableMap.entries()) {
    if (!catalogMap.has(key)) {
      drifts.push({
        type: 'MISSING_IN_CATALOG',
        familyKey: key,
        detail: `Family "${key}" is declared in authoritative human-readable table (${tFam.source}) but missing from structured catalog`,
        source: tFam.source,
      });
    }
  }

  // 2. Extra in catalog
  for (const [key, cFam] of catalogMap.entries()) {
    if (!tableMap.has(key)) {
      drifts.push({
        type: 'EXTRA_IN_CATALOG',
        familyKey: key,
        detail: `Family "${key}" is present in structured catalog but not declared in authoritative human-readable tables`,
        source: cFam.source,
      });
    }
  }

  // 3. Mechanic fit and answer modes verification
  for (const [key, tFam] of tableMap.entries()) {
    const cFam = catalogMap.get(key);
    if (!cFam) continue;

    if (tFam.mechanicFit) {
      for (const [mKey, expectedRating] of Object.entries(tFam.mechanicFit)) {
        const actualRating = cFam.mechanicFit
          ? cFam.mechanicFit[mKey]
          : undefined;
        if (actualRating !== expectedRating) {
          drifts.push({
            type: 'MECHANIC_FIT_MISMATCH',
            familyKey: key,
            detail: `Family "${key}" mechanicFit for "${mKey}" is "${actualRating ?? 'undefined'}", but authoritative matrix declares "${expectedRating}"`,
            source: tFam.source,
            expected: expectedRating,
            actual: actualRating,
          });
        }
      }
    }

    if (tFam.answerModes && cFam.answerModes) {
      for (const mode of tFam.answerModes) {
        if (!cFam.answerModes.includes(mode)) {
          drifts.push({
            type: 'ANSWER_MODES_MISMATCH',
            familyKey: key,
            detail: `Family "${key}" answerMode "${mode}" from table is missing in structured catalog`,
            source: tFam.source,
            expected: mode,
            actual: cFam.answerModes,
          });
        }
      }
    }
  }

  return {
    valid: drifts.length === 0,
    driftCount: drifts.length,
    drifts,
    tablesFound: sourceTables.length,
    authoritativeFamilyCount: tableMap.size,
    catalogFamilyCount: catalog.families.length,
    verifiedFields: ['familyKey', 'membership', 'mechanicFit', 'answerModes'],
    limitations,
  };
}

/**
 * Asserts parity between catalog and human-readable tables, failing closed
 * with a FamilyResolutionError on any detected drift.
 */
export function assertFamilyCatalogParity(
  catalog: CanonicalFamilyCatalog,
  sections: Array<{ slot: string; source: string; text: string }>,
): FamilyParityReport {
  const report = validateFamilyCatalogParity(catalog, sections);
  if (!report.valid) {
    const firstDrift = report.drifts[0];
    throw new FamilyResolutionError(
      `PARITY_DRIFT:${firstDrift.type}`,
      firstDrift.source ?? catalog.scopeKey,
      firstDrift.detail,
    );
  }
  return report;
}

/**
 * The Scope's `pictureSubject`, if its family block declares one. Validated
 * strictly: a misspelt realm would silently send a game Scope back to
 * real-world photographs, which is the failure this field exists to stop.
 */
export function parsePictureSubject(
  text: string,
  source: string,
): CatalogPictureSubject | undefined {
  FAMILY_BLOCK.lastIndex = 0;
  let found: CatalogPictureSubject | undefined;
  for (const match of text.matchAll(FAMILY_BLOCK)) {
    let record: Record<string, unknown> | undefined;
    try {
      record = asRecord(JSON.parse(match[1].trim()));
    } catch {
      // A malformed block is reported by parseFamilyBlock, with its detail.
      continue;
    }
    const value = record?.pictureSubject;
    if (value === undefined) continue;
    const subject = asRecord(value);
    const title =
      typeof subject?.title === 'string' ? subject.title.trim() : '';
    const text = (key: string) =>
      typeof subject?.[key] === 'string' ? (subject[key] as string).trim() : '';
    const titleAr = text('titleAr');
    const example = text('example');
    const realWorldExample = text('realWorldExample');
    const fandomWiki = text('fandomWiki').toLowerCase();
    const realm =
      subject?.realm === 'in-game' || subject?.realm === 'in-anime'
        ? subject.realm
        : null;
    if (!subject || !realm || !title) {
      throw new FamilyResolutionError(
        'INVALID_PICTURE_SUBJECT',
        source,
        'pictureSubject must be { "realm": "in-game" | "in-anime", "title": "<title>" }',
      );
    }
    if (
      subject.fandomWiki !== undefined &&
      (!fandomWiki || !/^[a-z0-9][a-z0-9-]*$/i.test(fandomWiki))
    ) {
      throw new FamilyResolutionError(
        'INVALID_PICTURE_SUBJECT',
        source,
        'pictureSubject.fandomWiki must be a valid Fandom subdomain slug',
      );
    }
    const unpicturable = parseUnpicturable(subject.unpicturable, source);
    if (found) {
      throw new FamilyResolutionError(
        'DUPLICATE_PICTURE_SUBJECT',
        source,
        'pictureSubject is declared more than once',
      );
    }
    found = {
      realm,
      title,
      ...(titleAr ? { titleAr } : {}),
      ...(fandomWiki ? { fandomWiki } : {}),
      ...(example ? { example } : {}),
      ...(realWorldExample ? { realWorldExample } : {}),
      ...(unpicturable ? { unpicturable } : {}),
    };
  }
  return found;
}

/**
 * The Scope's `audioSource`, if its family block declares one. Strict for the
 * same reason as `pictureSubject`: a misspelt value would silently leave every
 * audio slot to a reviewer.
 */
export function parseAudioSource(
  text: string,
  source: string,
): CatalogAudioSource | undefined {
  FAMILY_BLOCK.lastIndex = 0;
  let found: CatalogAudioSource | undefined;
  for (const match of text.matchAll(FAMILY_BLOCK)) {
    let record: Record<string, unknown> | undefined;
    try {
      record = asRecord(JSON.parse(match[1].trim()));
    } catch {
      continue;
    }
    const value = record?.audioSource;
    if (value === undefined) continue;
    if (
      typeof value !== 'string' ||
      !(CATALOG_AUDIO_SOURCES as readonly string[]).includes(value)
    ) {
      throw new FamilyResolutionError(
        'INVALID_AUDIO_SOURCE',
        source,
        `audioSource must be one of: ${CATALOG_AUDIO_SOURCES.join(', ')}`,
      );
    }
    if (found) {
      throw new FamilyResolutionError(
        'DUPLICATE_AUDIO_SOURCE',
        source,
        'audioSource is declared more than once',
      );
    }
    found = value as CatalogAudioSource;
  }
  return found;
}

/**
 * `pictureSubject.unpicturable`, read strictly: a bar the screen cannot match
 * (no terms) or cannot explain (no reason) would be a silent no-op.
 */
function parseUnpicturable(
  value: unknown,
  source: string,
): CatalogUnpicturableKind[] | undefined {
  if (value === undefined) return undefined;
  const invalid = () =>
    new FamilyResolutionError(
      'INVALID_PICTURE_SUBJECT',
      source,
      'pictureSubject.unpicturable must be a list of { "kind", "terms": [..], "reason", "instead"? }',
    );
  if (!Array.isArray(value) || value.length === 0) throw invalid();
  return value.map((entry) => {
    const record = asRecord(entry);
    const str = (key: string) =>
      typeof record?.[key] === 'string' ? (record[key] as string).trim() : '';
    const terms = Array.isArray(record?.terms)
      ? (record.terms as unknown[])
          .filter((term): term is string => typeof term === 'string')
          .map((term) => term.trim())
          .filter(Boolean)
      : [];
    const kind = str('kind');
    const reason = str('reason');
    const instead = str('instead');
    if (!record || !kind || !reason || !terms.length) throw invalid();
    return { kind, terms, reason, ...(instead ? { instead } : {}) };
  });
}

/**
 * Resolves the canonical family catalog across provided document sections.
 *
 * Scans Scope-layer sections (`scope`, `knowledge`) for structured blocks.
 * If no blocks are found, returns a valid empty catalog (zero breaking changes for legacy scopes).
 * Orders families deterministically by `familyKey`.
 * Automatically verifies parity against human-readable tables when present.
 */
export function resolveCanonicalFamilies(
  sections: Array<{ slot: string; source: string; text: string }>,
  context: { worldKey: string; scopeKey: string },
  options?: { skipParityCheck?: boolean },
): CanonicalFamilyCatalog {
  const families: CanonicalFamily[] = [];
  const structuredSources: string[] = [];
  const seenKeys = new Map<string, string>();

  let pictureSubject: CatalogPictureSubject | undefined;
  let audioSource: CatalogAudioSource | undefined;

  for (const section of sections) {
    const parsed = parseFamilyBlock(section.text, section.source, context);
    if (!parsed.length) continue;

    const declared = parsePictureSubject(section.text, section.source);
    if (declared) {
      if (pictureSubject) {
        throw new FamilyResolutionError(
          'DUPLICATE_PICTURE_SUBJECT',
          section.source,
          'pictureSubject is declared in more than one source',
        );
      }
      pictureSubject = declared;
    }
    const declaredAudio = parseAudioSource(section.text, section.source);
    if (declaredAudio) {
      if (audioSource) {
        throw new FamilyResolutionError(
          'DUPLICATE_AUDIO_SOURCE',
          section.source,
          'audioSource is declared in more than one source',
        );
      }
      audioSource = declaredAudio;
    }

    structuredSources.push(section.source);
    for (const fam of parsed) {
      const priorSource = seenKeys.get(fam.familyKey);
      if (priorSource) {
        throw new FamilyResolutionError(
          'DUPLICATE_FAMILY_KEY',
          fam.source,
          `familyKey "${fam.familyKey}" is declared in both "${priorSource}" and "${fam.source}"`,
        );
      }
      seenKeys.set(fam.familyKey, fam.source);
      families.push(fam);
    }
  }

  // Deterministic sorting by familyKey
  families.sort((a, b) => a.familyKey.localeCompare(b.familyKey));

  const digest = computeFamilyCatalogDigest(families);

  const catalog: CanonicalFamilyCatalog = {
    version: 1,
    worldKey: context.worldKey,
    scopeKey: context.scopeKey,
    families,
    digest,
    structuredSources,
    ...(pictureSubject ? { pictureSubject } : {}),
    ...(audioSource ? { audioSource } : {}),
  };

  if (!options?.skipParityCheck && catalog.families.length > 0) {
    assertFamilyCatalogParity(catalog, sections);
  }

  return catalog;
}
