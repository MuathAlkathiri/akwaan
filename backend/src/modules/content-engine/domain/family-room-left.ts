import { FIRST_NOTE_SLUG } from '../../world-content/domain/world-content.constants';
import {
  isVariantPausedFor,
  type CanonicalFamily,
} from './canonical-family.types';
import {
  COUNTRY_FLAG_FAMILY,
  countryFlagsLeft,
} from './composed-country-flags';
import { drawnTitlesLeft, isInDrawingsFamily } from './composed-in-drawings';
import { firstNoteArtistsOf } from './first-note-artists';
import { unusedPins } from './first-note-asked-songs';
import {
  firstNoteSongsOf,
  type FirstNoteSongRegistry,
} from './first-note-songs';
import { familyBankEntityId, isBankTemplateOpen } from './family-bank';
import {
  sourcedNumberEntityId,
  sourcedNumberFamilyOf,
  type SourcedNumberRecord,
} from './sourced-numbers';

/** Questions a family has not made yet; `byVariant` when each template has its own. */
export interface FamilyRoomLeft {
  total: number;
  byVariant?: Readonly<Record<string, number>>;
}

/**
 * How many questions a family can still give `mechanicKey` without repeating
 * one, for the families that draw from a fixed list: a bank, a dataset of
 * verified numbers, a Scope's flags, or its pinned songs where the store adds
 * none. `null` for a family the model writes:
 * nothing bounds it here.
 *
 * Not `familyBankRoom`: that one counts a bank whole, used entries included,
 * and calls a bank that covers only some of the family's templates unbounded.
 * The draw serves the other templates from the same bank (`planFamilyBank`),
 * so here the bank bounds the whole family.
 */
export function familyRoomLeft(input: {
  family: Pick<CanonicalFamily, 'familyKey' | 'bank' | 'variants'>;
  mechanicKey: string;
  scopeKey: string;
  used: ReadonlySet<string>;
  /** The «من أول نغمة» songs; absent, the pins in code. */
  songPins?: FirstNoteSongRegistry;
  /** The engine finds more songs for this Scope by itself. */
  findsSongs?: boolean;
  sourcedRecords?: (datasetPath: string) => readonly SourcedNumberRecord[];
}): FamilyRoomLeft | null {
  const { family, mechanicKey, used } = input;
  if (family.familyKey === COUNTRY_FLAG_FAMILY) {
    return { total: countryFlagsLeft(input.scopeKey, used) };
  }
  if (isInDrawingsFamily(family.familyKey)) {
    return {
      total: drawnTitlesLeft(family.familyKey, input.scopeKey, used),
    };
  }
  if (mechanicKey === FIRST_NOTE_SLUG) {
    const pinned = firstNoteSongsOf(input.scopeKey, input.songPins);
    // The store tops the pins up from the Scope's listed singers.
    const topsUp =
      input.findsSongs ||
      (pinned?.maxOriginalYear === undefined &&
        firstNoteArtistsOf(input.scopeKey) !== null);
    return pinned && !topsUp
      ? { total: unusedPins(input.scopeKey, pinned, [...used]).length }
      : null;
  }
  const bank = (family.bank ?? []).filter((entry) =>
    isBankTemplateOpen(family, entry.variant, mechanicKey),
  );
  if (bank.length) {
    return {
      total: bank.filter(
        (entry) => !used.has(familyBankEntityId(family.familyKey, entry.key)),
      ).length,
    };
  }

  const source = sourcedNumberFamilyOf(
    input.scopeKey,
    family.familyKey,
    mechanicKey,
  );
  if (!source || !input.sourcedRecords) return null;
  const records = input.sourcedRecords(source.datasetPath);
  const candidates = source.prepare ? source.prepare(records) : records;
  // As `planSourcedNumberItem` reads it: a template the dataset does not name
  // takes the default one's metrics.
  const unused = (variantKey?: string): string[] => {
    const metrics =
      source.variants[variantKey ?? source.defaultVariant] ??
      source.variants[source.defaultVariant] ??
      [];
    return candidates
      .filter(
        (record) =>
          metrics.includes(record.metric) && source.metrics[record.metric],
      )
      .map((record) => sourcedNumberEntityId(source, record))
      .filter((entityId) => !used.has(entityId));
  };
  if (!family.variants?.length) return { total: new Set(unused()).size };
  const byTemplate = family.variants
    .filter((variant) => !isVariantPausedFor(variant, mechanicKey))
    .map((variant) => [variant.key, new Set(unused(variant.key))] as const);
  return {
    // Two templates may share a record: it is one question.
    total: new Set(byTemplate.flatMap(([, ids]) => [...ids])).size,
    byVariant: Object.fromEntries(
      byTemplate.map(([key, ids]) => [key, ids.size]),
    ),
  };
}
