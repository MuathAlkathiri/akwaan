import {
  latestOf,
  parseUserCursor,
  userCursor,
  matchIdle,
  nextBefore,
  purchaseState,
  type MatchRow,
} from './activity';

const NOW = new Date('2026-12-04T12:00:00Z');
const minutesAgo = (m: number) =>
  new Date(NOW.getTime() - m * 60_000).toISOString();

describe('admin activity rows', () => {
  const purchase = (createdAt: string, fulfilledAt: string | null) => ({
    providerPaymentId: 'p',
    provider: 'moyasar',
    accountId: 'a',
    packId: 'one',
    amountHalalas: 1200,
    listPriceHalalas: null,
    discountCode: null,
    createdAt,
    fulfilledAt,
  });

  it('calls a purchase paid, unfinished after 30 minutes, pending before', () => {
    expect(purchaseState(purchase(minutesAgo(90), minutesAgo(89)), NOW)).toBe(
      'paid',
    );
    expect(purchaseState(purchase(minutesAgo(31), null), NOW)).toBe(
      'unfinished',
    );
    expect(purchaseState(purchase(minutesAgo(5), null), NOW)).toBe('pending');
  });

  it('marks an active Match stuck after two idle hours, and only an active one', () => {
    const match = (status: string, stageEnteredAt: string | null) =>
      ({ status, stageEnteredAt }) as MatchRow;
    expect(matchIdle(match('active', minutesAgo(130)), NOW)).toEqual({
      stuck: true,
      idleMinutes: 130,
    });
    expect(matchIdle(match('active', minutesAgo(20)), NOW)).toEqual({
      stuck: false,
      idleMinutes: 20,
    });
    expect(matchIdle(match('completed', minutesAgo(500)), NOW)).toEqual({
      stuck: false,
      idleMinutes: null,
    });
  });

  it('offers a next page only when this one was full', () => {
    const rows = [{ createdAt: 'b' }, { createdAt: 'a' }];
    expect(nextBefore(rows, 2)).toBe('a');
    expect(nextBefore(rows, 3)).toBeNull();
  });
});

describe('the users list', () => {
  it('takes the latest instant and ignores the missing ones', () => {
    expect(
      latestOf(
        null,
        '2026-12-01T10:00:00.000Z',
        undefined,
        '2026-12-03T09:00:00.000Z',
      ),
    ).toBe('2026-12-03T09:00:00.000Z');
    expect(latestOf(null, undefined)).toBeNull();
  });

  it('pages by sign-up time and id, and refuses a cursor it did not write', () => {
    const at = new Date('2026-12-04T08:00:00.000Z');
    const id = '700000000000000000000003';
    expect(parseUserCursor(userCursor(at, id))).toEqual({ createdAt: at, id });
    expect(parseUserCursor('nonsense')).toBeNull();
    expect(parseUserCursor(`${at.toISOString()}_not-an-id`)).toBeNull();
    expect(parseUserCursor(`yesterday_${id}`)).toBeNull();
  });
});
