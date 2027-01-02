/** Who hears this player: the room, or their own side alone. */
export type VoiceTo = "all" | "team";

export type VoiceReply<T = object> =
  | ({ ok: true } & T)
  | { ok: false; code: string };

export interface HeardVoices {
  /** The relay's offer, when a voice was added: it waits for an answer. */
  sdp?: string;
  /** Whose voice stands at each place of this phone's line. */
  voices: { mid: string; from: string }[];
  /** A voice has not started yet: ask again shortly. */
  more: boolean;
}

/**
 * What the server says unasked. `changed`: a voice came or went. `again`: this
 * phone's line was closed. `elsewhere`: the player is in the call on another
 * phone. `over`: there is no call for this player any more.
 */
export type VoiceNotice = "changed" | "again" | "elsewhere" | "over";

/** The call's greetings, on the session's own socket. No sound passes here. */
export interface VoiceChannel {
  join(): Promise<VoiceReply>;
  publish(voice: {
    sdp: string;
    mids: Record<VoiceTo, string>;
  }): Promise<VoiceReply<{ sdp: string }>>;
  hear(): Promise<VoiceReply<HeardVoices>>;
  answer(sdp: string): Promise<VoiceReply>;
  leave(): void;
  listen(listener: (notice: VoiceNotice) => void): () => void;
}
