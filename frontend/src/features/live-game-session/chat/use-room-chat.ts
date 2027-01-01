"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useLiveSession } from "../hooks/live-session-context";
import { isOnePlayerASide, seated } from "../hooks/one-player-a-side";
import type { LiveSessionSnapshot } from "../model";
import type { ChatMessage, ChatSent, ChatTo } from "./chat-channel";

/** Until this socket is subscribed, the server refuses. */
const JOIN_AGAIN_MS = 600;
/** How long a new message stands in the strip. */
export const CHAT_SHOWN_MS = 3_200;
/** As many as the server keeps. */
const KEPT = 100;

export interface RoomChat {
  me: string;
  players: LiveSessionSnapshot["participants"];
  teams: LiveSessionSnapshot["teams"];
  /** Two teams: a player can speak to their own alone. */
  hasTeams: boolean;
  messages: ChatMessage[];
  /** Said since the sheet was last on each side of it. */
  unread: Record<ChatTo, number>;
  /** The one standing in the strip now. */
  latest: ChatMessage | undefined;
  open: boolean;
  setOpen: (open: boolean) => void;
  to: ChatTo;
  setTo: (to: ChatTo) => void;
  send: (text: string) => Promise<ChatSent>;
}

const NONE: Record<ChatTo, number> = { all: 0, team: 0 };

/**
 * The room's chat on this player's phone; nothing while it is switched off, or
 * while the player is alone in the room.
 */
export function useRoomChat(
  me: LiveSessionSnapshot["participants"][number] | undefined,
): RoomChat | undefined {
  const { snapshot, chat, connectionEpoch } = useLiveSession();
  const [joined, setJoined] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [unread, setUnread] = useState(NONE);
  const [latest, setLatest] = useState<ChatMessage>();
  const [open, setOpenNow] = useState(false);
  const [channel, setChannel] = useState<ChatTo>("all");

  const id = me?.id;
  const teamId = me?.teamId;
  const hasTeams = !isOnePlayerASide(snapshot);
  const to = hasTeams ? channel : "all";
  // What the listener reads: it outlives the render that made it.
  const view = useRef({ open, to });
  view.current = { open, to };
  const known = useRef<Set<string>>();
  const lastUnread = useRef<ChatTo>();

  // Another side is another talk: what was read on the first is put away, and
  // the server says what this side may read.
  const side = useRef(teamId);
  useEffect(() => {
    if (side.current === teamId) return;
    side.current = teamId;
    known.current = undefined;
    setMessages((kept) => kept.filter((message) => message.to === "all"));
    setUnread((count) => ({ ...count, team: 0 }));
    setLatest(undefined);
  }, [teamId]);

  useEffect(() => {
    if (!chat || !id || !teamId) return;
    let again: ReturnType<typeof setInterval> | undefined;
    const settle = () => clearInterval(again);
    const isNew = (message: ChatMessage) =>
      message.from !== id &&
      !(view.current.open && view.current.to === message.to);
    const unlisten = chat.listen((event, payload) => {
      if (event === "chat:off") {
        settle();
        setJoined(false);
      } else if (event === "chat:recent") {
        settle();
        const recent = payload as ChatMessage[];
        // What was said while this phone slept is unread; what was said before
        // it first came in is not.
        const before = known.current;
        const missed = before
          ? recent.filter(
              (message) => !before.has(message.id) && isNew(message),
            )
          : [];
        known.current = new Set(recent.map((message) => message.id));
        setMessages(recent);
        setUnread((count) => tally(count, missed));
        setJoined(true);
      } else if (event === "chat:message") {
        const message = payload as ChatMessage;
        if (known.current?.has(message.id)) return;
        known.current?.add(message.id);
        setMessages((kept) => [...kept, message].slice(-KEPT));
        if (!isNew(message)) return;
        lastUnread.current = message.to;
        setUnread((count) => tally(count, [message]));
        if (!view.current.open) setLatest(message);
      }
    });
    chat.join();
    again = setInterval(() => chat.join(), JOIN_AGAIN_MS);
    return () => {
      settle();
      unlisten();
    };
  }, [chat, id, teamId, connectionEpoch]);

  useEffect(() => {
    if (!latest) return;
    const timer = setTimeout(() => setLatest(undefined), CHAT_SHOWN_MS);
    return () => clearTimeout(timer);
  }, [latest]);

  const setTo = useCallback((next: ChatTo) => {
    setChannel(next);
    setUnread((count) => ({ ...count, [next]: 0 }));
  }, []);
  const setOpen = useCallback(
    (next: boolean) => {
      setOpenNow(next);
      setLatest(undefined);
      // Opened by a number: it opens where that message is.
      if (next) setTo(lastUnread.current ?? view.current.to);
      lastUnread.current = undefined;
    },
    [setTo],
  );
  const send = useCallback(
    async (text: string): Promise<ChatSent> =>
      (await chat?.send({ to, text })) ?? { ok: false, code: "NO_ANSWER" },
    [chat, to],
  );

  const players = snapshot ? seated(snapshot) : [];
  if (!joined || !id || !snapshot || players.length < 2) return undefined;
  return {
    me: id,
    players,
    teams: snapshot.teams,
    hasTeams,
    messages,
    unread,
    latest,
    open,
    setOpen,
    to,
    setTo,
    send,
  };
}

const tally = (count: Record<ChatTo, number>, messages: ChatMessage[]) =>
  messages.reduce(
    (sum, { to }) => ({ ...sum, [to]: sum[to] + 1 }),
    count,
  );
