import { BadRequestException } from '@nestjs/common';
import { EngineJobAdminService } from './engine-job-admin.service';

/**
 * Where a World is thinnest.
 *
 * The unit is a (Scope, family) pair, not a Scope (owner, 2026-12-01): the
 * Saudi league is not short of questions, it is short of «قميص أي موسم». A
 * Scope-level count cannot see a hole inside a well-stocked Scope.
 */
describe('finding the gaps in a World', () => {
  const families = (keys: [string, string, Record<string, string>][]) =>
    keys.map(([familyKey, name, mechanicFit]) => ({
      familyKey,
      name,
      mechanicFit,
      description: '',
      playerSolve: '',
      scopeKey: '',
      worldKey: '',
      source: '',
    }));

  const build = (
    counts: Record<string, Record<string, number>>,
    options: { scopeThrows?: string; coverageThrows?: string } = {},
  ) => {
    const contexts = {
      catalog: () => ({
        worlds: [{ worldKey: 'football', scopeKeys: ['saudi-league', 'serie-a'] }],
      }),
      resolveCanonicalFamiliesForScope: ({ scopeKey }: { scopeKey: string }) => {
        if (options.scopeThrows === scopeKey) throw new Error('profile missing');
        return {
          families: families([
            ['kit-season', 'قميص أي موسم', { closest: 'EXCELLENT' }],
            ['lineup-flags', 'تشكيلة بالأعلام', { bomb: 'GOOD', 'read-your-opponent': 'EXCELLENT' }],
            ['retired-one', 'عائلة متقاعدة', { closest: 'DO_NOT_FORCE' }],
          ]),
        };
      },
    };
    const historicalCoverage = {
      getCoverage: async ({ scopeKey }: { scopeKey: string }) => {
        if (options.coverageThrows === scopeKey) throw new Error('db down');
        return {
          families: Object.fromEntries(
            Object.entries(counts[scopeKey] ?? {}).map(([key, n]) => [
              key,
              { humanApprovedCount: n },
            ]),
          ),
        };
      },
    };
    return new EngineJobAdminService(
      {} as never, {} as never, {} as never,
      contexts as never,
      {} as never, {} as never, undefined, undefined, undefined, undefined,
      undefined, undefined,
      historicalCoverage as never,
    );
  };

  it('ranks the leanest pair first, whichever Scope it is in', async () => {
    const service = build({
      'saudi-league': { 'kit-season': 0, 'lineup-flags': 7 },
      'serie-a': { 'kit-season': 12, 'lineup-flags': 3 },
    });
    const result = await service.coverageGaps({ worldKey: 'football' });

    expect(result.gaps[0]).toMatchObject({
      scopeKey: 'saudi-league',
      familyKey: 'kit-season',
      approved: 0,
    });
    expect(result.gaps.map((gap) => gap.approved)).toEqual([0, 3, 7, 12]);
    expect(result.scopesRead).toBe(2);
  });

  it('offers the mechanic that fits the family best', async () => {
    const service = build({ 'saudi-league': {}, 'serie-a': {} });
    const gap = (await service.coverageGaps({ worldKey: 'football' })).gaps.find(
      (entry) => entry.familyKey === 'lineup-flags',
    );
    // GOOD for القنبلة, EXCELLENT for اقرأ خصمك: the better fit is the one
    // the studio should open on.
    expect(gap?.mechanicKey).toBe('read-your-opponent');
    expect(gap?.fit).toBe('EXCELLENT');
  });

  it('leaves out a family no mechanic in the Scope can carry', async () => {
    const service = build({ 'saudi-league': {}, 'serie-a': {} });
    const result = await service.coverageGaps({ worldKey: 'football' });
    expect(
      result.gaps.some((gap) => gap.familyKey === 'retired-one'),
    ).toBe(false);
  });

  it('marks the families the engine draws itself', async () => {
    const service = build({ 'saudi-league': {}, 'serie-a': {} });
    const gaps = (await service.coverageGaps({ worldKey: 'football' })).gaps;
    expect(gaps.find((g) => g.familyKey === 'lineup-flags')?.free).toBe(true);
    expect(gaps.find((g) => g.familyKey === 'kit-season')?.free).toBe(false);
  });

  it('names a Scope it could not read instead of reporting it as empty', async () => {
    // An unreadable Scope counted as zero would sit at the top of the list
    // forever, sending the owner to generate for something already full.
    const service = build(
      { 'serie-a': { 'kit-season': 5 } },
      { coverageThrows: 'saudi-league' },
    );
    const result = await service.coverageGaps({ worldKey: 'football' });

    expect(result.unreadable).toEqual([
      { scopeKey: 'saudi-league', reason: 'db down' },
    ]);
    expect(result.gaps.every((gap) => gap.scopeKey === 'serie-a')).toBe(true);
    expect(result.scopesRead).toBe(1);
  });

  it('refuses a World the authoring catalogue does not have', async () => {
    const service = build({});
    await expect(
      service.coverageGaps({ worldKey: 'no-such-world' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('keeps the order stable between reads when counts tie', async () => {
    const service = build({ 'saudi-league': {}, 'serie-a': {} });
    const once = await service.coverageGaps({ worldKey: 'football' });
    const twice = await service.coverageGaps({ worldKey: 'football' });
    expect(twice.gaps).toEqual(once.gaps);
  });
});
