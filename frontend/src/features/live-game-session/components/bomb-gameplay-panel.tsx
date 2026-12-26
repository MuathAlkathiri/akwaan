"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, Volume2 } from "lucide-react";
import { getMediaUrl } from "@/lib/api/media-url";
import {
  useLiveSession,
  type GameplayCommandDelivery,
} from "../hooks/live-session-context";
import { useLiveSessionClock } from "../hooks/live-session-clock-context";
import {
  type BombInterimProbe,
  createBombInterimProbe,
} from "../hooks/bomb-interim-probe";
import {
  type BombVoiceState,
  useBombVoiceInput,
} from "../hooks/use-bomb-voice-input";
import type {
  VoiceAttemptMeta,
  VoiceMicStatus,
} from "../hooks/use-voice-input";
import { useTeamClockDisplay } from "../hooks/use-team-clock-display";
import { countdownSeconds } from "../match/components/countdown-urgency";
import { useCountdownSurface } from "../match/components/countdown-presentation";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
  AnswerListeningPill,
  AnswerNote,
} from "../match/components/answer-entry";
import { teamIdentityOf } from "@/lib/team-identity";
import {
  useMobileParticipantId,
  useMobileSurface,
} from "../match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "../model";
import {
  challengeCountWindow,
  countStartOnDevice,
} from "../match/components/stage/challenge-count";
import {
  ChallengePhoneCount,
  ChallengeTvCount,
} from "../match/components/stage/challenge-count-screens";
import { useStageRayColor } from "../match/components/stage/stage-context";
import {
  BOMB_COPY,
  bombAtLine,
  bombBoomTitle,
  bombMomentOf,
  bombOtherLeftLine,
  bombPhoneRoleOf,
  bombRingShare,
  bombWinnerLine,
  parseBombLastOutcome,
} from "./bomb-view-model";
import { BombTvScreen, type BombTvTeam } from "./bomb-tv-screen";
import {
  BombPhoneHolder,
  BombPhonePicture,
  BombPhoneBoom,
  BombPhoneWait,
} from "./bomb-phone-screen";
import { useBombTvSounds } from "./use-bomb-tv-sounds";

function BombItemImage({ url, altText }: { url: string; altText: string }) {
  const [state, setState] = useState<"loading" | "loaded" | "unavailable">(
    url ? "loading" : "unavailable",
  );

  return (
    <div
      data-testid="bomb-stage-picture"
      className="relative flex min-h-[200px] w-full items-center justify-center overflow-hidden rounded-[26px] bg-[var(--look-cream)] text-[color:var(--look-ink)]"
    >
      {state === "loading" && (
        <div
          role="status"
          className="absolute inset-0 flex animate-pulse items-center justify-center text-small text-muted-foreground"
        >
          نحمّل الصورة…
        </div>
      )}
      {url && state !== "unavailable" && (
        // The backend serves managed game media directly; bypassing Next's
        // optimizer keeps the resolved API-origin URL identical for all clients.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={altText}
          className={`block max-h-[424px] w-full object-contain transition-opacity ${
            state === "loaded" ? "opacity-100" : "opacity-0"
          }`}
          // A picture already in the cache can finish before React listens.
          ref={(element) => {
            if (element?.complete && element.naturalWidth > 0) {
              setState((current) => (current === "loaded" ? current : "loaded"));
            }
          }}
          onLoad={() => setState("loaded")}
          onError={() => setState("unavailable")}
        />
      )}
      {state === "unavailable" && (
        <p role="status" className="p-6 text-center text-muted-foreground">
          ما قدرنا نعرض الصورة.
        </p>
      )}
    </div>
  );
}

function BombItemAudio({ url }: { url: string }) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    setIsPlaying(false);
    setHasError(false);
    if (!audioRef.current || !url) return;

    try {
      if (typeof audioRef.current.load === "function") {
        audioRef.current.load();
      }
      if (typeof audioRef.current.play === "function") {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => setIsPlaying(true))
            .catch(() => {
              // Autoplay blocked by browser policy - user can press play manually
              setIsPlaying(false);
            });
        }
      }
    } catch {
      // Audio element not supported in test environment or error loading
    }
  }, [url]);

  const togglePlay = () => {
    if (!audioRef.current || hasError) return;
    if (isPlaying) {
      if (typeof audioRef.current.pause === "function") {
        audioRef.current.pause();
      }
      setIsPlaying(false);
    } else {
      if (typeof audioRef.current.play === "function") {
        try {
          // A clip that already finished starts again from the top.
          const element = audioRef.current;
          if (
            element.ended ||
            (Number.isFinite(element.duration) &&
              element.duration > 0 &&
              element.currentTime >= element.duration - 0.05)
          ) {
            element.currentTime = 0;
          }
          const playPromise = audioRef.current.play();
          if (playPromise !== undefined) {
            playPromise
              .then(() => setIsPlaying(true))
              .catch(() => setIsPlaying(false));
          }
        } catch {
          setIsPlaying(false);
        }
      }
    }
  };

  const restartAudio = () => {
    if (!audioRef.current || hasError) return;
    try {
      audioRef.current.currentTime = 0;
      if (typeof audioRef.current.play === "function") {
        const playPromise = audioRef.current.play();
        if (playPromise !== undefined) {
          playPromise
            .then(() => setIsPlaying(true))
            .catch(() => setIsPlaying(false));
        }
      }
    } catch {
      setIsPlaying(false);
    }
  };

  return (
    <div className="relative flex w-full flex-col items-center justify-center gap-4 rounded-[26px] bg-[var(--look-cream)] p-8 text-center text-[color:var(--look-ink)]">
      <audio
        ref={audioRef}
        src={url}
        preload="auto"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onEnded={() => setIsPlaying(false)}
        onError={() => setHasError(true)}
      />

      <div className="flex items-center justify-center gap-4">
        <button
          type="button"
          className="grid size-[88px] place-items-center rounded-full bg-[var(--look-gold)] transition-transform hover:-translate-y-0.5 disabled:opacity-50 motion-reduce:transition-none"
          onClick={togglePlay}
          disabled={hasError || !url}
          aria-label={isPlaying ? "إيقاف الصوت" : "تشغيل الصوت"}
        >
          {isPlaying ? (
            <Pause className="size-9 fill-current" aria-hidden />
          ) : (
            <Play className="size-9 fill-current" aria-hidden />
          )}
        </button>

        <button
          type="button"
          className="grid size-14 place-items-center rounded-full bg-[var(--look-lavender-soft)] transition-transform hover:-translate-y-0.5 disabled:opacity-50 motion-reduce:transition-none"
          onClick={restartAudio}
          disabled={hasError || !url}
          aria-label="إعادة تشغيل الصوت"
        >
          <RotateCcw className="size-6" aria-hidden />
        </button>
      </div>

      <div className="flex items-center gap-2 text-[19px] font-medium">
        <Volume2
          className={`size-5 ${isPlaying ? "animate-pulse text-[color:var(--look-purple)]" : ""}`}
          aria-hidden
        />
        <span>
          {isPlaying
            ? "جارٍ تشغيل المقطع الصوتي…"
            : "اضغط للتشغيل أو الاستماع مجددًا"}
        </span>
      </div>

      {hasError && (
        <p role="alert" className="text-small text-foreground">
          تعذر تشغيل المقطع الصوتي. يمكنك كتابة الإجابة أو تخطي السؤال.
        </p>
      )}
    </div>
  );
}

const VOICE_MESSAGES: Partial<Record<BombVoiceState, string>> = {
  listening: "أستمع الآن… تكلّم بوضوح",
  processing: "جارٍ التعرّف على الإجابة…",
  // Recognition only. Whether the answer reached the server, and what it said,
  // is the send button's and the answer notice's to tell — never this line's.
  recognized: "تعرّفت على إجابتك.",
  // No tap to ask for: the mic comes back by itself while it is this player's
  // turn. Saying "اضغط" here would send them looking for a button they do not
  // need.
  "no-speech": "ما سمعت شي… قول إجابتك وأنا أسمعك.",
  "permission-denied":
    "المايك ما انسمح له. اضغط المايك واسمح له، أو اكتب إجابتك.",
  unsupported: "التعرّف الصوتي غير مدعوم في هذا المتصفح. استخدم الكتابة.",
  reconnecting: "جارٍ إعادة الاتصال. سيتاح الميكروفون بعد الاتصال.",
  error: "المايك وقف — اضغط عشان يرجع",
};

/** The voice line, which says "sending" only while a send is actually open. */
function voiceMessage(state: BombVoiceState, sending: boolean, muted = false) {
  if (muted) return "المايك مكتوم. اضغط المايك ترجّعه.";
  if (state === "recognized" && sending) {
    return "تعرّفت على إجابتك. جارٍ الإرسال…";
  }
  return VOICE_MESSAGES[state];
}

/** Why the answer field is showing a line under it. Each is the server's word. */
type AnswerNotice = "incorrect" | "rejected" | "not-sent" | "unknown";

const ANSWER_NOTICES: Record<AnswerNotice, string> = {
  incorrect: "غلط! جرّب إجابة ثانية.",
  rejected: "ما انقبلت إجابتك. جرّب مرة ثانية.",
  "not-sent": "ما انرسلت إجابتك. تأكد من الاتصال وأرسلها مرة ثانية.",
  unknown: "ما وصلنا رد على إجابتك. إذا السؤال ما تغيّر، أرسلها مرة ثانية.",
};

/** How long a wrong spoken/typed answer stays visible on the phone. */
const MISSED_DISPLAY_MS = 2_500;

function stripInvisibleFormatMarks(value: string): string {
  return value.replace(/\p{Cf}/gu, "");
}

interface PendingCommand {
  /** Identity of this send, so an answer to an older one is never read as its. */
  token: object;
  kind: "answer" | "skip";
  /** Said rather than typed: the field is not part of this send. */
  spoken: boolean;
  text?: string;
  /** The runtime revision this phone held when it sent. */
  revision: number;
  /** The revision the server answered with, once it has. */
  ackRevision?: number;
}

export function BombGameplayPanel({
  runtime,
}: {
  runtime: GameplayRuntimeSnapshot;
}) {
  const scopeName = runtimeScopeName(runtime);
  const {
    snapshot,
    gameplayCommand,
    bombProbe,
    connection,
    snapshotReceivedAtMs,
  } = useLiveSession();
  const participantId = useMobileParticipantId();
  const rayColor = useStageRayColor();
  const nowMs = useLiveSessionClock();
  // Which surface is rendering this, from the shell that mounted it. The shared
  // screen reads `false` and keeps its existing room presentation untouched.
  const phone = useMobileSurface();
  const [answer, setAnswer] = useState("");
  // One guard for every answer path. Typing, Enter and a final voice transcript
  // all converge on `submitAnswer`, so closing the window there closes it for
  // all three at once — no second guard in the voice hook.
  const [sending, setSending] = useState(false);
  // Only a typed answer closes the field: the mic also hears the room, and its
  // tries must not take the keyboard from a player who is typing.
  const [typedSending, setTypedSending] = useState(false);
  const answerInputRef = useRef<HTMLInputElement>(null);
  const sendingRef = useRef(false);
  // The one command in flight. Its verdict comes from its own acknowledgement,
  // never from whatever else the session happens to report meanwhile.
  const pendingRef = useRef<PendingCommand>();
  // A spoken answer that arrived while the one before it was still being
  // judged. Spamming tries is part of القنبلة; dropping one because the
  // previous verdict had not come back yet is not. Only the latest is kept,
  // and it is sent the moment the previous one is answered wrong.
  const queuedRef = useRef<
    { value: string; alternatives: string[] } | { skip: true }
  >();
  const submitAnswerRef = useRef<
    (value: string, alternatives?: string[], spoken?: boolean) => void
  >(() => {});
  const skipItemRef = useRef<(via: "voice" | "button") => void>(() => {});
  // What the mic measured about the reading it last handed over. Read through
  // a ref because the voice hook is created below the senders that use it.
  const voiceMetaRef = useRef<() => VoiceAttemptMeta | undefined>(
    () => undefined,
  );
  // What the mic is doing when the player types instead.
  const micStatusRef = useRef<() => VoiceMicStatus | undefined>(
    () => undefined,
  );
  const [acknowledged, setAcknowledged] = useState(0);
  const [notice, setNotice] = useState<AnswerNotice>();
  // What the server judged wrong, in the player's own words. With the mic on,
  // "غلط" alone cannot tell a wrong answer from a misheard one.
  const [missed, setMissed] = useState<string>();
  const missedTimerRef = useRef<number>();
  const clearMissedTimer = useCallback(() => {
    if (missedTimerRef.current !== undefined) {
      window.clearTimeout(missedTimerRef.current);
      missedTimerRef.current = undefined;
    }
  }, []);
  useEffect(() => () => clearMissedTimer(), [clearMissedTimer]);
  const round = runtime.activeRound;
  const activeTeamId = runtime.activeTeamId ?? round?.activeTeamId;
  const clock = useTeamClockDisplay(activeTeamId ?? "");
  // Both sides' clocks, in the Match's own team order: the holder's runs, the
  // other's stands still and is shown as it stands.
  const stageTeams = (snapshot?.teams ?? []).filter((team) => team.active).slice(0, 2);
  const firstClock = useTeamClockDisplay(stageTeams[0]?.id ?? "");
  const secondClock = useTeamClockDisplay(stageTeams[1]?.id ?? "");
  const serverAnchorMs = snapshot ? Date.parse(snapshot.serverTimestamp) : NaN;
  const serverNowMs = Number.isFinite(serverAnchorMs)
    ? serverAnchorMs + Math.max(0, nowMs - (snapshotReceivedAtMs ?? nowMs))
    : undefined;
  const runtimeState = (runtime.modeState ?? {}) as Record<string, unknown>;
  const visibleFrom =
    (typeof runtimeState.visibleFrom === "string" && runtimeState.visibleFrom) ||
    (typeof round?.modeState?.visibleFrom === "string"
      ? round.modeState?.visibleFrom
      : undefined);
  // «3، 2، 1، يلا!» before the first picture: everything derives from the
  // server's `visibleFrom`, so a reload mid-count joins it where the room is.
  const countWindow =
    serverNowMs !== undefined
      ? challengeCountWindow({ visibleFrom, serverNowMs })
      : undefined;
  const lastOutcome = parseBombLastOutcome(runtimeState.lastOutcomeJson);
  // The same urgency every countdown uses, read from the one TeamClock. Bomb's
  // clock is continuous and thirty seconds a team, so the default thresholds
  // apply; it is never turned into a per-question timer here.
  const clockSeconds = countdownSeconds(clock.remainingMs);
  const countdownSurface = useCountdownSurface();
  const canSubmit = runtime.availableActions.includes("mode:submit-answer");
  const canSkip = runtime.availableActions.includes("mode:skip");
  const phase = String(round?.modeState.phase ?? "");
  // An audio item's clip is the question: no tick talks over it.
  const audioItem =
    (runtime.currentItem?.media?.type ??
      (round?.modeState.mediaType as string | undefined)) === "audio";
  const wrongRevision = (runtime.transitions ?? [])
    .filter((transition) => transition.type === "bomb-answer-incorrect")
    .reduce<number | undefined>(
      (latest, transition) =>
        latest === undefined || transition.revision > latest
          ? transition.revision
          : latest,
      undefined,
    );
  const sounds = useBombTvSounds({
    enabled: countdownSurface === "stage" && !phone,
    ticking:
      Boolean(activeTeamId) &&
      phase === "presenting" &&
      !countWindow &&
      clock.running &&
      !snapshot?.bombResult,
    clockKey: activeTeamId ?? undefined,
    seconds: clockSeconds,
    audioItem,
    wrongRevision,
    rightAt:
      lastOutcome?.outcome === "correct" ? lastOutcome.resolvedAt : undefined,
    boom:
      Boolean(snapshot?.bombResult) ||
      phase === "boom" ||
      round?.modeState.endedBy === "clock-expired",
  });
  const resolvingExpiration =
    Boolean(round && activeTeamId) &&
    clock.expired &&
    phase === "presenting" &&
    !snapshot?.bombResult;
  const answerEnabled =
    canSubmit &&
    connection === "connected" &&
    phase === "presenting" &&
    snapshot?.status === "active" &&
    !resolvingExpiration &&
    !countWindow;
  const roundId = round?.id ?? "";
  const itemIndex =
    runtime.currentItem?.index ?? Number(round?.modeState.itemIndex ?? 0);

  useEffect(() => {
    if (answerEnabled) {
      answerInputRef.current?.focus();
    }
  }, [answerEnabled, activeTeamId]);

  // Any authoritative move releases the guard: a new item, the turn passing to
  // the other team, the phase changing, or this phone losing the right to act
  // (a reassignment after disconnect). The server decides when this phone may
  // send again — never a timer here.
  useEffect(() => {
    sendingRef.current = false;
    pendingRef.current = undefined;
    // A try queued for the question that just moved on is not an answer to
    // the next one.
    queuedRef.current = undefined;
    setSending(false);
    setTypedSending(false);
    clearMissedTimer();
    setNotice(undefined);
    setMissed(undefined);
    // Nor is a reading that was waiting to be asked about.
    interimProbeRef.current?.reset();
  }, [
    itemIndex,
    activeTeamId,
    phase,
    canSubmit,
    canSkip,
    roundId,
    clearMissedTimer,
  ]);

  // An answer handed back for another try belongs to the question it was
  // typed for. A new question, or the turn coming round again, starts empty.
  useEffect(() => {
    setAnswer("");
  }, [itemIndex, activeTeamId, roundId]);

  const release = useCallback(
    (outcome?: AnswerNotice) => {
      const pending = pendingRef.current;
      pendingRef.current = undefined;
      sendingRef.current = false;
      setSending(false);
      setTypedSending(false);
      clearMissedTimer();
      setNotice(outcome);
      const heardText =
        outcome === "incorrect" && pending?.text
          ? stripInvisibleFormatMarks(pending.text).trim() || undefined
          : undefined;
      setMissed(heardText);
      if (outcome === "incorrect") {
        missedTimerRef.current = window.setTimeout(() => {
          missedTimerRef.current = undefined;
          setNotice((current) => (current === "incorrect" ? undefined : current));
          setMissed(undefined);
        }, MISSED_DISPLAY_MS);
      }
      // An answer that was refused, never left, or went unanswered is handed
      // back rather than lost with the keyboard.
      if (
        (outcome === "rejected" ||
          outcome === "not-sent" ||
          outcome === "unknown") &&
        pending?.text
      ) {
        setAnswer((current) => current || pending.text!);
      }
      // Disabling the field closed the phone keyboard; a player who has to
      // try again should not have to tap the field to get it back.
      if (outcome && !pending?.spoken)
        window.setTimeout(() => answerInputRef.current?.focus(), 0);
      // The next spoken try, if one came in meanwhile, goes now. A move of the
      // question clears the queue before this runs, so it never answers the
      // wrong item.
      if (outcome === "incorrect" || outcome === undefined) {
        window.setTimeout(() => {
          const queued = queuedRef.current;
          queuedRef.current = undefined;
          if (queued && "skip" in queued) {
            skipItemRef.current("voice");
          } else if (queued) {
            submitAnswerRef.current(queued.value, queued.alternatives, true);
          }
        }, 0);
      } else {
        queuedRef.current = undefined;
      }
    },
    [clearMissedTimer],
  );

  // The server processed the command and answered at `ackRevision`. A wrong
  // answer moves nothing the reset effect above watches — the item and the turn
  // stay, and `bomb-answer-incorrect` is recorded — so the verdict is read here,
  // once this phone holds the state the server answered with. Only a wrong
  // answer recorded between this send and that answer is this send's, which is
  // what keeps an older command's verdict from opening a newer one.
  const transitions = runtime.transitions;
  const runtimeRevision = runtime.revision;
  useEffect(() => {
    const pending = pendingRef.current;
    if (pending?.ackRevision === undefined) return;
    if (runtimeRevision < pending.ackRevision) return;
    const judgedWrong =
      pending.kind === "answer" &&
      (transitions ?? []).some(
        (transition) =>
          transition.type === "bomb-answer-incorrect" &&
          transition.revision > pending.revision &&
          transition.revision <= pending.ackRevision! &&
          (!transition.roundId || transition.roundId === roundId),
      );
    release(judgedWrong ? "incorrect" : undefined);
  }, [acknowledged, transitions, runtimeRevision, roundId, release]);

  /** Follows one send to the server's answer, and only that send. */
  const follow = useCallback(
    (
      kind: "answer" | "skip",
      spoken: boolean,
      text?: string,
    ): GameplayCommandDelivery => {
      const token = {};
      const sentRoundId = roundId;
      const sentItemIndex = itemIndex;
      const sentTeamId = activeTeamId;
      const action = kind === "answer" ? "mode:submit-answer" : "mode:skip";
      pendingRef.current = {
        token,
        kind,
        spoken,
        ...(text ? { text } : {}),
        revision: runtime.revision,
      };
      return {
        onOutcome: (outcome) => {
          const pending = pendingRef.current;
          // An answer to a send this phone has already moved past.
          if (pending?.token !== token) return;
          if (outcome.status === "accepted") {
            if (outcome.runtimeRevision === undefined) {
              release();
              return;
            }
            pending.ackRevision = outcome.runtimeRevision;
            setAcknowledged((count) => count + 1);
          } else if (outcome.status === "rejected") {
            if (outcome.code === "BOMB_ITEM_MOVED_ON") {
              release();
            } else {
              release("rejected");
            }
          } else if (outcome.status === "unknown") {
            release("unknown");
          } else {
            // The question moved on before a resend; the snapshot says how.
            release();
          }
        },
        // A resend goes only to the question it was made for: same round, same
        // item, same team, still this phone's to act on, and still being
        // asked. Past the deadline the round is no longer presenting, and the
        // server refuses a late answer regardless.
        canResend: (latest) => {
          const gameplay = latest.gameplay;
          const active = gameplay?.activeRound;
          if (!gameplay || !active || latest.status !== "active") return false;
          const latestItem =
            gameplay.currentItem?.index ??
            Number(active.modeState.itemIndex ?? 0);
          return (
            active.id === sentRoundId &&
            String(active.modeState.phase ?? "") === "presenting" &&
            latestItem === sentItemIndex &&
            (gameplay.activeTeamId ?? active.activeTeamId) === sentTeamId &&
            gameplay.availableActions.includes(action)
          );
        },
      };
    },
    [activeTeamId, itemIndex, release, roundId, runtime.revision],
  );

  const submitAnswer = useCallback(
    (value: string, alternatives: string[] = [], spoken = false) => {
      const trimmed = value.trim();
      if (!trimmed || !answerEnabled) return;
      if (sendingRef.current) {
        // A second tap of the same typed answer is not a second try; a new
        // spoken one is.
        // Nor does the room's talk take back a «تخطي» already waiting.
        if (
          spoken &&
          trimmed !== pendingRef.current?.text &&
          !(queuedRef.current && "skip" in queuedRef.current)
        ) {
          queuedRef.current = { value: trimmed, alternatives };
        }
        return;
      }
      sendingRef.current = true;
      setSending(true);
      setTypedSending(!spoken);
      setNotice(undefined);
      // The speech engine's runners-up travel with the answer, and the server
      // judges them against the authored list — the phone never learns what is
      // accepted. A typed answer carries none.
      const heardToo = alternatives
        .map((alternative) => alternative.trim())
        .filter((alternative) => alternative && alternative !== trimmed);
      // What the phone measured about this attempt, for the server's log.
      const clientJson = JSON.stringify(
        spoken
          ? (voiceMetaRef.current() ?? { src: "final" })
          : { src: "typed", ...micStatusRef.current() },
      );
      try {
        gameplayCommand(
          "gameplay-command",
          {
            roundId,
            commandType: "submit-answer",
            payload: {
              answer: trimmed,
              itemIndex,
              ...(heardToo.length
                ? { alternativesJson: JSON.stringify(heardToo) }
                : {}),
              clientJson,
            },
          },
          follow("answer", spoken, trimmed),
        );
      } catch {
        // The connection refuses to send while it is down, and says so by
        // throwing. The answer never left, so it stays in the field.
        release("not-sent");
        return;
      }
      if (!spoken) setAnswer("");
    },
    [answerEnabled, follow, gameplayCommand, itemIndex, roundId, release],
  );

  useEffect(() => {
    submitAnswerRef.current = submitAnswer;
  }, [submitAnswer]);

  const submitSpokenAnswer = useCallback(
    (value: string, alternatives: string[]) =>
      submitAnswer(value, alternatives, true),
    [submitAnswer],
  );

  const skipItem = useCallback(
    (via: "voice" | "button" = "button") => {
      if (!canSkip || connection !== "connected") return;
      if (sendingRef.current) {
        // A spoken «تخطي» said while the last try is still being judged waits
        // for that verdict, like a spoken answer does. If the verdict moves the
        // question on, the queue is cleared and nothing is skipped.
        if (via === "voice" && pendingRef.current?.kind === "answer") {
          queuedRef.current = { skip: true };
        }
        return;
      }
      sendingRef.current = true;
      setSending(true);
      setNotice(undefined);
      const clientJson = JSON.stringify(
        via === "voice"
          ? (voiceMetaRef.current() ?? { src: "final" })
          : // A holder who never answers still says how the mic was.
            { src: "button", ...micStatusRef.current() },
      );
      try {
        gameplayCommand(
          "gameplay-command",
          { roundId, commandType: "skip", payload: { itemIndex, via, clientJson } },
          follow("skip", via === "voice"),
        );
      } catch {
        release("not-sent");
      }
    },
    [canSkip, connection, follow, gameplayCommand, itemIndex, roundId, release],
  );

  useEffect(() => {
    skipItemRef.current = skipItem;
  }, [skipItem]);

  // A reading still being spoken is offered to the server, which alone knows
  // whether the answer is in it. A hit passes the bomb at once — without
  // waiting for the speech engine to decide the sentence is over, which in a
  // loud room it never does. A miss is nothing: no "غلط", no attempt.
  const probeTargetRef = useRef({ roundId, itemIndex, answerEnabled });
  probeTargetRef.current = { roundId, itemIndex, answerEnabled };
  const bombProbeRef = useRef(bombProbe);
  bombProbeRef.current = bombProbe;
  const interimProbeRef = useRef<BombInterimProbe>();
  if (!interimProbeRef.current) {
    interimProbeRef.current = createBombInterimProbe((heard) => {
      const target = probeTargetRef.current;
      if (!target.answerEnabled || !target.roundId) return;
      return bombProbeRef.current?.({
        roundId: target.roundId,
        itemIndex: target.itemIndex,
        heard,
        clientJson: JSON.stringify(
          voiceMetaRef.current() ?? { src: "interim" },
        ),
      });
    });
  }
  useEffect(() => () => interimProbeRef.current?.reset(), []);
  const offerReading = useCallback(
    (reading: string) => interimProbeRef.current?.offer(reading),
    [],
  );

  // Some skip words are also names («باص», «عدي»), and only the server knows
  // the answer. What was heard is judged first: if it is the answer the bomb
  // has already passed, and if the question moved meanwhile nothing is skipped.
  const skipByVoice = useCallback(async (heard: string) => {
    const asked = probeTargetRef.current;
    const isAnswer = await interimProbeRef.current?.ask(heard);
    const now = probeTargetRef.current;
    if (
      isAnswer ||
      !now.answerEnabled ||
      now.roundId !== asked.roundId ||
      now.itemIndex !== asked.itemIndex
    ) {
      return;
    }
    skipItemRef.current("voice");
  }, []);

  const voice = useBombVoiceInput({
    enabled: answerEnabled,
    connection,
    lifecycleKey: `${roundId}:${activeTeamId ?? ""}:${itemIndex}:${phase}`,
    onAnswer: submitSpokenAnswer,
    onSkip: skipByVoice,
    onReading: offerReading,
  });
  voiceMetaRef.current = voice.meta ?? (() => undefined);
  micStatusRef.current = voice.micStatus ?? (() => undefined);

  function submit(event: FormEvent) {
    event.preventDefault();
    submitAnswer(answer);
  }

  function skip() {
    voice.stop("idle");
    skipItem("button");
  }

  if (!round) return null;
  const prompt = runtime.prompt ?? String(round.modeState.prompt ?? "");

  const mediaType =
    runtime.currentItem?.media?.type ??
    (round.modeState.mediaType as "none" | "image" | "audio" | undefined) ??
    (runtime.currentItem?.image?.url || round.modeState.imageUrl
      ? "image"
      : "none");

  const rawMediaUrl =
    runtime.currentItem?.media?.url ||
    (round.modeState.mediaUrl as string) ||
    runtime.currentItem?.image?.url ||
    (round.modeState.imageUrl as string) ||
    "";

  const altText =
    runtime.currentItem?.media?.altText?.trim() ||
    runtime.currentItem?.image?.altText?.trim() ||
    String(round.modeState.altText ?? "").trim() ||
    prompt;

  const allTeams = snapshot?.teams ?? [];
  const teamName = (id: string | undefined) =>
    allTeams.find((team) => team.id === id)?.name ?? "";
  const personOf = (id: string | undefined) =>
    id ? snapshot?.participants.find((person) => person.id === id) : undefined;

  // Who plays for each side: the holder the team chose, when the server says.
  const holders = readBombHolders(runtime.modeState);
  const holderOf = (teamId: string) => {
    const person = personOf(
      teamId === activeTeamId && round.activeParticipantId
        ? round.activeParticipantId
        : holders[teamId],
    );
    return person
      ? { name: person.displayName, avatarKey: person.avatarKey }
      : undefined;
  };
  const sides: BombTvTeam[] = stageTeams.map((team, index) => {
    const clockOf = index === 0 ? firstClock : secondClock;
    const holder = holderOf(team.id);
    return {
      id: team.id,
      name: team.name,
      slot: teamIdentityOf(team.id, allTeams).slot,
      seconds: countdownSeconds(clockOf.remainingMs),
      share: bombRingShare(clockOf.remainingMs, team.clock.allocatedMs),
      ...(holder ? { holder } : {}),
    };
  });
  const activeSide = sides.find((side) => side.id === activeTeamId);
  const moment = bombMomentOf({
    counting: Boolean(countWindow),
    roundPhase: phase,
    endedBy:
      typeof round.modeState.endedBy === "string"
        ? round.modeState.endedBy
        : undefined,
    loserTeamId: snapshot?.bombResult?.loserTeamId,
    lastOutcome,
    activeTeamId,
    serverNowMs,
    seconds: activeSide?.seconds ?? clockSeconds,
  });
  const share = activeSide?.share ?? 0;
  const hurry = moment.kind === "play" && moment.hurry;

  // ── The count before the first picture ───────────────────────────────────
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount title="القنبلة" startAt={startAt} testId="bomb-phone-count" />
    ) : sides.length === 2 ? (
      <ChallengeTvCount
        title="القنبلة"
        testId="bomb-tv-count"
        teams={sides}
        startAt={startAt}
        rayColor={rayColor}
        onStep={sounds.onCountStep}
      />
    ) : null;
  }

  // ── The phone ────────────────────────────────────────────────────────────
  //
  // A phone is a controller, and in Bomb only one phone in the room is holding
  // one: `mode:submit-answer` is authorised per *participant* against the
  // runtime's `activeParticipantId`, so this flag is the server's own answer to
  // "is this the phone that may act", not a team comparison. When the runtime
  // reassigns the owner after a disconnect, the two phones swap roles on the
  // next snapshot with nothing remounting.
  const isActor = canSubmit || canSkip;

  if (phone) {
    const ownTeamId = personOf(participantId)?.teamId;
    const ownSide = sides.find((side) => side.id === ownTeamId);
    const role = bombPhoneRoleOf({ isActor, ownTeamId, activeTeamId });
    if (moment.kind === "boom") {
      const loser = sides.find((side) => side.id === moment.loserTeamId);
      const winner = sides.find((side) => side.id !== moment.loserTeamId);
      return (
        <BombPhoneBoom
          title={bombBoomTitle(loser?.name ?? teamName(moment.loserTeamId))}
          {...(winner ? { line: bombWinnerLine(winner.name) } : {})}
          {...(moment.answer ? { answer: moment.answer } : {})}
        />
      );
    }
    if (role !== "holder") {
      const holder = activeSide?.holder;
      return (
        <BombPhoneWait
          seconds={activeSide?.seconds ?? clockSeconds}
          share={share}
          hurry={hurry}
          title={bombAtLine(
            role === "teammate" && holder ? holder.name : teamName(activeTeamId),
          )}
          {...(role === "teammate" && holder && activeSide
            ? { holder: { avatarKey: holder.avatarKey, slot: activeSide.slot } }
            : {})}
          {...(role === "waiting"
            ? {
                line: BOMB_COPY.waitLine,
                ...(ownSide ? { stoppedSeconds: ownSide.seconds } : {}),
              }
            : {})}
        />
      );
    }
    const other = sides.find((side) => side.id !== activeTeamId);
    const rejected = notice === "incorrect" || notice === "rejected";
    // One engine ends and the next opens many times in a turn. The player is
    // told what holds for the turn, not what this moment's engine is doing.
    const micNote =
      voice.muted ||
      voice.stalled ||
      (!voice.listening &&
        voice.state !== "idle" &&
        voice.state !== "listening");
    const notes = (
      <>
        {voice.listening && <AnswerListeningPill />}
        {notice && (
          <AnswerNote
            tone={rejected ? "rejected" : "info"}
            data-testid="bomb-phone-answer-notice"
          >
            {notice === "incorrect" && missed ? (
              <>
                <span data-testid="bomb-phone-missed-answer">«{missed}»</span>{" "}
                · {ANSWER_NOTICES[notice]}
              </>
            ) : (
              ANSWER_NOTICES[notice]
            )}
          </AnswerNote>
        )}
        {micNote && (
          <AnswerNote tone="info" data-testid="bomb-phone-voice-state">
            {voice.transcript
              ? `«${stripInvisibleFormatMarks(voice.transcript)}» · `
              : ""}
            {voiceMessage(
              voice.stalled ? "error" : voice.state,
              sending,
              voice.muted,
            )}
          </AnswerNote>
        )}
      </>
    );
    const hasNotes = Boolean(notice) || micNote || voice.listening;
    return (
      <BombPhoneHolder
        seconds={activeSide?.seconds ?? clockSeconds}
        share={share}
        hurry={hurry}
        {...(other ? { otherLine: bombOtherLeftLine(other.name, other.seconds) } : {})}
        {...(mediaType === "image" && rawMediaUrl
          ? {
              picture: (
                <BombPhonePicture url={getMediaUrl(rawMediaUrl)} alt={altText} />
              ),
            }
          : {})}
        prompt={prompt}
        {...(resolvingExpiration
          ? {
              status: (
                <p
                  role="status"
                  className="m-0 flex min-h-[clamp(120px,24dvh,190px)] items-center justify-center text-center font-play text-[20px] font-bold text-[color:var(--look-ink)]"
                >
                  انتهى وقتكم. نحسب النتيجة…
                </p>
              ),
            }
          : {})}
        {...(hasNotes ? { notes } : {})}
        answer={answer}
        onAnswer={(value) => {
          setAnswer(value);
          setNotice(undefined);
        }}
        onSubmit={submit}
        inputRef={answerInputRef}
        inputDisabled={!answerEnabled || typedSending}
        submitDisabled={
          !canSubmit || sending || !answer.trim() || connection !== "connected"
        }
        sending={sending}
        mic={
          voice.muted
            ? "muted"
            : voice.listening
              ? "listening"
              : voice.state === "processing"
                ? "processing"
                : voice.state === "unsupported"
                  ? "unsupported"
                  : "idle"
        }
        onMic={voice.toggleMute}
        micDisabled={!answerEnabled || sending}
        onSkip={skip}
        skipDisabled={!canSkip || sending || connection !== "connected"}
      />
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (sides.length !== 2) return null;
  const picture =
    mediaType === "image" && rawMediaUrl ? (
      <BombItemImage
        key={rawMediaUrl}
        url={getMediaUrl(rawMediaUrl)}
        altText={altText}
      />
    ) : mediaType === "audio" && rawMediaUrl ? (
      <BombItemAudio key={rawMediaUrl} url={getMediaUrl(rawMediaUrl)} />
    ) : null;

  return (
    <BombTvScreen
      {...(scopeName ? { scope: scopeName } : {})}
      prompt={prompt}
      picture={picture}
      teams={[sides[0]!, sides[1]!]}
      activeTeamId={activeTeamId}
      moment={moment}
      rayColor={rayColor}
    />
  );
}

function readBombHolders(modeState: unknown): Record<string, string> {
  const raw = (modeState as { holderSetupJson?: unknown } | undefined)
    ?.holderSetupJson;
  if (typeof raw !== "string") return {};
  try {
    const parsed = JSON.parse(raw) as {
      teams?: Array<{ teamId?: string; holderParticipantId?: string | null }>;
    };
    return Object.fromEntries(
      (parsed.teams ?? [])
        .filter((team) => team.teamId && team.holderParticipantId)
        .map((team) => [team.teamId!, team.holderParticipantId!]),
    );
  } catch {
    return {};
  }
}
