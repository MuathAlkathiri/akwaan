import { ChatMessage } from '../domain/room-chat';
import { CHAT_FORGET_MS, RoomChatService } from './room-chat.service';

const seat = (id: string, teamId: string) => ({
  id,
  teamId,
  displayName: `اسم ${id}`,
});

function setUp(options: { on?: string; phones?: boolean } = {}) {
  const players = [seat('noura', 't1'), seat('sara', 't1'), seat('fahd', 't2')];
  const findById = jest.fn(async () => ({
    onPhonesOnly: options.phones ?? true,
    activeTeamPlayers: () => [...players],
  }));
  const chat = new RoomChatService(
    { findById } as never,
    { get: () => options.on ?? 'true' } as never,
  );
  const heard: Record<string, ChatMessage[]> = {};
  const caughtUp: Record<string, string[]> = {};
  const enter = (who: string, phone = who, here = true) =>
    chat.join(
      's1',
      phone,
      {
        participantId: who,
        catchUp: (recent) => (caughtUp[phone] = recent.map((m) => m.text)),
        hear: (message) => (heard[phone] ??= []).push(message),
      },
      () => here,
    );
  const say = (who: string, to: unknown, text: unknown) =>
    chat.say('s1', who, { to, text });
  const texts = (phone: string) => (heard[phone] ?? []).map((m) => m.text);
  return { chat, players, enter, say, texts, heard, caughtUp, findById };
}

describe('RoomChatService', () => {
  afterEach(() => jest.useRealTimers());

  it('sends a team its own message, on every phone of its players, and no other', async () => {
    const { enter, say, texts, heard } = setUp();
    for (const who of ['noura', 'sara', 'fahd']) await enter(who);
    await enter('sara', 'sara-second');
    expect(await say('noura', 'team', 'الجواب ميسي')).toBe('sent');
    expect(await say('fahd', 'all', 'جاهزين؟')).toBe('sent');
    expect(texts('noura')).toEqual(['الجواب ميسي', 'جاهزين؟']);
    expect(texts('sara')).toEqual(['الجواب ميسي', 'جاهزين؟']);
    expect(texts('sara-second')).toEqual(['الجواب ميسي', 'جاهزين؟']);
    expect(texts('fahd')).toEqual(['جاهزين؟']);
    expect(heard.fahd?.[0]).toEqual({
      id: expect.any(String),
      from: 'fahd',
      name: 'اسم fahd',
      to: 'all',
      text: 'جاهزين؟',
    });
  });

  it('goes by where the player sits now, not by where they sat when they came', async () => {
    const { enter, say, texts, players } = setUp();
    for (const who of ['noura', 'sara', 'fahd']) await enter(who);
    players[1] = seat('sara', 't2');
    await say('noura', 'team', 'خطة');
    expect(texts('sara')).toEqual([]);
    players.splice(1, 1);
    await say('noura', 'all', 'بعد ما طلعت');
    expect(texts('sara')).toEqual([]);
    expect(await say('sara', 'all', 'أنا هنا')).toBe('CHAT_NOT_SEATED');
  });

  it('refuses a channel it does not know, rather than telling everybody', async () => {
    const { enter, say, texts } = setUp();
    for (const who of ['noura', 'fahd']) await enter(who);
    for (const to of [undefined, 'TEAM', 't2', ['team']]) {
      expect(await say('noura', to, 'سر')).toBe('CHAT_TEXT');
    }
    expect(texts('fahd')).toEqual([]);
  });

  it('gives what was said to a phone that comes back, and forgets it after the room empties', async () => {
    jest.useFakeTimers();
    const { chat, enter, say, caughtUp } = setUp();
    await enter('noura');
    await enter('fahd');
    await say('noura', 'all', 'هلا');
    await say('noura', 'team', 'سر');
    chat.leave('s1', 'fahd');
    await enter('fahd');
    expect(caughtUp.fahd).toEqual(['هلا']);
    chat.leave('s1', 'fahd');
    chat.leave('s1', 'noura');
    jest.advanceTimersByTime(CHAT_FORGET_MS - 1);
    await enter('noura');
    expect(caughtUp.noura).toEqual(['هلا', 'سر']);
    jest.advanceTimersByTime(CHAT_FORGET_MS * 2);
    await enter('noura', 'again');
    expect(caughtUp.again).toEqual(['هلا', 'سر']);
    chat.leave('s1', 'again');
    chat.leave('s1', 'noura');
    jest.advanceTimersByTime(CHAT_FORGET_MS);
    await enter('noura');
    expect(caughtUp.noura).toEqual([]);
  });

  it.each([
    ['switched off', { on: 'false' }],
    ['switched on by anything but true', { on: '1' }],
    ['a room with a TV', { phones: false }],
  ])('is shut when %s', async (_, options) => {
    const { enter, say } = setUp(options);
    expect(await enter('noura')).toBe(false);
    expect(await say('noura', 'all', 'هلا')).toBe('CHAT_NOT_SEATED');
  });

  it('lets in nobody from outside, and no phone already gone', async () => {
    const { enter, say, texts } = setUp();
    expect(await enter('stranger')).toBe(false);
    expect(await enter('sara', 'sara', false)).toBe(false);
    await enter('noura');
    await say('noura', 'all', 'هلا');
    expect(texts('stranger')).toEqual([]);
    expect(texts('sara')).toEqual([]);
  });
});
