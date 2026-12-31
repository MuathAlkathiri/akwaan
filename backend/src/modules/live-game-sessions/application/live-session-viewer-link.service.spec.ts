import { LiveSessionViewerLink } from '../domain/live-session-viewer-link';
import { LiveSessionViewerLinks } from './live-session-viewer-link.service';
import { ViewerConnectionRegistry } from './viewer-connection.registry';

const NOW = new Date('2026-12-30T12:00:00.000Z');

function setup(options: { phonesOnly?: boolean } = {}) {
  const stored: LiveSessionViewerLink[] = [];
  const enabled = (sessionId: string) =>
    stored.find((link) => link.enabled && link.sessionId === sessionId) ?? null;
  const links = {
    findEnabled: (sessionId: string) => Promise.resolve(enabled(sessionId)),
    findEnabledByToken: (token: string) =>
      Promise.resolve(
        stored.find((link) => link.enabled && link.token === token) ?? null,
      ),
    isEnabled: (id: string) =>
      Promise.resolve(stored.some((link) => link.enabled && link.id === id)),
    createOrFind: (link: LiveSessionViewerLink) => {
      stored.push(link);
      return Promise.resolve(link);
    },
    disable: (sessionId: string) => {
      const link = enabled(sessionId);
      if (link) link.enabled = false;
      return Promise.resolve();
    },
  };
  const snapshot = {
    status: 'active',
    match: { stage: { key: 'board' } },
  };
  const connections = new ViewerConnectionRegistry();
  const service = new LiveSessionViewerLinks(
    links,
    {
      findById: jest.fn().mockResolvedValue({
        controllerActorId: 'host',
        onPhonesOnly: options.phonesOnly ?? false,
      }),
    } as never,
    { findCurrentBySessionId: jest.fn().mockResolvedValue(null) } as never,
    { now: () => NOW },
    { execute: jest.fn(() => Promise.resolve(snapshot)) } as never,
    connections,
  );
  return { service, snapshot, connections };
}

describe('the link for a friend who is far away', () => {
  it('is one link, however often the host asks', async () => {
    const { service } = setup();
    expect(await service.current('s1', 'host')).toBeNull();
    const first = await service.open('s1', 'host');
    expect(await service.open('s1', 'host')).toEqual(first);
    expect(await service.current('s1', 'host')).toEqual(first);
  });

  it('is the host’s alone to make, read and turn off', async () => {
    const { service } = setup();
    await expect(service.open('s1', 'player')).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
    });
    await expect(service.current('s1', 'player')).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
    });
    await expect(service.turnOff('s1', 'player')).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
    });
  });

  it('is not made for a game with no TV', async () => {
    const { service } = setup({ phonesOnly: true });
    await expect(service.open('s1', 'host')).rejects.toMatchObject({
      code: 'SESSION_FORBIDDEN',
    });
  });

  it('gives an actor that watches its own session and is no user', async () => {
    const { service } = setup();
    const { token } = await service.open('s1', 'host');
    expect(await service.authenticate(token)).toMatchObject({
      kind: 'viewer',
      sessionId: 's1',
    });
    for (const wrong of ['', 'view_', 'eyJhbGciOi.J9.x', `${token}x`]) {
      await expect(service.authenticate(wrong)).rejects.toMatchObject({
        code: 'VIEWER_LINK_UNAVAILABLE',
      });
    }
  });

  it('dies when the host turns it off, with every copy open on it', async () => {
    const { service, connections } = setup();
    const { token } = await service.open('s1', 'host');
    const actor = await service.authenticate(token);
    const close = jest.fn();
    connections.claim('s1', 'tab-one1', { socketId: 'a', close });

    await service.turnOff('s1', 'host');

    expect(close).toHaveBeenCalledWith('off');
    await expect(service.resolve(token)).rejects.toMatchObject({
      code: 'VIEWER_LINK_UNAVAILABLE',
    });
    await expect(service.watch(actor)).rejects.toMatchObject({
      code: 'VIEWER_LINK_UNAVAILABLE',
    });
    // The next link is a new one.
    expect((await service.open('s1', 'host')).token).not.toBe(token);
  });

  it.each([
    ['the end screen', { match: { stage: { key: 'match_complete' } } }],
    ['a cancelled session', { status: 'cancelled' }],
    ['an expired session', { status: 'expired' }],
  ])('opens nothing at %s', async (_name, change) => {
    const { service, snapshot } = setup();
    const { token } = await service.open('s1', 'host');
    Object.assign(snapshot, change);
    await expect(service.resolve(token)).rejects.toMatchObject({
      code: 'VIEWER_MATCH_OVER',
    });
    await expect(service.open('s1', 'host')).rejects.toMatchObject({
      code: 'VIEWER_MATCH_OVER',
    });
  });
});

describe('the copies a room may have open', () => {
  const connection = (socketId: string) => ({ socketId, close: jest.fn() });

  it('is three, and a closed one leaves its place', () => {
    const registry = new ViewerConnectionRegistry();
    for (const tab of ['one', 'two', 'three']) {
      expect(registry.claim('s1', tab, connection(tab))).toBe(true);
    }
    expect(registry.claim('s1', 'four', connection('four'))).toBe(false);
    expect(registry.claim('s2', 'four', connection('four'))).toBe(true);
    registry.release('s1', 'two', 'two');
    expect(registry.claim('s1', 'four', connection('four'))).toBe(true);
  });

  it('gives a reloaded tab its own place back', () => {
    const registry = new ViewerConnectionRegistry();
    const before = connection('before');
    registry.claim('s1', 'one', before);
    expect(registry.claim('s1', 'one', connection('after'))).toBe(true);
    expect(before.close).toHaveBeenCalledWith('replaced');
    // The old connection's own goodbye must not take the new one's place.
    registry.release('s1', 'one', 'before');
    registry.claim('s1', 'two', connection('two'));
    registry.claim('s1', 'three', connection('three'));
    expect(registry.claim('s1', 'four', connection('four'))).toBe(false);
  });
});
