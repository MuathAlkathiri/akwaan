"use client";

import { FormEvent, useCallback, useEffect, useRef, useState } from "react";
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
import {
  voiceEngineKind,
  type VoiceAttemptMeta,
  type VoiceMicStatus,
} from "../hooks/use-voice-input";
import {
  useBeforeServerInstant,
  useBombBeat,
  useBombMedia,
} from "../hooks/use-bomb-beat";
import { type BombClipReport, useBombClip } from "../hooks/use-bomb-clip";
import { useTeamClockDisplay } from "../hooks/use-team-clock-display";
import { countdownSeconds } from "../match/components/countdown-urgency";
import { useCountdownSurface } from "../match/components/countdown-presentation";
import { runtimeScopeName } from "../match/components/scope-tab";
import {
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
import { usePhonesOnly } from "../hooks/use-phones-only";
import { useRoomVoice } from "../voice/use-voice-call";
import { useShowsQuestion } from "../far/far-view";
import {
  BOMB_ALONE,
  BOMB_COPY,
  BOMB_LAST_BEAT_PHASE,
  BOMB_TYPED,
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
import { BombTypedPhone } from "./bomb-typed-phone";
import { BombClip } from "./bomb-clip";
import { BombPicture } from "./bomb-picture";
import { usePhoneSounds } from "../match/components/stage/phone-sound";
import { useBombTvSounds } from "./use-bomb-tv-sounds";

/** How long a picture may be missing before the room is told it is coming. */
const SLOW_PICTURE_MS = 1_500;

function BombItemImage({
  url,
  altText,
  decoded,
  grey,
}: {
  url: string;
  altText: string;
  /** Asked in black and white; the answer brings the colours back. */
  grey: boolean;
  /** Already here: it is painted with the question, not after it. */
  decoded: HTMLImageElement | undefined;
}) {
  const [state, setState] = useState<"loading" | "loaded" | "unavailable">(
    url ? (decoded ? "loaded" : "loading") : "unavailable",
  );
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (state !== "loading") return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_PICTURE_MS);
    return () => window.clearTimeout(timer);
  }, [state]);

  return (
    <div
      data-testid="bomb-stage-picture"
      className="relative flex min-h-[200px] w-full items-center justify-center overflow-hidden rounded-[26px] bg-[var(--look-cream)] text-[color:var(--look-ink)]"
    >
      {state === "loading" && slow && (
        <div
          role="status"
          className="absolute inset-0 flex items-center justify-center text-small text-muted-foreground"
        >
          نحمّل الصورة…
        </div>
      )}
      {url && state !== "unavailable" && (
        <BombPicture
          url={url}
          alt={altText}
          decoded={decoded}
          className={`block max-h-[min(424px,100cqh)] w-full object-contain ${
            state === "loaded" ? "opacity-100" : "opacity-0"
          } ${grey ? "grayscale" : ""}`}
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
  // No TV: this phone also shows what the room would have read there.
  const phonesOnly = usePhonesOnly();
  // One player a side: that player is spoken to alone.
  const alone = phonesOnly?.onePlayerASide ? phonesOnly : undefined;
  // A far player's own phone shows it too, in the words of a team.
  const farShows = useShowsQuestion();
  const showsQuestion = Boolean(phonesOnly) || farShows;
  // A game on phones types first. Its field is never disabled and stays in the
  // page through the other side's turn, so a keyboard once open stays open;
  // the mic waits for a tap.
  const typedFirst = phone && Boolean(phonesOnly);
  // In the room's call, or on its way back to it, this phone only types: an
  // iPhone hears nothing in the recognitions after its first, and each of them
  // takes the microphone from the call.
  const typedCall = useRoomVoice()?.typed === true;
  const typesOnly = phone && typedCall;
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
    { value: string; alternatives: string[]; typed?: true } | { skip: true }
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
  const phase = String(round?.modeState.phase ?? "");
  const canSubmit = runtime.availableActions.includes("mode:submit-answer");
  const canSkip = runtime.availableActions.includes("mode:skip");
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
  // This phone has held the bomb in this challenge, so it may again.
  const hasHeldRef = useRef(false);
  // What this screen last showed outside a beat: the closed question's Scope
  // and whether this phone held the bomb are no longer in the runtime.
  const lastShownRef = useRef<{
    itemIndex: number;
    scopeName: string | undefined;
    isActor: boolean;
  }>();
  // The question the server is on. Its picture is fetched the moment this
  // screen hears of it, with the few after it on the room's screen.
  const next = bombItemOf(runtime);
  // A phone that will not hold the bomb never draws that picture.
  const drawsNext = !phone || showsQuestion || canSubmit || canSkip;
  const holders = readBombHolders(runtime.modeState);
  // The closed question's picture with nothing taken off it, for the screens
  // that draw that question: asked for once the server has told it.
  const lastShown = lastShownRef.current;
  const heldIt =
    lastOutcome &&
    (lastShown?.itemIndex === lastOutcome.itemIndex
      ? lastShown.isActor
      : lastOutcome.teamId &&
          participantId &&
          holders[lastOutcome.teamId] === participantId);
  const wholeUrl =
    lastOutcome?.revealUrl &&
    (!phone || showsQuestion || heldIt)
      ? getMediaUrl(lastOutcome.revealUrl)
      : undefined;
  const { isReady, pictureOf } = useBombMedia([
    ...(wholeUrl ? [{ type: "image", url: wholeUrl }] : []),
    ...(!drawsNext
      ? []
      : [next, ...(phone ? [] : (runtime.upcomingMedia ?? []))]
          .filter((media) => media.url && media.type !== "none")
          // A clip is the room's screen's alone, and `useBombClip` has this one.
          .filter((media) => media.type !== "audio" || (!phone && media !== next))
          .map((media) => ({ type: media.type, url: getMediaUrl(media.url) }))),
  ]);
  // The answer beat: the closed question stays on every screen, with its
  // answer, until the instant the server set for the next one.
  const serverOffsetMs =
    Number.isFinite(serverAnchorMs) && snapshotReceivedAtMs !== undefined
      ? serverAnchorMs - snapshotReceivedAtMs
      : undefined;
  const beat = useBombBeat({
    beatJson: runtimeState.beatJson,
    untilServerEnds: phase === BOMB_LAST_BEAT_PHASE,
    serverOffsetMs,
    nextReady:
      !drawsNext ||
      next.type !== "image" ||
      !next.url ||
      isReady(getMediaUrl(next.url)),
  });
  // A skip waits a moment on every new question; the server refuses it too.
  const skipLocked = useBeforeServerInstant(
    runtimeState.skipOpensAt,
    serverOffsetMs,
  );
  // A sound question waits for its clip: on screen, not open, clock not begun.
  const clipWaiting =
    useBeforeServerInstant(
      runtimeState.clipHold ? runtimeState.itemVisibleFrom : undefined,
      serverOffsetMs,
    ) && !beat;
  // The same urgency every countdown uses, read from the one TeamClock. Bomb's
  // clock is continuous and thirty seconds a team, so the default thresholds
  // apply; it is never turned into a per-question timer here.
  const clockSeconds = countdownSeconds(clock.remainingMs);
  const countdownSurface = useCountdownSurface();
  const roomScreen = countdownSurface === "stage" && !phone;
  // An audio item's clip is the question: no tick talks over it.
  const audioItem = next.type === "audio";
  const wrongRevision = (runtime.transitions ?? [])
    .filter((transition) => transition.type === "bomb-answer-incorrect")
    .reduce<number | undefined>(
      (latest, transition) =>
        latest === undefined || transition.revision > latest
          ? transition.revision
          : latest,
      undefined,
    );
  const phoneSounds = usePhoneSounds();
  const sounds = useBombTvSounds({
    enabled: roomScreen || phoneSounds,
    ticking:
      Boolean(activeTeamId) &&
      phase === "presenting" &&
      !countWindow &&
      clock.running &&
      !beat &&
      !clipWaiting &&
      !snapshot?.bombResult,
    clockKey: activeTeamId ?? undefined,
    seconds: clockSeconds,
    audioItem,
    wrongRevision,
    // Only while its answer is in the box. A server without the beat sends
    // none, and its right answers sound as they arrive.
    closed:
      lastOutcome &&
      (lastOutcome.outcome === "correct" ||
        (beat && lastOutcome.outcome === "skipped")) &&
      (beat
        ? beat.itemIndex === lastOutcome.itemIndex
        : typeof runtimeState.beatJson !== "string")
        ? {
            at: lastOutcome.resolvedAt,
            right: lastOutcome.outcome === "correct",
          }
        : undefined,
    boom:
      Boolean(snapshot?.bombResult) ||
      phase === "boom" ||
      round?.modeState.endedBy === "clock-expired",
  });
  const canReportClip = runtime.availableActions.includes(
    "mode:report-bomb-clip",
  );
  const reportClip = (reportedIndex: number, state: BombClipReport) => {
    if (!round || !canReportClip || connection !== "connected") return false;
    try {
      gameplayCommand(
        "gameplay-command",
        {
          roundId: round.id,
          commandType: "report-bomb-clip",
          payload: { itemIndex: reportedIndex, state },
        },
        {
          // A report about a clip nobody waits for any more is refused, and
          // that is the end of it.
          onOutcome: () => undefined,
          canResend: (latest) =>
            latest.gameplay?.activeRound?.id === round.id &&
            latest.gameplay.currentItem?.index === reportedIndex,
        },
      );
      return true;
    } catch {
      return false;
    }
  };
  const clip = useBombClip({
    clip:
      roomScreen && audioItem && next.url && phase === "presenting"
        ? { url: getMediaUrl(next.url), itemIndex: next.index }
        : undefined,
    open: !beat && !countWindow && !clipWaiting && !snapshot?.bombResult,
    report: reportClip,
    reportKey: `${connection}:${canReportClip}`,
  });
  const resolvingExpiration =
    Boolean(round && activeTeamId) &&
    clock.expired &&
    phase === "presenting" &&
    !snapshot?.bombResult;
  // This phone's turn, the beat before its question included.
  const turnOpen =
    canSubmit &&
    connection === "connected" &&
    phase === "presenting" &&
    snapshot?.status === "active" &&
    !resolvingExpiration &&
    !countWindow;
  const answerEnabled = turnOpen && !beat && !clipWaiting;
  const roundId = round?.id ?? "";
  const itemIndex = next.index;
  if (canSubmit) hasHeldRef.current = true;
  if (!beat) {
    lastShownRef.current = {
      itemIndex,
      scopeName,
      isActor: canSubmit || canSkip,
    };
  }
  const shownBefore =
    beat && lastShownRef.current?.itemIndex === beat.itemIndex
      ? lastShownRef.current
      : undefined;
  const shownTeamId = beat ? beat.teamId : activeTeamId;

  useEffect(() => {
    // An iPhone opens its keyboard for a tap alone. Focus without one would
    // only make the field look ready, so there it waits for the tap.
    if (typedFirst && voiceEngineKind() === "ios") return;
    if (answerEnabled) {
      answerInputRef.current?.focus();
    }
  }, [answerEnabled, activeTeamId, typedFirst]);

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
        const waiting = queuedRef.current;
        const typed =
          waiting && "typed" in waiting ? waiting.value : pending.text;
        setAnswer((current) => current || typed);
      }
      // Disabling the field closed the phone keyboard; a player who has to
      // try again should not have to tap the field to get it back.
      if (outcome && !pending?.spoken && !typedFirst)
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
            submitAnswerRef.current(
              queued.value,
              queued.alternatives,
              !queued.typed,
            );
          }
        }, 0);
      } else {
        queuedRef.current = undefined;
      }
    },
    [clearMissedTimer, typedFirst],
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
        } else if (
          typedFirst &&
          !spoken &&
          pendingRef.current?.kind === "answer"
        ) {
          // The field stays open while a try is judged, so the next one can
          // be sent before the verdict. It goes as soon as that is in.
          if (trimmed !== pendingRef.current.text) {
            queuedRef.current = { value: trimmed, alternatives: [], typed: true };
          }
          setAnswer("");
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
      // A queued try cleared the field when it was sent; what is there now is
      // the one after it.
      if (!spoken) setAnswer((current) => (current.trim() === trimmed ? "" : current));
    },
    [answerEnabled, follow, gameplayCommand, itemIndex, roundId, release, typedFirst],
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
      if (!canSkip || beat || clipWaiting || skipLocked || connection !== "connected") return;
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
    [
      beat,
      canSkip,
      clipWaiting,
      connection,
      follow,
      gameplayCommand,
      itemIndex,
      roundId,
      release,
      skipLocked,
    ],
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
    // On through the beat, hearing nothing, so the new question's first word is
    // not lost to a mic still opening. The key changes with what is on screen.
    enabled: turnOpen && !typesOnly,
    connection,
    holding: Boolean(beat) || clipWaiting,
    lifecycleKey: `${roundId}:${shownTeamId ?? ""}:${beat?.itemIndex ?? itemIndex}:${phase}${clipWaiting ? ":clip" : ""}`,
    ...(typedFirst
      ? { listenOnTapFor: `${roundId}:${activeTeamId ?? ""}` }
      : {}),
    onAnswer: submitSpokenAnswer,
    onSkip: skipByVoice,
    onReading: offerReading,
  });
  voiceMetaRef.current = voice.meta ?? (() => undefined);
  micStatusRef.current = voice.micStatus ?? (() => undefined);
  const stopListening = voice.stop;
  useEffect(() => {
    // The call came while this phone was listening: it gets the microphone now.
    if (typesOnly) stopListening("idle");
  }, [stopListening, typesOnly]);

  function submit(event: FormEvent) {
    event.preventDefault();
    submitAnswer(answer);
  }

  function skip() {
    voice.stop("idle");
    skipItem("button");
  }

  if (!round) return null;
  const item = beat
    ? {
        index: beat.itemIndex,
        prompt: beat.prompt,
        type: beat.mediaType,
        url: beat.mediaUrl,
        altText: beat.altText.trim() || beat.prompt,
        grey: false,
      }
    : next;
  // It takes the asked picture's place whole, or not at all.
  const whole =
    wholeUrl &&
    item.type === "image" &&
    item.index === lastOutcome?.itemIndex &&
    pictureOf(wholeUrl)
      ? wholeUrl
      : undefined;
  const mediaUrl = whole ?? (item.url ? getMediaUrl(item.url) : "");

  const allTeams = snapshot?.teams ?? [];
  const teamName = (id: string | undefined) =>
    allTeams.find((team) => team.id === id)?.name ?? "";
  const personOf = (id: string | undefined) =>
    id ? snapshot?.participants.find((person) => person.id === id) : undefined;

  // Who plays for each side: the holder the team chose, when the server says.
  const holderOf = (teamId: string) => {
    const person = personOf(
      teamId === activeTeamId && !beat && round.activeParticipantId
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
  const activeSide = sides.find((side) => side.id === shownTeamId);
  const moment = bombMomentOf({
    counting: Boolean(countWindow),
    roundPhase: phase,
    endedBy:
      typeof round.modeState.endedBy === "string"
        ? round.modeState.endedBy
        : undefined,
    loserTeamId: snapshot?.bombResult?.loserTeamId,
    lastOutcome,
    beat,
    activeTeamId,
    seconds: activeSide?.seconds ?? clockSeconds,
  });
  const share = activeSide?.share ?? 0;
  const hurry =
    (moment.kind === "play" || moment.kind === "beat") && moment.hurry;

  // ── The count before the first picture ───────────────────────────────────
  if (countWindow) {
    const startAt = countStartOnDevice(
      countWindow,
      serverAnchorMs,
      snapshotReceivedAtMs,
    );
    return phone ? (
      <ChallengePhoneCount title="القنبلة" startAt={startAt} testId="bomb-phone-count" onStep={sounds.onCountStep} />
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
  // Through the beat it is still the phone that held the closed question; one
  // that has just reloaded reads the team's chosen holder.
  const isActor = beat
    ? (shownBefore?.isActor ??
      Boolean(
        participantId &&
          shownTeamId &&
          holders[shownTeamId] === participantId,
      ))
    : canSubmit || canSkip;

  if (phone) {
    const ownTeamId = personOf(participantId)?.teamId;
    const ownSide = sides.find((side) => side.id === ownTeamId);
    // A description can name what the question asks.
    const pictureAlt = farShows ? "صورة السؤال" : item.altText;
    const role = bombPhoneRoleOf({
      isActor,
      ownTeamId,
      activeTeamId: shownTeamId,
    });
    if (moment.kind === "boom") {
      const loser = sides.find((side) => side.id === moment.loserTeamId);
      const winner = sides.find((side) => side.id !== moment.loserTeamId);
      return (
        <BombPhoneBoom
          title={bombBoomTitle(loser?.name ?? teamName(moment.loserTeamId))}
          {...(winner
            ? {
                line:
                  alone && winner.id === ownTeamId
                    ? BOMB_ALONE.won
                    : bombWinnerLine(winner.name),
              }
            : {})}
          {...(moment.answer ? { answer: moment.answer } : {})}
        />
      );
    }
    const pressed = () => {
      // Asked for inside the tap, which is the one time an iPhone opens its
      // keyboard. Somebody answering by voice has no use for it.
      if (!voice.listening) answerInputRef.current?.focus();
    };
    if (typedFirst && (role === "holder" || (role === "waiting" && (alone || hasHeldRef.current)))) {
      const other = sides.find((side) => side.id !== shownTeamId);
      const holding = role === "holder";
      const closed = moment.kind === "beat";
      return (
        <BombTypedPhone
          seconds={activeSide?.seconds ?? clockSeconds}
          share={share}
          hurry={hurry}
          still={Boolean(beat)}
          prompt={item.prompt}
          {...(item.type === "image" && mediaUrl
            ? {
                picture: (
                  <BombPhonePicture
                    key={`${item.index}:${mediaUrl}`}
                    url={mediaUrl}
                    alt={pictureAlt}
                    decoded={pictureOf(mediaUrl)}
                    grey={item.grey}
                  />
                ),
              }
            : {})}
          inputRef={answerInputRef}
          answer={answer}
          onAnswer={(value) => {
            setAnswer(value);
            setNotice(undefined);
          }}
          {...(holding
            ? {
                holder: {
                  ...(other
                    ? {
                        otherLine: (alone
                          ? BOMB_ALONE.otherLeft
                          : bombOtherLeftLine)(other.name, other.seconds),
                        ...(alone
                          ? { throwLabel: BOMB_ALONE.throwAt(other.name) }
                          : {}),
                      }
                    : {}),
                  ...(resolvingExpiration
                    ? {
                        status: alone
                          ? BOMB_ALONE.timeUp
                          : "انتهى وقتكم. نحسب النتيجة…",
                      }
                    : {}),
                  ...(notice
                    ? {
                        notice:
                          notice === "incorrect"
                            ? `${missed ? `«${missed}» ` : ""}${BOMB_TYPED.wrong}`
                            : ANSWER_NOTICES[notice],
                        wrong: notice === "incorrect",
                      }
                    : {}),
                  ...(closed
                    ? {
                        closed: {
                          right: moment.right,
                          answer: moment.answer ?? "",
                        },
                      }
                    : {}),
                  onSubmit: (event) => {
                    event.preventDefault();
                    pressed();
                    submitAnswer(answer);
                  },
                  canSend: answerEnabled && Boolean(answer.trim()),
                  onSkip: () => {
                    pressed();
                    skip();
                  },
                  canSkip:
                    canSkip &&
                    !beat &&
                    !skipLocked &&
                    !sending &&
                    connection === "connected",
                  mic:
                    typesOnly || voice.state === "unsupported"
                      ? "none"
                      : voice.state === "permission-denied"
                        ? "blocked"
                        : voice.listening
                          ? "listening"
                          : "off",
                  onMic: voice.toggleMute,
                },
              }
            : {
                waiting: {
                  title: bombAtLine(teamName(shownTeamId)),
                  ...(!alone
                    ? { line: BOMB_COPY.waitLine }
                    : beat
                      ? {}
                      : { line: BOMB_ALONE.waitLine(teamName(shownTeamId)) }),
                  ...(ownSide
                    ? {
                        stopped: {
                          label: alone
                            ? BOMB_ALONE.stoppedAt
                            : BOMB_COPY.stoppedAt,
                          seconds: ownSide.seconds,
                        },
                      }
                    : {}),
                  ...(closed && moment.answer ? { answer: moment.answer } : {}),
                },
              })}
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
          still={Boolean(beat)}
          title={bombAtLine(
            role === "teammate" && holder ? holder.name : teamName(shownTeamId),
          )}
          {...(role === "teammate" && holder && activeSide
            ? { holder: { avatarKey: holder.avatarKey, slot: activeSide.slot } }
            : {})}
          {...(role === "waiting"
            ? {
                // Said before the answer, not beside it.
                ...(!alone
                  ? { line: BOMB_COPY.waitLine }
                  : beat
                    ? {}
                    : { line: BOMB_ALONE.waitLine(teamName(shownTeamId)) }),
                ...(ownSide ? { stoppedSeconds: ownSide.seconds } : {}),
              }
            : {})}
          {...(showsQuestion
            ? {
                ...(alone ? { stoppedLabel: BOMB_ALONE.stoppedAt } : {}),
                question: {
                  prompt: item.prompt,
                  ...(item.type === "image" && mediaUrl
                    ? {
                        picture: (
                          <BombPhonePicture
                            key={`${item.index}:${mediaUrl}`}
                            url={mediaUrl}
                            alt={pictureAlt}
                            decoded={pictureOf(mediaUrl)}
                            grey={item.grey}
                          />
                        ),
                      }
                    : {}),
                  ...(moment.kind === "beat" && moment.answer
                    ? { answer: moment.answer }
                    : {}),
                },
              }
            : {})}
        />
      );
    }
    const other = sides.find((side) => side.id !== shownTeamId);
    const rejected = notice === "incorrect" || notice === "rejected";
    // One engine ends and the next opens many times in a turn. The player is
    // told what holds for the turn, not what this moment's engine is doing.
    const micNote =
      !typesOnly &&
      (voice.muted ||
        voice.stalled ||
        (!voice.listening &&
          voice.state !== "idle" &&
          voice.state !== "listening"));
    const notes = (
      <>
        {clipWaiting && (
          <AnswerNote tone="info" data-testid="bomb-phone-clip-wait">
            ننتظر الصوت على الشاشة…
          </AnswerNote>
        )}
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
    const hasNotes = clipWaiting || Boolean(notice) || micNote;
    return (
      <BombPhoneHolder
        seconds={activeSide?.seconds ?? clockSeconds}
        share={share}
        hurry={hurry}
        {...(other
          ? {
              otherLine: (alone ? BOMB_ALONE.otherLeft : bombOtherLeftLine)(
                other.name,
                other.seconds,
              ),
              ...(alone
                ? {
                    throwLabel: BOMB_ALONE.throwAt(other.name),
                  }
                : {}),
            }
          : {})}
        {...(item.type === "image" && mediaUrl
          ? {
              picture: (
                <BombPhonePicture
                  key={`${item.index}:${mediaUrl}`}
                  url={mediaUrl}
                  alt={pictureAlt}
                  decoded={pictureOf(mediaUrl)}
                  grey={item.grey}
                />
              ),
            }
          : {})}
        prompt={item.prompt}
        {...(resolvingExpiration
          ? {
              status: (
                <p
                  role="status"
                  className="m-0 flex min-h-[96px] items-center justify-center text-center font-play text-[20px] font-bold text-[color:var(--look-ink)]"
                >
                  {alone ? BOMB_ALONE.timeUp : "انتهى وقتكم. نحسب النتيجة…"}
                </p>
              ),
            }
          : {})}
        {...(hasNotes ? { notes } : {})}
        {...(moment.kind === "beat"
          ? { closed: moment.right ? "right" : "skipped" }
          : {})}
        answer={moment.kind === "beat" ? (moment.answer ?? "") : answer}
        onAnswer={(value) => {
          if (beat) return;
          setAnswer(value);
          setNotice(undefined);
        }}
        onSubmit={submit}
        inputRef={answerInputRef}
        inputDisabled={!beat && (!answerEnabled || typedSending)}
        submitDisabled={
          !canSubmit ||
          Boolean(beat) ||
          sending ||
          !answer.trim() ||
          connection !== "connected"
        }
        sending={sending}
        mic={
          typesOnly
            ? "none"
            : voice.muted
            ? "muted"
            : voice.listening && !clipWaiting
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
        skipDisabled={
          !canSkip ||
          Boolean(beat) ||
          clipWaiting ||
          skipLocked ||
          sending ||
          connection !== "connected"
        }
      />
    );
  }

  // ── The room's screen ────────────────────────────────────────────────────
  if (sides.length !== 2) return null;
  // One element per question: the same clip twice in a row still starts again.
  const picture =
    item.type === "image" && mediaUrl ? (
      <BombItemImage
        key={`${item.index}:${mediaUrl}`}
        url={mediaUrl}
        altText={item.altText}
        decoded={pictureOf(mediaUrl)}
        grey={item.grey}
      />
    ) : item.type === "audio" && mediaUrl ? (
      <BombClip
        state={beat ? "ready" : clip.state}
        playing={clip.playing && !beat}
        onUnlock={clip.unlock}
      />
    ) : null;
  const shownScope = beat ? shownBefore?.scopeName : scopeName;

  return (
    <BombTvScreen
      {...(shownScope ? { scope: shownScope } : {})}
      prompt={item.prompt}
      picture={picture}
      teams={[sides[0]!, sides[1]!]}
      activeTeamId={shownTeamId}
      moment={moment}
      rayColor={rayColor}
    />
  );
}

/** The question the runtime is on, whichever field an older server put it in. */
function bombItemOf(runtime: GameplayRuntimeSnapshot) {
  const item = runtime.currentItem;
  const state = runtime.activeRound?.modeState ?? {};
  const text = (value: unknown) => (typeof value === "string" ? value : "");
  const prompt = runtime.prompt ?? text(state.prompt);
  return {
    index: item?.index ?? Number(state.itemIndex ?? 0),
    prompt,
    type:
      item?.media?.type ??
      ((text(state.mediaType) || undefined) as
        "none" | "image" | "audio" | undefined) ??
      (item?.image?.url || state.imageUrl ? "image" : "none"),
    url:
      item?.media?.url ||
      text(state.mediaUrl) ||
      item?.image?.url ||
      text(state.imageUrl),
    altText:
      item?.media?.altText?.trim() ||
      item?.image?.altText?.trim() ||
      text(state.altText).trim() ||
      prompt,
    grey: state.pictureGrey === true,
  };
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
