import { Logger } from '@nestjs/common';
import { LiveSessionJoinAccess } from '../domain/live-session-join-access';
import { ResolveJoinCode } from './live-session-join-access.use-cases';

const now = new Date('2027-01-01T12:00:00.000Z');
const CODE = 'YQ6WBTN';

function access() {
  return LiveSessionJoinAccess.create({
    sessionId: 'session-1',
    publicCode: CODE,
    assignmentPolicy: 'explicit',
    createdByActorId: 'host',
    now,
    expiresAt: new Date(now.getTime() + 60_000),
  });
}

function resolver(
  found: LiveSessionJoinAccess | null,
  options: { at?: Date; session?: unknown } = {},
) {
  return new ResolveJoinCode(
    { findByCode: jest.fn(async () => found) } as never,
    { findById: jest.fn(async () => options.session ?? null) } as never,
    { now: () => options.at ?? now } as never,
  );
}

describe('a refused code read', () => {
  let warn: jest.SpyInstance;
  beforeEach(() => {
    warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });
  afterEach(() => jest.restoreAllMocks());

  const revoked = access();
  revoked.revoke('host', now);

  it.each([
    ['JOIN_ACCESS_UNAVAILABLE', resolver(null), undefined],
    ['JOIN_ACCESS_REVOKED', resolver(revoked), 'session-1'],
    [
      'JOIN_ACCESS_EXPIRED',
      resolver(access(), { at: new Date(now.getTime() + 60_000) }),
      'session-1',
    ],
    ['SESSION_NOT_FOUND', resolver(access()), 'session-1'],
    [
      'SESSION_NOT_JOINABLE',
      resolver(access(), {
        session: { serialize: () => ({}), acceptsNewParticipants: () => false },
      }),
      'session-1',
    ],
  ])('leaves one line for %s, without the code', async (code, use, session) => {
    await expect(use.execute(CODE)).rejects.toMatchObject({ code });
    expect(warn.mock.calls).toEqual([
      [
        {
          event: 'join_code_refused',
          reason: code,
          ...(session ? { sessionId: session } : {}),
        },
      ],
    ]);
    expect(JSON.stringify(warn.mock.calls)).not.toContain(CODE);
  });

  it('is not what a broken database is called', async () => {
    const use = new ResolveJoinCode(
      {
        findByCode: jest.fn(async () => Promise.reject(new Error('down'))),
      } as never,
      {} as never,
      { now: () => now } as never,
    );
    await expect(use.execute(CODE)).rejects.toThrow('down');
    expect(warn).not.toHaveBeenCalled();
  });
});
