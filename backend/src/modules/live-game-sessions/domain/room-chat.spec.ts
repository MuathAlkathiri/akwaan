import {
  CHAT_BURST,
  CHAT_KEPT,
  CHAT_REFILL_MS,
  ChatChannel,
  ChatMessage,
  RoomChat,
  chatTextOf,
} from './room-chat';

const seats = (sides: Record<string, string>) =>
  Object.entries(sides).map(([participantId, teamId]) => ({
    participantId,
    teamId,
  }));
const BLUE_AND_PINK = { noura: 'blue', sara: 'blue', fahd: 'pink' };

function room(sides: Record<string, string> = BLUE_AND_PINK) {
  const chat = new RoomChat();
  chat.seat(seats(sides));
  let at = 0;
  let id = 0;
  const say = (from: string, to: ChatChannel, text: string) => {
    at += CHAT_REFILL_MS;
    return chat.say(
      { id: `m${id++}`, from, name: from, to },
      text,
      at,
    ) as ChatMessage;
  };
  const read = (who: string) => chat.recentFor(who).map(({ text }) => text);
  return { chat, say, read };
}

describe('chatTextOf', () => {
  it('leaves markup as the characters it is', () => {
    expect(chatTextOf('<b onclick="x()">كفو</b>')).toBe(
      '<b onclick="x()">كفو</b>',
    );
  });

  it('is one line, with no mark that turns it around', () => {
    expect(chatTextOf('  كفو\n\n\tعليك\u0000 ')).toBe('كفو عليك');
    expect(chatTextOf('a\u202Eb\u2066c')).toBe('abc');
  });

  it('keeps an emoji made of several', () => {
    expect(chatTextOf('👨‍👩‍👧')).toBe('👨‍👩‍👧');
  });

  it('takes 120 characters and not one more', () => {
    expect(chatTextOf('ك'.repeat(120))).toHaveLength(120);
    expect(chatTextOf('ك'.repeat(121))).toBeNull();
  });

  it.each([
    ['nothing', ''],
    ['spaces', '   \n'],
    ['marks alone', '\u200F\u200B'],
    ['a number', 7],
    ['an object', { text: 'x' }],
    ['a banned mention', 'إسـرائيل'],
    ['a banned mention behind a mark', 'اسرا\u200Fئيل'],
    ['something huge', 'ك'.repeat(1_000_000)],
  ])('refuses %s', (_, raw) => {
    expect(chatTextOf(raw)).toBeNull();
  });
});

describe('RoomChat', () => {
  it('reaches everybody, or one team and nobody of the other', () => {
    const { chat, say, read } = room();
    const open = say('noura', 'all', 'للكل');
    const secret = say('noura', 'team', 'الجواب ميسي');
    for (const who of ['noura', 'sara', 'fahd']) {
      expect(chat.reaches(open, who)).toBe(true);
    }
    expect(chat.reaches(secret, 'sara')).toBe(true);
    expect(chat.reaches(secret, 'noura')).toBe(true);
    expect(chat.reaches(secret, 'fahd')).toBe(false);
    expect(read('sara')).toEqual(['للكل', 'الجواب ميسي']);
    expect(read('fahd')).toEqual(['للكل']);
  });

  it('says nothing to somebody who is not seated, and takes nothing', () => {
    const { chat, say, read } = room();
    const open = say('noura', 'all', 'للكل');
    expect(chat.reaches(open, 'stranger')).toBe(false);
    expect(read('stranger')).toEqual([]);
    expect(say('stranger', 'all', 'هلا')).toBe('CHAT_NOT_SEATED');
    chat.seat(seats({ noura: 'blue', fahd: 'pink' }));
    expect(chat.reaches(open, 'sara')).toBe(false);
    expect(read('sara')).toEqual([]);
  });

  it('gives somebody who comes late what their side may read', () => {
    const { chat, say, read } = room();
    say('noura', 'all', 'للكل');
    say('noura', 'team', 'للأزرق');
    say('fahd', 'team', 'للوردي');
    chat.seat(seats({ ...BLUE_AND_PINK, reem: 'pink' }));
    expect(read('reem')).toEqual(['للكل', 'للوردي']);
  });

  it('shows who crosses over nothing said before, and nothing of the side left', () => {
    const { chat, say, read } = room();
    say('noura', 'team', 'خطة الأزرق');
    say('fahd', 'team', 'خطة الوردي');
    chat.seat(seats({ ...BLUE_AND_PINK, sara: 'pink' }));
    expect(read('sara')).toEqual([]);
    say('fahd', 'team', 'بعد ما جات');
    say('noura', 'team', 'بعد ما راحت');
    expect(read('sara')).toEqual(['بعد ما جات']);
    // And back again: what the first side said meanwhile stays unread.
    chat.seat(seats(BLUE_AND_PINK));
    expect(read('sara')).toEqual([]);
  });

  it('stops somebody who floods, and lets them on a moment later', () => {
    const { chat } = room();
    const say = (now: number) =>
      chat.say({ id: 'm', from: 'noura', name: 'نورة', to: 'all' }, 'كفو', now);
    for (let sent = 0; sent < CHAT_BURST; sent += 1) {
      expect(say(0)).toMatchObject({ text: 'كفو' });
    }
    expect(say(0)).toBe('CHAT_TOO_FAST');
    expect(say(CHAT_REFILL_MS - 1)).toBe('CHAT_TOO_FAST');
    expect(say(CHAT_REFILL_MS)).toMatchObject({ text: 'كفو' });
    // One player's flood is not another's.
    expect(
      chat.say({ id: 'n', from: 'fahd', name: 'فهد', to: 'all' }, 'هلا', 0),
    ).toMatchObject({ text: 'هلا' });
  });

  it('keeps the last of it only', () => {
    const { say, read } = room();
    for (let n = 0; n < CHAT_KEPT * 3; n += 1) say('noura', 'all', `${n}`);
    expect(read('fahd')).toHaveLength(CHAT_KEPT);
    expect(read('fahd').at(-1)).toBe(`${CHAT_KEPT * 3 - 1}`);
  });
});
