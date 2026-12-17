import { BadRequestException } from '@nestjs/common';
import { Types } from 'mongoose';
import {
  acceptanceStats,
  canonicalKey,
  EngineAcceptanceService,
  JobTally,
  MIN_DECISIONS,
} from './engine-acceptance.service';
import { CANONICAL_WORLD_ALIASES } from './authoring-target-aliases';

const tally = (fields: Partial<JobTally>): JobTally => ({
  generated: 0,
  generationFailed: 0,
  screenedOut: 0,
  approved: 0,
  rejected: 0,
  pending: 0,
  spentMicros: 0,
  ...fields,
});

describe('acceptanceStats', () => {
  it('computes the rate over decisions and reachedReview from the funnel', () => {
    const stats = acceptanceStats([
      tally({
        generated: 20,
        generationFailed: 1,
        screenedOut: 3,
        approved: 12,
        rejected: 4,
        spentMicros: 1_200_000,
      }),
    ]);
    expect(stats).toEqual({
      jobs: 1,
      generated: 20,
      generationFailed: 1,
      screenedOut: 3,
      reachedReview: 16,
      approved: 12,
      rejected: 4,
      pending: 0,
      spentMicros: 1_200_000,
      acceptanceRate: 0.75,
      approvedPer20: 12,
      microsPerApproved: 100_000,
    });
  });

  it('gives null rates below ten decisions', () => {
    const stats = acceptanceStats([
      tally({ generated: 20, approved: 6, rejected: 3, spentMicros: 500 }),
    ]);
    expect(MIN_DECISIONS).toBe(10);
    expect(stats.acceptanceRate).toBeNull();
    expect(stats.approvedPer20).toBeNull();
    expect(stats.microsPerApproved).toBeNull();
    expect(
      acceptanceStats([tally({ generated: 20, approved: 6, rejected: 4 })])
        .acceptanceRate,
    ).toBe(0.6);
  });

  it('counts pending but keeps it out of the rate', () => {
    const stats = acceptanceStats([
      tally({ generated: 20, approved: 8, rejected: 2, pending: 10 }),
    ]);
    expect(stats.pending).toBe(10);
    expect(stats.acceptanceRate).toBe(0.8);
  });

  it('computes per-20 and cost from settled jobs only', () => {
    const settled = tally({
      generated: 20,
      approved: 9,
      rejected: 3,
      spentMicros: 900_000,
    });
    const unsettled = tally({
      generated: 20,
      approved: 1,
      rejected: 1,
      pending: 18,
      spentMicros: 5_000_000,
    });
    const stats = acceptanceStats([settled, unsettled]);
    expect(stats.approved).toBe(10);
    expect(stats.spentMicros).toBe(5_900_000);
    expect(stats.approvedPer20).toBe(9);
    expect(stats.microsPerApproved).toBe(100_000);
  });

  it('rounds per-20 to one decimal and cost to a whole micro', () => {
    const stats = acceptanceStats([
      tally({
        generated: 30,
        approved: 7,
        rejected: 5,
        spentMicros: 1_000_000,
      }),
    ]);
    expect(stats.approvedPer20).toBe(4.7);
    expect(stats.microsPerApproved).toBe(142_857);
  });

  it('gives null settled figures when settled jobs hold too few decisions', () => {
    const stats = acceptanceStats([
      tally({ generated: 20, approved: 3, rejected: 1 }),
      tally({ generated: 20, approved: 10, rejected: 5, pending: 2 }),
    ]);
    expect(stats.acceptanceRate).toBeCloseTo(13 / 19);
    expect(stats.approvedPer20).toBeNull();
    expect(stats.microsPerApproved).toBeNull();
  });

  it('gives null cost when settled jobs approved nothing', () => {
    const stats = acceptanceStats([
      tally({ generated: 20, rejected: 12, spentMicros: 400 }),
    ]);
    expect(stats.acceptanceRate).toBe(0);
    expect(stats.approvedPer20).toBe(0);
    expect(stats.microsPerApproved).toBeNull();
  });

  it('is all zeros and nulls for no jobs', () => {
    expect(acceptanceStats([])).toMatchObject({
      jobs: 0,
      generated: 0,
      acceptanceRate: null,
      approvedPer20: null,
      microsPerApproved: null,
    });
  });
});

describe('canonicalKey', () => {
  it('maps an alias to its canonical World and leaves others alone', () => {
    expect(canonicalKey(CANONICAL_WORLD_ALIASES, 'football')).toBe('football');
    expect(canonicalKey(CANONICAL_WORLD_ALIASES, 'كرة قدم')).toBe('football');
    expect(canonicalKey(CANONICAL_WORLD_ALIASES, 'world-1785615381449')).toBe(
      'anime',
    );
    expect(canonicalKey(CANONICAL_WORLD_ALIASES, 'elsewhere')).toBe(
      'elsewhere',
    );
  });

  it('resolves a key claimed by two groups to nothing', () => {
    expect(canonicalKey({ a: ['a', 'x'], b: ['b', 'x'] }, 'x')).toBeNull();
  });
});

describe('EngineAcceptanceService', () => {
  const NOW = new Date('2026-12-04T12:00:00.000Z');
  const build = (jobRows: unknown[] = []) => {
    const find = jest.fn(() => ({
      select: () => ({ lean: () => ({ exec: async () => jobRows }) }),
    }));
    const candidates = { aggregate: jest.fn(() => ({ exec: async () => [] })) };
    const ledger = { aggregate: jest.fn(() => ({ exec: async () => [] })) };
    const contexts = {
      catalog: () => ({
        worlds: [{ worldKey: 'football' }, { worldKey: 'anime' }],
      }),
    };
    const service = new EngineAcceptanceService(
      { find } as never,
      candidates as never,
      ledger as never,
      contexts as never,
    );
    return { service, find, candidates };
  };

  it('reads finished jobs created in the window, every World by default', async () => {
    const { service, find, candidates } = build();
    const result = await service.acceptance({ now: NOW, days: 30 });
    expect(find).toHaveBeenCalledWith({
      createdAt: { $gte: new Date('2026-11-04T12:00:00.000Z') },
      status: { $nin: ['queued', 'leased'] },
    });
    expect(candidates.aggregate).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      days: 30,
      since: '2026-11-04T12:00:00.000Z',
      minDecisions: 10,
      worlds: [],
      cells: [],
    });
  });

  it('filters by a World given by alias, matching every stored alias', async () => {
    const { service, find } = build();
    await service.acceptance({ now: NOW, worldKey: 'عالم كرة القدم' });
    const filter = (find.mock.calls[0] as unknown[])[0] as {
      worldKey: { $in: string[] };
    };
    expect(filter.worldKey.$in).toEqual(
      expect.arrayContaining(['football', 'test', 'كرة قدم']),
    );
  });

  it('tracks each question family: its rate and its wrong facts', async () => {
    const jobId = new Types.ObjectId();
    const { service, candidates } = build([
      { _id: jobId, worldKey: 'football', scopeKey: 'a', mechanicKey: 'bomb' },
    ]);
    const row = (familyKey: string, counts: object) => ({
      _id: { jobId: String(jobId), familyKey },
      familyName: 'عائلة',
      approved: 0,
      rejected: 0,
      wrongFacts: 0,
      ...counts,
    });
    candidates.aggregate
      .mockReturnValueOnce({ exec: async () => [] } as never)
      .mockReturnValueOnce({
        exec: async () => [
          row('good', { approved: 9, rejected: 1 }),
          row('few', { approved: 2 }),
          row('wrong', { approved: 5, rejected: 5, wrongFacts: 3 }),
        ],
      } as never);
    const { families } = await service.acceptance({ now: NOW });
    expect(
      families.map((f) => [f.familyKey, f.wrongFacts, f.acceptanceRate]),
    ).toEqual([
      ['wrong', 3, 0.5],
      ['few', 0, null],
      ['good', 0, 0.9],
    ]);
  });

  it('rejects an unknown World', async () => {
    const { service } = build();
    await expect(
      service.acceptance({ now: NOW, worldKey: 'nowhere' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('groups a job stored under an alias with its canonical World and Scope', async () => {
    const { service } = build([
      {
        _id: new Types.ObjectId(),
        worldKey: 'test',
        scopeKey: 'scope-1785790461277',
        mechanicKey: 'closest',
      },
      {
        _id: new Types.ObjectId(),
        worldKey: 'football',
        scopeKey: 'saudi-league',
        mechanicKey: 'closest',
      },
    ]);
    const result = await service.acceptance({ now: NOW });
    expect(result.worlds.map((w) => [w.worldKey, w.jobs])).toEqual([
      ['football', 2],
    ]);
    expect(
      result.cells.map((c) => [c.worldKey, c.scopeKey, c.mechanicKey, c.jobs]),
    ).toEqual([['football', 'saudi-league', 'closest', 2]]);
  });
});
