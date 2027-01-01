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
  options: { at?: Date; session?: unknown; voice?: boolean } = {},
) {
  return new ResolveJoinCode(
    { findByCode: jest.fn(async () => found) } as never,
    { findById: jest.fn(async () => options.session ?? null) } as never,
    { now: () => options.at ?? now } as never,
    { enabled: options.voice ?? false } as never,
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
      { enabled: false } as never,
    );
    await expect(use.execute(CODE)).rejects.toThrow('down');
    expect(warn).not.toHaveBeenCalled();
  });
});

describe('who a code read names', () => {
  const session = (onPhonesOnly: boolean) => ({
    onPhonesOnly,
    acceptsNewParticipants: () => true,
    activeTeamPlayers: () => [{}, {}],
    teamIndexOf: (id: string) => ['t1', 't2'].indexOf(id),
    serialize: () => ({
      id: 'session-1',
      status: 'lobby',
      teams: [
        { id: 't1', name: 'الأزرق', active: true },
        { id: 't2', name: 'الوردي', active: true },
      ],
      participants: [
        {
          id: 'p1',
          role: 'team-player',
          teamId: 't1',
          displayName: 'نورة',
        },
      ],
    }),
  });

  it('is nobody in a room with a TV, and each team in a room of phones', async () => {
    const tv = await resolver(access(), { session: session(false) }).execute(
      CODE,
    );
    expect(JSON.stringify(tv)).not.toContain('نورة');
    const phones = await resolver(access(), { session: session(true) }).execute(
      CODE,
    );
    expect(JSON.stringify(phones)).toContain('"playerNames":["نورة"]');
  });

  it('says there is a call only in a room of phones, while it is on', async () => {
    const reads = async (phones: boolean, voice: boolean) =>
      JSON.stringify(
        await resolver(access(), { session: session(phones), voice }).execute(
          CODE,
        ),
      ).includes('"voice":true');
    expect(await reads(true, true)).toBe(true);
    expect(await reads(true, false)).toBe(false);
    expect(await reads(false, true)).toBe(false);
  });
});
