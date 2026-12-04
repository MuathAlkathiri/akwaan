import {
  AdminOverviewService,
  OVERVIEW_CACHE_MS,
} from './admin-overview.service';

function readers() {
  return {
    users: {
      adminAccountIds: jest.fn().mockResolvedValue(['admin-1']),
      read: jest
        .fn()
        .mockResolvedValue({ total: 1, newToday: 0, new7: 0, dailyNew: {} }),
    },
    purchases: {
      read: jest.fn().mockResolvedValue({
        today: { count: 0, halalas: 0, discounted: 0 },
        last7: { count: 0, halalas: 0, discounted: 0 },
        previous7: { count: 0, halalas: 0, discounted: 0 },
        unfinished7: 0,
        dailyHalalas: {},
        dailyCount: {},
      }),
    },
    matches: {
      read: jest.fn().mockResolvedValue({
        startedToday: 0,
        completedToday: 0,
        cancelledToday: 0,
        activeNow: 0,
        stuck: 0,
        oldestStuckMinutes: null,
        playedLast7: 0,
        dailyStarted: {},
      }),
    },
    tokens: { refunds: jest.fn().mockResolvedValue(0) },
    signals: {
      read: jest
        .fn()
        .mockResolvedValue({
          defectsToday: 0,
          defects7: 0,
          questionsReported7: 0,
        }),
    },
  };
}

function service(
  r: ReturnType<typeof readers>,
  now: { value: Date },
  engine?: unknown,
) {
  return new AdminOverviewService(
    r.users as never,
    r.purchases as never,
    r.matches as never,
    r.tokens as never,
    r.signals as never,
    engine as never,
    () => now.value,
  );
}

describe('AdminOverviewService', () => {
  it('leaves admin accounts out of sales, Matches and refunds', async () => {
    const r = readers();
    await service(r, { value: new Date('2026-12-04T09:00:00Z') }).read();
    expect(r.purchases.read).toHaveBeenCalledWith(expect.anything(), [
      'admin-1',
    ]);
    expect(r.matches.read).toHaveBeenCalledWith(expect.anything(), ['admin-1']);
    expect(r.tokens.refunds).toHaveBeenCalledWith(expect.anything(), [
      'admin-1',
    ]);
  });

  it('serves one reading for a minute, then reads again', async () => {
    const r = readers();
    const now = { value: new Date('2026-12-04T09:00:00Z') };
    const overview = service(r, now);
    await overview.read();
    now.value = new Date(now.value.getTime() + OVERVIEW_CACHE_MS - 1);
    await overview.read();
    expect(r.users.read).toHaveBeenCalledTimes(1);
    now.value = new Date(now.value.getTime() + 2);
    await overview.read();
    expect(r.users.read).toHaveBeenCalledTimes(2);
  });

  it('does not keep a failed reading', async () => {
    const r = readers();
    r.purchases.read.mockRejectedValueOnce(new Error('down'));
    const overview = service(r, { value: new Date('2026-12-04T09:00:00Z') });
    await expect(overview.read()).rejects.toThrow('down');
    await expect(overview.read()).resolves.toMatchObject({
      timezone: 'Asia/Riyadh',
    });
  });

  it('reads the engine as null when it is missing or fails', async () => {
    const now = { value: new Date('2026-12-04T09:00:00Z') };
    expect((await service(readers(), now).read()).engine).toBeNull();
    const failing = {
      read: jest.fn().mockRejectedValue(new Error('no budget')),
    };
    expect((await service(readers(), now, failing).read()).engine).toBeNull();
    const working = {
      read: jest.fn().mockResolvedValue({
        periodKey: '2026-12',
        capMicros: 25_000_000,
        spentMicros: 1,
        reservedMicros: 0,
        failedJobs7: 0,
        awaitingReviewJobs: 2,
      }),
    };
    expect(
      (await service(readers(), now, working).read()).engine
        ?.awaitingReviewJobs,
    ).toBe(2);
  });
});
