import { CLUB_LINEUPS } from './club-lineups';
import { composeLineupFlags } from '../composed-football';

/**
 * Two faults a live batch showed (owner, 2026-12-01).
 *
 * The board came out mirrored — the right-hand column read LB, LCM, LW — and
 * a batch of fourteen held five distinct boards and nine repeats.
 */
describe('the flags board', () => {
  const scopeKey = CLUB_LINEUPS[0].scopeKey;

  it('puts the first player of a band on the RIGHT, as a match report lists them', () => {
    // Real Madrid 2022: Courtois, Carvajal (RIGHT back), Militão, Alaba,
    // Mendy (left back). Drawn left to right, Carvajal landed at left back —
    // and a reader who knows the side concludes it is not Real Madrid.
    const item = composeLineupFlags('seed', scopeKey, undefined, {
      seed: 'batch',
      ordinal: 0,
    });
    expect(item).not.toBeNull();
    // The badge's ring, told apart by its weight: the pitch markings are
    // drawn thinner, the drop shadow sits beside its badge rather than on
    // it, and the flag carries its own clip circle.
    const xs = [
      ...item!.svg.matchAll(
        /<circle cx="([\d.]+)" cy="([\d.]+)" r="[\d.]+" fill="none" stroke="[^"]*" stroke-width="3"/g,
      ),
    ].map(
      (match) => ({ x: Number(match[1]), y: Number(match[2]) }),
    );
    // Every band holds its players at one height; within a band the drawing
    // must place earlier entries further right.
    const bands = new Map<number, number[]>();
    for (const point of xs) {
      bands.set(point.y, [...(bands.get(point.y) ?? []), point.x]);
    }
    const multi = [...bands.values()].filter((row) => row.length > 1);
    expect(multi.length).toBeGreaterThan(0);
    for (const row of multi) {
      // Drawn in data order, so each next entry sits further LEFT.
      expect(row).toEqual([...row].sort((a, b) => b - a));
    }
  });

  it('walks the pool across a batch instead of re-drawing it', () => {
    const pool = CLUB_LINEUPS.filter((entry) => entry.scopeKey === scopeKey);
    const drawn = Array.from({ length: pool.length }, (_, ordinal) =>
      composeLineupFlags('per-candidate-seed', scopeKey, undefined, {
        seed: 'one-job',
        ordinal,
      }),
    );
    const clubs = drawn.map((item) => item?.acceptedAnswers?.[0]);
    // Every entry of the pool, once each: no repeat until it runs out.
    expect(new Set(clubs).size).toBe(pool.length);
  });

  it('gives a recovered job the same board for the same place', () => {
    const once = composeLineupFlags('seed-a', scopeKey, undefined, {
      seed: 'job-7',
      ordinal: 2,
    });
    const twice = composeLineupFlags('seed-b', scopeKey, undefined, {
      seed: 'job-7',
      ordinal: 2,
    });
    expect(twice?.acceptedAnswers).toEqual(once?.acceptedAnswers);
  });

  it('asks in the house phrasing, and explains nothing the picture shows', () => {
    const item = composeLineupFlags('seed', scopeKey, undefined, {
      seed: 'batch',
      ordinal: 0,
    });
    expect(item?.prompt).toBe('وش النادي صاحب هذي التشكيلة؟');
    // The club is the answer, so it is never on the card.
    expect(item?.prompt).not.toContain(item!.acceptedAnswers[0]);
  });

  it('still draws when nothing says where in a batch it sits', () => {
    expect(composeLineupFlags('lonely', scopeKey)).not.toBeNull();
  });
});
