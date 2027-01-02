import { randomUUID } from 'crypto';
import { Inject, Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LiveGameSession } from '../domain/live-game-session';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import {
  PaceKeeper,
  VOICE_ASK_PACE,
  VOICE_CALL_MS,
  VOICE_PLAYER_PACE,
  VOICE_ROOM_PACE,
  VOICE_ROOMS,
  VoiceLine,
  farLinesFor,
  linesFor,
  voiceMidsOf,
  voiceSdpOf,
} from '../domain/room-voice';
import { LiveSessionDomainError } from '../domain/live-session.errors';
import { ViewerActor } from './live-session-actor';
import { LiveSessionViewerLinks } from './live-session-viewer-link.service';
import { CarriedVoice, VOICE_CARRIER, VoiceCarrier } from './voice-carrier';

/** Why a phone is told something it did not ask about. */
export type VoiceNotice =
  /** A voice came or went: ask again for the ones to hear. */
  | 'changed'
  /** This phone's line is closed: start over. */
  | 'again'
  /** The call went to another phone: the player's own, or the room's one. */
  | 'elsewhere'
  /** The call is over for this room. */
  | 'over';

export type VoiceRefusal =
  | 'VOICE_OFF'
  | 'VOICE_NOT_SEATED'
  | 'VOICE_TOO_MANY'
  /** The room has its one phone in the call, and this one did not ask for it. */
  | 'VOICE_TAKEN'
  | 'VOICE_OVER'
  | 'VOICE_SDP'
  /** The phone and the server no longer agree: start over. */
  | 'VOICE_AGAIN';

export type VoiceAnswer<T = object> =
  ({ ok: true } & T) | { ok: false; code: VoiceRefusal };

/** A voice this phone hears, by its place in the phone's own line. */
export interface HeardVoice {
  mid: string;
  from: string;
}

export interface Heard {
  /** The carrier's offer, when a voice was added. */
  sdp?: string;
  voices: HeardVoice[];
  /** A voice has not started yet: ask again shortly. */
  more: boolean;
}

/** The call of a match with a TV, as every phone of the room is told of it. */
export interface FarCall {
  /** A friend who is far away plays in this match. */
  open: boolean;
  /** Whose phone is the room's one in the call now. */
  phone?: string;
}

/** Who came to a match with a TV by its far link. */
interface FarRoom {
  link: ViewerActor;
  players: Set<string>;
}

interface Pulled extends CarriedVoice {
  mid: string;
  from: string;
}

interface Phone {
  connectionId: string;
  participantId: string;
  teamId: string;
  tell: (notice: VoiceNotice) => void;
  /** In a match with a TV: the room's one phone, and not a far friend's. */
  ofRoom: boolean;
  /** The carrier's name for this phone's line. */
  session: string;
  lines?: Record<VoiceLine, { mid: string; track: string }>;
  pulled: Pulled[];
  /** An offer the phone has not answered yet. */
  awaiting: boolean;
  busy: boolean;
  gone: boolean;
}

interface Call {
  /** Of a match with a TV, for its far friend. */
  far: boolean;
  phones: Map<string, Phone>;
  startedAt: number;
  over: boolean;
  pace: PaceKeeper;
  forget?: NodeJS.Timeout;
}

/** Long enough that leaving and coming back does not win a fresh allowance. */
export const VOICE_FORGET_MS = 10 * 60_000;
/** Seats are read again this often, for a change nothing announced. */
export const VOICE_SWEEP_MS = 30_000;
const CLOSE_TRIES = 4;
const CLOSE_RETRY_MS = 500;
const ENDED = ['cancelled', 'expired'];

/**
 * The call of a room. It never holds a sound: it decides who may be in the call
 * and whose voice each phone is given, and asks the carrier for exactly that.
 * Everything is in this process's memory.
 *
 * A game on phones alone has every player in it. A match with a TV has one only
 * while a friend who is far away plays in it: every such friend, and one phone
 * of the room, whichever asked last. A player is far when their phone holds the
 * room's own far link, a secret that only the host is given, to send on. The phone shows it again with each connection, so nothing is stored.
 */
@Injectable()
export class RoomVoiceService implements OnModuleDestroy {
  private readonly logger = new Logger(RoomVoiceService.name);
  private readonly calls = new Map<string, Call>();
  private readonly far = new Map<string, FarRoom>();
  private tellRoom?: (sessionId: string, call: FarCall) => void;
  private sweep?: NodeJS.Timeout;

  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    private readonly config: ConfigService,
    @Inject(VOICE_CARRIER) private readonly carrier: VoiceCarrier,
    private readonly links: LiveSessionViewerLinks,
  ) {
    links.onTurnedOff((sessionId) => void this.recheck(sessionId));
  }

  onModuleDestroy(): void {
    clearInterval(this.sweep);
  }

  /** Read each time: off unless it is exactly `true` and the keys are there. */
  get enabled(): boolean {
    return this.isOn('MINI_VOICE_ENABLED');
  }

  /** The same for a match with a TV, by a switch of its own. */
  get farEnabled(): boolean {
    return this.isOn('FAR_VOICE_ENABLED');
  }

  /** `listener` is told when a room's far call opens, closes or changes phone. */
  onFarCall(listener: (sessionId: string, call: FarCall) => void): void {
    this.tellRoom = listener;
  }

  /**
   * What a player's phone asks when it connects to a match with a TV: is there
   * a far friend, and is it this one. `token` is the far link it came by.
   */
  async farCall(
    sessionId: string,
    participantId: string,
    token?: unknown,
  ): Promise<VoiceAnswer<FarCall & { far: boolean }>> {
    if (!this.farEnabled) return refused('VOICE_OFF');
    if (typeof token === 'string') {
      await this.proveFar(sessionId, participantId, token);
    }
    return {
      ok: true,
      ...this.farCallOf(sessionId),
      far: this.isFar(sessionId, participantId),
    };
  }

  /** A seated player's phone gets a line of its own; nobody else does. */
  async join(
    sessionId: string,
    phone: Pick<Phone, 'connectionId' | 'participantId' | 'tell'>,
    /** False when the phone has gone in the meantime. */
    here: () => boolean,
    /** In a match with a TV: in place of the room's phone that is in it now. */
    take = false,
  ): Promise<VoiceAnswer> {
    if (!this.enabled && !this.farEnabled) return refused('VOICE_OFF');
    const { participantId, connectionId } = phone;
    const room = await this.roomOf(sessionId);
    if (!room?.seats.has(participantId)) return refused('VOICE_NOT_SEATED');
    if (!this.isOnFor(room)) return refused('VOICE_OFF');
    const call = this.callOf(sessionId, room.far);
    if (!call) return refused('VOICE_TOO_MANY');
    if (call.over || Date.now() - call.startedAt > VOICE_CALL_MS) {
      return refused('VOICE_OVER');
    }
    const other = () => {
      const held = call.far && roomPhoneOf(call);
      return held && held.participantId !== participantId ? held : undefined;
    };
    const isTaken = () =>
      !take && !this.isFar(sessionId, participantId) && Boolean(other());
    if (isTaken()) return refused('VOICE_TAKEN');
    const now = Date.now();
    if (
      !call.pace.allows(`join:${participantId}`, VOICE_PLAYER_PACE, now) ||
      !call.pace.allows('join', VOICE_ROOM_PACE, now)
    ) {
      return refused('VOICE_TOO_MANY');
    }
    const before = call.phones.get(participantId);
    if (before) {
      if (before.connectionId !== connectionId) before.tell('elsewhere');
      this.drop(call, before);
    }
    const session = await this.carrier.open();
    // Its seat is read again: the line took a while to open.
    const teamId = (await this.roomOf(sessionId))?.seats.get(participantId);
    if (!teamId || call.over) return refused('VOICE_NOT_SEATED');
    // It left, or the same player asked twice and the other one was first.
    if (!here() || call.phones.has(participantId))
      return refused('VOICE_AGAIN');
    if (isTaken()) return refused('VOICE_TAKEN');
    const ofRoom = call.far && !this.isFar(sessionId, participantId);
    // One microphone in the room: two would hear each other.
    const replaced = ofRoom ? other() : undefined;
    if (replaced) this.drop(call, replaced);
    call.phones.set(participantId, {
      ...phone,
      teamId,
      ofRoom,
      session,
      pulled: [],
      awaiting: false,
      busy: false,
      gone: false,
    });
    clearTimeout(call.forget);
    this.sweep ??= this.startSweep();
    if (ofRoom) this.announce(sessionId);
    replaced?.tell('elsewhere');
    return { ok: true };
  }

  /** The phone's own voice goes in, on its two lines. */
  publish(
    sessionId: string,
    connectionId: string,
    input: { sdp?: unknown; mids?: unknown },
  ): Promise<VoiceAnswer<{ sdp: string }>> {
    return this.ask<{ sdp: string }>(
      sessionId,
      connectionId,
      async (phone, call) => {
        const offer = voiceSdpOf(input.sdp);
        const mids = offer && voiceMidsOf(offer, input.mids);
        if (!offer || !mids) return refused('VOICE_SDP');
        if (phone.lines || phone.awaiting) return refused('VOICE_AGAIN');
        const lines = {
          all: { mid: mids.all, track: randomUUID() },
          team: { mid: mids.team, track: randomUUID() },
        };
        const sdp = await this.carrier.publish(phone.session, offer, [
          lines.all,
          lines.team,
        ]);
        if (phone.gone) {
          void this.close(phone.session, [mids.all, mids.team]);
          return refused('VOICE_AGAIN');
        }
        phone.lines = lines;
        this.tellOthers(call, phone);
        return { ok: true, sdp };
      },
    );
  }

  /**
   * What this phone hears now. An offer comes with it when a voice was added,
   * and waits for the phone's answer.
   */
  hear(sessionId: string, connectionId: string): Promise<VoiceAnswer<Heard>> {
    return this.ask<Heard>(sessionId, connectionId, async (phone, call) => {
      if (phone.awaiting) return refused('VOICE_AGAIN');
      const wanted = this.wantedBy(call, phone);
      const same = (one: CarriedVoice) => (other: CarriedVoice) =>
        one.session === other.session && one.track === other.track;
      const dead = phone.pulled.filter((voice) => !wanted.some(same(voice)));
      if (dead.length) {
        phone.pulled = phone.pulled.filter((voice) => !dead.includes(voice));
        await this.close(
          phone.session,
          dead.map(({ mid }) => mid),
        );
      }
      const missing = wanted.filter((voice) => !phone.pulled.some(same(voice)));
      let sdp: string | undefined;
      let more = false;
      if (missing.length) {
        const reply = await this.carrier.pull(
          phone.session,
          missing.map(({ session, track }) => ({ session, track })),
        );
        const added = reply.pulls.flatMap(({ mid, ...voice }, index) =>
          mid ? [{ ...voice, mid, from: missing[index].from }] : [],
        );
        phone.pulled.push(...added);
        if (phone.gone) {
          // Dropped while this was on its way, so nobody else will close it.
          void this.close(
            phone.session,
            added.map(({ mid }) => mid),
          );
          return refused('VOICE_AGAIN');
        }
        sdp = added.length ? reply.offer : undefined;
        phone.awaiting = Boolean(sdp);
        more = added.length < missing.length;
      }
      return {
        ok: true,
        ...(sdp ? { sdp } : {}),
        voices: phone.pulled.map(({ mid, from }) => ({ mid, from })),
        more,
      };
    });
  }

  /** The phone's answer to the last offer: the new voices start. */
  answer(
    sessionId: string,
    connectionId: string,
    raw: unknown,
  ): Promise<VoiceAnswer> {
    return this.ask<object>(sessionId, connectionId, async (phone) => {
      const sdp = voiceSdpOf(raw);
      if (!sdp) return refused('VOICE_SDP');
      if (!phone.awaiting) return refused('VOICE_AGAIN');
      await this.carrier.answer(phone.session, sdp);
      phone.awaiting = false;
      return { ok: true };
    });
  }

  leave(sessionId: string, connectionId: string): void {
    const call = this.calls.get(sessionId);
    const phone = call && phoneOf(call, connectionId);
    if (call && phone) this.drop(call, phone);
    if (phone?.ofRoom) this.announce(sessionId);
    if (call) this.forgetLater(sessionId, call);
  }

  /**
   * The room changed. Whoever lost their seat is out, and whoever changed sides
   * starts over: their old side's talk is closed to them here, before anything
   * is asked of their phone.
   */
  async reseat(sessionId: string): Promise<void> {
    const call = this.calls.get(sessionId);
    const far = this.far.get(sessionId);
    if (!call?.phones.size && !far) return;
    const room = await this.roomOf(sessionId);
    const seats = room && this.isOnFor(room) ? room.seats : undefined;
    const before = this.farCallOf(sessionId);
    if (far) {
      for (const one of far.players) {
        if (!seats?.has(one)) far.players.delete(one);
      }
      if (!far.players.size && this.far.get(sessionId) === far) {
        this.far.delete(sessionId);
      }
    }
    // Without its far friend a match with a TV has nobody to call.
    const isOpen = !call?.far || this.far.has(sessionId);
    for (const phone of [...(call?.phones.values() ?? [])]) {
      const teamId = isOpen ? seats?.get(phone.participantId) : undefined;
      // With no sides to keep apart, a new side changes nothing.
      if (teamId && call!.far) phone.teamId = teamId;
      if (teamId === phone.teamId) continue;
      this.drop(call!, phone);
      phone.tell(teamId ? 'again' : 'over');
    }
    const after = this.farCallOf(sessionId);
    if (after.open !== before.open || after.phone !== before.phone) {
      this.announce(sessionId);
    }
    if (call) this.forgetLater(sessionId, call);
  }

  // ── inside ────────────────────────────────────────────────────────────────

  private isOn(name: string): boolean {
    return this.config.get<string>(name) === 'true' && this.carrier.ready;
  }

  private isOnFor({ far }: { far: boolean }): boolean {
    return far ? this.farEnabled : this.enabled;
  }

  private isFar(sessionId: string, participantId: string): boolean {
    return this.far.get(sessionId)?.players.has(participantId) ?? false;
  }

  /** The link is the proof; a seat in its own match is still needed. */
  private async proveFar(
    sessionId: string,
    participantId: string,
    token: string,
  ): Promise<void> {
    const link = await orNull(this.links.authenticate(token));
    if (link?.sessionId !== sessionId) return;
    const seats = await this.farSeats(sessionId, link);
    if (!seats?.has(participantId)) return;
    const known = this.far.get(sessionId);
    const room =
      known?.link.linkId === link.linkId
        ? known
        : { link, players: new Set<string>() };
    this.far.set(sessionId, room);
    this.sweep ??= this.startSweep();
    if (room.players.has(participantId)) return;
    room.players.add(participantId);
    this.announce(sessionId);
  }

  private farCallOf(sessionId: string): FarCall {
    const call = this.calls.get(sessionId);
    const phone = call?.far ? roomPhoneOf(call)?.participantId : undefined;
    return {
      open: this.far.has(sessionId) && !call?.over,
      ...(phone ? { phone } : {}),
    };
  }

  private announce(sessionId: string): void {
    this.tellRoom?.(sessionId, this.farCallOf(sessionId));
  }

  private recheck(sessionId: string): Promise<void> {
    return this.reseat(sessionId).catch((error: unknown) =>
      this.logger.warn({
        event: 'room_voice_check_failed',
        error: error instanceof Error ? error.name : 'unknown',
      }),
    );
  }

  /** One question at a time for each phone: its line has one state. */
  private async ask<T>(
    sessionId: string,
    connectionId: string,
    run: (phone: Phone, call: Call) => Promise<VoiceAnswer<T>>,
  ): Promise<VoiceAnswer<T>> {
    const call = this.calls.get(sessionId);
    const phone = call && phoneOf(call, connectionId);
    if (!call || !phone) return refused('VOICE_AGAIN');
    if (!this.isOnFor(call)) return refused('VOICE_OFF');
    const key = `ask:${phone.participantId}`;
    if (phone.busy || !call.pace.allows(key, VOICE_ASK_PACE, Date.now())) {
      return refused('VOICE_TOO_MANY');
    }
    phone.busy = true;
    try {
      return await run(phone, call);
    } finally {
      phone.busy = false;
    }
  }

  private wantedBy(
    call: Call,
    phone: Phone,
  ): (CarriedVoice & { from: string })[] {
    return [...call.phones.values()].flatMap((speaker) => {
      const { lines } = speaker;
      if (!lines) return [];
      const given = call.far ? farLinesFor : linesFor;
      return given(phone, speaker).map((line) => ({
        session: speaker.session,
        track: lines[line].track,
        from: speaker.participantId,
      }));
    });
  }

  /** Out of the call, and everything in and out of its line closed. */
  private drop(call: Call, phone: Phone): void {
    if (phone.gone) return;
    phone.gone = true;
    call.phones.delete(phone.participantId);
    void this.close(phone.session, [
      ...Object.values(phone.lines ?? {}).map(({ mid }) => mid),
      ...phone.pulled.map(({ mid }) => mid),
    ]);
    this.tellOthers(call, phone);
  }

  private tellOthers(call: Call, phone: Phone): void {
    for (const other of call.phones.values()) {
      if (other !== phone) other.tell('changed');
    }
  }

  /** Tried until it is closed; the promise is the first try alone. */
  private async close(
    session: string,
    mids: string[],
    tried = 0,
  ): Promise<void> {
    if (!mids.length) return;
    try {
      await this.carrier.close(session, mids);
    } catch (error) {
      if (tried + 1 >= CLOSE_TRIES) {
        this.logger.warn({
          event: 'room_voice_close_failed',
          error: error instanceof Error ? error.message : 'unknown',
        });
        return;
      }
      setTimeout(
        () => void this.close(session, mids, tried + 1),
        CLOSE_RETRY_MS * 2 ** tried,
      ).unref?.();
    }
  }

  private callOf(sessionId: string, far: boolean): Call | undefined {
    const found = this.calls.get(sessionId);
    if (found) return found;
    const held = [...this.calls.values()].filter(({ phones }) => phones.size);
    if (held.length >= VOICE_ROOMS) return undefined;
    const call: Call = {
      far,
      phones: new Map(),
      startedAt: Date.now(),
      over: false,
      pace: new PaceKeeper(),
    };
    this.calls.set(sessionId, call);
    this.forgetLater(sessionId, call);
    return call;
  }

  private forgetLater(sessionId: string, call: Call): void {
    clearTimeout(call.forget);
    if (call.phones.size) return;
    call.forget = setTimeout(
      () => this.calls.delete(sessionId),
      VOICE_FORGET_MS,
    );
    call.forget.unref?.();
  }

  private startSweep(): NodeJS.Timeout {
    const timer = setInterval(() => void this.check(), VOICE_SWEEP_MS);
    timer.unref?.();
    return timer;
  }

  private async check(): Promise<void> {
    for (const sessionId of new Set([
      ...this.calls.keys(),
      ...this.far.keys(),
    ])) {
      const call = this.calls.get(sessionId);
      // Waiting to be forgotten.
      if (call?.over) continue;
      if (call && Date.now() - call.startedAt > VOICE_CALL_MS) {
        call.over = true;
        for (const phone of [...call.phones.values()]) {
          this.drop(call, phone);
          phone.tell('over');
        }
        if (call.far) this.announce(sessionId);
        this.forgetLater(sessionId, call);
        continue;
      }
      await this.recheck(sessionId);
    }
  }

  /**
   * The players who may be in this room's call, and their sides: of a game on
   * phones that is still going, or of a match with a TV and a far friend.
   */
  private async roomOf(
    sessionId: string,
  ): Promise<{ far: boolean; seats: Map<string, string> } | null> {
    const far = this.far.get(sessionId);
    if (far) {
      const seats = await this.farSeats(sessionId, far.link);
      return seats && { far: true, seats };
    }
    const session = await this.sessions.findById(sessionId);
    if (!session?.onPhonesOnly || ENDED.includes(session.serialize().status))
      return null;
    return { far: false, seats: seatsIn(session) };
  }

  /** Nobody once the link is off or its match is over. */
  private async farSeats(
    sessionId: string,
    link: ViewerActor,
  ): Promise<Map<string, string> | null> {
    if (!(await orNull(this.links.watch(link)))) return null;
    const session = await this.sessions.findById(sessionId);
    return session && seatsIn(session);
  }
}

const seatsIn = (session: LiveGameSession): Map<string, string> =>
  new Map(
    session
      .activeTeamPlayers()
      .flatMap(({ id, teamId }) => (teamId ? [[id, teamId] as const] : [])),
  );

/** A link that is refused is an answer; a database that is away is not. */
const orNull = <T>(asked: Promise<T>): Promise<T | null> =>
  asked.catch((error: unknown) => {
    if (error instanceof LiveSessionDomainError) return null;
    throw error;
  });

const roomPhoneOf = (call: Call): Phone | undefined =>
  [...call.phones.values()].find(({ ofRoom }) => ofRoom);

const refused = (code: VoiceRefusal) => ({ ok: false, code }) as const;

const phoneOf = (call: Call, connectionId: string): Phone | undefined =>
  [...call.phones.values()].find(
    (phone) => phone.connectionId === connectionId,
  );
