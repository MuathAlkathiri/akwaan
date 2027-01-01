"use client";

import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
} from "react";
import look from "@/components/look/look.module.css";
import { teamIdentityOf } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PlayerAvatar } from "../match/components/stage/player-badge";
import { useKeyboardView } from "../match/components/stage/question-frame";
import { CHAT_MAX_LENGTH, type ChatMessage, type ChatTo } from "./chat-channel";
import { VoiceMute, VoiceTo } from "../voice/voice-controls";
import { useRoomVoice } from "../voice/use-voice-call";
import type { LiveSessionSnapshot } from "../model";
import type { RoomChat } from "./use-room-chat";
import styles from "./chat.module.css";

const QUICK = ["😂", "كفو", "حظ", "وش هذا؟", "بسرعة"];

/** Who is in the room, and on which side. */
type Room = Pick<LiveSessionSnapshot, "teams"> & {
  players: LiveSessionSnapshot["participants"];
};

function Face({
  room,
  id,
  size,
  talking = false,
}: {
  room: Room;
  id: string;
  size: number;
  talking?: boolean;
}) {
  const player = room.players.find((one) => one.id === id);
  return (
    <PlayerAvatar
      avatarKey={player?.avatarKey}
      slot={teamIdentityOf(player?.teamId ?? "", room.teams).slot}
      size={size}
      ring={2}
      className={cn(styles.face, talking && styles.talking)}
    />
  );
}

/**
 * The row under the score: who is here and who is talking, the player's own
 * voice, and the way to the chat. A new message takes the faces' place for a
 * moment, and never any of the question's.
 */
export function RoomStrip({ room, chat }: { room: Room; chat?: RoomChat }) {
  const voice = useRoomVoice();
  const latest = chat?.latest;
  const count = chat ? chat.unread.all + chat.unread.team : 0;
  return (
    <div data-testid="chat-strip" className={styles.strip}>
      <div
        className={styles.faces}
        data-many={voice && room.players.length > 4 ? "true" : undefined}
        aria-live="polite"
      >
        {latest ? (
          <p key={latest.id} data-testid="chat-latest" className={styles.latest}>
            <Face room={room} id={latest.from} size={32} />
            <span className="sr-only">{latest.name}: </span>
            <span dir="auto">{latest.text}</span>
          </p>
        ) : (
          room.players.map((player) => (
            <Face
              key={player.id}
              room={room}
              id={player.id}
              size={32}
              talking={voice?.talking.has(player.id) ?? false}
            />
          ))
        )}
      </div>
      {!latest && <VoiceTo />}
      <VoiceMute />
      {chat && (
        <button
          type="button"
          data-testid="chat-open"
          aria-haspopup="dialog"
          onClick={() => chat.setOpen(true)}
          className={styles.openButton}
        >
          المحادثة
          {count > 0 && <Count value={count} />}
        </button>
      )}
    </div>
  );
}

function Count({ value }: { value: number }) {
  return (
    <span data-testid="chat-unread" className={cn(styles.count, "akwaan-numeral")}>
      {value > 99 ? 99 : value}
    </span>
  );
}

const TABS: readonly (readonly [ChatTo, string])[] = [
  ["all", "الكل"],
  ["team", "فريقي بس"],
];

/** The chat itself, over the lower part of the phone. */
export function ChatSheet({ chat }: { chat: RoomChat }) {
  const { view, onFocus, onBlur } = useKeyboardView();
  const sheet = useRef<HTMLElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [refused, setRefused] = useState<string>();
  const shown = chat.messages.filter((message) => message.to === chat.to);
  const last = shown.at(-1)?.id;
  const { setOpen } = chat;

  // The button that opened it gets the focus back; the field does not take it,
  // so the keyboard comes only when it is asked for.
  useEffect(() => {
    const before = document.activeElement;
    sheet.current?.focus({ preventScroll: true });
    return () => {
      if (before instanceof HTMLElement && before.isConnected) before.focus();
    };
  }, []);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [setOpen]);
  useLayoutEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [last, chat.to, view?.height]);

  const send = async (said: string, typed: boolean) => {
    if (sending || !said.trim()) return;
    setSending(true);
    setRefused(undefined);
    const answer = await chat.send(said);
    setSending(false);
    if (!answer.ok) {
      setRefused(
        answer.code === "CHAT_TOO_FAST"
          ? "ما انرسلت، جرّب بعد شوي"
          : "ما انرسلت",
      );
    } else if (typed) {
      // What was written while it was on its way stays.
      setText((now) => (now === said ? "" : now));
    }
  };

  return (
    <div
      data-testid="chat-layer"
      {...(view ? { "data-keyboard": "open" } : {})}
      className={styles.layer}
      style={view ? { top: view.top, height: view.height } : undefined}
      onFocus={onFocus}
      onBlur={onBlur}
      onClick={(event) => {
        if (event.target === event.currentTarget) setOpen(false);
      }}
    >
      <section
        ref={sheet}
        role="dialog"
        aria-modal="true"
        aria-label="المحادثة"
        tabIndex={-1}
        data-testid="chat-sheet"
        className={cn(look.light, styles.sheet)}
      >
        <header className={styles.top}>
          <h2>المحادثة</h2>
          <VoiceMute {...(styles.mute ? { className: styles.mute } : {})} />
          <button
            type="button"
            data-testid="chat-close"
            onClick={() => setOpen(false)}
          >
            ارجع للعبة
          </button>
        </header>
        {chat.hasTeams && (
          <div className={styles.tabs}>
            {TABS.map(([to, label]) => (
              <button
                key={to}
                type="button"
                data-testid={`chat-to-${to}`}
                aria-pressed={chat.to === to}
                onClick={() => chat.setTo(to)}
              >
                {label}
                {chat.to !== to && chat.unread[to] > 0 && (
                  <Count value={chat.unread[to]} />
                )}
              </button>
            ))}
          </div>
        )}
        <div
          ref={log}
          role="log"
          data-testid="chat-log"
          className={styles.log}
        >
          {shown.map((message) => (
            <Bubble key={message.id} chat={chat} message={message} />
          ))}
        </div>
        {refused && (
          <p role="alert" className={styles.refused}>
            {refused}
          </p>
        )}
        <div className={styles.quick}>
          {QUICK.map((words) => (
            <button
              key={words}
              type="button"
              disabled={sending}
              onClick={() => void send(words, false)}
            >
              {words}
            </button>
          ))}
        </div>
        <form
          className={styles.write}
          onSubmit={(event) => {
            event.preventDefault();
            void send(text, true);
          }}
        >
          <input
            data-testid="chat-input"
            value={text}
            maxLength={CHAT_MAX_LENGTH}
            placeholder="اكتب"
            aria-label="رسالتك"
            autoComplete="off"
            enterKeyHint="send"
            dir="auto"
            onChange={(event) => setText(event.target.value)}
          />
          <button
            type="submit"
            data-testid="chat-send"
            // The keyboard stays for the next one.
            onPointerDown={(event) => event.preventDefault()}
          >
            أرسل
          </button>
        </form>
      </section>
    </div>
  );
}

function Bubble({ chat, message }: { chat: RoomChat; message: ChatMessage }) {
  const mine = message.from === chat.me;
  const player = chat.players.find((one) => one.id === message.from);
  const { slot } = teamIdentityOf(player?.teamId ?? "", chat.teams);
  return (
    <div
      data-testid="chat-message"
      data-mine={mine}
      className={styles.bubble}
      style={
        { "--chat-team": `hsl(var(--team-${slot}-base))` } as CSSProperties
      }
    >
      {!mine && <Face room={chat} id={message.from} size={32} />}
      <p>
        {!mine && (
          <small>
            <bdi>{player?.displayName ?? message.name}</bdi>
          </small>
        )}
        <span dir="auto">{message.text}</span>
      </p>
    </div>
  );
}
