import { Logger } from '@nestjs/common';
import { VOICE_CALL_MS, VOICE_PLAYER_PACE } from '../domain/room-voice';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import {
  FarCall,
  RoomVoiceService,
  VOICE_FORGET_MS,
  VOICE_SWEEP_MS,
  VoiceNotice,
} from './room-voice.service';
import { CarriedVoice, VoiceCarrier } from './voice-carrier';

/** An offer as a phone writes one: sound alone, on the places named. */
const sdp = (...mids: string[]) =>
  [
    'v=0',
    ...mids.map((mid) => `m=audio 9 UDP/TLS/RTP/SAVPF 111\r\na=mid:${mid}`),
  ].join('\r\n');

/** Relays nothing: keeps who was given what, which is all that is asked here. */
class FakeCarrier implements VoiceCarrier {
  ready = true;
  lines = new Map<string, { given: Map<string, CarriedVoice> }>();
  sent = new Map<string, string>();
  closed: string[] = [];
  closes = 0;
  failCloses = 0;
  silent = new Set<string>();
  beforePull?: () => Promise<void>;
  private next = 0;

  async open() {
    const session = `line-${++this.next}`;
    this.lines.set(session, { given: new Map() });
    return session;
  }
  async publish(
    session: string,
    _offer: string,
    lines: readonly { mid: string; track: string }[],
  ) {
    for (const { mid, track } of lines)
      this.sent.set(track, `${session}/${mid}`);
    return sdp('0', '1');
  }
  async pull(session: string, voices: readonly CarriedVoice[]) {
    await this.beforePull?.();
    const line = this.lines.get(session)!;
    const pulls = voices.map((voice) => {
      if (this.silent.has(voice.session)) return voice;
      const mid = `in-${++this.next}`;
      line.given.set(mid, voice);
      return { ...voice, mid };
    });
    return { offer: sdp('0'), pulls };
  }
  async answer() {}
  async close(session: string, mids: readonly string[]) {
    this.closes += 1;
    if (this.failCloses-- > 0) throw new Error('VOICE_CARRIER_500');
    for (const mid of mids) {
      this.closed.push(`${session}/${mid}`);
      this.lines.get(session)?.given.delete(mid);
    }
  }
}

const settle = async () => {
  for (let turn = 0; turn < 20; turn += 1) await Promise.resolve();
};

function setUp(options: { on?: string; far?: string; phones?: boolean } = {}) {
  const players = [
    { id: 'noura', teamId: 'blue' },
    { id: 'sara', teamId: 'blue' },
    { id: 'fahd', teamId: 'pink' },
  ];
  const state = { status: 'active' };
  /** The far link of the room: its token is `link-1`, until it is off. */
  const link = { id: 'link-1', open: true };
  let turnedOff: (sessionId: string) => void = () => {};
  const refuse = () =>
    Promise.reject(new LiveSessionDomainError('VIEWER_LINK_UNAVAILABLE', ''));
  const links = {
    authenticate: jest.fn((token: string) =>
      link.open && token === link.id
        ? Promise.resolve({ kind: 'viewer', linkId: link.id, sessionId: 's1' })
        : token === 'link-other'
          ? Promise.resolve({ kind: 'viewer', linkId: 'x', sessionId: 's2' })
          : refuse(),
    ),
    watch: jest.fn((actor: { linkId: string }) =>
      link.open && actor.linkId === link.id && state.status === 'active'
        ? Promise.resolve({})
        : refuse(),
    ),
    onTurnedOff: (listener: (sessionId: string) => void) => {
      turnedOff = listener;
    },
  };
  const carrier = new FakeCarrier();
  const voice = new RoomVoiceService(
    {
      findById: async () => ({
        onPhonesOnly: options.phones ?? true,
        serialize: () => state,
        activeTeamPlayers: () => players.map((one) => ({ ...one })),
      }),
    } as never,
    {
      get: (name: string) =>
        name === 'MINI_VOICE_ENABLED' ? (options.on ?? 'true') : options.far,
    } as never,
    carrier,
    links as never,
  );
  const rooms: FarCall[] = [];
  voice.onFarCall((_, call) => rooms.push(call));
  const told: Record<string, VoiceNotice[]> = {};
  const join = (who: string, phone = who, here = true, take = false) =>
    voice.join(
      's1',
      {
        connectionId: phone,
        participantId: who,
        tell: (notice) => (told[phone] ??= []).push(notice),
      },
      () => here,
      take,
    );
  const publish = (who: string) =>
    voice.publish('s1', who, {
      sdp: sdp('0', '1'),
      mids: { all: '0', team: '1' },
    });
  /** In, speaking, and given every voice there is. */
  const enter = async (who: string, take = false) => {
    await join(who, who, true, take);
    await publish(who);
  };
  const hear = async (who: string) => {
    const answer = await voice.hear('s1', who);
    if (answer.ok && answer.sdp) await voice.answer('s1', who, sdp('0'));
    return answer;
  };
  const names = new Map<string, string>();
  /** Every line the carrier is sending to this player now: «who:line». */
  const given = (session: string) =>
    [...(carrier.lines.get(session)?.given.values() ?? [])]
      .map(({ track }) => {
        const [from, mid] = carrier.sent.get(track)!.split('/');
        return `${names.get(from) ?? from}:${mid === '0' ? 'all' : 'team'}`;
      })
      .sort();
  return {
    voice,
    links,
    link,
    turnOff: () => {
      link.open = false;
      turnedOff('s1');
    },
    rooms,
    carrier,
    players,
    state,
    told,
    join,
    publish,
    enter,
    hear,
    given,
    names,
  };
}

describe('RoomVoiceService', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  /** noura and sara on one side, fahd on the other, all of them in. */
  async function threeIn() {
    const room = setUp();
    for (const [index, who] of ['noura', 'sara', 'fahd'].entries()) {
      await room.enter(who);
      room.names.set([...room.carrier.lines.keys()][index], who);
    }
    const lines = [...room.carrier.lines.keys()];
    for (const who of ['noura', 'sara', 'fahd']) await room.hear(who);
    return { ...room, lines };
  }

  it('gives a mate both lines and a rival only the one for everybody', async () => {
    const { given, lines } = await threeIn();
    expect(given(lines[0])).toEqual(['fahd:all', 'sara:all', 'sara:team']);
    expect(given(lines[1])).toEqual(['fahd:all', 'noura:all', 'noura:team']);
    expect(given(lines[2])).toEqual(['noura:all', 'sara:all']);
  });

  it('names whose voice each place is, and never the other lines', async () => {
    const { voice, hear } = await threeIn();
    const answer = await hear('fahd');
    expect(answer).toMatchObject({ ok: true, more: false });
    expect(answer.ok && answer.voices.map(({ from }) => from).sort()).toEqual([
      'noura',
      'sara',
    ]);
    expect(answer).not.toHaveProperty('sdp');
    voice.onModuleDestroy();
  });

  it('closes the old side to a player who changed sides, before asking them', async () => {
    const { voice, players, carrier, told, given, lines } = await threeIn();
    players[1].teamId = 'pink';
    await voice.reseat('s1');
    await settle();
    expect(given(lines[1])).toEqual([]);
    // What they said, and may still be saying, goes nowhere either.
    expect(carrier.closed).toEqual(
      expect.arrayContaining([`${lines[1]}/0`, `${lines[1]}/1`]),
    );
    expect(told.sara.at(-1)).toBe('again');
    expect(told.noura.at(-1)).toBe('changed');
  });

  it('gives the new side to a player who came back after changing', async () => {
    const { voice, players, enter, hear, names, carrier, given } =
      await threeIn();
    players[1].teamId = 'pink';
    await voice.reseat('s1');
    await enter('sara');
    const line = [...carrier.lines.keys()].at(-1)!;
    names.set(line, 'sara');
    await hear('sara');
    expect(given(line)).toEqual(['fahd:all', 'fahd:team', 'noura:all']);
  });

  it('closes what was on its way to a player who changed sides', async () => {
    const { voice, carrier, players, enter, given } = setUp();
    await enter('noura');
    await enter('sara');
    const line = [...carrier.lines.keys()][1];
    carrier.beforePull = async () => {
      players[1].teamId = 'pink';
      await voice.reseat('s1');
    };
    expect(await voice.hear('s1', 'sara')).toEqual({
      ok: false,
      code: 'VOICE_AGAIN',
    });
    await settle();
    expect(given(line)).toEqual([]);
  });

  it('puts out a player who was removed, and everybody when the room ends', async () => {
    const { voice, players, state, told, given, lines, join } = await threeIn();
    players.splice(1, 1);
    await voice.reseat('s1');
    expect(told.sara.at(-1)).toBe('over');
    expect(await join('sara')).toEqual({ ok: false, code: 'VOICE_NOT_SEATED' });
    state.status = 'cancelled';
    await voice.reseat('s1');
    await settle();
    expect(told.noura.at(-1)).toBe('over');
    expect(lines.flatMap(given)).toEqual([]);
  });

  it('tries again when a voice did not close', async () => {
    jest.useFakeTimers();
    const { voice, carrier, given, lines } = await threeIn();
    carrier.failCloses = 2;
    voice.leave('s1', 'sara');
    await jest.advanceTimersByTimeAsync(5_000);
    expect(given(lines[1])).toEqual([]);
    expect(carrier.closes).toBe(3);
  });

  it('lets a player with no microphone hear', async () => {
    const { enter, join, hear, carrier, given } = setUp();
    await enter('noura');
    await join('fahd');
    expect(await hear('fahd')).toMatchObject({
      ok: true,
      voices: [{ from: 'noura' }],
    });
    expect(given([...carrier.lines.keys()][1])).toHaveLength(1);
  });

  it('says there is more when a voice has not started', async () => {
    const { enter, hear, carrier } = setUp();
    await enter('noura');
    await enter('fahd');
    carrier.silent.add('line-1');
    expect(await hear('fahd')).toEqual({ ok: true, voices: [], more: true });
    carrier.silent.clear();
    expect(await hear('fahd')).toMatchObject({ more: false });
  });

  it('takes the dead voices off a phone when one leaves', async () => {
    const { voice, hear, given, lines, told } = await threeIn();
    voice.leave('s1', 'sara');
    expect(told.fahd.at(-1)).toBe('changed');
    expect(await hear('fahd')).toMatchObject({ voices: [{ from: 'noura' }] });
    expect(given(lines[2])).toEqual(['noura:all']);
  });

  it('is one call a player: the newer phone has it', async () => {
    const { join, told, voice } = setUp();
    await join('noura', 'old');
    await join('noura', 'new');
    expect(told.old).toEqual(['elsewhere']);
    expect(await voice.hear('s1', 'old')).toEqual({
      ok: false,
      code: 'VOICE_AGAIN',
    });
    expect(await voice.hear('s1', 'new')).toMatchObject({ ok: true });
  });

  it('is shut to a stranger, a room with a TV, and while it is off', async () => {
    expect(await setUp().join('someone')).toMatchObject({
      code: 'VOICE_NOT_SEATED',
    });
    expect(await setUp({ phones: false }).join('noura')).toMatchObject({
      code: 'VOICE_NOT_SEATED',
    });
    for (const on of ['false', '', 'yes']) {
      const room = setUp({ on });
      expect(room.voice.enabled).toBe(false);
      expect(await room.join('noura')).toMatchObject({ code: 'VOICE_OFF' });
      expect(room.carrier.lines.size).toBe(0);
    }
    const noKeys = setUp();
    noKeys.carrier.ready = false;
    expect(noKeys.voice.enabled).toBe(false);
  });

  it('opens no line for a phone that has gone', async () => {
    const { join, voice } = setUp();
    expect(await join('noura', 'noura', false)).toMatchObject({ ok: false });
    expect(await voice.hear('s1', 'noura')).toMatchObject({ ok: false });
  });

  it('opens only so many lines for one player', async () => {
    const { join, carrier } = setUp();
    for (let n = 0; n < VOICE_PLAYER_PACE.burst; n += 1) {
      expect(await join('noura')).toEqual({ ok: true });
    }
    expect(await join('noura')).toMatchObject({ code: 'VOICE_TOO_MANY' });
    expect(await join('fahd')).toEqual({ ok: true });
    expect(carrier.lines.size).toBe(VOICE_PLAYER_PACE.burst + 1);
  });

  it('ends after three hours, and leaving does not start them again', async () => {
    jest.useFakeTimers();
    const { enter, join, told, voice } = setUp();
    await enter('noura');
    await jest.advanceTimersByTimeAsync(VOICE_CALL_MS + VOICE_SWEEP_MS);
    expect(told.noura.at(-1)).toBe('over');
    expect(await join('noura')).toMatchObject({ code: 'VOICE_OVER' });
    // And nothing of it is kept for good.
    await jest.advanceTimersByTimeAsync(VOICE_FORGET_MS + VOICE_SWEEP_MS);
    expect(
      (voice as unknown as { calls: Map<string, unknown> }).calls.size,
    ).toBe(0);
    voice.onModuleDestroy();
  });

  it.each([
    ['pictures', `${sdp('0', '1')}\r\nm=video 9 UDP/TLS/RTP/SAVPF 96`, {}],
    ['files', `${sdp('0', '1')}\r\nm=application 9 UDP/DTLS/SCTP x`, {}],
    ['nothing', undefined, {}],
    ['one line for both', sdp('0', '1'), { team: '0' }],
    ['a line that is not there', sdp('0', '1'), { team: '7' }],
  ])('carries no %s', async (_, offer, over) => {
    const { join, voice, carrier } = setUp();
    await join('noura');
    expect(
      await voice.publish('s1', 'noura', {
        sdp: offer,
        mids: { all: '0', team: '1', ...over },
      }),
    ).toEqual({ ok: false, code: 'VOICE_SDP' });
    expect(carrier.sent.size).toBe(0);
  });

  it('starts a phone over when its line and the server disagree', async () => {
    const { enter, voice, publish } = setUp();
    await enter('noura');
    await enter('fahd');
    expect(await publish('fahd')).toMatchObject({ code: 'VOICE_AGAIN' });
    await voice.hear('s1', 'fahd');
    // The offer above was never answered.
    expect(await voice.hear('s1', 'fahd')).toMatchObject({
      code: 'VOICE_AGAIN',
    });
  });
});

describe('the call of a match with a TV', () => {
  beforeEach(() => {
    jest.spyOn(Logger.prototype, 'warn').mockImplementation();
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  /** noura is the far friend; sara and fahd are in the room. */
  async function withFar() {
    const room = setUp({ on: 'false', far: 'true', phones: false });
    await room.voice.farCall('s1', 'noura', 'link-1');
    return room;
  }

  it('is opened by its own switch, and neither switch opens the other', async () => {
    const mini = setUp({ on: 'true', phones: false });
    expect(await mini.voice.farCall('s1', 'noura', 'link-1')).toEqual({
      ok: false,
      code: 'VOICE_OFF',
    });
    expect(await mini.join('noura')).toMatchObject({ ok: false });
    for (const on of ['TRUE', '1', 'yes', undefined]) {
      expect(setUp({ far: on }).voice.farEnabled).toBe(false);
    }
    const far = setUp({ on: 'false', far: 'true', phones: true });
    expect(await far.join('noura')).toEqual({ ok: false, code: 'VOICE_OFF' });
    const keyless = setUp({ far: 'true' });
    keyless.carrier.ready = false;
    expect(keyless.voice.farEnabled).toBe(false);
  });

  it('is there for nobody while no far friend plays', async () => {
    const { voice, join, carrier, rooms } = setUp({
      far: 'true',
      phones: false,
    });
    expect(await voice.farCall('s1', 'sara')).toEqual({
      ok: true,
      open: false,
      far: false,
    });
    expect(await join('sara', 'sara', true, true)).toEqual({
      ok: false,
      code: 'VOICE_NOT_SEATED',
    });
    expect(carrier.lines.size).toBe(0);
    expect(rooms).toEqual([]);
  });

  it('believes the link alone, and only with a seat in its own match', async () => {
    const { voice, rooms } = setUp({ far: 'true', phones: false });
    for (const [who, token] of [
      ['noura', 'made-up'],
      ['noura', 'link-other'],
      ['noura', { far: true }],
      ['a-copy-of-the-tv', 'link-1'],
    ] as const) {
      expect(await voice.farCall('s1', who, token)).toMatchObject({
        open: false,
        far: false,
      });
    }
    expect(rooms).toEqual([]);
    expect(await voice.farCall('s1', 'noura', 'link-1')).toEqual({
      ok: true,
      open: true,
      far: true,
    });
    expect(rooms).toEqual([{ open: true }]);
    expect(await voice.farCall('s1', 'sara')).toMatchObject({
      open: true,
      far: false,
    });
  });

  it('has one phone of the room, and the one that asks takes its place', async () => {
    const { join, enter, told, rooms, carrier } = await withFar();
    await enter('noura');
    await enter('sara', true);
    expect(rooms.at(-1)).toEqual({ open: true, phone: 'sara' });
    // Back after a lost network, without a press: it takes nobody's place.
    expect(await join('fahd')).toEqual({ ok: false, code: 'VOICE_TAKEN' });
    expect(told.sara ?? []).not.toContain('elsewhere');
    expect(await join('fahd', 'fahd', true, true)).toEqual({ ok: true });
    expect(told.sara.at(-1)).toBe('elsewhere');
    expect(told.noura ?? []).not.toContain('elsewhere');
    expect(rooms.at(-1)).toEqual({ open: true, phone: 'fahd' });
    const line = [...carrier.lines.keys()][1];
    expect(carrier.closed).toEqual(
      expect.arrayContaining([`${line}/0`, `${line}/1`]),
    );
    expect(await join('sara')).toEqual({ ok: false, code: 'VOICE_TAKEN' });
  });

  it('keeps one phone of the room when two ask at once', async () => {
    const { voice, join, told, rooms } = await withFar();
    await Promise.all([
      join('sara', 'sara', true, true),
      join('fahd', 'fahd', true, true),
    ]);
    const { phone } = rooms.at(-1)!;
    const loser = phone === 'sara' ? 'fahd' : 'sara';
    expect(told[loser]).toEqual(['elsewhere']);
    expect(await voice.hear('s1', loser)).toMatchObject({ ok: false });
  });

  it('takes every far friend beside the room, and all hear all', async () => {
    const { voice, enter, hear, carrier, names, given } = await withFar();
    await voice.farCall('s1', 'fahd', 'link-1');
    for (const [index, who] of ['noura', 'sara', 'fahd'].entries()) {
      await enter(who, who === 'sara');
      names.set([...carrier.lines.keys()][index], who);
    }
    for (const who of ['noura', 'sara', 'fahd']) await hear(who);
    const [noura, sara, fahd] = carrier.lines.keys();
    expect(given(noura)).toEqual(['fahd:all', 'sara:all']);
    expect(given(sara)).toEqual(['fahd:all', 'noura:all']);
    expect(given(fahd)).toEqual(['noura:all', 'sara:all']);
  });

  it('goes on through a change of sides', async () => {
    const { voice, enter, players, told } = await withFar();
    await enter('noura');
    players[0].teamId = 'pink';
    await voice.reseat('s1');
    expect(told.noura ?? []).toEqual([]);
  });

  it('says so when the room has no phone in it any more', async () => {
    const { voice, enter, rooms } = await withFar();
    await enter('sara', true);
    voice.leave('s1', 'sara');
    expect(rooms.at(-1)).toEqual({ open: true });
  });

  it('closes when the link is turned off', async () => {
    const { enter, turnOff, told, rooms, join } = await withFar();
    await enter('noura');
    await enter('sara', true);
    turnOff();
    await settle();
    expect(told.noura.at(-1)).toBe('over');
    expect(told.sara.at(-1)).toBe('over');
    expect(rooms.at(-1)).toEqual({ open: false });
    expect(await join('noura')).toMatchObject({ ok: false });
  });

  it('closes when its only far friend loses their seat', async () => {
    const { voice, enter, players, told, rooms } = await withFar();
    await enter('sara', true);
    players.splice(0, 1);
    await voice.reseat('s1');
    expect(told.sara.at(-1)).toBe('over');
    expect(rooms.at(-1)).toEqual({ open: false });
  });

  it('closes with the match, though nobody said it ended', async () => {
    jest.useFakeTimers();
    const { enter, state, told, rooms } = await withFar();
    await enter('noura');
    state.status = 'finished';
    await jest.advanceTimersByTimeAsync(VOICE_SWEEP_MS);
    expect(told.noura.at(-1)).toBe('over');
    expect(rooms.at(-1)).toEqual({ open: false });
  });

  it('stays while the database is away', async () => {
    const { voice, enter, links, told } = await withFar();
    await enter('noura');
    links.watch.mockRejectedValueOnce(new Error('down'));
    await expect(voice.reseat('s1')).rejects.toThrow('down');
    expect(told.noura ?? []).toEqual([]);
  });
});
