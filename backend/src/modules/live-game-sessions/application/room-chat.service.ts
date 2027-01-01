import { randomUUID } from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../domain/live-game-session.repository';
import {
  ChatMessage,
  ChatRefusal,
  ChatSeat,
  RoomChat,
} from '../domain/room-chat';

/** A phone in the room's talk: who holds it, and how it is told. */
interface ChatListener {
  participantId: string;
  /** What was said before, in one turn of the loop with the first `hear`. */
  catchUp: (recent: ChatMessage[]) => void;
  hear: (message: ChatMessage) => void;
}

interface OpenRoom {
  chat: RoomChat;
  listeners: Map<string, ChatListener>;
  /** Set when the last phone leaves; the talk is dropped a while after. */
  forget?: NodeJS.Timeout;
}

/** Every phone of a room can sleep at once; the talk waits this long for one. */
export const CHAT_FORGET_MS = 10 * 60_000;

/**
 * The chat of a room played on phones alone. Kept in this process's memory:
 * nothing said here reaches the database or a log.
 */
@Injectable()
export class RoomChatService {
  private readonly rooms = new Map<string, OpenRoom>();

  constructor(
    @Inject(LIVE_GAME_SESSION_REPOSITORY)
    private readonly sessions: LiveGameSessionRepository,
    private readonly config: ConfigService,
  ) {}

  /** Read each time, and off unless it is exactly `true`. */
  get enabled(): boolean {
    return this.config.get<string>('MINI_CHAT_ENABLED') === 'true';
  }

  /** A seated player's phone; anybody else's is turned away. */
  async join(
    sessionId: string,
    connectionId: string,
    listener: ChatListener,
    /** False when the phone has gone while its seat was being read. */
    here: () => boolean,
  ): Promise<boolean> {
    if (!this.enabled) return false;
    const seated = await this.seatedIn(sessionId);
    if (!seated?.has(listener.participantId) || !here()) return false;
    const room = this.open(sessionId);
    room.chat.seat(seatsOf(seated));
    room.listeners.set(connectionId, listener);
    listener.catchUp(room.chat.recentFor(listener.participantId));
    return true;
  }

  async say(
    sessionId: string,
    connectionId: string,
    input: { to: unknown; text: unknown },
  ): Promise<ChatRefusal | 'sent'> {
    const from = this.rooms.get(sessionId)?.listeners.get(connectionId);
    if (!this.enabled || !from) return 'CHAT_NOT_SEATED';
    // Anything but the two channels is refused, never read as «everybody».
    const { to } = input;
    if (to !== 'all' && to !== 'team') return 'CHAT_TEXT';
    const seated = await this.seatedIn(sessionId);
    // Looked up again: the room can have been left while its seats were read.
    const room = this.rooms.get(sessionId);
    const name = seated?.get(from.participantId)?.name;
    if (!seated || !room || name === undefined) return 'CHAT_NOT_SEATED';
    room.chat.seat(seatsOf(seated));
    const message = room.chat.say(
      { id: randomUUID(), from: from.participantId, name, to },
      input.text,
      Date.now(),
    );
    if (typeof message === 'string') return message;
    for (const listener of room.listeners.values()) {
      if (room.chat.reaches(message, listener.participantId)) {
        listener.hear(message);
      }
    }
    return 'sent';
  }

  leave(sessionId: string, connectionId: string): void {
    const room = this.rooms.get(sessionId);
    if (!room?.listeners.delete(connectionId) || room.listeners.size) return;
    room.forget = setTimeout(
      () => this.rooms.delete(sessionId),
      CHAT_FORGET_MS,
    );
    room.forget.unref?.();
  }

  private open(sessionId: string): OpenRoom {
    const room = this.rooms.get(sessionId) ?? {
      chat: new RoomChat(),
      listeners: new Map<string, ChatListener>(),
    };
    clearTimeout(room.forget);
    this.rooms.set(sessionId, room);
    return room;
  }

  /** The players of a room with no TV, as they sit now. */
  private async seatedIn(
    sessionId: string,
  ): Promise<Map<string, { teamId: string; name: string }> | null> {
    const session = await this.sessions.findById(sessionId);
    if (!session?.onPhonesOnly) return null;
    return new Map(
      session
        .activeTeamPlayers()
        .flatMap(({ id, teamId, displayName }) =>
          teamId ? [[id, { teamId, name: displayName }] as const] : [],
        ),
    );
  }
}

const seatsOf = (seated: ReadonlyMap<string, { teamId: string }>): ChatSeat[] =>
  [...seated].map(([participantId, { teamId }]) => ({ participantId, teamId }));
