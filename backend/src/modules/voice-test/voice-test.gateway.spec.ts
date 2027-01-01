import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import type { AddressInfo } from 'net';
import { io, type Socket } from 'socket.io-client';
import { LightIoAdapter } from '../../common/websockets/light-io.adapter';
import { VoiceTestGateway } from './voice-test.gateway';
import {
  VOICE_TEST_MESSAGE_CHARS,
  VOICE_TEST_ROOMS,
  VoiceTestJoin,
  VoiceTestRooms,
} from './voice-test.rooms';

const phone = (name: string) => `phone-${name}-12345678`;
const opened = (joined: VoiceTestJoin) => {
  if (!joined.ok) throw new Error(joined.code);
  return joined;
};

describe('VoiceTestRooms', () => {
  it('seats four phones and turns the fifth away', () => {
    const rooms = new VoiceTestRooms();
    const { room } = opened(rooms.join('a', { phone: phone('a') }));
    for (const id of ['b', 'c', 'd']) {
      opened(rooms.join(id, { room, phone: phone(id) }));
    }
    expect(rooms.join('e', { room, phone: phone('e') })).toEqual({
      ok: false,
      code: 'FULL',
    });
    rooms.leave('b');
    expect(opened(rooms.join('e', { room, phone: phone('e') })).you).toEqual({
      id: 'e',
      number: 2,
    });
  });

  it('gives a phone that slept its own seat back', () => {
    const rooms = new VoiceTestRooms();
    const { room } = opened(rooms.join('a', { phone: phone('a') }));
    for (const id of ['b', 'c', 'd']) {
      opened(rooms.join(id, { room, phone: phone(id) }));
    }
    const back = opened(rooms.join('b2', { room, phone: phone('b') }));
    expect(back).toMatchObject({ you: { number: 2 }, replaced: 'b' });
    expect(back.others.map(({ id }) => id)).toEqual(['a', 'c', 'd']);
  });

  it('opens no more rooms than it may, and frees an empty one', () => {
    const rooms = new VoiceTestRooms();
    for (let n = 0; n < VOICE_TEST_ROOMS; n += 1) {
      opened(rooms.join(`s${n}`, { phone: phone(String(n)) }));
    }
    expect(rooms.join('more', { phone: phone('more') }).ok).toBe(false);
    rooms.leave('s0');
    expect(rooms.join('more', { phone: phone('more') }).ok).toBe(true);
  });

  it.each([
    [undefined],
    [{}],
    [{ phone: 'x' }],
    [{ phone: phone('a'), room: '../etc' }],
    [{ phone: phone('a'), room: 7 }],
  ])('refuses %j', (body) => {
    expect(new VoiceTestRooms().join('a', body)).toEqual({
      ok: false,
      code: 'BAD_REQUEST',
    });
  });

  it('passes a greeting inside the room only, in its known shape', () => {
    const rooms = new VoiceTestRooms();
    const { room } = opened(rooms.join('a', { phone: phone('a') }));
    opened(rooms.join('b', { room, phone: phone('b') }));
    opened(rooms.join('far', { phone: phone('far') }));
    const good = { to: 'b', kind: 'candidate', value: '{}' };
    expect(rooms.relay('a', { ...good, extra: 1 })).toEqual(good);
    for (const bad of [
      null,
      { ...good, to: 'far' },
      { ...good, to: 'a' },
      { ...good, to: 'nobody' },
      { ...good, kind: 'audio' },
      { ...good, value: {} },
      { ...good, value: 'x'.repeat(VOICE_TEST_MESSAGE_CHARS + 1) },
    ]) {
      expect(rooms.relay('a', bad)).toBeUndefined();
    }
    expect(rooms.relay('stranger', good)).toBeUndefined();
  });

  it('stops a flood, and lets the phone speak again later', () => {
    const rooms = new VoiceTestRooms();
    const { room } = opened(rooms.join('a', { phone: phone('a') }, 0));
    opened(rooms.join('b', { room, phone: phone('b') }, 0));
    const say = (now: number) =>
      rooms.relay('a', { to: 'b', kind: 'candidate', value: '' }, now);
    for (let n = 0; n < 120; n += 1) expect(say(0)).toBeDefined();
    expect(say(0)).toBeUndefined();
    expect(say(1_000)).toBeDefined();
  });
});

describe('VoiceTestGateway on the real adapter', () => {
  let app: INestApplication;
  let enabled: string | undefined;
  const sockets: Socket[] = [];
  const connect = () => {
    const { port } = app.getHttpServer().address() as AddressInfo;
    const socket = io(`http://127.0.0.1:${port}/voice-test`, {
      transports: ['websocket'],
      forceNew: true,
    });
    sockets.push(socket);
    return socket;
  };
  const next = <T>(socket: Socket, event: string) =>
    new Promise<T>((resolve) => socket.once(event, resolve));

  beforeAll(async () => {
    const built = await Test.createTestingModule({
      providers: [
        VoiceTestGateway,
        { provide: ConfigService, useValue: { get: () => enabled } },
      ],
    }).compile();
    app = built.createNestApplication();
    app.useWebSocketAdapter(new LightIoAdapter(app));
    await app.listen(0, '127.0.0.1');
  });
  afterEach(() => sockets.splice(0).forEach((socket) => socket.disconnect()));
  afterAll(() => app.close());

  it.each([[undefined], ['false'], ['1']])(
    'is closed when the switch is %s',
    async (value) => {
      enabled = value;
      const refused = await next<Error>(connect(), 'connect_error');
      expect(refused.message).toBe('VOICE_TEST_OFF');
    },
  );

  it('introduces two phones, passes a greeting and says who left', async () => {
    enabled = 'true';
    const [a, b] = [connect(), connect()];
    const first = opened(await a.emitWithAck('join', { phone: phone('a') }));
    const met = next(a, 'joined');
    const second = opened(
      await b.emitWithAck('join', { room: first.room, phone: phone('b') }),
    );
    expect(second.others).toEqual([first.you]);
    expect(await met).toEqual(second.you);
    const heard = next(a, 'signal');
    b.emit('signal', { to: first.you.id, kind: 'description', value: 'sdp' });
    expect(await heard).toEqual({
      from: second.you.id,
      kind: 'description',
      value: 'sdp',
    });
    const gone = next(a, 'left');
    b.disconnect();
    expect(await gone).toBe(second.you.id);
  });
});
