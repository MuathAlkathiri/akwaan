import {
  buildOverview,
  overviewWindows,
  riyadhDate,
  riyadhDayStart,
} from './overview';

describe('admin overview windows', () => {
  it('starts the day at midnight Riyadh, which is 21:00 UTC the evening before', () => {
    expect(riyadhDayStart(new Date('2026-12-04T20:59:00Z')).toISOString()).toBe(
      '2026-12-03T21:00:00.000Z',
    );
    expect(riyadhDayStart(new Date('2026-12-04T21:00:00Z')).toISOString()).toBe(
      '2026-12-04T21:00:00.000Z',
    );
    expect(riyadhDate(new Date('2026-12-04T21:30:00Z'))).toBe('2026-12-05');
  });

  it('makes last 7 days today plus six, and the week before it adjacent', () => {
    const windows = overviewWindows(new Date('2026-12-04T09:00:00Z'));
    expect(windows.today.from.toISOString()).toBe('2026-12-03T21:00:00.000Z');
    expect(windows.last7.from.toISOString()).toBe('2026-11-27T21:00:00.000Z');
    expect(windows.previous7.to).toEqual(windows.last7.from);
    expect(windows.previous7.from.toISOString()).toBe(
      '2026-11-20T21:00:00.000Z',
    );
    expect(windows.trendDays).toHaveLength(14);
    expect(windows.trendDays[0]).toBe('2026-11-21');
    expect(windows.trendDays[13]).toBe('2026-12-04');
  });

  it('fills every trend day, zero where nothing happened', () => {
    const windows = overviewWindows(new Date('2026-12-04T09:00:00Z'));
    const overview = buildOverview({
      windows,
      sales: {
        today: { count: 1, halalas: 2500, discounted: 0 },
        last7: { count: 1, halalas: 2500, discounted: 0 },
        previous7: { count: 0, halalas: 0, discounted: 0 },
        unfinished7: 0,
        dailyHalalas: { '2026-12-04': 2500 },
        dailyCount: { '2026-12-04': 1 },
      },
      matches: {
        startedToday: 2,
        completedToday: 1,
        cancelledToday: 0,
        activeNow: 1,
        stuck: 0,
        oldestStuckMinutes: null,
        playedLast7: 3,
        dailyStarted: { '2026-12-01': 4 },
      },
      refundedToday: 0,
      players: { total: 10, newToday: 1, new7: 4, dailyNew: {} },
      feedback: { defectsToday: 0, defects7: 2, questionsReported7: 1 },
      engine: null,
    });
    expect(overview.trend).toHaveLength(14);
    expect(overview.trend[13]).toEqual({
      date: '2026-12-04',
      salesHalalas: 2500,
      salesCount: 1,
      matchesStarted: 0,
      newPlayers: 0,
    });
    expect(
      overview.trend.find((d) => d.date === '2026-12-01')?.matchesStarted,
    ).toBe(4);
    expect(overview.players.playedLast7).toBe(3);
    expect(overview.matches).not.toHaveProperty('playedLast7');
    expect(overview.matches).not.toHaveProperty('dailyStarted');
  });
});
