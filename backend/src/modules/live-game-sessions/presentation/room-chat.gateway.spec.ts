import { Logger } from '@nestjs/common';
import { RoomChatGateway } from './room-chat.gateway';
import { VIEWER_MESSAGES } from './live-game-sessions.gateway';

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

describe('RoomChatGateway', () => {
  const service = {
    enabled: true,
    join: jest.fn(async () => true),
    say: jest.fn(async () => 'sent'),
    leave: jest.fn(),
  };
  const gateway = new RoomChatGateway(service as never);
  beforeEach(() => {
    jest.clearAllMocks();
    service.enabled = true;
  });
  afterEach(() => jest.restoreAllMocks());

  it('joins as the player this socket is, whoever it says it is', async () => {
    const client = phone();
    await gateway.join(client as never, {
      sessionId: 's1',
      participantId: 'fahd',
    });
    expect(service.join).toHaveBeenCalledWith(
      's1',
      'socket-1',
      expect.objectContaining({ participantId: 'noura' }),
      expect.any(Function),
    );
    client.drop();
    expect(service.leave).toHaveBeenCalledWith('s1', 'socket-1');
  });

  it.each([
    ['a room it is not in', { sessionId: 's2' }, { s1: 'noura' }],
    ['a copy of the TV', { sessionId: 's1' }, { s1: '' }],
    ['no room at all', null, { s1: 'noura' }],
  ])('turns away %s', async (_, body, subscribed) => {
    const client = phone(subscribed);
    await gateway.join(client as never, body);
    expect(client.emit).toHaveBeenCalledWith('chat:refused');
    expect(service.join).not.toHaveBeenCalled();
    expect(
      await gateway.send(client as never, { to: 'all', text: 'هلا' }),
    ).toEqual({ ok: false, code: 'CHAT_NOT_SEATED' });
    expect(service.say).not.toHaveBeenCalled();
  });

  it('says it is off, so the phone stops asking', async () => {
    service.enabled = false;
    const client = phone();
    await gateway.join(client as never, { sessionId: 's1' });
    expect(client.emit.mock.calls).toEqual([['chat:off']]);
  });

  it('is closed to a copy of the TV', () => {
    expect([...VIEWER_MESSAGES].some((name) => name.startsWith('chat:'))).toBe(
      false,
    );
  });

  it('never writes what was said to the log', async () => {
    const lines = (['log', 'warn', 'error'] as const).map((level) =>
      jest.spyOn(Logger.prototype, level).mockImplementation(),
    );
    const client = phone();
    await gateway.join(client as never, { sessionId: 's1' });
    service.say.mockRejectedValueOnce(new Error('cannot send «سر الفريق»'));
    expect(
      await gateway.send(client as never, { to: 'team', text: 'سر الفريق' }),
    ).toEqual({ ok: false, code: 'CHAT_FAILED' });
    const written = JSON.stringify(lines.flatMap((line) => line.mock.calls));
    expect(written).toContain('room_chat_failed');
    expect(written).not.toContain('سر');
  });
});
