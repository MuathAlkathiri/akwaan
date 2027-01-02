/** A call goes on this long at most, whatever its phones do. */
export const VOICE_CALL_MS = 3 * 60 * 60_000;
/** Calls held at once by this server. */
export const VOICE_ROOMS = 200;
/** A phone starts its call again after a lost network; a loop of it is not one. */
export const VOICE_PLAYER_PACE = { burst: 10, refillMs: 20_000 };
export const VOICE_ROOM_PACE = { burst: 40, refillMs: 5_000 };
/** What a phone asks inside its call: a voice that came, one that went. */
export const VOICE_ASK_PACE = { burst: 40, refillMs: 1_000 };

export interface VoicePace {
  burst: number;
  refillMs: number;
}

/** So many at once, then one every while. */
export class PaceKeeper {
  private readonly kept = new Map<string, { left: number; at: number }>();

  allows(key: string, { burst, refillMs }: VoicePace, now: number): boolean {
    const last = this.kept.get(key) ?? { left: burst, at: now };
    const left = Math.min(burst, last.left + (now - last.at) / refillMs);
    this.kept.set(key, { left: left < 1 ? left : left - 1, at: now });
    return left >= 1;
  }
}

/**
 * A player speaks on two lines and only one of them carries their voice at a
 * time: `all` for the room, `team` for their own side. The other is silence.
 */
export type VoiceLine = 'all' | 'team';

interface Seat {
  participantId: string;
  teamId: string;
}

/**
 * The lines of `speaker` that `listener` is ever given. A rival is never given
 * `team`, so what is said there cannot reach them whatever their phone does.
 */
export function linesFor(listener: Seat, speaker: Seat): VoiceLine[] {
  if (listener.participantId === speaker.participantId) return [];
  return speaker.teamId === listener.teamId ? ['all', 'team'] : ['all'];
}

/** With a friend who is far away there is one call for everybody, and no sides. */
export function farLinesFor(listener: Seat, speaker: Seat): VoiceLine[] {
  return listener.participantId === speaker.participantId ? [] : ['all'];
}

const SDP_LONGEST = 64_000;

/**
 * A phone's half of the greeting: sound and nothing else, so the call cannot be
 * used to carry pictures or files.
 */
export function voiceSdpOf(raw: unknown): string | null {
  if (
    typeof raw !== 'string' ||
    raw.length > SDP_LONGEST ||
    !raw.startsWith('v=0')
  ) {
    return null;
  }
  const media = raw.match(/^m=.*$/gm) ?? [];
  return media.length && media.every((line) => line.startsWith('m=audio '))
    ? raw
    : null;
}

/** The places in `sdp` a phone says its two lines are at, if they are there. */
export function voiceMidsOf(
  sdp: string,
  raw: unknown,
): Record<VoiceLine, string> | null {
  const { all, team } = (raw && typeof raw === 'object' ? raw : {}) as Record<
    string,
    unknown
  >;
  const mids = new Set(
    [...sdp.matchAll(/^a=mid:(\S+)/gm)].map(([, mid]) => mid),
  );
  return typeof all === 'string' &&
    typeof team === 'string' &&
    all !== team &&
    mids.has(all) &&
    mids.has(team)
    ? { all, team }
    : null;
}
