import type {
  CellKey,
  EndedBatch,
  FamilyDecision,
  Hold,
} from './autopilot.types';
import {
  FAMILY_WINDOW,
  HOLD_MS,
  NEEDS_FAMILIES_CODES,
  batchVerdict,
  cleared,
  familyAcceptance,
  isHeld,
  isWeak,
  judge,
  needsFamilies,
} from './autopilot-holds';
import { BudgetExceededError } from './content-engine.constants';
import type { JobShortfall } from './replacement-rounds';

const NOW = new Date('2026-12-24T12:00:00Z');
const at = (minute: number) => new Date(+NOW + minute * 60_000);
const CELL: CellKey = {
  worldKey: 'food',
  scopeKey: 'food-drinks',
  mechanicKey: 'closest',
};
const DONE = 'PHASE_1C_EVALUATION_COMPLETE';
const short = (
  produced: number,
  reason = 'failed_check',
  stoppedBy: string | null = null,
) => ({ target: 15, produced, reason, stoppedBy }) as JobShortfall;
const batch: EndedBatch = {
  ...CELL,
  jobId: 'job-1',
  status: 'awaiting_review',
  reason: null,
  asked: 15,
  shortfall: null,
  createdAt: NOW,
};
const ended = (minute: number, over: Partial<EndedBatch>): EndedBatch => ({
  ...batch,
  jobId: `job-${minute}`,
  reason: DONE,
  createdAt: at(minute),
  ...over,
});
const good = (minute: number) => ended(minute, {});
const bad = (minute: number) => ended(minute, { shortfall: short(2) });
const outage = (minute: number) =>
  ended(minute, { shortfall: short(0, 'service_down') });

describe('what an automatic batch says about its cell', () => {
  it.each<[string, Partial<EndedBatch>, string, number, string | null]>([
    ['made all', { reason: DONE }, 'good', 15, null],
    ['an older ending', { status: 'completed' }, 'good', 15, null],
    [
      'made exactly a third',
      { reason: DONE, shortfall: short(5) },
      'good',
      5,
      'failed_check',
    ],
    [
      'made less than a third',
      { reason: DONE, shortfall: short(4) },
      'cell',
      4,
      'failed_check',
    ],
    [
      'the search service was down',
      { reason: DONE, shortfall: short(0, 'service_down') },
      'outside',
      0,
      'service_down',
    ],
    [
      'the budget stopped it',
      { reason: DONE, shortfall: short(2, 'generation', 'budget') },
      'outside',
      2,
      'generation',
    ],
    [
      'the song store did not answer',
      { reason: 'FIRST_NOTE_CATALOG_UNAVAILABLE: the store refused' },
      'outside',
      0,
      'FIRST_NOTE_CATALOG_UNAVAILABLE',
    ],
    [
      'search credit ran out',
      { reason: 'SEARCH_CREDITS_EXHAUSTED: Serper balance is spent' },
      'outside',
      0,
      'SEARCH_CREDITS_EXHAUSTED',
    ],
    [
      'a deploy cut it three times',
      { status: 'failed', reason: 'RUN_INTERRUPTED_ATTEMPTS_EXHAUSTED: …' },
      'outside',
      0,
      'RUN_INTERRUPTED_ATTEMPTS_EXHAUSTED',
    ],
    [
      'the model answered nothing we can count on',
      {
        reason:
          'Ambiguous provider outcome during generation: OpenRouter responded 402: {}',
      },
      'outside',
      0,
      'PROVIDER_OUTCOME_AMBIGUOUS',
    ],
    [
      'the month ran out of money before it began',
      {
        status: 'failed',
        reason: new BudgetExceededError('monthly', 2_300_000, 100).message,
      },
      'outside',
      0,
      'UNKNOWN',
    ],
    [
      'its bank ran out',
      {
        status: 'failed',
        reason: 'FAMILY_BANK_EXHAUSTED: no unused bank entry fits slot(s) 2',
      },
      'cell',
      0,
      'FAMILY_BANK_EXHAUSTED',
    ],
    [
      'an unknown reason that mentions 512',
      {
        status: 'failed',
        reason: 'CLOSEST_REFERENCE_TARGET_INVALID: target 512 is outside',
      },
      'cell',
      0,
      'CLOSEST_REFERENCE_TARGET_INVALID',
    ],
    [
      'its rules contradict each other',
      { reason: 'Structured rule conflict in read-your-opponent: …' },
      'cell',
      0,
      'AUTHORING_RULE_CONFLICT',
    ],
    ['cancelled', { status: 'cancelled' }, 'ignore', 0, null],
  ])('%s', (_name, over, kind, produced, reasonCode) => {
    expect(batchVerdict({ ...batch, ...over })).toEqual({
      kind,
      produced,
      reasonCode,
    });
  });
});

describe('what rounds remember about a cell', () => {
  it('rests a cell for a day, then stops it the second time in a row', () => {
    const once = judge(null, bad(1), NOW)!;
    expect(once).toEqual({
      ...CELL,
      familyKey: null,
      familyName: null,
      state: 'paused',
      until: new Date(+NOW + HOLD_MS),
      reasonCode: 'failed_check',
      failures: 1,
      judgedThrough: at(1),
      clearedAt: null,
      detail: { produced: 2, asked: 15 },
    });
    expect(judge(once, bad(2), NOW)).toMatchObject({
      state: 'stopped',
      failures: 2,
      until: null,
      judgedThrough: at(2),
    });
  });

  it('a good batch between two bad ones starts the count again', () => {
    const better = judge(judge(null, bad(1), NOW), good(2), NOW);
    expect(better).toMatchObject({ state: 'clear', failures: 0, until: null });
    expect(judge(better, bad(3), NOW)).toMatchObject({
      state: 'paused',
      failures: 1,
    });
  });

  it('an outage rests the cell and is not held against it', () => {
    expect(judge(judge(null, bad(1), NOW), outage(2), NOW)).toMatchObject({
      state: 'paused',
      failures: 1,
      until: new Date(+NOW + HOLD_MS),
    });
    expect(judge(null, outage(1), NOW)).toMatchObject({
      state: 'paused',
      failures: 0,
    });
  });

  it('never judges a batch twice, nor one from before «رجّعها»', () => {
    const once = judge(null, bad(1), NOW)!;
    expect(judge(once, bad(1), NOW)).toBeNull();
    expect(judge(cleared(once, at(5)), bad(4), NOW)).toBeNull();
    expect(judge(cleared(once, at(5)), bad(6), NOW)).toMatchObject({
      state: 'paused',
      failures: 1,
    });
  });

  it('has nothing to save for a cancelled batch or a good first one', () => {
    expect(judge(null, ended(1, { status: 'cancelled' }), NOW)).toBeNull();
    expect(judge(null, good(1), NOW)).toBeNull();
  });

  it('keeps a cell that is out of families out of rounds for a day', () => {
    const hold = needsFamilies(null, CELL, 'ALL_FAMILIES_USED_UP', NOW);
    expect(hold).toEqual({
      ...CELL,
      familyKey: null,
      familyName: null,
      state: 'needs_families',
      until: new Date(+NOW + HOLD_MS),
      reasonCode: 'ALL_FAMILIES_USED_UP',
      failures: 0,
      judgedThrough: null,
      clearedAt: null,
      detail: null,
    });
    // Its last batch was good, and that is what used its families up.
    expect(judge(hold, good(-60), NOW)).toBeNull();
    expect([...NEEDS_FAMILIES_CODES].sort()).toEqual([
      'ALL_FAMILIES_FULL',
      'ALL_FAMILIES_PAUSED',
      'ALL_FAMILIES_USED_UP',
      'NO_FAMILIES',
    ]);
  });

  it('remembers the failure before it when a cell runs out of families', () => {
    const once = cleared(judge(null, bad(1), NOW)!, at(2));
    const again = judge(once, bad(3), NOW)!;
    expect(needsFamilies(again, CELL, 'NO_FAMILIES', NOW)).toMatchObject({
      failures: 1,
      judgedThrough: at(3),
      clearedAt: at(2),
    });
  });

  it('holds a rest until its hour, and a stop until the owner', () => {
    const paused = judge(null, bad(1), NOW)!;
    const stopped = judge(paused, bad(2), NOW)!;
    const dry = needsFamilies(null, CELL, 'NO_FAMILIES', NOW);
    const later = new Date(+NOW + HOLD_MS);
    const held = (hold: Hold | undefined, now: Date) => isHeld(hold, now);
    expect(held(undefined, NOW)).toBe(false);
    expect([held(paused, NOW), held(paused, later)]).toEqual([true, false]);
    expect([held(dry, NOW), held(dry, later)]).toEqual([true, false]);
    expect([held(stopped, NOW), held(stopped, later)]).toEqual([true, true]);
    expect(held(cleared(stopped, NOW), NOW)).toBe(false);
    expect(cleared(stopped, at(9))).toMatchObject({
      state: 'clear',
      until: null,
      failures: 0,
      reasonCode: null,
      clearedAt: at(9),
      detail: null,
    });
  });
});

describe('what the owner thinks of a family', () => {
  const decisions = (
    ...groups: Array<[number, Partial<FamilyDecision>]>
  ): FamilyDecision[] => {
    let age = 0;
    return groups.flatMap(([count, over]) =>
      Array.from({ length: count }, () => ({
        familyKey: 'dish-origin',
        approved: false,
        duplicate: false,
        decidedAt: at(-++age),
        ...over,
      })),
    );
  };
  // Newest first here; the store promises no order.
  const mixed = decisions(
    [9, {}],
    [3, { duplicate: true }],
    [11, { approved: true }],
    [30, { approved: true }],
  ).reverse();

  it('judges a family on its newest 20, «مكرر» aside, from 10 up', () => {
    expect(FAMILY_WINDOW).toBe(20);
    expect(familyAcceptance(mixed, null)).toEqual({
      approved: 11,
      decided: 20,
    });
    expect(isWeak({ approved: 4, decided: 9 })).toBe(false);
    expect(isWeak({ approved: 5, decided: 10 })).toBe(false);
    expect(isWeak({ approved: 4, decided: 10 })).toBe(true);
  });

  it('counts only what was decided after the owner brought it back', () => {
    // Minutes -1 to -9 are the rejections; -9 itself was before the press.
    expect(familyAcceptance(mixed, at(-9))).toEqual({
      approved: 0,
      decided: 8,
    });
  });
});
