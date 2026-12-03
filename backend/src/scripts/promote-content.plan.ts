/**
 * What a staging → production content promotion would insert, worked out
 * without touching either database.
 *
 * The rules are Muath's (2026-12-03, HQ-04):
 *  - every ready question of the named Worlds goes up (the Puzzles World);
 *  - from «مين أقرب», only questions that carry a slider range go up, from any
 *    World — a typed-number closest question never travels;
 *  - nothing already in production is overwritten: a document whose `_id` is
 *    there stays as it is, and a document whose natural key is held there by a
 *    different `_id` is a conflict, reported and not written.
 *
 * A question is only promoted when its World and Scope will exist in
 * production after the run; anything else is skipped with its reason, so the
 * printed plan is the whole truth about what would happen.
 */

export type Doc = Record<string, unknown> & { _id: unknown };

export interface PromotionSource {
  worlds: Doc[];
  scopes: Doc[];
  challenge_types: Doc[];
  world_challenge_configurations: Doc[];
  content_items: Doc[];
  scoped_mechanic_tutorials: Doc[];
  media_rights: Doc[];
}

export type PromotionTarget = PromotionSource;

export interface PromotionOptions {
  /** Worlds whose every ready question goes up, by _id, slug or name. */
  worlds: string[];
  /**
   * When production's board slot for a named World holds a different
   * challenge than staging's, make production's match staging's instead of
   * reporting a conflict (Muath, 2026-12-03: Puzzles slot_1 becomes إكس أو).
   */
  adoptBoard?: boolean;
}

export interface BoardUpdate {
  /** The production document that changes, as it is now. */
  before: Doc;
  /** The fields it takes from staging. */
  set: Record<string, unknown>;
}

export type Collection = keyof PromotionSource;

export const PROMOTION_ORDER: Collection[] = [
  'challenge_types',
  'worlds',
  'scopes',
  'world_challenge_configurations',
  'scoped_mechanic_tutorials',
  'media_rights',
  'content_items',
];

export interface PromotionPlan {
  insert: Record<Collection, Doc[]>;
  /** world_challenge_configurations rewritten to match staging. */
  boardUpdates: BoardUpdate[];
  skipped: { collection: Collection; id: string; reason: string }[];
  /** Where the promoted questions' pictures are served from, with counts. */
  mediaHosts: Record<string, number>;
}

const id = (value: unknown): string => String(value);
const get = (doc: Doc | undefined, path: string): unknown =>
  path
    .split('.')
    .reduce<unknown>(
      (at, key) =>
        at && typeof at === 'object'
          ? (at as Record<string, unknown>)[key]
          : undefined,
      doc,
    );

const isClosest = (item: Doc) => get(item, 'answerPayload.mode') === 'closest';
const hasSlider = (item: Doc) =>
  Boolean(get(item, 'mechanicPayload.closestSlider'));

/** Every string in a document that looks like a served file. */
export function mediaUrls(doc: unknown, found: string[] = []): string[] {
  if (typeof doc === 'string') {
    if (/^https?:\/\//.test(doc) || doc.startsWith('/uploads/'))
      found.push(doc);
  } else if (Array.isArray(doc)) {
    doc.forEach((value) => mediaUrls(value, found));
  } else if (doc && typeof doc === 'object' && !(doc instanceof Date)) {
    Object.values(doc).forEach((value) => mediaUrls(value, found));
  }
  return found;
}

const hostOf = (url: string) =>
  url.startsWith('/') ? '(relative to the API)' : new URL(url).host;

export function planPromotion(
  source: PromotionSource,
  target: PromotionTarget,
  options: PromotionOptions,
): PromotionPlan {
  const insert = Object.fromEntries(
    PROMOTION_ORDER.map((name) => [name, [] as Doc[]]),
  ) as Record<Collection, Doc[]>;
  const skipped: PromotionPlan['skipped'] = [];
  const boardUpdates: BoardUpdate[] = [];
  const has = (name: Collection, docId: unknown) =>
    target[name].some((doc) => id(doc._id) === id(docId));
  const queued = (name: Collection, docId: unknown) =>
    insert[name].some((doc) => id(doc._id) === id(docId));
  const present = (name: Collection, docId: unknown) =>
    has(name, docId) || queued(name, docId);

  /**
   * Queues a document that production lacks, unless its natural key is held
   * there by another document. Returns whether it will exist afterwards.
   */
  const bring = (
    name: Collection,
    doc: Doc | undefined,
    naturalKey: (d: Doc) => string,
  ): boolean => {
    if (!doc) return false;
    if (present(name, doc._id)) return true;
    const key = naturalKey(doc);
    const holder = target[name].find((d) => naturalKey(d) === key);
    if (holder) {
      skipped.push({
        collection: name,
        id: id(doc._id),
        reason: `conflict: production holds «${key}» as ${id(holder._id)}`,
      });
      return false;
    }
    insert[name].push(doc);
    return true;
  };

  const byId = (name: Collection, docId: unknown) =>
    source[name].find((doc) => id(doc._id) === id(docId));
  const worldKey = (d: Doc) => String(d.slug ?? d._id);
  const scopeKey = (d: Doc) => `${id(d.worldId)}/${String(d.slug ?? d._id)}`;
  const typeKey = (d: Doc) => String(d.key ?? d._id);
  const configKey = (d: Doc) => `${id(d.worldId)}/${String(d.slotKey)}`;
  const tutorialKey = (d: Doc) => `${id(d.worldId)}/${id(d.challengeTypeId)}`;
  const rightsKey = (d: Doc) => String(d.assetUrl);

  const named = new Set(options.worlds);
  const wholeWorlds = new Set(
    source.worlds
      .filter(
        (w) =>
          named.has(id(w._id)) ||
          named.has(String(w.slug)) ||
          named.has(String(w.name)),
      )
      .map((w) => id(w._id)),
  );

  // The named Worlds come with their board: configurations, the challenge
  // types those use, and tutorials.
  for (const worldId of wholeWorlds) {
    if (!bring('worlds', byId('worlds', worldId), worldKey)) continue;
    for (const config of source.world_challenge_configurations.filter(
      (c) => id(c.worldId) === worldId,
    )) {
      if (
        !bring(
          'challenge_types',
          byId('challenge_types', config.challengeTypeId),
          typeKey,
        )
      )
        continue;
      const holder = target.world_challenge_configurations.find(
        (c) =>
          configKey(c) === configKey(config) && id(c._id) !== id(config._id),
      );
      if (holder && options.adoptBoard) {
        if (id(holder.challengeTypeId) !== id(config.challengeTypeId)) {
          const set = Object.fromEntries(
            Object.entries(config).filter(
              ([key]) => !['_id', 'createdAt'].includes(key),
            ),
          );
          boardUpdates.push({ before: holder, set });
        }
        continue;
      }
      bring('world_challenge_configurations', config, configKey);
    }
    for (const tutorial of source.scoped_mechanic_tutorials.filter(
      (t) => id(t.worldId) === worldId,
    )) {
      if (present('challenge_types', tutorial.challengeTypeId))
        bring('scoped_mechanic_tutorials', tutorial, tutorialKey);
    }
  }

  const mediaHosts: Record<string, number> = {};
  for (const item of source.content_items) {
    if (item.status !== 'ready') continue;
    const whole = wholeWorlds.has(id(item.worldId));
    if (!whole && !isClosest(item)) continue;
    if (isClosest(item) && !hasSlider(item)) {
      if (whole)
        skipped.push({
          collection: 'content_items',
          id: id(item._id),
          reason: 'مين أقرب بدون سلايدر',
        });
      continue;
    }
    if (has('content_items', item._id)) continue;

    const worldReady = whole
      ? present('worlds', item.worldId)
      : has('worlds', item.worldId);
    if (!worldReady) {
      skipped.push({
        collection: 'content_items',
        id: id(item._id),
        reason: 'its World is not in production',
      });
      continue;
    }
    const scope = byId('scopes', item.scopeId);
    if (!has('scopes', item.scopeId) && !bring('scopes', scope, scopeKey)) {
      skipped.push({
        collection: 'content_items',
        id: id(item._id),
        reason: 'its Scope cannot be placed in production',
      });
      continue;
    }

    insert.content_items.push(item);
    for (const url of mediaUrls(item)) {
      mediaHosts[hostOf(url)] = (mediaHosts[hostOf(url)] ?? 0) + 1;
      const rights = source.media_rights.find((r) => r.assetUrl === url);
      if (rights) bring('media_rights', rights, rightsKey);
    }
  }

  return { insert, boardUpdates, skipped, mediaHosts };
}
