export type ChatTo = "all" | "team";

export interface ChatMessage {
  id: string;
  /** The participant who said it. */
  from: string;
  name: string;
  to: ChatTo;
  text: string;
}

export type ChatSent = { ok: true } | { ok: false; code: string };
export type ChatListener = (event: string, payload: unknown) => void;

/** The room's chat, on the session's own socket. */
export interface ChatChannel {
  join(): void;
  send(message: { to: ChatTo; text: string }): Promise<ChatSent>;
  listen(listener: ChatListener): () => void;
}

/** The server's own limit. */
export const CHAT_MAX_LENGTH = 120;
