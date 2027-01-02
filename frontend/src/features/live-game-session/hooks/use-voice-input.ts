"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveSessionConnectionState } from "../model";
import { setMicHeld } from "../match/components/stage/phone-sound";

/**
 * Browser speech recognition, and nothing else.
 *
 * This hook knows how to listen and how to hand back one final transcript. It
 * knows nothing about mechanics: not what a transcript means, not whether it may
 * be submitted, not skip words, not commands, not teams, not fair-start. A caller
 * that wanted this hook to "answer" for it would be asking the wrong layer —
 * deciding what speech means is exactly the part that differs between القنبلة and
 * المرحلة, and it belongs with them.
 *
 * **No audio ever reaches Akwaan.** There is no `MediaRecorder`, no
 * `getUserMedia` pipeline, no upload, no persistence and no backend speech
 * service — only the browser's own `SpeechRecognition`. That is not the same as
 * "processed locally": a browser engine may send audio to its vendor's service to
 * recognise it. What is guaranteed here is that Akwaan neither receives nor
 * stores any of it.
 */

export type VoiceInputState =
  | "idle"
  | "listening"
  | "processing"
  | "recognized"
  | "no-speech"
  | "permission-denied"
  | "unsupported"
  | "reconnecting"
  | "error";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence?: number;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  /** The browser's own words for why; Safari passes on Apple's. */
  message?: string;
}

interface SpeechRecognitionLike extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start(): void;
  stop(): void;
  abort(): void;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  onaudiostart?: (() => void) | null;
}

interface SpeechRecognitionConstructor {
  new (): SpeechRecognitionLike;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

/** Long enough to read "تم"; short enough not to cost a player their turn. */
const RECOGNISED_DELAY_MS = 150;
const RESET_DELAY_MS = 1_200;
/**
 * How many of the engine's ranked guesses to keep.
 *
 * Recognition returns its best reading first and then its doubts. In a room
 * where eight people are talking the word the player said is often the second
 * one, so the caller gets the list and lets the server judge it.
 */
const MAX_ALTERNATIVES = 6;
/** Rolling window of recent finals in hot mode (fixes split multi-word answers). */
const RECENT_FINALS_WINDOW_MS = 4_000;
const RECENT_FINALS_MAX = 3;
/** Backend cap on alternativesJson entries. */
const MAX_DELIVERED_ALTERNATIVES = 5;
/** Long enough that a restart is not a busy loop, short enough to feel live. */
const RESTART_DELAY_MS = 250;
/** The longest a struggling engine is left alone before the next try. */
const MAX_RESTART_DELAY_MS = 2_000;
/**
 * A whole-turn listener keeps ONE engine open across tries (see `start`). When
 * that engine ends by itself after hearing something — a platform that cannot
 * stay open, or the service's own limit — the next one opens this soon after
 * the real `onend`, never before.
 */
const AFTER_ANSWER_RESTART_MS = 30;
/** An engine that ends sooner than this without hearing anything is failing. */
const EMPTY_END_MS = 1_000;
/**
 * If a retired engine never fires `onend`, release the controller back to `off`
 * after this safety timeout so the microphone cannot stay wedged forever.
 */
export const STOP_SAFETY_TIMEOUT_MS = 1_500;
/**
 * Grace window for brief `enabled` flickers while connected in hot mode.
 * Results are dropped during the grace, and if `enabled` returns in time the
 * same engine continues without tearing down or restarting.
 */
export const ENABLED_GRACE_MS = 600;
/**
 * A permission refusal after this hook has already heard the player is the
 * browser refusing an overlapping start, not the player saying no. It is
 * retried this many times in a row before it is believed — and "in a row"
 * starts again with every picture, every engine that worked, and every tap on
 * the mic, so one bad moment cannot silence the rest of a turn.
 */
const MAX_REFUSALS_AFTER_HEARING = 3;
/**
 * Failed engines in a row («network», «audio-capture», «aborted», a start that
 * throws, an engine that ends at once) a whole-turn listener rides out on its
 * own, a little later each time, before it stops and waits for a tap.
 *
 * Only a finished sentence or an engine that stays open (`HEALTHY_ENGINE_MS`)
 * starts the count again. Hearing something does not: in a loud room every
 * engine hears something, and a phone whose speech service kept failing opened
 * and closed the mic for the whole turn (playtest, 2026-12-25).
 */
const MAX_TRANSIENT_ERRORS = 5;
/** An engine whose audio has been open this long works, whatever ends it. */
const HEALTHY_ENGINE_MS = 2_000;
/** The server keeps this much of each error; see `compactMicEvidence`. */
const MAX_ERROR_NOTE = 48;
/**
 * Safari has no «no-speech». Its «aborted» covers every way Apple's speech task
 * can fail, silence included, and only the message tells them apart.
 */
const APPLE_SILENCE = /no speech/i;

/**
 * Which speech engine is behind `SpeechRecognition`. They differ in ways the
 * API does not report: Safari's continuous mode is unreliable, and Chrome on
 * Android marks a reading that is still growing as final (with confidence 0).
 */
export type VoiceEngineKind = "ios" | "android" | "desktop";

export function voiceEngineKind(
  userAgent: string = typeof navigator === "undefined"
    ? ""
    : navigator.userAgent,
  touchPoints: number = typeof navigator === "undefined"
    ? 0
    : (navigator.maxTouchPoints ?? 0),
): VoiceEngineKind {
  if (/iPhone|iPad|iPod/i.test(userAgent)) return "ios";
  // iPadOS reports a desktop Mac; only its touch screen tells them apart.
  if (/Macintosh/i.test(userAgent) && touchPoints > 1) return "ios";
  if (/Android/i.test(userAgent)) return "android";
  return "desktop";
}

/**
 * What was measured about the last reading this hook handed over. Carried to
 * the server's log and runtime events by the caller so a playtest can be read
 * back per device; it never decides anything.
 */
export interface VoiceAttemptMeta {
  /** A final result, the engine ending without one, or a reading in progress. */
  src: "final" | "end" | "interim";
  eng: VoiceEngineKind;
  /** Whether the engine was asked to stay open across sentences. */
  cont: boolean;
  /** From the first sound of this sentence to the hand-over. */
  hearMs: number;
  /** Readings seen before the hand-over. */
  interims: number;
  /** Engines opened since the turn, item or question last changed. */
  engines: number;
  /** Engine errors since the previous hand-over, most recent last. */
  errors: string[];
}

/** What the mic is doing right now, for an answer that did not come from it. */
export interface VoiceMicStatus {
  state: VoiceInputState | "muted" | "gave-up";
  eng: VoiceEngineKind;
  /** Engines opened since the turn, item or question last changed. */
  engines: number;
  /**
   * Engine errors since the last hand-over, most recent last: the name, how
   * long that engine had been open, and the browser's reason if it gave one.
   */
  errors: string[];
}

/** Nothing may open the mic from a page nobody is looking at. */
const pageHidden = () =>
  typeof document !== "undefined" && document.visibilityState === "hidden";

type EnginePhase = "off" | "starting" | "listening" | "stopping";

interface EngineController {
  phase: EnginePhase;
  recognition?: SpeechRecognitionLike;
  skip?: () => void;
  retired: boolean;
  pendingStart: boolean;
  stopSafetyTimer?: number;
  graceTimer?: number;
  inGrace: boolean;
}

export const DEFAULT_VOICE_LANG = "ar-SA";

export function useVoiceInput({
  enabled,
  connection,
  lifecycleKey,
  holding = false,
  lang = DEFAULT_VOICE_LANG,
  autoListen = false,
  listenOnTapFor,
  onFinalTranscript,
  onInterimTranscript,
  onSentenceProgress,
}: {
  /** The caller's own rule for "may this surface listen right now". */
  enabled: boolean;
  connection: LiveSessionConnectionState;
  /** Changes when the turn, item or question does; resets everything. */
  lifecycleKey: string;
  /**
   * The mic stays as it is, or opens, but nothing heard counts: القنبلة's old
   * question is still on screen and the next one is about to appear. Ends with
   * a new `lifecycleKey`, which drops whatever was said meanwhile.
   */
  holding?: boolean;
  lang?: string;
  /**
   * Listen for as long as the caller is `enabled`, restarting after every
   * utterance and every silence, until the player mutes it.
   *
   * Off by default. المرحلة asks for one sentence at a time and the player edits
   * it; القنبلة is a 45-second scramble where a second tap to speak again is a
   * second the team does not have.
   */
  autoListen?: boolean;
  /**
   * With `autoListen`: the turn this is. The mic is off at the start of each
   * one, a tap (`toggleMute`) turns it on for the rest of it, and another tap
   * off. Absent, the mic opens by itself.
   */
  listenOnTapFor?: string;
  /**
   * Called once per listening session, with the finalised text and whatever
   * else the engine ranked below it.
   */
  onFinalTranscript: (transcript: string, alternatives: string[]) => void;
  /**
   * Called with the sentence in progress each time its reading changes, before
   * the engine has decided it is over. Whole-turn listeners only: القنبلة asks
   * the server whether the answer is in it yet, because in a loud room the
   * engine's "final" comes late or never.
   */
  onInterimTranscript?: (transcript: string) => void;
  /**
   * The same moment, with the sentence in progress alone: `onInterimTranscript`
   * joins it to the tries said just before. Called first.
   */
  onSentenceProgress?: (sentence: string) => void;
}): {
  state: VoiceInputState;
  transcript: string;
  muted: boolean;
  /**
   * A whole-turn listener is holding the mic for the player. Stays true from
   * one engine to the next, so a screen can show one steady state; false once
   * it is muted, refused, offline or `stalled`.
   */
  listening: boolean;
  /** It stopped trying by itself; a tap on the mic starts it again. */
  stalled: boolean;
  start: () => void;
  stop: (nextState?: VoiceInputState) => void;
  toggleMute: () => void;
  /** Measurements of the last reading handed over; see `VoiceAttemptMeta`. */
  meta: () => VoiceAttemptMeta | undefined;
  /** The mic as it stands now; see `VoiceMicStatus`. */
  micStatus: () => VoiceMicStatus;
} {
  const [state, setState] = useState<VoiceInputState>("idle");
  const [transcript, setTranscript] = useState("");
  const onTap = listenOnTapFor !== undefined;
  const [muted, setMuted] = useState(onTap);
  const [stalled, setStalled] = useState(false);
  // Counts returns to the page, so each one asks again for a listen.
  const [pageReturns, setPageReturns] = useState(0);

  // Single engine lifecycle controller: off → starting → listening → stopping → off.
  // Only one SpeechRecognition instance may ever be active, and a new one never
  // starts before the previous one has fired `onend` (or hit the 1500 ms safety timeout).
  const ctrlRef = useRef<EngineController>({
    phase: "off",
    retired: false,
    pendingStart: false,
    inGrace: false,
  });

  // One semantic result per session in non-hot mode.
  const finalHandledRef = useRef(false);
  const clearTimerRef = useRef<number>();
  const callbackRef = useRef(onFinalTranscript);
  const interimCallbackRef = useRef(onInterimTranscript);
  const sentenceCallbackRef = useRef(onSentenceProgress);
  const autoListenRef = useRef(autoListen);
  const langRef = useRef(lang);
  // Set when an answer was just handed over, so the next listen comes at once.
  const quickRestartRef = useRef(false);
  // The microphone has worked in this hook's life: a later refusal is the
  // browser, not the player.
  const heardBeforeRef = useRef(false);
  const refusalsRef = useRef(0);
  // Engine errors in a row, other than refusals and no-speech; see
  // MAX_TRANSIENT_ERRORS.
  const transientErrorsRef = useRef(0);
  // Engines in a row that ended at once without hearing anything.
  const emptyEndsRef = useRef(0);
  const enginesRef = useRef(0);
  const errorsRef = useRef<string[]>([]);
  const metaRef = useRef<VoiceAttemptMeta>();
  // Recent finals delivered for the current lifecycleKey (hot mode only), so
  // split multi-word answers («نجم» then «البحر») are joined for probing and
  // alternatives. Reset only on lifecycleKey change or engine skip.
  const recentFinalsRef = useRef<Array<{ text: string; at: number }>>([]);
  const enabledRef = useRef(enabled);
  const holdingRef = useRef(holding);
  const connectionRef = useRef(connection);
  const stateRef = useRef(state);
  const mutedRef = useRef(muted);
  const stalledRef = useRef(stalled);
  const healthyTimerRef = useRef<number>();
  const mountedRef = useRef(true);

  enabledRef.current = enabled;
  holdingRef.current = holding;
  connectionRef.current = connection;
  stateRef.current = state;
  mutedRef.current = muted;
  stalledRef.current = stalled;
  langRef.current = lang;

  const gaveUp = () =>
    autoListenRef.current &&
    transientErrorsRef.current + emptyEndsRef.current >= MAX_TRANSIENT_ERRORS;

  /** The mic works, or somebody asked for it again: no failure counts now. */
  const forgetFailures = useCallback(() => {
    refusalsRef.current = 0;
    emptyEndsRef.current = 0;
    transientErrorsRef.current = 0;
    setStalled(false);
  }, []);

  useEffect(() => {
    callbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    interimCallbackRef.current = onInterimTranscript;
  }, [onInterimTranscript]);

  useEffect(() => {
    sentenceCallbackRef.current = onSentenceProgress;
  }, [onSentenceProgress]);

  useEffect(() => {
    autoListenRef.current = autoListen;
  }, [autoListen]);

  const clearTimer = useCallback(() => {
    if (clearTimerRef.current !== undefined) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = undefined;
    }
  }, []);

  const clearGraceTimer = useCallback(() => {
    const ctrl = ctrlRef.current;
    if (ctrl.graceTimer !== undefined) {
      window.clearTimeout(ctrl.graceTimer);
      ctrl.graceTimer = undefined;
    }
    ctrl.inGrace = false;
  }, []);

  const clearStopSafetyTimer = useCallback(() => {
    const ctrl = ctrlRef.current;
    if (ctrl.stopSafetyTimer !== undefined) {
      window.clearTimeout(ctrl.stopSafetyTimer);
      ctrl.stopSafetyTimer = undefined;
    }
  }, []);

  // Forward ref so `finishStopping` can launch a remembered `pendingStart`.
  const launchRef = useRef<() => void>(() => {});

  const canStartNow = useCallback(() => {
    if (!mountedRef.current || pageHidden()) return false;
    if (!enabledRef.current || connectionRef.current !== "connected") {
      return false;
    }
    if (autoListenRef.current && mutedRef.current) return false;
    if (gaveUp()) return false;
    return true;
  }, []);

  const reachOff = useCallback(
    (recognition?: SpeechRecognitionLike) => {
      const ctrl = ctrlRef.current;
      if (recognition && ctrl.recognition && ctrl.recognition !== recognition) {
        return;
      }
      clearStopSafetyTimer();
      window.clearTimeout(healthyTimerRef.current);
      if (ctrl.recognition) {
        ctrl.recognition.onresult = null;
        ctrl.recognition.onerror = null;
        ctrl.recognition.onaudiostart = null;
        ctrl.recognition.onend = null;
      }
      ctrl.phase = "off";
      ctrl.recognition = undefined;
      ctrl.skip = undefined;
      ctrl.retired = false;
      const shouldStart = ctrl.pendingStart;
      ctrl.pendingStart = false;
      if (shouldStart && canStartNow()) {
        launchRef.current();
      }
      // The browser has let the microphone go, unless the next engine has it.
      if (!ctrl.recognition) setMicHeld(ctrl, false);
    },
    [canStartNow, clearStopSafetyTimer],
  );

  const armStopSafety = useCallback(
    (recognition: SpeechRecognitionLike) => {
      const ctrl = ctrlRef.current;
      clearStopSafetyTimer();
      ctrl.stopSafetyTimer = window.setTimeout(() => {
        ctrl.stopSafetyTimer = undefined;
        reachOff(recognition);
      }, STOP_SAFETY_TIMEOUT_MS);
    },
    [clearStopSafetyTimer, reachOff],
  );

  /**
   * Retire the active engine (if any) without detaching `onend`.
   * Only `onend` — or the 1500 ms safety timeout — moves the controller to `off`.
   */
  const retireEngine = useCallback(
    (
      nextState: VoiceInputState = "idle",
      { preservePendingStart = false }: { preservePendingStart?: boolean } = {},
    ) => {
      clearTimer();
      clearGraceTimer();
      window.clearTimeout(healthyTimerRef.current);
      finalHandledRef.current = false;
      const ctrl = ctrlRef.current;
      if (!preservePendingStart) {
        ctrl.pendingStart = false;
      }
      const recognition = ctrl.recognition;
      if (
        recognition &&
        (ctrl.phase === "starting" || ctrl.phase === "listening")
      ) {
        ctrl.phase = "stopping";
        ctrl.retired = true;
        ctrl.skip = undefined;
          // Ignore future results/errors from the retiring engine, but KEEP
        // `onend` attached so we know when the browser has released the mic.
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onaudiostart = null;
        recognition.onend = () => {
          reachOff(recognition);
        };
        armStopSafety(recognition);
        try {
          recognition.abort();
        } catch {
          // If abort throws synchronously, fall back to the safety timeout / onend.
        }
      }
      if (mountedRef.current) {
        setTranscript("");
        setState(nextState);
      }
    },
    [armStopSafety, clearGraceTimer, clearTimer, reachOff],
  );

  const stop = useCallback(
    (nextState: VoiceInputState = "idle") => {
      retireEngine(nextState, { preservePendingStart: false });
    },
    [retireEngine],
  );

  const launchEngine = useCallback(() => {
    const ctrl = ctrlRef.current;
    if (ctrl.phase !== "off" || pageHidden()) return;
    if (!enabledRef.current || connectionRef.current !== "connected") return;
    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setState("unsupported");
      return;
    }

    clearTimer();
    clearGraceTimer();
    const recognition = new Recognition();
    const hot = autoListenRef.current;
    const kind = voiceEngineKind();
    const continuous = hot && kind !== "ios";
    recognition.lang = langRef.current;
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = MAX_ALTERNATIVES;

    setMicHeld(ctrl, true);
    ctrl.phase = "starting";
    ctrl.recognition = recognition;
    ctrl.retired = false;
    ctrl.pendingStart = false;
    finalHandledRef.current = false;
    enginesRef.current += 1;
    setTranscript("");
    setState("listening");

    const startedAt = Date.now();
    // Results below this index have been handed over (or dropped by a skip).
    let delivered = 0;
    // How many results the engine has reported so far.
    let seen = 0;
    // The sentence in progress as the player has seen it on screen, kept for
    // an engine that ends without ever marking a result final (Safari on
    // iPhone does): what they saw is what they said, so the end delivers it.
    let lastReading = "";
    let sentenceStartedAt: number | undefined;
    let interims = 0;
    let heardSomething = false;
    // Set by any error but no-speech: the end that follows an error must leave
    // the error showing, not turn a half-heard reading into an answer.
    let failed = false;
    // Whether the microphone had already worked before THIS engine started.
    const heardEarlier = heardBeforeRef.current;

    const noteError = (note: string) => {
      errorsRef.current = [
        ...errorsRef.current,
        note.slice(0, MAX_ERROR_NOTE),
      ].slice(-3);
    };
    const isStale = () => ctrl.retired || ctrl.recognition !== recognition;

    const measure = (src: VoiceAttemptMeta["src"]): VoiceAttemptMeta => ({
      src,
      eng: kind,
      cont: continuous,
      hearMs: Date.now() - (sentenceStartedAt ?? Date.now()),
      interims,
      engines: enginesRef.current,
      errors: errorsRef.current.slice(-3),
    });
    const heard = () => {
      heardSomething = true;
      heardBeforeRef.current = true;
      sentenceStartedAt ??= Date.now();
    };
    const forgetSentence = () => {
      lastReading = "";
      sentenceStartedAt = undefined;
      interims = 0;
    };
    const pruneRecentFinals = (now: number) => {
      const fresh = recentFinalsRef.current.filter(
        (entry) => now - entry.at <= RECENT_FINALS_WINDOW_MS,
      );
      recentFinalsRef.current = fresh.slice(-RECENT_FINALS_MAX);
      return recentFinalsRef.current;
    };
    const deliver = (
      finalTranscript: string,
      alternatives: string[],
      src: "final" | "end",
    ) => {
      metaRef.current = measure(src);
      errorsRef.current = [];
      forgetFailures();
      forgetSentence();
      setTranscript(finalTranscript);
      if (hot) {
        const now = Date.now();
        const prior = pruneRecentFinals(now);
        const updated = [...prior, { text: finalTranscript, at: now }].slice(
          -RECENT_FINALS_MAX,
        );
        recentFinalsRef.current = updated;
        const joinedWindow = updated.map((entry) => entry.text).join(" ");
        const deliveredAlternatives = alternatives.slice(
          0,
          MAX_DELIVERED_ALTERNATIVES,
        );
        if (
          updated.length > 1 &&
          joinedWindow !== finalTranscript &&
          !deliveredAlternatives.includes(joinedWindow)
        ) {
          if (deliveredAlternatives.length >= MAX_DELIVERED_ALTERNATIVES) {
            deliveredAlternatives[deliveredAlternatives.length - 1] =
              joinedWindow;
          } else {
            deliveredAlternatives.push(joinedWindow);
          }
        }
        callbackRef.current(finalTranscript, deliveredAlternatives);
        return;
      }
      finalHandledRef.current = true;
      setState("processing");
      clearTimerRef.current = window.setTimeout(() => {
        setState("recognized");
        callbackRef.current(finalTranscript, alternatives);
        clearTimerRef.current = window.setTimeout(() => {
          setTranscript("");
          setState("idle");
          clearTimerRef.current = undefined;
        }, RESET_DELAY_MS);
      }, RECOGNISED_DELAY_MS);
    };
    // Chrome on Android marks a reading that is still growing as final, with
    // confidence 0; the real final carries a confidence.
    const isFinal = (result: SpeechRecognitionResultLike) =>
      result.isFinal && !(kind === "android" && result[0]?.confidence === 0);

    /**
     * Safari's one-sentence engine reports everything as a single result that
     * keeps growing. Once that result has been handed over or dropped, nothing
     * this engine says can be read again, so it is asked to end and the next one
     * opens from its `onend`. If `onend` never comes, the safety timeout stands
     * in for it: without this the mic showed «أستمع» and heard nothing.
     */
    const endSentenceEngine = () => {
      if (!hot || continuous || isStale()) return;
      if (ctrl.stopSafetyTimer !== undefined) return;
      ctrl.stopSafetyTimer = window.setTimeout(() => {
        ctrl.stopSafetyTimer = undefined;
        recognition.onend?.();
      }, STOP_SAFETY_TIMEOUT_MS);
      try {
        recognition.stop();
      } catch {
        // Fall back to onend / safety timeout.
      }
    };

    if (hot) {
      ctrl.skip = () => {
        const midSentence = seen > 0;
        delivered = seen;
        recentFinalsRef.current = [];
        forgetSentence();
        if (midSentence) endSentenceEngine();
      };
    }

    recognition.onaudiostart = () => {
      if (isStale()) return;
      ctrl.phase = "listening";
      // From here, not from the start: until the audio opens the browser may
      // still be asking the player.
      window.clearTimeout(healthyTimerRef.current);
      healthyTimerRef.current = window.setTimeout(
        forgetFailures,
        HEALTHY_ENGINE_MS,
      );
    };

    recognition.onresult = (event) => {
      if (isStale()) return;
      seen = event.results.length;
      // During the 600 ms enabled-flicker grace window, drop all results:
      // advance `delivered` so nothing said while disabled leaks once enabled returns.
      if (ctrl.inGrace) {
        delivered = seen;
        forgetSentence();
        if (seen > 0) endSentenceEngine();
        return;
      }
      // The same while the caller holds, but the engine is left alone: the new
      // question ends it once if it must (Safari), not twice.
      if (holdingRef.current) {
        delivered = seen;
        forgetSentence();
        return;
      }
      if (!hot && finalHandledRef.current) return;
      const parts: string[] = [];
      for (let index = delivered; index < event.results.length; index += 1) {
        const result = event.results[index];
        const value = result?.[0]?.transcript?.trim() ?? "";
        if (!value) continue;
        heard();
        if (!isFinal(result)) {
          parts.push(value);
          continue;
        }
        const lead = parts.join(" ");
        const withLead = (text: string) => (lead ? `${lead} ${text}` : text);
        const finalTranscript = withLead(value);
        const finalAlternatives: string[] = [];
        for (
          let rank = 1;
          rank < Math.min(result.length, MAX_ALTERNATIVES);
          rank += 1
        ) {
          const alternative = result[rank]?.transcript?.trim() ?? "";
          if (
            alternative &&
            alternative !== value &&
            !finalAlternatives.includes(withLead(alternative))
          ) {
            finalAlternatives.push(withLead(alternative));
          }
        }
        parts.length = 0;
        delivered = index + 1;
        deliver(finalTranscript, finalAlternatives, "final");
        if (hot) endSentenceEngine();
        if (!hot) {
          ctrl.phase = "stopping";
          ctrl.retired = true;
          armStopSafety(recognition);
          try {
            recognition.stop();
          } catch {
            // Fall back to onend / safety timeout.
          }
          return;
        }
      }
      const reading = parts.join(" ");
      if (reading && reading !== lastReading) {
        lastReading = reading;
        interims += 1;
        setTranscript(reading);
        if (hot) {
          metaRef.current = measure("interim");
          const recent = pruneRecentFinals(Date.now());
          const offered = recent.length
            ? `${recent.map((entry) => entry.text).join(" ")} ${reading}`
            : reading;
          sentenceCallbackRef.current?.(reading);
          interimCallbackRef.current?.(offered);
        }
      }
    };

    recognition.onerror = (event) => {
      if (isStale()) return;
      finalHandledRef.current = false;
      window.clearTimeout(healthyTimerRef.current);
      const openMs = Date.now() - startedAt;
      const reason = event.message?.replace(/\s+/g, " ").trim();
      noteError(`${event.error} ${openMs}ms${reason ? ` ${reason}` : ""}`);
      const silence =
        event.error === "no-speech" ||
        (event.error === "aborted" &&
          openMs >= EMPTY_END_MS &&
          APPLE_SILENCE.test(reason ?? ""));
      if (!silence) failed = true;
      const refused =
        event.error === "not-allowed" || event.error === "service-not-allowed";
      if (silence) {
        setState("no-speech");
      } else if (
        refused &&
        heardEarlier &&
        refusalsRef.current < MAX_REFUSALS_AFTER_HEARING
      ) {
        refusalsRef.current += 1;
        setState("error");
      } else if (refused) {
        setState("permission-denied");
      } else {
        transientErrorsRef.current += 1;
        setState("error");
        if (gaveUp()) setStalled(true);
      }
      // Keep the controller in `stopping` until the engine's real `onend`
      // arrives (or the 1500 ms safety timeout fires), so no new engine can
      // overlap the dying one. For a silence, keep `retired = false` so
      // `onend` can still deliver any last interim reading.
      ctrl.phase = "stopping";
      if (!silence) {
        ctrl.retired = true;
      }
      ctrl.skip = undefined;
      recognition.onresult = null;
      recognition.onerror = null;
      recognition.onaudiostart = null;
      armStopSafety(recognition);
    };

    recognition.onend = () => {
      const wasRetired = ctrl.retired;
      if (ctrl.recognition !== recognition) return;
      if (!wasRetired && !failed) {
        if (hot) {
          if (!ctrl.inGrace && !holdingRef.current && lastReading)
            deliver(lastReading, [], "end");
          if (heardSomething) {
            quickRestartRef.current = true;
            setState("idle");
          } else {
            if (Date.now() - startedAt < EMPTY_END_MS) {
              emptyEndsRef.current += 1;
            }
            if (gaveUp()) {
              setState("error");
              setStalled(true);
            } else {
              setState((current) =>
                current === "listening" ? "no-speech" : current,
              );
            }
          }
        } else {
          if (!finalHandledRef.current && lastReading) {
            deliver(lastReading, [], "end");
          } else if (!finalHandledRef.current) {
            setState((current) =>
              current === "listening" ? "no-speech" : current,
            );
          }
        }
      }
      reachOff(recognition);
    };

    try {
      recognition.start();
      if (ctrl.recognition === recognition && ctrl.phase === "starting") {
        ctrl.phase = "listening";
      }
    } catch {
      noteError("start-threw");
      transientErrorsRef.current += 1;
      reachOff(recognition);
      setState("error");
      if (gaveUp()) setStalled(true);
    }
    // `gaveUp` reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armStopSafety, clearGraceTimer, clearTimer, forgetFailures, reachOff]);

  launchRef.current = launchEngine;

  const start = useCallback(() => {
    if (pageHidden()) return;
    if (!enabledRef.current || connectionRef.current !== "connected") return;
    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setState("unsupported");
      return;
    }
    const ctrl = ctrlRef.current;
    if (ctrl.phase === "off") {
      launchEngine();
      return;
    }
    if (ctrl.phase === "stopping") {
      // Remember the request; `reachOff` will launch immediately once `onend`
      // (or the safety timeout) releases the previous engine.
      ctrl.pendingStart = true;
      return;
    }
    // Currently starting or listening: retire cleanly and start once `off`.
    ctrl.pendingStart = true;
    retireEngine("idle", { preservePendingStart: true });
  }, [launchEngine, retireEngine]);

  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  }, [start]);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      !window.SpeechRecognition &&
      !window.webkitSpeechRecognition
    ) {
      setState("unsupported");
    }
  }, []);

  // Connection and `enabled` lifecycle with 600 ms grace for brief `enabled`
  // flickers while connected in hot mode.
  useEffect(() => {
    const ctrl = ctrlRef.current;
    if (connection !== "connected") {
      // Connection drop: stop immediately, no grace.
      stop(connection === "error" ? "error" : "reconnecting");
      return;
    }
    if (!enabled) {
      if (
        autoListenRef.current &&
        (ctrl.phase === "starting" || ctrl.phase === "listening")
      ) {
        // Brief flicker while connected: drop results during the 600 ms grace
        // and only stop if `enabled` stays false past the grace.
        ctrl.inGrace = true;
        if (ctrl.graceTimer === undefined) {
          ctrl.graceTimer = window.setTimeout(() => {
            ctrl.graceTimer = undefined;
            if (!enabledRef.current) {
              stop("idle");
            } else {
              ctrl.inGrace = false;
            }
          }, ENABLED_GRACE_MS);
        }
        return;
      }
      stop("idle");
      return;
    }
    // `enabled` is true and `connection === "connected"`: cancel any grace timer
    // and continue with the same engine if it is still open.
    clearGraceTimer();
    if (
      state === "reconnecting" ||
      (state === "error" && !gaveUp())
    ) {
      setState("idle");
    }
    // `gaveUp` reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clearGraceTimer, connection, enabled, state, stop]);

  useEffect(() => {
    // A new picture asks a mic that failed once more, not five times more: a
    // phone that cannot listen would open and close it on every picture.
    refusalsRef.current = 0;
    transientErrorsRef.current = Math.min(
      transientErrorsRef.current + emptyEndsRef.current,
      MAX_TRANSIENT_ERRORS - 1,
    );
    emptyEndsRef.current = 0;
    errorsRef.current = [];
    recentFinalsRef.current = [];
    const ctrl = ctrlRef.current;
    if (
      autoListenRef.current &&
      (ctrl.phase === "starting" || ctrl.phase === "listening") &&
      enabledRef.current &&
      connectionRef.current === "connected"
    ) {
      // Same player, next picture (a skip): the microphone stays open. Only
      // the sentence in progress is dropped — it was said to the old picture.
      enginesRef.current = 1;
      ctrl.skip?.();
      setTranscript("");
      return;
    }
    enginesRef.current = 0;
    // The one try a mic that failed gets here is made at once, not after the
    // wait its failures had earned.
    if (transientErrorsRef.current > 0) quickRestartRef.current = true;
    // The last engine may still be letting go of the mic (a tap on «تخطي» stops
    // it) with the next start already waiting for it. Keep that start: the
    // state is already "idle", so nothing else would ever ask again and the mic
    // stayed deaf for the rest of the turn. `reachOff` re-checks it may listen.
    retireEngine(connection === "connected" ? "idle" : "reconnecting", {
      preservePendingStart: autoListenRef.current && ctrl.phase === "stopping",
    });
    // The key changes when the turn or current item changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lifecycleKey]);

  /**
   * Leaving the page and coming back to it.
   *
   * A phone suspends a hidden page with its engine open, and may never report
   * that the engine ended: the mic then said «أستمع» and heard nothing, on this
   * picture and the next ones. So the engine is let go when the page is hidden,
   * and again on return in case only the return was reported. The return then
   * asks for a listen (whole-turn listeners only), and `reachOff` still decides
   * when the old engine is out of the way.
   */
  useEffect(() => {
    const letGo = () => {
      // Offline has already stopped it, and owns what the player is told.
      if (connectionRef.current !== "connected") return;
      if (stateRef.current === "unsupported") return;
      // A finished sentence is on its way to the caller: let it arrive.
      if (clearTimerRef.current !== undefined) return;
      stop("idle");
    };
    const comeBack = () => {
      // Whatever failed on the way out or while hidden was not the player.
      forgetFailures();
      setPageReturns((count) => count + 1);
    };
    const onVisibility = () => {
      letGo();
      if (!pageHidden()) comeBack();
    };
    // Safari's page cache can keep and restore a page without hiding it.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) comeBack();
    };
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pagehide", letGo);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pagehide", letGo);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [forgetFailures, stop]);

  // Cleanup on unmount: cancel all timers and abort any open engine without
  // scheduling a post-unmount restart.
  useEffect(() => {
    mountedRef.current = true;
    const ctrl = ctrlRef.current;
    return () => {
      mountedRef.current = false;
      clearTimer();
      clearGraceTimer();
      clearStopSafetyTimer();
      window.clearTimeout(healthyTimerRef.current);
      ctrl.pendingStart = false;
      const rec = ctrl.recognition;
      ctrl.recognition = undefined;
      ctrl.skip = undefined;
      ctrl.phase = "off";
      if (rec) {
        rec.onresult = null;
        rec.onerror = null;
        rec.onaudiostart = null;
        rec.onend = null;
        try {
          rec.abort();
        } catch {
          // Ignore unmount abort errors.
        }
      }
      setMicHeld(ctrl, false);
    };
  }, [clearGraceTimer, clearStopSafetyTimer, clearTimer]);

  const toggleMute = useCallback(() => {
    // A tap on the mic is the player asking for it: every count of past
    // failures starts again, including a refusal that had been believed.
    const retry =
      !mutedRef.current &&
      (stalledRef.current ||
        (autoListenRef.current && stateRef.current === "permission-denied"));
    forgetFailures();
    stop("idle");
    // A mic that gave up or was refused is not listening, so muting it would
    // mean nothing: the tap asks it to try again. It starts from the tap itself,
    // because a phone may allow the microphone only in answer to a touch.
    if (retry) {
      startRef.current();
      return;
    }
    // From the tap itself, for the same reason.
    if (onTap && mutedRef.current) {
      mutedRef.current = false;
      startRef.current();
    }
    setMuted((current) => !current);
  }, [forgetFailures, onTap, stop]);

  /**
   * Listening again by itself, for as long as it is this player's turn.
   *
   * This effect only *requests* a start; the controller decides *when* — never
   * starting a new engine before the previous one has reached `off`.
   */
  useEffect(() => {
    if (!autoListen || muted || !enabled || connection !== "connected") return;
    if (state !== "idle" && state !== "no-speech") return;
    const struggles =
      refusalsRef.current + emptyEndsRef.current + transientErrorsRef.current;
    const delay = quickRestartRef.current
      ? AFTER_ANSWER_RESTART_MS
      : Math.min(
          MAX_RESTART_DELAY_MS,
          RESTART_DELAY_MS * 2 ** Math.max(0, struggles - 1),
        );
    const timer = window.setTimeout(() => {
      quickRestartRef.current = false;
      startRef.current();
    }, delay);
    return () => window.clearTimeout(timer);
  }, [autoListen, connection, enabled, muted, pageReturns, state]);

  // A new turn, item or question unmutes: silence is for the moment a player
  // asked for it, not for the rest of the challenge. A mic that waits for a tap
  // goes back to waiting for one when the turn is over, not before.
  const mutedFor = listenOnTapFor ?? lifecycleKey;
  useEffect(() => {
    setMuted(onTap);
  }, [mutedFor, onTap]);

  const meta = useCallback(() => metaRef.current, []);
  const micStatus = useCallback(
    (): VoiceMicStatus => ({
      state: mutedRef.current
        ? "muted"
        : stalledRef.current
          ? "gave-up"
          : stateRef.current,
      eng: voiceEngineKind(),
      engines: enginesRef.current,
      errors: errorsRef.current.slice(-3),
    }),
    [],
  );

  const listening =
    autoListen &&
    enabled &&
    connection === "connected" &&
    !muted &&
    !stalled &&
    state !== "permission-denied" &&
    state !== "unsupported";
  // Held from one engine to the next as well, so a phone that sounds its own
  // game stays quiet for the whole turn and not only while an engine is open.
  const turnHold = useRef({});
  useEffect(() => {
    const holder = turnHold.current;
    setMicHeld(holder, listening);
    return () => setMicHeld(holder, false);
  }, [listening]);

  return {
    state,
    transcript,
    muted,
    listening,
    stalled,
    start,
    stop,
    toggleMute,
    meta,
    micStatus,
  };
}
