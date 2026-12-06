import { GameplayModeState } from './gameplay-mode.plugin';

/**
 * The content item ids inside a runtime state, for `contentItemIds`.
 *
 * Twelve mechanics keep their questions the same way and call them twelve
 * things — `itemsJson`, `songsJson`, `dishesJson`, `puzzlesJson`,
 * `imagesJson` — holding a JSON array whose entries carry an id under either
 * `id` or `contentItemId`. Each already reads its own shape to say which item
 * is current; this is so they do not each write that parser twice.
 *
 * Never throws. A runtime with a malformed state still launches and still
 * plays: what is lost is the Scope badge on a card, and a mechanic that
 * cannot name its items shows none — which is what the frontend already does
 * with no name.
 */
export function contentIdsIn(
  value: unknown,
  key: 'id' | 'contentItemId',
): string[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    const ids = parsed.map((entry) =>
      entry && typeof entry === 'object'
        ? (entry as Record<string, unknown>)[key]
        : undefined,
    );
    return [
      ...new Set(
        ids.filter((id): id is string => typeof id === 'string' && Boolean(id)),
      ),
    ];
  } catch {
    return [];
  }
}

/** The same, for a state field holding an array of arrays of items. */
export function nestedContentIdsIn(
  value: unknown,
  outerKey: string,
  key: 'id' | 'contentItemId',
): string[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    const ids: string[] = [];
    for (const outer of parsed) {
      const inner =
        outer && typeof outer === 'object'
          ? (outer as Record<string, unknown>)[outerKey]
          : undefined;
      if (!Array.isArray(inner)) continue;
      for (const entry of inner) {
        const id =
          entry && typeof entry === 'object'
            ? (entry as Record<string, unknown>)[key]
            : undefined;
        if (typeof id === 'string' && id) ids.push(id);
      }
    }
    return [...new Set(ids)];
  } catch {
    return [];
  }
}

/** For a field holding an array of arrays of items, with no key between. */
export function nestedArrayContentIdsIn(
  value: unknown,
  key: 'id' | 'contentItemId',
): string[] {
  if (typeof value !== 'string') return [];
  try {
    const parsed: unknown = JSON.parse(value);
    if (!Array.isArray(parsed)) return [];
    const ids: string[] = [];
    for (const inner of parsed) {
      if (!Array.isArray(inner)) continue;
      for (const entry of inner) {
        const id =
          entry && typeof entry === 'object'
            ? (entry as Record<string, unknown>)[key]
            : undefined;
        if (typeof id === 'string' && id) ids.push(id);
      }
    }
    return [...new Set(ids)];
  } catch {
    return [];
  }
}

/** A reader bound to one state field, ready to hand to `contentItemIds`. */
export const idsFrom =
  (field: string, key: 'id' | 'contentItemId' = 'id') =>
  (runtimeState: GameplayModeState): string[] =>
    contentIdsIn((runtimeState as Record<string, unknown>)[field], key);
