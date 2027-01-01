import { mentionsIsrael } from '../../world-content/domain/banned-mentions.policy';

export const CHAT_MAX_LENGTH = 120;
/** What a phone that comes in, or comes back, is given of the room's talk. */
export const CHAT_KEPT = 50;
/** Five at once, then one every second and a half. */
export const CHAT_BURST = 5;
export const CHAT_REFILL_MS = 1_500;

export type ChatChannel = 'all' | 'team';

/** Somebody seated in the room now, and the side they are on. */
export interface ChatSeat {
  participantId: string;
  teamId: string;
}

export interface ChatMessage {
  /** Random: a count would tell one team how much the other is talking. */
  id: string;
  from: string;
  name: string;
  to: ChatChannel;
  text: string;
}

export type ChatRefusal = 'CHAT_TEXT' | 'CHAT_TOO_FAST' | 'CHAT_NOT_SEATED';

/**
 * One line of plain text, or nothing when it may not be sent. What could break
 * the line or turn it around (new lines, control and direction marks) is taken
 * out; markup is left as the characters it is, and is drawn as text.
 */
export function chatTextOf(raw: unknown): string | null {
  // Cut long before the rules below, so a huge message costs nothing to read.
  if (typeof raw !== 'string' || raw.length > CHAT_MAX_LENGTH * 10) return null;
  const text = raw
    .replace(/[\p{Cc}\u2028\u2029]+/gu, ' ')
    .replace(/[\u061C\u200B\u200E\u200F\u202A-\u202E\u2060-\u2069\uFEFF]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!text || text.length > CHAT_MAX_LENGTH) return null;
  return mentionsIsrael(text) ? null : text;
}

/**
 * The talk of one room, in memory only: it is written nowhere and goes with the
 * room. Who may read a message is decided here and nowhere else.
 */
export class RoomChat {
  private readonly kept: {
    message: ChatMessage;
    teamId: string;
    order: number;
  }[] = [];
  private order = 0;
  /** Each player's side, and the first message they may read of its own talk. */
  private readonly sides = new Map<string, { teamId: string; from: number }>();
  private readonly pace = new Map<string, { left: number; at: number }>();

  /**
   * Who sits where now. A player who changed sides reads the new side's talk
   * from then on, so nobody crosses over for a look and goes back.
   */
  seat(seats: readonly ChatSeat[]): void {
    for (const { participantId, teamId } of seats) {
      const side = this.sides.get(participantId);
      if (side?.teamId === teamId) continue;
      this.sides.set(participantId, {
        teamId,
        from: side ? this.order : 0,
      });
    }
    const seated = new Set(seats.map((seat) => seat.participantId));
    for (const participantId of this.sides.keys()) {
      if (seated.has(participantId)) continue;
      this.sides.delete(participantId);
      this.pace.delete(participantId);
    }
  }

  say(
    input: { id: string; from: string; name: string; to: ChatChannel },
    raw: unknown,
    now: number,
  ): ChatMessage | ChatRefusal {
    const side = this.sides.get(input.from);
    if (!side) return 'CHAT_NOT_SEATED';
    if (!this.withinPace(input.from, now)) return 'CHAT_TOO_FAST';
    const text = chatTextOf(raw);
    if (!text) return 'CHAT_TEXT';
    const message = { ...input, text };
    this.kept.push({ message, teamId: side.teamId, order: this.order++ });
    if (this.kept.length > CHAT_KEPT * 2) this.trim();
    return message;
  }

  /** What this player may read of what was said, oldest first. */
  recentFor(participantId: string): ChatMessage[] {
    const side = this.sides.get(participantId);
    if (!side) return [];
    return this.kept
      .filter(
        ({ message, teamId, order }) =>
          message.to === 'all' ||
          (teamId === side.teamId && order >= side.from),
      )
      .map(({ message }) => message)
      .slice(-CHAT_KEPT);
  }

  /** Whether this player may read a message said just now. */
  reaches(message: ChatMessage, participantId: string): boolean {
    const reader = this.sides.get(participantId);
    if (!reader) return false;
    return (
      message.to === 'all' ||
      reader.teamId === this.sides.get(message.from)?.teamId
    );
  }

  /** The oldest go, whoever they were for. */
  private trim(): void {
    this.kept.splice(0, this.kept.length - CHAT_KEPT * 2);
  }

  private withinPace(participantId: string, now: number): boolean {
    const last = this.pace.get(participantId) ?? { left: CHAT_BURST, at: now };
    const left = Math.min(
      CHAT_BURST,
      last.left + (now - last.at) / CHAT_REFILL_MS,
    );
    this.pace.set(participantId, { left: left < 1 ? left : left - 1, at: now });
    return left >= 1;
  }
}
