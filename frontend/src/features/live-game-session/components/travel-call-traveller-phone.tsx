"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { BidiText } from "@/components/akwaan/bidi-text";
import { cn } from "@/lib/utils";
import {
  QuestionButton,
  QuestionLine,
  QuestionPair,
  QuestionPicture,
  QuestionPrompt,
  QuestionSheet,
  QuestionStage,
  QuestionTray,
  QuestionWaiting,
  SeamRing,
  useRivalSlot,
} from "../match/components/stage/question-frame";
import {
  TRAVEL_CALL_FINISH_COMMAND,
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
import { useButtonLines } from "./button-lines";
import { TRAVEL_CALL_BLOCKED } from "./travel-call-parts";
import {
  TravelCallFrame,
  TravelCallMessages,
  type TravelCallTimer,
} from "./travel-call-phone-screen";
import styles from "./travel-call.module.css";

/** How long a command that did not arrive waits before it is sent again. */
const AGAIN_MS = 800;

/** How long a photo may be on its way before another try is offered. */
const PHOTO_SLOW_MS = 6_000;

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
  timer?: TravelCallTimer;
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
  const formId = useId();
  const rival = useRivalSlot();
  const buttonLines = useButtonLines();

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
  const count = messages.length;
  const stuck = photoState === "failed" || (slow && photoState === "loading");
  const sheet = {
    ...(timer ? { timer: <SeamRing {...timer} /> } : {}),
  };
  const sent = (count > 0 || !writes) && (
    <TravelCallMessages label="رسائلك" messages={messages} watch={lines?.[0]} />
  );

  return (
    // The same elements with the keyboard up or down, so opening it never takes
    // the box away from under the finger: the frame holds itself to the part of
    // the page the keyboard leaves.
    <TravelCallFrame testId="travel-call-traveller-phone">
      <QuestionStage
        {...(styles.written ? { className: styles.written } : {})}
        {...(photo && photoState !== "failed"
          ? {
              picture: (
                <QuestionPicture
                  key={attempt}
                  url={photo}
                  alt="صورة المكان"
                  onLoad={() => setPhotoState("shown")}
                  onError={() => setPhotoState("failed")}
                />
              ),
            }
          : {})}
      >
        {!photo ? (
          <QuestionLine>ما فيه صورة</QuestionLine>
        ) : (
          stuck && (
            <QuestionButton
              tone="ghost"
              onClick={() => {
                setAttempt((tries) => tries + 1);
                setPhotoState("loading");
                setSlow(false);
              }}
            >
              الصورة ما فتحت، حاول مرة ثانية
            </QuestionButton>
          )
        )}
        <QuestionPrompt>{question}</QuestionPrompt>
        <div className={styles.words}>
          <span id="travel-call-forbidden">لا تكتب</span>
          <ul aria-label="كلمات ممنوعة" className="contents">
            {forbidden.map((word) => {
              const hit = lines !== undefined && word === blocked?.word;
              return (
                <li
                  key={word}
                  data-hit={hit}
                  className={cn(
                    "list-none rounded-full px-2.5 py-0.5",
                    // Struck through too, so colour never says it alone.
                    hit
                      ? cn(TRAVEL_CALL_BLOCKED, "line-through decoration-2")
                      : "bg-[color-mix(in_srgb,var(--look-wrong)_14%,white)] text-[color:var(--look-wrong)]",
                  )}
                >
                  <BidiText>{word}</BidiText>
                </li>
              );
            })}
          </ul>
        </div>
      </QuestionStage>
      {writes ? (
        <QuestionSheet
          {...sheet}
          tray={
            <QuestionTray>
              <TrayButtons pair={Boolean(solo) && count > 0}>
                <QuestionButton
                  type="submit"
                  form={formId}
                  disabled={!canSend}
                  note={buttonLines.travelSend}
                  // The box keeps its focus, so the keyboard stays up for the
                  // next message.
                  onPointerDown={(event) => event.preventDefault()}
                  onMouseDown={(event) => event.preventDefault()}
                >
                  أرسل
                </QuestionButton>
                {solo && count > 0 && (
                  <QuestionButton
                    tone="ghost"
                    data-testid="travel-call-finish"
                    disabled={!connected || finishing || onItsWay}
                    onClick={() => finish.current?.()}
                    note={<span data-free="">{buttonLines.travelFinish}</span>}
                  >
                    خلصت
                  </QuestionButton>
                )}
              </TrayButtons>
            </QuestionTray>
          }
        >
          {sent}
          {lines && (
            <div
              role="alert"
              className={cn(styles.stopped, TRAVEL_CALL_BLOCKED)}
            >
              <strong>{lines[0]}</strong>
              <span>{lines[1]}</span>
            </div>
          )}
          <form
            id={formId}
            className="m-0 flex-none"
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
              className={styles.box}
            />
          </form>
          <p
            role="status"
            className="m-0 text-[15px] font-medium leading-[22px] text-[color:var(--look-on-soft)]"
          >
            {sending?.status === "unknown"
              ? "ما وصلت، أرسلها مرة ثانية"
              : phase === "briefing"
                ? "ثواني ويبدأ الوقت"
                : travelCallMessagesLeftLine(messagesLeft)}
          </p>
        </QuestionSheet>
      ) : solo ? (
        <QuestionSheet {...sheet} tone="theirs">
          <QuestionWaiting
            slot={rival}
            title={personPhrase("writing", solo.waitingFor)}
          />
        </QuestionSheet>
      ) : (
        <QuestionSheet {...sheet}>
          {sent}
          <QuestionLine>
            {locked ? "ثبّتوا المكان" : travelCallMessagesLeftLine(0)}
          </QuestionLine>
        </QuestionSheet>
      )}
    </TravelCallFrame>
  );
}

function TrayButtons({
  pair,
  children,
}: {
  pair: boolean;
  children: ReactNode;
}) {
  return pair ? <QuestionPair>{children}</QuestionPair> : <>{children}</>;
}
