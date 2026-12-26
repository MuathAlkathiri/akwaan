import { ConfigService } from '@nestjs/config';
import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { ContentItemCompatibilityPolicy } from '../../../world-content/domain/content-item-compatibility.policy';
import {
  challengeType,
  scope,
} from '../../../world-content/domain/world-content.fixtures';
import {
  ChallengeAnswerMode,
  ChallengeFamily,
  TOP5_SLUG,
  WorldContentStatus,
} from '../../../world-content/domain/world-content.constants';
import { ContentItemView } from '../../../world-content/domain/world-content.types';
import { DeterministicScreenService } from '../../application/deterministic-screen.service';
import {
  compareContentIdentities,
  extractContentIdentity,
} from '../content-identity.policy';
import { RANKED_TABLES } from './ranked-tables';
import { SEASON_TABLES } from './season-tables';
import {
  TOP5_FACT_FAMILIES,
  composeTop5Fact,
  isTop5FactFamily,
  top5AngleOf,
  top5TableFor,
  top5TablesFor,
} from './top5-facts';

/**
 * A family and Scope can hold many tables — sixteen seasons of one metric —
 * and the slot's seed picks which. So a spec that wants to check a card
 * against its table asks `top5TableFor` with the same seed; reading
 * `RANKED_TABLES[0]` would check the card against a table it was not built
 * from. Until 2026-11-30 one table per pair was the whole truth and these
 * specs assumed it.
 */
const ALL_TABLES = [...RANKED_TABLES, ...SEASON_TABLES];

describe('توب ٥ composed from a ranked table', () => {
  const seeds = Array.from({ length: 30 }, (_, i) => `spec:${i}`);
  /** Each family-and-Scope pair once, with the table its seed reached. */
  const pairs = Array.from(
    new Map(
      ALL_TABLES.map((table) => [
        `${table.familyKey}|${table.scopeKey}`,
        { familyKey: table.familyKey, scopeKey: table.scopeKey },
      ]),
    ).values(),
  );
  const built = (seed = 'spec:seed') =>
    pairs.map(({ familyKey, scopeKey }) => ({
      table: top5TableFor(familyKey, scopeKey, seed)!,
      item: composeTop5Fact(familyKey, seed, scopeKey),
    }));

  it('builds a card for every table it holds', () => {
    for (const { table, item } of built()) {
      expect(isTop5FactFamily(table.familyKey)).toBe(true);
      expect(item).not.toBeNull();
    }
  });

  /**
   * `.find()` returned the first match, so fifteen of sixteen seasons were
   * unreachable and no test said so. Reachability is the contract now.
   */
  it('reaches every table it holds across enough seeds', () => {
    for (const { familyKey, scopeKey } of pairs) {
      const held = top5TablesFor(familyKey, scopeKey);
      if (held.length < 2) continue;
      const reached = new Set(
        Array.from(
          { length: held.length * 40 },
          (_, i) => top5TableFor(familyKey, scopeKey, `reach:${i}`)!.key,
        ),
      );
      expect(reached.size).toBe(held.length);
    }
  });

  it('leaves out the tables of a paused angle, and only those', () => {
    const keys = (scopeKey: string, paused: string[]) =>
      top5TablesFor('top5-scorers', scopeKey, paused).map((table) => table.key);
    const all = keys('premier-league', []);
    expect(all).toContain('pl-top-scorers');
    expect(keys('premier-league', ['all-time'])).toEqual(
      all.filter((key) => key !== 'pl-top-scorers'),
    );
    expect(keys('premier-league', ['season'])).toEqual(['pl-top-scorers']);
    // Nothing left to draw is a refusal, not the table that was paused.
    for (const scopeKey of ['saudi-league', 'world-cup']) {
      expect(composeTop5Fact('top5-scorers', 'seed', scopeKey)).not.toBeNull();
      expect(
        composeTop5Fact('top5-scorers', 'seed', scopeKey, ['all-time']),
      ).toBeNull();
    }
  });

  it('declines a family with no table in this Scope', () => {
    expect(
      composeTop5Fact('top5-appearances', 'seed', 'saudi-league'),
    ).toBeNull();
    expect(
      composeTop5Fact(
        'top5-season-goal-difference',
        'seed',
        'champions-league',
      ),
    ).toBeNull();
    // Not a Top 5 family at all.
    expect(
      composeTop5Fact('player-photo', 'seed', 'premier-league'),
    ).toBeNull();
  });

  it('hands out ten entries: five ranked 1..5 and five traps', () => {
    for (const seed of seeds) {
      for (const family of TOP5_FACT_FAMILIES) {
        for (const table of ALL_TABLES.filter(
          (entry) => entry.familyKey === family,
        )) {
          const item = composeTop5Fact(family, seed, table.scopeKey);
          expect(item).not.toBeNull();
          const entries = item!.payload.entries;
          expect(entries).toHaveLength(10);
          const ranks = entries
            .map((entry) => entry.rank)
            .filter((rank): rank is number => rank !== null)
            .sort((a, b) => a - b);
          expect(ranks).toEqual([1, 2, 3, 4, 5]);
          expect(entries.filter((entry) => entry.rank === null)).toHaveLength(
            5,
          );
          expect(new Set(entries.map((entry) => entry.id)).size).toBe(10);
          expect(new Set(entries.map((entry) => entry.label)).size).toBe(10);
        }
      }
    }
  });

  /**
   * The ranks must follow the table, not the shuffle. An entry ranked 2 has to
   * be the table's second row — otherwise the card is internally consistent
   * and factually wrong, which is the failure no reviewer catches by eye.
   */
  it('gives each rank to the row that actually holds it', () => {
    for (const seed of seeds) {
      for (const pair of ALL_TABLES) {
        const item = composeTop5Fact(pair.familyKey, seed, pair.scopeKey)!;
        // Whichever table this seed reached — not `pair` itself.
        const table = top5TableFor(pair.familyKey, pair.scopeKey, seed)!;
        for (const entry of item.payload.entries) {
          const row = table.entries.findIndex(
            (candidate) => candidate.label === entry.label,
          );
          expect(row).toBeGreaterThanOrEqual(0);
          expect(entry.rank).toBe(row < 5 ? row + 1 : null);
        }
      }
    }
  });

  it('draws the traps from the same table, just below the cut', () => {
    const item = composeTop5Fact('top5-scorers', 'seed', 'premier-league')!;
    const table = top5TableFor('top5-scorers', 'premier-league', 'seed')!;
    const traps = item.payload.entries
      .filter((entry) => entry.rank === null)
      .map((entry) => entry.label);
    expect(traps.sort()).toEqual(
      table.entries
        .slice(5, 10)
        .map((entry) => entry.label)
        .sort(),
    );
  });

  it('shuffles, so the five that count are not always the first five', () => {
    const orders = seeds.map((seed) =>
      composeTop5Fact('top5-scorers', seed, 'premier-league')!
        .payload.entries.map((entry) => entry.id)
        .join(','),
    );
    expect(new Set(orders).size).toBeGreaterThan(1);
  });

  it('draws the same card for the same seed', () => {
    const a = composeTop5Fact('top5-scorers', 'same', 'premier-league');
    const b = composeTop5Fact('top5-scorers', 'same', 'premier-league');
    expect(a).toEqual(b);
  });

  it('holds no two tables of a Scope that read as one question', () => {
    const identities = ALL_TABLES.map((table) => ({
      table,
      identity: extractContentIdentity({
        scopeKey: table.scopeKey,
        prompt: table.title,
        answerPayload: { mode: ChallengeAnswerMode.TOP_5 },
        // No engine id: an item written by hand has none.
        mechanicPayload: {
          title: table.title,
          entries: table.entries.slice(0, 10).map((entry, index) => ({
            label: entry.label,
            rank: index < 5 ? index + 1 : null,
          })),
        },
      }),
    }));
    const alike: string[] = [];
    identities.forEach((a, index) =>
      identities.slice(index + 1).forEach((b) => {
        if (a.table.scopeKey !== b.table.scopeKey) return;
        const { result } = compareContentIdentities(a.identity, b.identity);
        if (result !== 'DISTINCT')
          alike.push(`${a.table.key} ~ ${b.table.key}: ${result}`);
      }),
    );
    expect(alike).toEqual([]);
  });

  it('carries the source and the date the table was read', () => {
    for (const { table, item } of built()) {
      expect(item!.payload.sourceUrl).toBe(table.source);
      expect(item!.payload.sourceLabel).toBe(table.sourceLabel);
      expect(item!.payload.asOfDate).toBe(table.asOf);
      expect(item!.payload.rankingBasis).toContain(table.asOf);
    }
  });

  /**
   * The real publish gate, not a copy of it.
   *
   * `validateTop5Payload` is what decides whether a Top 5 item can be played,
   * and it lives in the compatibility policy. Running the composer's output
   * through that very policy is the only check that cannot drift from it.
   */
  describe('what the composer builds can actually be published', () => {
    const policy = new ContentItemCompatibilityPolicy();
    const premierLeague = scope({
      id: 'scope-pl',
      slug: 'premier-league',
      name: 'Premier League',
      worldId: 'world-football',
      status: WorldContentStatus.ACTIVE,
    });
    const top5 = challengeType({
      id: 'challenge-top5',
      slug: TOP5_SLUG,
      family: ChallengeFamily.SIGNATURE,
      answerMode: ChallengeAnswerMode.TOP_5,
      status: WorldContentStatus.ACTIVE,
    });

    // One table per family, so the newer season families — and the ascending
    // one, fewest goals conceded — are proved through the gate too, not
    // assumed to behave like the all-time tables.
    it.each(
      Array.from(
        new Map(
          ALL_TABLES.filter((table) => table.scopeKey === 'premier-league').map(
            (table) => [table.familyKey, table],
          ),
        ).values(),
      ),
    )('publishes $key with no blockers', (table) => {
      const item = composeTop5Fact(table.familyKey, 'publish', table.scopeKey)!;
      const report = policy.evaluate({
        item: {
          id: 'engine-top5-draft',
          scopeId: premierLeague.id,
          worldId: premierLeague.worldId,
          prompt: { ar: item.payload.title },
          compatibleChallengeTypeIds: [top5.id],
          answerPayload: {
            mode: ChallengeAnswerMode.TOP_5,
          } as ContentItemView['answerPayload'],
          mechanicPayload:
            item.payload as unknown as ContentItemView['mechanicPayload'],
        } as ContentItemView,
        scope: premierLeague,
        worldStatus: WorldContentStatus.ACTIVE,
        challengeTypes: new Map([[top5.id, top5]]),
        authoring: { isNewItem: true },
      });
      expect(report.blockers.map((problem) => problem.code)).toEqual([]);
    });
  });
});

/**
 * The screen, which every card passes before a reviewer ever sees it.
 *
 * Until 2026-11-30 a Top 5 card fell through to the multiple-choice branch and
 * was blocked three times for having no options — every card, always. The
 * composer could have been perfect and the grid would still have come back
 * empty, which is exactly how the Bomb batches were lost.
 */
describe('a composed Top 5 card passes the screen', () => {
  const screen = (draft: Record<string, unknown>) => {
    const service = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    service.beginBatch();
    return service
      .screen(draft as never, { concept: 'spec' }, { mechanicKey: TOP5_SLUG })
      .findings.filter((finding) => finding.severity === 'blocking')
      .map((finding) => finding.code);
  };

  const draftFor = (familyKey: string, scopeKey: string) => {
    const item = composeTop5Fact(familyKey, 'screen', scopeKey)!;
    return {
      prompt: { ar: item.payload.title },
      answerPayload: { mode: 'top_5' },
      mechanicPayload: item.payload,
    };
  };

  it.each(RANKED_TABLES)('passes $key with no blockers', (table) => {
    expect(screen(draftFor(table.familyKey, table.scopeKey))).toEqual([]);
  });

  it('does not read «الإنجليزي» as «الآن»', () => {
    const service = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    service.beginBatch();
    const codes = service
      .screen(
        draftFor('top5-scorers', 'premier-league') as never,
        { concept: 'spec' },
        { mechanicKey: TOP5_SLUG },
      )
      .findings.map((finding) => finding.code);
    expect(codes).not.toContain('ANSWER_MAY_BE_TIME_UNSTABLE');
  });

  describe('beside what the Scope already asks', () => {
    const draftOf = (familyKey: string, scopeKey: string, seed: string) => {
      const item = composeTop5Fact(familyKey, seed, scopeKey)!;
      return {
        prompt: { ar: item.payload.title },
        answerPayload: { mode: 'top_5' },
        mechanicPayload: item.payload as unknown as Record<string, unknown>,
        metadata: { entityId: `composed:${item.concept}` } as Record<
          string,
          unknown
        >,
      };
    };
    const refusals = (
      drafts: Array<ReturnType<typeof draftOf>>,
      live: Array<Record<string, unknown>> = [],
    ) => {
      const service = new DeterministicScreenService({
        get: () => undefined,
      } as unknown as ConfigService);
      const session = service.createSession({
        worldKey: 'football',
        scopeKey: 'champions-league',
      });
      service.registerHistoricalRecords(
        live.map((draft, index) => ({
          id: `live-${index}`,
          sourceType: 'CANONICAL_READY' as const,
          scopeKey: 'champions-league',
          worldKey: 'football',
          mechanicKeys: [TOP5_SLUG],
          draft,
        })),
        session,
      );
      return drafts.map((draft, index) =>
        service
          .screen(draft, null, {
            candidateId: `new-${index}`,
            worldKey: 'football',
            scopeKey: 'champions-league',
            mechanicKey: TOP5_SLUG,
            session,
          })
          .findings.filter((finding) => finding.severity === 'blocking')
          .map((finding) => finding.code),
      );
    };
    const wins = draftOf('top5-season-wins', 'champions-league', 'a');
    const points = draftOf('top5-season-points', 'champions-league', 'a');

    it('passes a new ranking beside an older one with no engine id', () => {
      // The older items of a Scope have no id. Until 2026-12-23 the screen
      // read every card as the same, so one of them refused every new card.
      const older = { ...points, metadata: {} };
      expect(refusals([wins], [older])).toEqual([[]]);
      expect(refusals([points], [older])).toEqual([
        ['DUPLICATE_HISTORICAL_CONTENT'],
      ]);
    });

    it('drops a second copy of one table in a batch', () => {
      expect(refusals([wins, points, wins])).toEqual([
        [],
        [],
        ['DUPLICATE_IN_BATCH'],
      ]);
    });
  });

  // The negative controls: the screen has to actually bite.
  it('blocks a card with no payload, bad ranks, or no source', () => {
    const base = draftFor('top5-scorers', 'premier-league');
    expect(screen({ ...base, mechanicPayload: undefined })).toContain(
      'TOP5_PAYLOAD_REQUIRED',
    );
    expect(
      screen({
        ...base,
        mechanicPayload: {
          ...(base.mechanicPayload as Record<string, unknown>),
          entries: (
            base.mechanicPayload as { entries: Array<{ rank: number | null }> }
          ).entries.map((entry) => ({ ...entry, rank: null })),
        },
      }),
    ).toContain('TOP5_RANKS_INVALID');
    expect(
      screen({
        ...base,
        mechanicPayload: {
          ...(base.mechanicPayload as Record<string, unknown>),
          sourceUrl: '',
        },
      }),
    ).toContain('TOP5_SOURCE_URL_REQUIRED');
  });
});

/**
 * The catalogue and the tables, held against each other.
 *
 * A Top 5 family the engine cannot compose throws when a slot is drawn for
 * it, which turns a batch into a page of errors. Pausing is how the catalogue
 * says "not yet", and nothing but this test keeps the two in step: adding a
 * table without unpausing wastes it, unpausing without a table breaks a batch.
 */
describe('the catalogue agrees with the tables it can be built from', () => {
  const SKILLS = join(
    __dirname,
    '../../../../../../ai/.opencode/skills/worlds/football/scopes',
  );

  it('leaves active exactly the Top 5 families a table exists for', () => {
    const wrong: string[] = [];
    for (const scopeKey of readdirSync(SKILLS)) {
      const path = join(SKILLS, scopeKey, 'KNOWLEDGE.md');
      if (!existsSync(path)) continue;
      const text = readFileSync(path, 'utf8');
      const open = text.indexOf('```akwaan-families');
      const fence = text.slice(open + 18, text.indexOf('\n```', open));
      const parsed = JSON.parse(fence) as
        | { families: Array<Record<string, unknown>> }
        | Array<Record<string, unknown>>;
      const families = Array.isArray(parsed) ? parsed : parsed.families;
      for (const family of families) {
        const key = String(family.familyKey ?? '');
        if (!key.startsWith('top5-')) continue;
        const variants = (family.variants ?? []) as Array<{
          key: string;
          status?: string;
        }>;
        for (const table of top5TablesFor(key, scopeKey)) {
          const angle = top5AngleOf(table);
          if (angle && !variants.some((variant) => variant.key === angle))
            wrong.push(`${table.key}: no angle «${angle}» in ${scopeKey}`);
        }
        const paused = variants
          .filter((variant) => variant.status === 'paused')
          .map((variant) => variant.key);
        const composable = Boolean(top5TableFor(key, scopeKey, '', paused));
        const active = family.status !== 'paused';
        // Dropped by the owner (2026-12-26), though its table exists.
        if (key === 'top5-stadium-size') {
          expect(active).toBe(false);
          continue;
        }
        if (composable !== active) {
          wrong.push(
            `${scopeKey}/${key}: ${active ? 'active' : 'paused'} but ${composable ? 'has' : 'has no'} table`,
          );
        }
      }
    }
    expect(wrong).toEqual([]);
  });
});
