/**
 * Questions that must not meet in one challenge (عالم الدول, 2026-12-24).
 *
 * Two questions can each be fair and still spoil one another: the photograph
 * of a mosque in الرباط beside «وش عاصمة المغرب؟», two lines with the same two
 * ends, a country's flag beside its own currency. Whoever writes a family's
 * bank gives such questions a tag they share, the Content Engine writes it on
 * the item as `mechanicPayload.drawTags`, and a match never draws two items
 * with a tag in common for one challenge (`DRAW_TAG_GUARD` in the launchers).
 *
 * A tag is never shown to anyone, and an item without one draws as before.
 */
export const DRAW_TAGS_FIELD = 'drawTags';
export const DRAW_TAGS_MAX = 12;
export const DRAW_TAG_MAX_LENGTH = 80;
/**
 * A song (`song:<store track>`). Its opening, its singer and its year are
 * asked by different challenges, and each answers another, so a match keeps
 * items of one song apart across the whole World, not only in one challenge.
 */
export const SONG_DRAW_TAG_PREFIX = 'song:';

/** How a «من أول نغمة» item names its song; it carries no tag of its own. */
const STORE_TRACK = /^itunes:track:(\d+)$/;
/** The same for a cartoon's theme, which has no store track. */
const THEME = /^first-note:theme:.+$/;

/** The song an item is about, as tags; none for any other item. */
export function songTagsOf(item: {
  mechanicPayload?: unknown;
  metadata?: { entityId?: unknown } | null;
}): string[] {
  const entityId = String(item.metadata?.entityId ?? '');
  const track = STORE_TRACK.exec(entityId);
  return [
    ...drawTagsOf(item.mechanicPayload).filter((tag) =>
      tag.startsWith(SONG_DRAW_TAG_PREFIX),
    ),
    ...(track ? [`${SONG_DRAW_TAG_PREFIX}${track[1]}`] : []),
    ...(THEME.test(entityId) ? [`${SONG_DRAW_TAG_PREFIX}${entityId}`] : []),
  ];
}

/** The tags of an item's mechanic payload; none when it has none. */
export function drawTagsOf(mechanicPayload: unknown): string[] {
  const tags = (
    mechanicPayload as Record<string, unknown> | null | undefined
  )?.[DRAW_TAGS_FIELD];
  if (!Array.isArray(tags)) return [];
  return tags.filter(
    (tag): tag is string => typeof tag === 'string' && Boolean(tag.trim()),
  );
}

/**
 * The draft with these tags on it, or with none. The engine writes them, never
 * the model: a tag the model put in its own payload is replaced or removed.
 */
export function withDrawTags(
  draft: Record<string, unknown>,
  tags: readonly string[] | undefined,
): Record<string, unknown> {
  const { mechanicPayload, ...rest } = draft;
  const { [DRAW_TAGS_FIELD]: written, ...payload } = (mechanicPayload ??
    {}) as Record<string, unknown>;
  if (tags?.length)
    return {
      ...draft,
      mechanicPayload: { ...payload, [DRAW_TAGS_FIELD]: [...tags] },
    };
  if (written === undefined) return draft;
  return Object.keys(payload).length
    ? { ...draft, mechanicPayload: payload }
    : rest;
}
