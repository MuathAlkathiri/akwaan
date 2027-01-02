import { useCallback, useEffect, useRef, useState, type RefObject } from "react";
import { CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS } from "../closest-value";

/**
 * «تقليد الصوت»'s staged reveal (owner, 2026-12-30): the clip, the first
 * team's take, its words and score, the second team's take, its words and
 * score, then the winner. The server says when each stage starts, so the
 * room's screen, the phones and a page opened in the middle all agree.
 */
export interface VoiceRevealStep {
  stage: "original" | "take" | "score" | "winner";
  teamId?: string;
  /** ISO, on the server's clock. */
  at: string;
}

export function readVoiceRevealSteps(raw: unknown): VoiceRevealStep[] {
  if (typeof raw !== "string") return [];
  try {
    const steps = JSON.parse(raw) as unknown;
    return Array.isArray(steps) ? (steps as VoiceRevealStep[]) : [];
  } catch {
    return [];
  }
}

/** What may be shown and heard at one moment. */
export interface VoiceRevealMoment {
  /** The stage under way; undefined when nothing is staged. */
  step?: VoiceRevealStep;
  /** The teams whose words and score are out. */
  scored: ReadonlySet<string>;
  /** The winner, the point and the takes' replay are out. */
  winner: boolean;
}

/** No stages (an older server) or no clock yet: everything is out. */
export function voiceRevealAt(
  steps: readonly VoiceRevealStep[],
  serverNowMs: number | undefined,
): VoiceRevealMoment | undefined {
  if (!steps.length || serverNowMs === undefined) return undefined;
  const begun = steps.filter((step) => Date.parse(step.at) <= serverNowMs);
  return {
    // A clock a hair behind the server's is still in the first stage.
    step: begun.at(-1) ?? steps[0]!,
    scored: new Set(
      begun.flatMap((step) =>
        step.stage === "score" && step.teamId ? [step.teamId] : [],
      ),
    ),
    winner: begun.some((step) => step.stage === "winner"),
  };
}

/**
 * How far phones stay behind the server's moment, so that a phone whose clock
 * reads a little early never tells the winner before the room's screen.
 */
export const VOICE_REVEAL_PHONE_LAG_MS = 500;
/** What the server allows each sound to load; mirrors its listening buffer. */
const LOAD_MS = 1_000;

/**
 * Says on the console that a sound of the reveal was not heard, and why. Never
 * who recorded it, its id or its address.
 */
export function warnVoiceReveal(
  what: "original" | "take",
  reason: string,
): void {
  console.warn(`[voice-reveal] ${what} not played: ${reason}`);
}

/**
 * Plays each stage's sound through one audio element, so two can never be
 * heard together. Only the server's clock moves the stages on: a take that is
 * lost, blocked or broken is a silent stage, and its score still waits for its
 * own.
 */
export function useVoiceRevealPlayback({
  audioRef,
  moment,
  serverNowMs,
  originalUrl,
  takeUrls,
  failedTakes,
}: {
  audioRef: RefObject<HTMLAudioElement>;
  /** Undefined where nothing is played: a phone, or no staged reveal. */
  moment: VoiceRevealMoment | undefined;
  serverNowMs: number | undefined;
  originalUrl: string | undefined;
  takeUrls: Readonly<Record<string, string>>;
  failedTakes: Readonly<Record<string, boolean>>;
}): {
  /** This stage's sound is over, or is not playing: its bars rest. */
  over: boolean;
  onEnded: () => void;
  onError: () => void;
} {
  const step = moment?.step;
  const key = step ? `${step.stage}:${step.teamId ?? ""}:${step.at}` : "";
  const url =
    step?.stage === "original"
      ? originalUrl
      : step?.stage === "take" && step.teamId
        ? takeUrls[step.teamId]
        : undefined;
  const [overKey, setOverKey] = useState("");
  const now = useRef(serverNowMs);
  now.current = serverNowMs;
  const current = useRef({ key, stage: step?.stage });
  current.current = { key, stage: step?.stage };

  useEffect(() => {
    const element = audioRef.current;
    if (!element || !url || !step) return;
    let left = false;
    const what = step.stage === "original" ? "original" : "take";
    const stopAtLimit = () => {
      if (element.currentTime >= CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS) {
        element.pause();
      }
    };
    const unarm = () => {
      document.removeEventListener("pointerdown", start);
      document.removeEventListener("keydown", start);
    };
    const giveUp = (error: unknown) => {
      if (left) return;
      const reason = (error as { name?: string } | undefined)?.name ?? "error";
      warnVoiceReveal(what, reason);
      setOverKey(key);
      // The browser wants a touch first: the next one starts what is left.
      if (reason === "NotAllowedError") {
        document.addEventListener("pointerdown", start);
        document.addEventListener("keydown", start);
      }
    };
    function start() {
      unarm();
      if (left || !element) return;
      try {
        // Opened late, by a slow load or a reload: join it where it is, so it
        // still ends when its stage does.
        const lateMs = (now.current ?? 0) - Date.parse(step!.at) - LOAD_MS;
        element.currentTime = Math.max(0, lateMs / 1000);
        setOverKey("");
        element.play()?.catch(giveUp);
      } catch (error) {
        giveUp(error);
      }
    }
    element.src = url;
    if (what === "original") {
      element.addEventListener("timeupdate", stopAtLimit);
    }
    start();
    return () => {
      left = true;
      unarm();
      element.removeEventListener("timeupdate", stopAtLimit);
      try {
        element.pause();
      } catch {
        // Playback unavailable in this environment.
      }
    };
    // `key` names the step; the clock is read once, when its sound starts.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [audioRef, key, url]);

  const onEnded = useCallback(() => setOverKey(current.current.key), []);
  const onError = useCallback(() => {
    const { key: failedKey, stage } = current.current;
    if (stage === "original" || stage === "take") {
      warnVoiceReveal(stage, "media error");
    }
    setOverKey(failedKey);
  }, []);
  const lost = Boolean(
    step?.stage === "take" && step.teamId && failedTakes[step.teamId],
  );
  return {
    over: lost || (key !== "" && overKey === key),
    onEnded,
    onError,
  };
}
