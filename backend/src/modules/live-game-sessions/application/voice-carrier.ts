export const VOICE_CARRIER = Symbol('VOICE_CARRIER');

/** One speaker's sound, as the carrier knows it. */
export interface CarriedVoice {
  session: string;
  track: string;
}

/** What came of asking for one voice: its place in the line, or none yet. */
export interface VoicePull extends CarriedVoice {
  mid?: string;
}

/**
 * Who relays the sound of a call. Every phone has one line to it and none to
 * another phone. Only this server speaks to it: a phone is given descriptions
 * of its own line, and nothing that opens another.
 */
export interface VoiceCarrier {
  /** False while its keys are missing: there is no call then. */
  readonly ready: boolean;
  open(): Promise<string>;
  /** The phone's own sound goes in, each line from its place in `offer`. */
  publish(
    session: string,
    offer: string,
    lines: readonly { mid: string; track: string }[],
  ): Promise<string>;
  /** Others' sound comes out, once the phone has answered `offer`. */
  pull(
    session: string,
    voices: readonly CarriedVoice[],
  ): Promise<{ offer?: string; pulls: VoicePull[] }>;
  answer(session: string, answer: string): Promise<void>;
  /** At once, without asking the phone. Rejects unless all of them closed. */
  close(session: string, mids: readonly string[]): Promise<void>;
}
