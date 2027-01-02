import { Logger } from '@nestjs/common';
import { SocketLiveSessionPublisher } from '../infrastructure/socket-live-session.publisher';
import { VIEWER_MESSAGES } from './live-game-sessions.gateway';
import { RoomVoiceGateway } from './room-voice.gateway';

function phone(subscribed: Record<string, string> = { s1: 'noura' }) {
  const gone: (() => void)[] = [];
  return {
    id: 'socket-1',
    connected: true,
    data: {
      subscribedParticipants: new Map(Object.entries(subscribed)),
    } as Record<string, unknown>,
    emit: jest.fn(),
    once: jest.fn((_: string, then: () => void) => gone.push(then)),
    drop: () => gone.forEach((then) => then()),
  };
}

describe('RoomVoiceGateway', () => {
  const service = {
    enabled: true,
    farEnabled: false,
    onFarCall: jest.fn(),
    farCall: jest.fn(async () => ({ ok: true, open: true, far: true })),
    join: jest.fn(async () => ({ ok: true })),
    publish: jest.fn(async () => ({ ok: true, sdp: 'v=0' })),
    hear: jest.fn(async () => ({ ok: true, voices: [], more: false })),
    answer: jest.fn(async () => ({ ok: true })),
    leave: jest.fn(),
    reseat: jest.fn(async () => undefined),
  };
  const publisher = new SocketLiveSessionPublisher();
  const gateway = new RoomVoiceGateway(service as never, publisher);
  beforeEach(() => {
    jest.clearAllMocks();
    service.enabled = true;
    service.farEnabled = false;
  });
  afterEach(() => jest.restoreAllMocks());

  it('joins as the player this socket is, and leaves with it', async () => {
    const client = phone();
    await gateway.join(client as never, {
      sessionId: 's1',
      participantId: 'fahd',
    });
    await gateway.join(client as never, { sessionId: 's1' });
    expect(service.join).toHaveBeenCalledWith(
      's1',
      expect.objectContaining({
        participantId: 'noura',
        connectionId: 'socket-1',
      }),
      expect.any(Function),
      false,
    );
    client.drop();
    expect(service.leave.mock.calls).toEqual([['s1', 'socket-1']]);
  });

  it.each([
    ['a room it is not in', { sessionId: 's2' }, { s1: 'noura' }],
    ['a copy of the TV', { sessionId: 's1' }, { s1: '' }],
    ['no room at all', null, { s1: 'noura' }],
  ])('turns away %s', async (_, body, subscribed) => {
    const client = phone(subscribed);
    expect(await gateway.join(client as never, body)).toEqual({
      ok: false,
      code: 'VOICE_NOT_SEATED',
    });
    expect(service.join).not.toHaveBeenCalled();
  });

  it('is off without asking anything', async () => {
    service.enabled = false;
    expect(await gateway.join(phone() as never, { sessionId: 's1' })).toEqual({
      ok: false,
      code: 'VOICE_OFF',
    });
    expect(service.join).not.toHaveBeenCalled();
  });

  it('says whether a match with a TV has a far friend, to its players', async () => {
    const ask = (client = phone()) =>
      gateway.room(client as never, {
        sessionId: 's1',
        participantId: 'fahd',
        token: 'view_x',
      });
    expect(await ask()).toEqual({ ok: false, code: 'VOICE_OFF' });
    service.farEnabled = true;
    expect(await ask()).toMatchObject({ ok: true, open: true });
    expect(service.farCall.mock.calls).toEqual([['s1', 'noura', 'view_x']]);
    expect(await ask(phone({ s1: '' }))).toEqual({
      ok: false,
      code: 'VOICE_NOT_SEATED',
    });
  });

  it('takes the room’s place only for a phone that asked to', async () => {
    service.enabled = false;
    service.farEnabled = true;
    await gateway.join(phone() as never, { sessionId: 's1', take: 'yes' });
    await gateway.join(phone() as never, { sessionId: 's1', take: true });
    expect(
      (service.join.mock.calls as unknown[][]).map((call) => call[3]),
    ).toEqual([false, true]);
  });

  it('opens one line at a time for one socket', async () => {
    const client = phone();
    const answers = await Promise.all([
      gateway.join(client as never, { sessionId: 's1' }),
      gateway.join(client as never, { sessionId: 's1' }),
    ]);
    expect(answers).toEqual([
      { ok: true },
      { ok: false, code: 'VOICE_TOO_MANY' },
    ]);
  });

  it('is never opened by a copy of the TV', () => {
    expect(
      [...VIEWER_MESSAGES].filter((name) => name.startsWith('voice')),
    ).toEqual([]);
  });

  it('reads the seats again when the room changed, and only then', () => {
    const change = (event: string) =>
      publisher.publish(event, { sessionId: 's1', revision: 1 } as never);
    change('live-session:participant-team-changed');
    change('live-session:participant-removed');
    change('live-session:state-changed');
    change('live-session:participant-presence-changed');
    expect(service.reseat.mock.calls).toEqual([['s1'], ['s1'], ['s1']]);
  });

  it('logs that it failed, and nothing of what was sent', async () => {
    const warn = jest.spyOn(Logger.prototype, 'warn').mockImplementation();
    const client = phone();
    for (const error of [
      new Error('VOICE_CARRIER_503'),
      new Error('fetch https://secret.example/abc failed'),
    ]) {
      service.publish.mockRejectedValueOnce(error);
      expect(
        await gateway.publish(client as never, { sdp: 'v=0 192.168.1.7' }),
      ).toEqual({ ok: false, code: 'VOICE_FAILED' });
    }
    expect(warn.mock.calls).toEqual([
      [{ event: 'room_voice_failed', error: 'VOICE_CARRIER_503' }],
      [{ event: 'room_voice_failed', error: 'Error' }],
    ]);
  });
});
