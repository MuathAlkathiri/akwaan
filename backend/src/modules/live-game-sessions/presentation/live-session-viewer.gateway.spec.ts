import { LiveSessionDomainError } from '../domain/live-session.errors';
import { ViewerConnectionRegistry } from '../application/viewer-connection.registry';
import { EraserDrawingGateway } from './eraser-drawing.gateway';
import {
  LiveGameSessionsGateway,
  VIEWER_MESSAGES,
} from './live-game-sessions.gateway';

const SESSION = '00000000-0000-4000-8000-000000000001';
const TOKEN = `view_${'a'.repeat(32)}`;
type Middleware = (packet: unknown[], next: (error?: Error) => void) => void;

/** Every message the live socket answers, read from the gateways themselves. */
function everyMessage(): string[] {
  return [
    LiveGameSessionsGateway.prototype,
    EraserDrawingGateway.prototype,
  ].flatMap((prototype) =>
    Object.getOwnPropertyNames(prototype).flatMap((name) => {
      const handler = Object.getOwnPropertyDescriptor(prototype, name)
        ?.value as object | undefined;
      const message: unknown =
        typeof handler === 'function'
          ? Reflect.getMetadata('message', handler)
          : undefined;
      return typeof message === 'string' ? [message] : [];
    }),
  );
}

function setup() {
  const watch = jest.fn().mockResolvedValue({ sessionId: SESSION });
  const getSession = { execute: jest.fn() };
  const presence = {
    connected: jest.fn(),
    disconnected: jest.fn(),
    heartbeat: jest.fn(),
  };
  const observers = { notifyCommandRefused: jest.fn() };
  const jwt = { verifyAsync: jest.fn() };
  const registry = new ViewerConnectionRegistry();
  const untouched = {} as never;
  const gateway = new LiveGameSessionsGateway(
    jwt as never,
    untouched,
    { attach: jest.fn(), publishEvent: jest.fn() } as never,
    getSession as never,
    ...(Array.from({ length: 12 }, () => untouched) as [
      never,
      never,
      never,
      never,
      never,
      never,
      never,
      never,
      never,
      never,
      never,
      never,
    ]),
    presence as never,
    untouched,
    untouched,
    untouched,
    untouched,
    { register: jest.fn(), unregisterSocket: jest.fn() } as never,
    observers as never,
    {
      authenticate: jest.fn().mockResolvedValue({
        kind: 'viewer',
        actorId: 'viewer:link-1',
        linkId: 'link-1',
        sessionId: SESSION,
      }),
      watch,
    } as never,
    registry,
  );

  const connect = async (copyId: unknown, socketId = String(copyId)) => {
    const middlewares: Middleware[] = [];
    const client = {
      id: socketId,
      handshake: { auth: { token: TOKEN, copyId } },
      data: {} as Record<string, unknown>,
      use: (middleware: Middleware) => middlewares.push(middleware),
      emit: jest.fn(),
      join: jest.fn(),
      leave: jest.fn(),
      disconnect: jest.fn(),
    };
    let admit!: (socket: unknown, next: (error?: Error) => void) => void;
    gateway.afterInit({
      use: (handler: typeof admit) => (admit = handler),
    } as never);
    const refused = await new Promise<Error | undefined>((resolve) =>
      admit(client, resolve),
    );
    return { client, middlewares, refused };
  };
  return { gateway, connect, watch, presence, observers, jwt, registry };
}

describe('a copy of the TV on the live socket', () => {
  it('is refused every message that is not watching', async () => {
    const { connect, observers } = setup();
    const { client, middlewares } = await connect('tab-one1');
    const messages = everyMessage();
    expect(messages).toContain('live-session:gameplay-command');
    expect(messages).toContain('live-session:begin');
    expect(messages).toContain('draw:op');

    for (const message of messages) {
      const next = jest.fn();
      const acknowledge = jest.fn();
      middlewares[0]([message, { sessionId: SESSION }, acknowledge], next);
      if (VIEWER_MESSAGES.has(message)) {
        expect(next).toHaveBeenCalledWith();
      } else {
        expect(next).not.toHaveBeenCalled();
        expect(acknowledge).toHaveBeenCalledWith(
          expect.objectContaining({ code: 'VIEWER_READ_ONLY' }),
        );
      }
    }
    expect(client.emit).toHaveBeenCalledWith(
      'live-session:error',
      expect.objectContaining({ code: 'VIEWER_READ_ONLY' }),
    );
    expect(observers.notifyCommandRefused).not.toHaveBeenCalled();
  });

  it('never tries the link as a host sign-in, and needs a tab of its own', async () => {
    const { connect, jwt } = setup();
    expect((await connect('tab-one1')).refused).toBeUndefined();
    expect((await connect(undefined)).refused).toBeInstanceOf(Error);
    expect(jwt.verifyAsync).not.toHaveBeenCalled();
  });

  it('watches without being counted as a screen or a phone', async () => {
    const { gateway, connect, presence } = setup();
    const { client } = await connect('tab-one1');
    await expect(
      gateway.view(client as never, { sessionId: SESSION }),
    ).resolves.toEqual({ ok: true });
    await gateway.participantHeartbeat(client as never, { sessionId: SESSION });
    gateway.handleDisconnect(client as never);
    expect(client.emit).toHaveBeenCalledWith('live-session:snapshot', {
      sessionId: SESSION,
    });
    expect(presence.connected).not.toHaveBeenCalled();
    expect(presence.heartbeat).not.toHaveBeenCalled();
    expect(presence.disconnected).not.toHaveBeenCalled();
  });

  it('watches its own room only', async () => {
    const { gateway, connect } = setup();
    const { client } = await connect('tab-one1');
    await expect(
      gateway.view(client as never, {
        sessionId: '00000000-0000-4000-8000-000000000002',
      }),
    ).resolves.toMatchObject({ code: 'SESSION_FORBIDDEN' });
    expect(client.join).not.toHaveBeenCalled();
  });

  it('is refused as the fourth copy, until one leaves', async () => {
    const { gateway, connect } = setup();
    const view = async (tab: string) => {
      const { client } = await connect(tab);
      return {
        client,
        answer: await gateway.view(client as never, { sessionId: SESSION }),
      };
    };
    const first = await view('tab-one1');
    await view('tab-two2');
    await view('tab-three');
    expect((await view('tab-four')).answer).toMatchObject({
      code: 'VIEWER_LIMIT',
    });
    gateway.handleDisconnect(first.client as never);
    expect((await view('tab-four')).answer).toEqual({ ok: true });
  });

  it('gives its place back when there is nothing left to watch', async () => {
    const { gateway, connect, watch } = setup();
    watch.mockRejectedValue(
      new LiveSessionDomainError('VIEWER_MATCH_OVER', 'over'),
    );
    for (const tab of ['tab-one1', 'tab-two2', 'tab-three', 'tab-four']) {
      const { client } = await connect(tab);
      await expect(
        gateway.view(client as never, { sessionId: SESSION }),
      ).resolves.toMatchObject({ code: 'VIEWER_MATCH_OVER' });
      expect(client.leave).toHaveBeenCalled();
    }
  });

  it('is told why, then closed, when the host turns the link off', async () => {
    const { gateway, connect, registry } = setup();
    const { client } = await connect('tab-one1');
    await gateway.view(client as never, { sessionId: SESSION });
    registry.closeAll(SESSION);
    expect(client.emit).toHaveBeenLastCalledWith('live-session:viewer-closed', {
      reason: 'off',
    });
    expect(client.disconnect).toHaveBeenCalled();
  });
});
