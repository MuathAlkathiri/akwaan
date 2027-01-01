import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  INestApplication,
  UseFilters,
  UseGuards,
  UsePipes,
  ValidationPipe,
} from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Test } from '@nestjs/testing';
import {
  ConnectedSocket,
  MessageBody,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  WsException,
} from '@nestjs/websockets';
import { IsString } from 'class-validator';
import { EventEmitter, once } from 'events';
import type { AddressInfo } from 'net';
import { concat, from, Observable, of, throwError } from 'rxjs';
import type { Namespace, Socket } from 'socket.io';
import { io, type Socket as ClientSocket } from 'socket.io-client';
import { LightIoAdapter } from './light-io.adapter';

const NAMESPACE = { namespace: '/room' };
/** What the server saw, in order. */
let seen: unknown[] = [];
/** Lets a handler that waits go on. */
let release: () => void = () => undefined;
/** Told when a waiting handler has begun. */
const progress = new EventEmitter();

class NameDto {
  @IsString()
  name!: string;
}

class Refused extends Error {}

@Catch(Refused)
class RefusedFilter implements ExceptionFilter {
  catch(_error: Refused, host: ArgumentsHost): void {
    const ws = host.switchToWs();
    ws.getClient<Socket>().emit('refused', ws.getData());
  }
}

@WebSocketGateway(NAMESPACE)
class FirstGateway implements OnGatewayDisconnect {
  @WebSocketServer()
  room!: Namespace;

  handleDisconnect(): void {
    seen.push('handleDisconnect');
    progress.emit('gone');
  }

  @SubscribeMessage('value')
  value(_client: Socket, body: unknown) {
    return { got: body };
  }

  @SubscribeMessage('raw')
  raw(_client: Socket, body: unknown) {
    return body;
  }

  @SubscribeMessage('nothing')
  nothing(_client: Socket, body: unknown): null | undefined {
    seen.push('nothing');
    return body === null ? null : undefined;
  }

  @SubscribeMessage('event')
  event() {
    return { event: 'answer', data: { number: 7 } };
  }

  @SubscribeMessage('promise')
  async promise(@MessageBody() body: number) {
    await new Promise((resolve) => setTimeout(resolve, 5));
    return body * 2;
  }

  @SubscribeMessage('stream')
  stream() {
    return from([1, 2, 3].map((data) => ({ event: 'part', data })));
  }

  @SubscribeMessage('promised-stream')
  promisedStream() {
    return Promise.resolve(of({ event: 'part', data: 'late' }));
  }

  @SubscribeMessage('guarded')
  @UseGuards({ canActivate: () => false })
  guarded() {
    seen.push('guarded');
  }

  @SubscribeMessage('piped')
  @UsePipes(
    new ValidationPipe({
      whitelist: true,
      transform: true,
      exceptionFactory: () => new WsException('BAD_BODY'),
    }),
  )
  piped(@ConnectedSocket() client: Socket, @MessageBody() body: NameDto) {
    return {
      dto: body instanceof NameDto,
      body,
      client: typeof client.id === 'string',
    };
  }

  @SubscribeMessage('filtered')
  @UseFilters(new RefusedFilter())
  filtered() {
    throw new Refused();
  }

  @SubscribeMessage('throws')
  throws() {
    throw new Error('secret detail');
  }

  @SubscribeMessage('rejects')
  rejects() {
    return Promise.reject(new WsException('NO'));
  }

  @SubscribeMessage('broken-stream')
  brokenStream() {
    return concat(
      of({ event: 'part', data: 1 }),
      throwError(() => new WsException('BROKE')),
    );
  }

  @SubscribeMessage('both')
  both(_client: Socket, body: unknown) {
    seen.push(['first', body]);
  }

  @SubscribeMessage('slow-or-fast')
  async slowOrFast(_client: Socket, body: string) {
    if (body === 'slow') {
      await new Promise<void>((resolve) => {
        release = resolve;
      });
    } else release();
    return body;
  }

  @SubscribeMessage('waits')
  async waits() {
    const waiting = new Promise<void>((resolve) => {
      release = resolve;
    });
    progress.emit('begun');
    await waiting;
    seen.push('waited');
    return { event: 'answer', data: 'too late' };
  }

  @SubscribeMessage('endless')
  endless() {
    return new Observable(() => {
      progress.emit('begun');
      return () => seen.push('stream closed');
    });
  }
}

@WebSocketGateway(NAMESPACE)
class SecondGateway {
  @SubscribeMessage('both')
  both(_client: Socket, body: unknown) {
    seen.push(['second', body]);
    return 'second';
  }
}

// Nest's own adapter runs the same tests: it is what «the same behaviour» means.
describe.each([
  ["Nest's IoAdapter", IoAdapter],
  ['LightIoAdapter', LightIoAdapter],
])('%s', (_name, Adapter) => {
  let app: INestApplication;
  let client: ClientSocket;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      providers: [FirstGateway, SecondGateway],
    }).compile();
    app = module.createNestApplication({ logger: false });
    app.useWebSocketAdapter(new Adapter(app));
    await app.listen(0, '127.0.0.1');
  });

  afterAll(() => app.close());

  beforeEach(async () => {
    seen = [];
    const server = app.getHttpServer() as { address(): AddressInfo };
    client = io(`http://127.0.0.1:${server.address().port}/room`, {
      transports: ['websocket'],
      forceNew: true,
      reconnection: false,
    });
    await once(client as unknown as EventEmitter, 'connect');
  });

  afterEach(async () => {
    if (!client.connected) return;
    const gone = once(progress, 'gone');
    client.disconnect();
    await gone;
  });

  const ask = (...message: [string, ...unknown[]]): Promise<unknown> =>
    client.timeout(1_000).emitWithAck(...message);
  /** What the client is sent under a name, up to the answer to a last message. */
  const collect = async (name: string, send: () => void) => {
    const parts: unknown[] = [];
    client.on(name, (part) => parts.push(part));
    send();
    await ask('promise', 1);
    return parts;
  };
  const next = async (name: string, send: () => void) => {
    const answer = once(client as unknown as EventEmitter, name);
    send();
    return ((await answer) as unknown[])[0];
  };

  it('acknowledges with what the handler returns', async () => {
    await expect(ask('value', { a: 1 })).resolves.toEqual({ got: { a: 1 } });
  });

  it.each([0, false, ''])('acknowledges with %p', async (value) => {
    await expect(ask('raw', value)).resolves.toBe(value);
  });

  it.each([null, 'other'])('stays silent on nothing (%p)', async (body) => {
    const acknowledged = jest.fn();
    client.emit('nothing', body, acknowledged);
    await ask('promise', 1);
    expect(seen).toEqual(['nothing']);
    expect(acknowledged).not.toHaveBeenCalled();
  });

  it('sends {event, data} as an event and not as an acknowledgement', async () => {
    const acknowledged = jest.fn();
    await expect(
      collect('answer', () => client.emit('event', {}, acknowledged)),
    ).resolves.toEqual([{ number: 7 }]);
    expect(acknowledged).not.toHaveBeenCalled();
  });

  it('waits for a promise', async () => {
    await expect(ask('promise', 21)).resolves.toBe(42);
  });

  it('sends every value of an observable, in order', async () => {
    await expect(collect('part', () => client.emit('stream'))).resolves.toEqual(
      [1, 2, 3],
    );
  });

  it('opens an observable inside a promise', async () => {
    await expect(
      next('part', () => client.emit('promised-stream')),
    ).resolves.toBe('late');
  });

  it.each([
    ['nothing at all', [], {}],
    ['a list', [['e', 1]], { got: ['e', 1] }],
    ['an empty list', [[]], { got: [] }],
    ['two values', ['a', 'b'], { got: ['a', 'b'] }],
  ])('reads %s as the body', async (_what, sent, answer) => {
    await expect(ask('value', ...sent)).resolves.toEqual(answer);
  });

  it.each([
    ['nothing at all', [], undefined],
    ['a list', [['e', 1]], ['e', 1]],
    ['two values', ['a', 'b'], ['a', 'b']],
  ])(
    'reads %s as the body without an acknowledgement',
    async (_what, sent, body) => {
      client.emit('both', ...sent);
      await ask('promise', 1);
      expect(seen).toEqual([
        ['first', body],
        ['second', body],
      ]);
    },
  );

  it('keeps a refused message from the handler', async () => {
    await expect(
      next('exception', () => client.emit('guarded', {})),
    ).resolves.toMatchObject({
      status: 'error',
      message: 'Forbidden resource',
    });
    expect(seen).toEqual([]);
  });

  it('runs the pipes, with the client in its place', async () => {
    await expect(ask('piped', { name: 'x', extra: 1 })).resolves.toEqual({
      dto: true,
      body: { name: 'x' },
      client: true,
    });
    await expect(
      next('exception', () => client.emit('piped', { name: 1 })),
    ).resolves.toMatchObject({ message: 'BAD_BODY' });
  });

  it('runs a filter with the client and the body', async () => {
    await expect(
      next('refused', () => client.emit('filtered', { a: 1 })),
    ).resolves.toEqual({ a: 1 });
  });

  it.each([
    ['throws', 'Internal server error'],
    ['rejects', 'NO'],
    ['broken-stream', 'BROKE'],
  ])('reports what %s, every time', async (message, said) => {
    for (let time = 0; time < 2; time += 1) {
      await expect(
        next('exception', () => client.emit(message, {})),
      ).resolves.toMatchObject({ status: 'error', message: said });
    }
  });

  it('gives a message to every gateway, in their order', async () => {
    client.emit('both', 1);
    await expect(ask('both', 2)).resolves.toBe('second');
    expect(seen).toEqual([
      ['first', 1],
      ['second', 1],
      ['first', 2],
      ['second', 2],
    ]);
  });

  it('does not hold a message back for a slower one before it', async () => {
    const answers: unknown[] = [];
    await Promise.all(
      ['slow', 'fast'].map(async (speed) =>
        answers.push(await ask('slow-or-fast', speed)),
      ),
    );
    expect(answers.sort()).toEqual(['fast', 'slow']);
  });

  it('closes a running observable when the client goes, before handleDisconnect', async () => {
    const begun = once(progress, 'begun');
    client.emit('endless');
    await begun;
    const gone = once(progress, 'gone');
    client.disconnect();
    await gone;
    expect(seen).toEqual(['stream closed', 'handleDisconnect']);
  });

  it('drops an answer that comes after the client went', async () => {
    const namespace = app.get(FirstGateway).room;
    const socket = namespace.sockets.values().next().value as Socket;
    const emit = jest.spyOn(socket, 'emit');
    const begun = once(progress, 'begun');
    client.emit('waits');
    await begun;
    const gone = once(progress, 'gone');
    client.disconnect();
    await gone;
    release();
    await new Promise((resolve) => setTimeout(resolve, 20));
    expect(seen).toEqual(['handleDisconnect', 'waited']);
    expect(emit).not.toHaveBeenCalledWith('answer', expect.anything());
  });

  describe('bound to a bare emitter', () => {
    const bind = (
      callbacks: Array<(data: unknown, ack?: () => void) => unknown>,
    ) => {
      const socket = new EventEmitter();
      new Adapter().bindMessageHandlers(
        socket as unknown as Socket,
        callbacks.map((callback) => ({
          message: 'value',
          methodName: 'value',
          callback: callback as () => Promise<unknown>,
        })),
        (answer) => of(answer),
      );
      return socket;
    };

    it('hands the body and the acknowledgement to the callback', () => {
      const callback = jest.fn();
      const acknowledge = jest.fn();
      const socket = bind([callback]);
      socket.emit('value', { a: 1 }, acknowledge);
      socket.emit('value', acknowledge);
      socket.emit('value', 'a', 'b', acknowledge);
      socket.emit('value', 'a');
      expect(callback.mock.calls).toEqual([
        [{ a: 1 }, acknowledge],
        [undefined, acknowledge],
        [['a', 'b'], acknowledge],
        ['a', undefined],
      ]);
      expect(acknowledge).not.toHaveBeenCalled();
    });

    it('gives nothing more to a client once it is gone', () => {
      const second = jest.fn();
      const socket = bind([() => void socket.emit('disconnect'), second]);
      socket.emit('value', 1);
      socket.emit('value', 2);
      expect(second).not.toHaveBeenCalled();
    });
  });
});

// The reason this adapter exists: Nest's builds a chain of observables for every
// message of every client, and keeps it for as long as the client stays.
it('LightIoAdapter builds nothing for a message until it arrives', () => {
  const socket = new EventEmitter();
  const subscribed = jest.spyOn(Observable.prototype, 'subscribe');
  try {
    new LightIoAdapter().bindMessageHandlers(
      socket as unknown as Socket,
      [
        {
          message: 'value',
          methodName: 'value',
          callback: () => Promise.resolve(1),
        },
      ],
      (answer) => from(answer as Promise<unknown>),
    );
    expect(socket.listenerCount('value')).toBe(1);
    expect(subscribed).not.toHaveBeenCalled();
  } finally {
    subscribed.mockRestore();
  }
});
