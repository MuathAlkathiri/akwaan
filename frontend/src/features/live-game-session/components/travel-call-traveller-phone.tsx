"use client";

import { useEffect, useRef, useState } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import type { TeamSlot } from "@/lib/team-identity";
import { cn } from "@/lib/utils";
import { PhoneFrameBody } from "../match/components/stage/phone-frame";
import { RingTimer } from "../match/components/stage/ring-timer";
import {
  TRAVEL_CALL_FINISH_COMMAND,
  TRAVEL_CALL_MAX_MESSAGES,
  TRAVEL_CALL_MESSAGE_COMMAND,
  TRAVEL_CALL_PHOTO_COMMAND,
  travelCallBlockedLines,
  travelCallMessageDraft,
  travelCallMessagesLeftLine,
  type TravelCallTraveller,
} from "../match/travel-call.presentation";
import { personPhrase } from "../match/person-phrases";
import type { GameplayCommandDelivery } from "../hooks/live-session-context";
import { STALE_REVISION_CODES } from "../realtime/live-session-socket";
import { useVisibleViewport } from "./la-tahriqha-phone-screen";
import {
  TRAVEL_CALL_BLOCKED,
  TravelCallBubble,
  TravelCallCross,
  TravelCallEnvelope,
} from "./travel-call-parts";
import { TravelCallStill } from "./travel-call-phone-screen";
import styles from "./travel-call.module.css";

/** How long a command that did not arrive waits before it is sent again. */
const AGAIN_MS = 800;

/** How long a photo may be on its way before another try is offered. */
const PHOTO_SLOW_MS = 6_000;

/** The visible height under which the short layout is drawn. */
const SHORT_VIEWPORT = 520;

type Outcome = Parameters<GameplayCommandDelivery["onOutcome"]>[0];

const arrivedLate = (outcome: Outcome) =>
  outcome.status === "rejected" && STALE_REVISION_CODES.includes(outcome.code);

/** A message on its way, or one nothing came back about. */
interface Sending {
  /** The same for every send of it, so it can neither arrive nor cost twice. */
  commandId: string;
  /** What the server was sent, and what the box said then. */
  text: string;
  typed: string;
  /** How many had got through when it left. */
  after: number;
  status: "sent" | "accepted" | "unknown";
  /** The runtime's revision once the server had answered. */
  revision?: number;
}

/**
 * The traveller's phone: the photo nobody else sees, the words to stay away
 * from, and five short messages. It never holds the map.
 *
 * Whether a message got through is read from the server's own list, never from
 * the acknowledgement alone: a message with a forbidden word is acknowledged
 * too, and has to stay in the box to be changed.
 *
 * One of these lives for one round, so a new round starts with an empty box.
 */
export function TravelCallTravellerPhone({
  question,
  traveller,
  photo,
  messages,
  slot,
  timer,
  phase,
  locked,
  connected,
  revision,
  solo,
  onCommand,
}: {
  /** What their team is asked: a country, or the exact spot in the photo. */
  question: string;
  traveller: TravelCallTraveller;
  photo?: string;
  messages: readonly string[];
  slot: TeamSlot;
  timer?: { seconds: number; fraction: number };
  phase: "briefing" | "playing";
  locked: boolean;
  connected: boolean;
  revision: number;
  /** They write to رائد, one against one: who the other player is. */
  solo?: { waitingFor: string };
  /** Throws when there is no connection to send on. */
  onCommand: (
    commandType: string,
    payload: Record<string, string>,
    onOutcome: GameplayCommandDelivery["onOutcome"],
    commandId?: string,
  ) => void;
}) {
  const { blocked, forbidden, messagesLeft } = traveller;
  // A command sent again later goes with the newest revision, not with the one
  // this screen had when it was first pressed.
  const command = useRef(onCommand);
  command.current = onCommand;
  const viewport = useVisibleViewport();
  const [focused, setFocused] = useState(false);

  // ── The photo ────────────────────────────────────────────────────────────
  const [attempt, setAttempt] = useState(0);
  const [photoState, setPhotoState] = useState<"loading" | "shown" | "failed">(
    "loading",
  );
  // A photo that hangs says nothing, neither loaded nor failed.
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!photo || photoState !== "loading") return;
    const id = window.setTimeout(() => setSlow(true), PHOTO_SLOW_MS);
    return () => {
      window.clearTimeout(id);
      setSlow(false);
    };
  }, [photo, photoState, attempt]);
  // `told` is the photo load the server knows of: once is enough for each.
  const told = useRef<number>();
  const [tellAgain, setTellAgain] = useState(0);
  const timers = useRef(new Set<number>());
  useEffect(() => {
    const running = timers.current;
    return () => running.forEach((id) => window.clearTimeout(id));
  }, []);
  const later = (run: () => void) => {
    const id = window.setTimeout(() => {
      timers.current.delete(id);
      run();
    }, AGAIN_MS);
    timers.current.add(id);
  };
  const tellReady = useRef<() => void>();
  tellReady.current = () => {
    const again = () =>
      later(() => {
        told.current = undefined;
        setTellAgain((count) => count + 1);
      });
    told.current = attempt;
    try {
      command.current(TRAVEL_CALL_PHOTO_COMMAND, {}, (outcome) => {
        if (outcome.status === "unknown" || arrivedLate(outcome)) again();
      });
    } catch {
      again();
    }
  };
  // The clock waits for this. Once it runs, only a photo that had failed is
  // still worth a word.
  const worthTelling = phase === "briefing" || attempt > 0;
  useEffect(() => {
    if (photoState !== "shown" || !worthTelling || !connected) return;
    if (told.current === attempt) return;
    tellReady.current?.();
  }, [photoState, worthTelling, connected, attempt, tellAgain]);

  // ── The box ──────────────────────────────────────────────────────────────
  const [text, setText] = useState(blocked?.text ?? "");
  const [sending, setSending] = useState<Sending>();
  if (sending) {
    const landed = messages.slice(sending.after).includes(sending.text);
    // Sent twice within a breath is one message, already in the list.
    const repeated =
      sending.status === "accepted" &&
      messages[messages.length - 1] === sending.text;
    const answered =
      sending.status === "accepted" &&
      (sending.revision === undefined || revision >= sending.revision);
    if (landed || (answered && repeated)) {
      setSending(undefined);
      // What was typed while it was on its way stays.
      setText((now) =>
        now.startsWith(sending.typed)
          ? now.slice(sending.typed.length).trimStart()
          : now,
      );
    } else if (answered) {
      setSending(undefined);
    }
  }
  const onItsWay = sending !== undefined && sending.status !== "unknown";
  const tidy = text.trim().replace(/\s+/g, " ");
  const canSend =
    phase === "playing" && connected && !onItsWay && tidy.length > 0;
  const deliver = (message: Sending) => {
    const now = (change: Partial<Sending> | undefined) =>
      setSending((current) =>
        current === undefined ||
        current.text !== message.text ||
        current.after !== message.after
          ? current
          : change && { ...current, ...change },
      );
    try {
      command.current(
        TRAVEL_CALL_MESSAGE_COMMAND,
        { text: message.text },
        (outcome) => {
          if (outcome.status === "accepted") {
            now({
              status: "accepted",
              ...(outcome.runtimeRevision === undefined
                ? {}
                : { revision: outcome.runtimeRevision }),
            });
          } else if (arrivedLate(outcome)) {
            later(() => deliver(message));
          } else {
            now(
              outcome.status === "unknown" ? { status: "unknown" } : undefined,
            );
          }
        },
        message.commandId,
      );
    } catch {
      now({ status: "unknown" });
    }
  };
  const submit = () => {
    if (!canSend) return;
    const message: Sending = {
      // Pressed again after silence, it is still the first one.
      commandId:
        sending?.text === tidy ? sending.commandId : crypto.randomUUID(),
      text: tidy,
      typed: text,
      after: messages.length,
      status: "sent",
    };
    setSending(message);
    deliver(message);
  };

  // ── «خلصت» ───────────────────────────────────────────────────────────────
  const [finishing, setFinishing] = useState(false);
  const finish = useRef<() => void>();
  finish.current = () => {
    setFinishing(true);
    try {
      command.current(TRAVEL_CALL_FINISH_COMMAND, {}, (outcome) => {
        if (outcome.status === "accepted") return;
        if (arrivedLate(outcome)) later(() => finish.current?.());
        else setFinishing(false);
      });
    } catch {
      setFinishing(false);
    }
  };

  // ── The screen ───────────────────────────────────────────────────────────
  const writes = !locked && messagesLeft > 0;
  const lines =
    writes && blocked
      ? travelCallBlockedLines(blocked, Boolean(solo))
      : undefined;
  // The keyboard is up when what can be seen is well short of the page.
  const keyboardUp =
    writes && focused && viewport.height < viewport.layoutHeight - 80;
  const short = viewport.height < SHORT_VIEWPORT;
  const list = useRef<HTMLUListElement>(null);
  const count = messages.length;
  const alerted = lines?.[0];
  useEffect(() => {
    const element = list.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [count, alerted, short]);

  return (
    // The same elements with the keyboard up or down, so opening it never takes
    // the box away from under the finger. Up, the screen is held to exactly the
    // part of the page the keyboard leaves.
    <div
      data-testid="travel-call-traveller-phone"
      data-keyboard={keyboardUp}
      className={cn(
        "flex flex-col bg-[var(--look-cream)]",
        keyboardUp ? "fixed inset-x-0 z-50" : "min-h-0 flex-1",
      )}
      style={
        keyboardUp
          ? { top: viewport.offsetTop, height: viewport.height }
          : undefined
      }
    >
      <PhoneFrameBody>
        <main
          className={cn(
            "box-border flex min-h-0 flex-1 flex-col px-[18px]",
            short ? "gap-1.5 pb-1.5 pt-1.5" : "gap-2.5 pb-3",
            styles.traveller,
          )}
        >
          <div
            data-testid="travel-call-photo"
            className={cn(
              "relative box-border min-h-[72px] overflow-hidden rounded-[20px] bg-[var(--look-lavender-soft)]",
              styles.photo,
              keyboardUp || short
                ? "h-[96px] flex-[0_1_96px]"
                : "max-h-[calc((100vw-36px)*0.75)] min-h-[150px] flex-[1_1_180px]",
            )}
          >
            {photo && photoState !== "failed" && (
              // eslint-disable-next-line @next/next/no-img-element -- live media, any host
              <img
                key={attempt}
                src={photo}
                alt="صورة المكان"
                draggable={false}
                onLoad={() => setPhotoState("shown")}
                onError={() => setPhotoState("failed")}
                className="absolute inset-0 block size-full object-cover"
              />
            )}
            {(!photo ||
              photoState === "failed" ||
              (slow && photoState === "loading")) && (
              <button
                type="button"
                disabled={!photo}
                onClick={() => {
                  setAttempt((tries) => tries + 1);
                  setPhotoState("loading");
                  setSlow(false);
                }}
                className="absolute inset-0 flex size-full items-center justify-center bg-[var(--look-lavender-soft)] px-6 text-center font-play text-[19px] font-bold leading-7 text-[color:var(--look-ink)] underline decoration-2 underline-offset-4"
              >
                {photo ? "الصورة ما فتحت، حاول مرة ثانية" : "ما فيه صورة"}
              </button>
            )}
            {/* On the photo, so it costs the messages and the box no height. */}
            <h1
              className={cn(
                "pointer-events-none absolute right-2 top-2 m-0 rounded-xl bg-[var(--look-cream)] px-3 font-normal text-[color:var(--look-ink)] [font-family:var(--look-title-font)]",
                short ? "text-[17px] leading-7" : "text-[21px] leading-[36px]",
              )}
            >
              {question}
            </h1>
            {timer && (
              <span
                className={cn(
                  "pointer-events-none absolute left-2.5",
                  short ? "bottom-2 [zoom:0.7]" : "bottom-3",
                )}
              >
                <RingTimer
                  seconds={timer.seconds}
                  fraction={timer.fraction}
                  size="phone-sm"
                />
              </span>
            )}
          </div>
          <div className={styles.rest}>
            <div
              className={cn(
                "flex flex-none flex-wrap items-center gap-x-[7px] font-bold",
                short
                  ? "gap-y-1 text-[15px] leading-[22px]"
                  : "gap-y-[7px] text-[16px] leading-6",
              )}
            >
              <span id="travel-call-forbidden">لا تكتب</span>
              <ul aria-label="كلمات ممنوعة" className="contents">
                {forbidden.map((word) => {
                  const hit = lines !== undefined && word === blocked?.word;
                  return (
                    <li
                      key={word}
                      data-hit={hit}
                      className={cn(
                        "flex list-none items-center gap-1 rounded-full px-2.5 py-0.5",
                        hit
                          ? TRAVEL_CALL_BLOCKED
                          : "bg-[color-mix(in_srgb,var(--look-wrong)_14%,white)] text-[color:var(--look-wrong)]",
                      )}
                    >
                      {hit && <TravelCallCross size={16} />}
                      <BidiText>{word}</BidiText>
                    </li>
                  );
                })}
              </ul>
            </div>
            <ul
              ref={list}
              aria-label="رسائلك"
              className="m-0 flex min-h-0 flex-[1_1_auto] list-none flex-col gap-[7px] overflow-y-auto p-0"
            >
              {messages.map((message, index) => (
                <TravelCallBubble
                  key={index}
                  className={cn(
                    "px-[13px] text-[17px] leading-[25px]",
                    short ? "py-0.5" : "py-[5px]",
                    index === 0 && "mt-auto",
                  )}
                >
                  {message}
                </TravelCallBubble>
              ))}
            </ul>
            {lines && (
              <div
                role="alert"
                className={cn(
                  "flex flex-none items-center gap-[11px] rounded-2xl px-3 font-bold",
                  TRAVEL_CALL_BLOCKED,
                  short ? "py-1" : "py-[7px]",
                )}
              >
                <TravelCallCross size={short ? 26 : 32} />
                <span className="min-w-0">
                  <span
                    className={cn(
                      "block",
                      short ? "text-[16px] leading-6" : "text-[18px] leading-7",
                    )}
                  >
                    {lines[0]}
                  </span>
                  <span
                    className={cn(
                      "block",
                      short
                        ? "text-[15px] leading-[22px]"
                        : "text-[16px] leading-6",
                    )}
                  >
                    {lines[1]}
                  </span>
                </span>
              </div>
            )}
            {writes ? (
              <>
                <form
                  className="m-0 flex flex-none gap-[9px]"
                  onSubmit={(event) => {
                    event.preventDefault();
                    submit();
                  }}
                >
                  <input
                    type="text"
                    inputMode="text"
                    enterKeyHint="send"
                    autoComplete="off"
                    autoCorrect="off"
                    spellCheck={false}
                    aria-label={solo ? "رسالتك لرائد" : "رسالتك لفريقك"}
                    aria-describedby="travel-call-forbidden"
                    placeholder={solo ? "اكتب لرائد" : "اكتب لفريقك"}
                    value={text}
                    onChange={(event) =>
                      setText(travelCallMessageDraft(event.target.value))
                    }
                    onFocus={() => setFocused(true)}
                    onBlur={() => setFocused(false)}
                    className={cn(
                      "box-border min-w-0 flex-1 rounded-[18px] border-2 border-[color:var(--look-line)] bg-white px-[15px] font-play text-[19px] font-bold text-[color:var(--look-ink)] outline-none placeholder:font-medium placeholder:text-[color:var(--look-on-soft)] focus:border-[color:var(--look-gold-deep)]",
                      short ? "h-[50px]" : "h-[54px]",
                    )}
                  />
                  <button
                    type="submit"
                    aria-label="أرسل"
                    disabled={!canSend}
                    // The box keeps its focus, so the keyboard stays up for the
                    // next message.
                    onPointerDown={(event) => event.preventDefault()}
                    onMouseDown={(event) => event.preventDefault()}
                    className={cn(
                      "flex w-[58px] flex-none items-center justify-center rounded-[18px] bg-[var(--look-gold)] p-0 disabled:opacity-50",
                      short ? "h-[50px]" : "h-[54px]",
                    )}
                  >
                    <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden>
                      <path
                        d="M21 4L3 11.5l6.5 2.5L12 21z"
                        fill="none"
                        stroke="var(--look-ink)"
                        strokeWidth="2.4"
                        strokeLinejoin="round"
                        transform="rotate(-8 12 12)"
                      />
                    </svg>
                  </button>
                </form>
                <div
                  className={cn(
                    "flex flex-none items-center justify-between font-medium text-[color:var(--look-on-soft)]",
                    short
                      ? "text-[15px] leading-[22px]"
                      : "text-[16px] leading-6",
                  )}
                >
                  <span role="status">
                    {sending?.status === "unknown"
                      ? "ما وصلت، أرسلها مرة ثانية"
                      : phase === "briefing"
                        ? "ثواني ويبدأ الوقت"
                        : travelCallMessagesLeftLine(messagesLeft)}
                  </span>
                  {solo && count > 0 ? (
                    <button
                      type="button"
                      data-testid="travel-call-finish"
                      disabled={!connected || finishing || onItsWay}
                      onClick={() => finish.current?.()}
                      className={cn(
                        "flex-none rounded-full border-2 border-[color:var(--look-ink)] bg-white px-5 font-play text-[18px] font-bold text-[color:var(--look-ink)] disabled:opacity-50",
                        short ? "h-10" : "h-11",
                      )}
                    >
                      خلصت
                    </button>
                  ) : (
                    <span className="flex gap-1" aria-hidden>
                      {Array.from(
                        { length: TRAVEL_CALL_MAX_MESSAGES },
                        (_unused, index) => (
                          <TravelCallEnvelope
                            key={index}
                            slot={slot}
                            sent={index < count}
                            width={28}
                          />
                        ),
                      )}
                    </span>
                  )}
                </div>
              </>
            ) : (
              <TravelCallStill>
                {solo
                  ? personPhrase("writing", solo.waitingFor)
                  : locked
                    ? "ثبّتوا المكان"
                    : travelCallMessagesLeftLine(0)}
              </TravelCallStill>
            )}
          </div>
        </main>
      </PhoneFrameBody>
    </div>
  );
}
