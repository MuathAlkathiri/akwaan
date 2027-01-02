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
 * phone, or the room's place in it went to another one. `over`: there is no call for this player any more.
 */
export type VoiceNotice = "changed" | "again" | "elsewhere" | "over";

/** The call of a match with a TV: is there a far friend, and the room's phone. */
export interface FarCallState {
  open: boolean;
  phone?: string;
}

/** The call's greetings, on the session's own socket. No sound passes here. */
export interface VoiceChannel {
  /** `take`: in place of the room's phone that is in the call now. */
  join(how?: { take: boolean }): Promise<VoiceReply>;
  publish(voice: {
    sdp: string;
    mids: Record<VoiceTo, string>;
  }): Promise<VoiceReply<{ sdp: string }>>;
  hear(): Promise<VoiceReply<HeardVoices>>;
  answer(sdp: string): Promise<VoiceReply>;
  leave(): void;
  listen(listener: (notice: VoiceNotice) => void): () => void;
  /** In a match with a TV. `token`: the far link this phone came by. */
  room?(token?: string): Promise<VoiceReply<FarCallState & { far: boolean }>>;
  listenRoom?(listener: (call: FarCallState) => void): () => void;
}
