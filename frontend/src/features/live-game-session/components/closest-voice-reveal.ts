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
 * Plays each stage's sound through one audio element, so two can never be
 * heard together. The server's clock moves the stages on whatever the sound
 * does; a take that ends early, is missing or will not play only lets its own
 * team's words out sooner.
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
  /** This stage's sound is over, or will never play. */
  over: boolean;
  onEnded: () => void;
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
  const current = useRef(key);
  current.current = key;

  useEffect(() => {
    const element = audioRef.current;
    if (!element || !url || !step) return;
    let left = false;
    const giveUp = () => {
      if (!left) setOverKey(key);
    };
    const isOriginal = step.stage === "original";
    const stopAtLimit = () => {
      if (element.currentTime >= CLOSEST_VOICE_MIMIC_PLAY_MAX_SECONDS) {
        element.pause();
      }
    };
    try {
      element.src = url;
      // Opened late, by a slow load or a reload: join it where it is, so it
      // still ends when its stage does.
      const lateMs = (now.current ?? 0) - Date.parse(step.at) - LOAD_MS;
      element.currentTime = Math.max(0, lateMs / 1000);
      if (isOriginal) element.addEventListener("timeupdate", stopAtLimit);
      element.play()?.catch(giveUp);
    } catch {
      giveUp();
    }
    return () => {
      left = true;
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

  const onEnded = useCallback(() => setOverKey(current.current), []);
  const lost = Boolean(
    step?.stage === "take" && step.teamId && failedTakes[step.teamId],
  );
  return { over: lost || (key !== "" && overKey === key), onEnded };
}
