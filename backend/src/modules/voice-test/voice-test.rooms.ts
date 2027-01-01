import { randomInt } from 'crypto';

export const VOICE_TEST_ROOMS = 20;
export const VOICE_TEST_PHONES = 4;
/** An offer with sound alone is about 3 KB. */
export const VOICE_TEST_MESSAGE_CHARS = 16_000;
const MESSAGES_IN_A_ROW = 120;
const MESSAGE_REFILL_MS = 50;

const LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const ROOM = /^[a-hjkmnp-z2-9]{8}$/;
const PHONE = /^[\w-]{8,64}$/;

export interface VoiceTestSeat {
  /** The connection's own id: how one phone addresses another. */
  id: string;
  /** 1 to 4, the same on every phone: «جوال 2». */
  number: number;
}

interface Held extends VoiceTestSeat {
  phone: string;
  room: string;
  left: number;
  at: number;
}

export type VoiceTestJoin =
  | {
      ok: true;
      room: string;
      you: VoiceTestSeat;
      others: VoiceTestSeat[];
      /** This phone's older connection, which gave its seat up. */
      replaced?: string;
    }
  | { ok: false; code: 'FULL' | 'BAD_REQUEST' };

/**
 * Who stands in which test room. In memory only, and it never sees sound: the
 * phones talk to each other, and only their greetings pass through here.
 */
export class VoiceTestRooms {
  private readonly rooms = new Map<string, Map<string, Held>>();
  private readonly seats = new Map<string, Held>();

  join(id: string, body: unknown, now = Date.now()): VoiceTestJoin {
    const { room: asked, phone } = (body ?? {}) as Record<string, unknown>;
    if (
      this.seats.has(id) ||
      typeof phone !== 'string' ||
      !PHONE.test(phone) ||
      (asked !== undefined && (typeof asked !== 'string' || !ROOM.test(asked)))
    ) {
      return { ok: false, code: 'BAD_REQUEST' };
    }
    const room = asked ?? newRoom();
    // A phone that slept comes back before its old connection is known dead.
    const replaced = [...(this.rooms.get(room)?.values() ?? [])].find(
      (seat) => seat.phone === phone,
    )?.id;
    if (replaced) this.leave(replaced);
    const inside = this.rooms.get(room) ?? new Map<string, Held>();
    if (
      inside.size >= VOICE_TEST_PHONES ||
      (!inside.size && this.rooms.size >= VOICE_TEST_ROOMS)
    ) {
      return { ok: false, code: 'FULL' };
    }
    const others = [...inside.values()].map(shown);
    const taken = new Set(others.map(({ number }) => number));
    const number = [1, 2, 3, 4].find((free) => !taken.has(free))!;
    const seat = { id, number, phone, room, left: MESSAGES_IN_A_ROW, at: now };
    inside.set(id, seat);
    this.rooms.set(room, inside);
    this.seats.set(id, seat);
    return {
      ok: true,
      room,
      you: shown(seat),
      others,
      ...(replaced ? { replaced } : {}),
    };
  }

  /** The message as it may be passed on, or nothing when it may not. */
  relay(
    from: string,
    body: unknown,
    now = Date.now(),
  ): { to: string; kind: string; value: string } | undefined {
    const seat = this.seats.get(from);
    if (!seat || !withinRate(seat, now)) return undefined;
    const { to, kind, value } = (body ?? {}) as Record<string, unknown>;
    if (
      typeof to !== 'string' ||
      to === from ||
      this.seats.get(to)?.room !== seat.room ||
      (kind !== 'description' && kind !== 'candidate') ||
      typeof value !== 'string' ||
      value.length > VOICE_TEST_MESSAGE_CHARS
    ) {
      return undefined;
    }
    return { to, kind, value };
  }

  /** Empties the seat, and says who is still there to be told. */
  leave(id: string): string[] {
    const seat = this.seats.get(id);
    if (!seat) return [];
    this.seats.delete(id);
    const inside = this.rooms.get(seat.room)!;
    inside.delete(id);
    if (!inside.size) this.rooms.delete(seat.room);
    return [...inside.keys()];
  }
}

const shown = ({ id, number }: VoiceTestSeat): VoiceTestSeat => ({
  id,
  number,
});

const newRoom = () =>
  Array.from({ length: 8 }, () => LETTERS[randomInt(LETTERS.length)]).join('');

function withinRate(seat: Held, now: number): boolean {
  seat.left = Math.min(
    MESSAGES_IN_A_ROW,
    seat.left + (now - seat.at) / MESSAGE_REFILL_MS,
  );
  seat.at = now;
  if (seat.left < 1) return false;
  seat.left -= 1;
  return true;
}
