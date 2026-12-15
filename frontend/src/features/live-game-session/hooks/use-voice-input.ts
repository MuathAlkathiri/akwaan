"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveSessionConnectionState } from "../model";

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
 * the end. After the end, never on a timer from the answer: a recogniser
 * started while the last one still holds the microphone is refused by the
 * browser (2026-12-08 playtest: a 60 ms timer left القنبلة's mic dead for the
 * rest of the turn).
 */
const AFTER_ANSWER_RESTART_MS = 30;
/** An engine that ends sooner than this without hearing anything is failing. */
const EMPTY_END_MS = 1_000;
/**
 * A permission refusal after this hook has already heard the player is the
 * browser refusing an overlapping start, not the player saying no. It is
 * retried this many times in a row before it is believed — and "in a row"
 * starts again with every picture, every sound heard, and every tap on the
 * mic, so one bad moment cannot silence the rest of a turn.
 */
const MAX_REFUSALS_AFTER_HEARING = 3;
/**
 * Engine errors in a row («network», «audio-capture», «aborted», a start that
 * throws) a whole-turn listener rides out on its own, a little later each time,
 * before it stops asking for this item. A microphone another app holds, or a
 * phone with no network, fails at once on every start: without a cap it would be
 * asked four times a second for the whole turn. The cap resets with the next
 * picture or turn, with anything heard, and with a tap on the mic.
 */
const MAX_TRANSIENT_ERRORS = 5;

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
 * the server's log by the caller so a playtest can be read back per device;
 * it never decides anything.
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

export const DEFAULT_VOICE_LANG = "ar-SA";

export function useVoiceInput({
  enabled,
  connection,
  lifecycleKey,
  lang = DEFAULT_VOICE_LANG,
  autoListen = false,
  onFinalTranscript,
  onInterimTranscript,
}: {
  /** The caller's own rule for "may this surface listen right now". */
  enabled: boolean;
  connection: LiveSessionConnectionState;
  /** Changes when the turn, item or question does; resets everything. */
  lifecycleKey: string;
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
}): {
  state: VoiceInputState;
  transcript: string;
  muted: boolean;
  start: () => void;
  stop: (nextState?: VoiceInputState) => void;
  toggleMute: () => void;
  /** Measurements of the last reading handed over; see `VoiceAttemptMeta`. */
  meta: () => VoiceAttemptMeta | undefined;
} {
  const [state, setState] = useState<VoiceInputState>("idle");
  const [transcript, setTranscript] = useState("");
  const [muted, setMuted] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike>();
  // The running whole-turn engine, and how to make it forget the sentence in
  // progress without letting go of the microphone.
  const engineRef = useRef<{
    recognition: SpeechRecognitionLike;
    skip: () => void;
  }>();
  // One semantic result per session. Speech engines emit `isFinal` more than
  // once for the same utterance, and a caller that submitted twice because of it
  // would be sending two gameplay commands for one sentence.
  const finalHandledRef = useRef(false);
  const clearTimerRef = useRef<number>();
  const callbackRef = useRef(onFinalTranscript);
  const interimCallbackRef = useRef(onInterimTranscript);
  const autoListenRef = useRef(autoListen);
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
  const connectionRef = useRef(connection);
  const stateRef = useRef(state);
  const mutedRef = useRef(muted);
  enabledRef.current = enabled;
  connectionRef.current = connection;
  stateRef.current = state;
  mutedRef.current = muted;
  // A whole-turn listener that has met too many engine errors in a row for this
  // item: it stays in `error`, and waits for the next item or a tap.
  const gaveUp = () =>
    autoListenRef.current &&
    transientErrorsRef.current >= MAX_TRANSIENT_ERRORS;

  useEffect(() => {
    callbackRef.current = onFinalTranscript;
  }, [onFinalTranscript]);

  useEffect(() => {
    interimCallbackRef.current = onInterimTranscript;
  }, [onInterimTranscript]);

  useEffect(() => {
    autoListenRef.current = autoListen;
  }, [autoListen]);

  const clearTimer = useCallback(() => {
    if (clearTimerRef.current) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = undefined;
    }
  }, []);

  const stop = useCallback(
    (nextState: VoiceInputState = "idle") => {
      clearTimer();
      const recognition = recognitionRef.current;
      recognitionRef.current = undefined;
      engineRef.current = undefined;
      if (recognition) {
        recognition.onresult = null;
        recognition.onerror = null;
        recognition.onend = null;
        recognition.abort();
      }
      finalHandledRef.current = false;
      setTranscript("");
      setState(nextState);
    },
    [clearTimer],
  );

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      !window.SpeechRecognition &&
      !window.webkitSpeechRecognition
    ) {
      setState("unsupported");
    }
  }, []);

  useEffect(() => {
    if (!enabled) {
      stop(connection === "connected" ? "idle" : "reconnecting");
    } else if (connection !== "connected") {
      stop(connection === "error" ? "error" : "reconnecting");
    } else if (
      state === "reconnecting" ||
      // An engine error clears itself so the mic can try again, unless this
      // item has already used up its tries (see MAX_TRANSIENT_ERRORS).
      (state === "error" && !gaveUp())
    ) {
      setState("idle");
    }
    // `gaveUp` reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection, enabled, state, stop]);

  useEffect(() => {
    // A new picture is a fresh start for everything that counts failures.
    refusalsRef.current = 0;
    emptyEndsRef.current = 0;
    transientErrorsRef.current = 0;
    errorsRef.current = [];
    recentFinalsRef.current = [];
    const engine = engineRef.current;
    if (
      autoListenRef.current &&
      engine &&
      enabledRef.current &&
      connectionRef.current === "connected"
    ) {
      // Same player, next picture (a skip): the microphone stays open. Only
      // the sentence in progress is dropped — it was said to the old picture.
      enginesRef.current = 1;
      engine.skip();
      setTranscript("");
      return;
    }
    enginesRef.current = 0;
    stop(connection === "connected" ? "idle" : "reconnecting");
    // The key changes when the turn or current item changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lifecycleKey]);

  useEffect(() => () => stop("idle"), [stop]);

  const start = useCallback(() => {
    if (!enabled || connection !== "connected") return;
    const Recognition =
      window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!Recognition) {
      setState("unsupported");
      return;
    }

    stop("idle");
    const recognition = new Recognition();
    // A whole-turn listener keeps this one engine open for every try of the
    // turn. Stopping it after each sentence and opening another left the
    // phone deaf for 0.3–0.7 s — exactly when a player repeats the name
    // (2026-12-10 diagnosis). Safari's continuous mode is unreliable, so iOS
    // keeps the sentence-at-a-time engine and reopens at its end.
    const hot = autoListenRef.current;
    const kind = voiceEngineKind();
    const continuous = hot && kind !== "ios";
    recognition.lang = lang;
    recognition.continuous = continuous;
    recognition.interimResults = true;
    recognition.maxAlternatives = MAX_ALTERNATIVES;
    recognitionRef.current = recognition;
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
    // What this engine itself hears does not count: a refusal in the same
    // session is still the player's word.
    const heardEarlier = heardBeforeRef.current;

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
      refusalsRef.current = 0;
      emptyEndsRef.current = 0;
      transientErrorsRef.current = 0;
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
        // No confirmation step and no pause: the answer goes now, and the
        // engine goes on listening. Whatever the server makes of it, the
        // player's next word is already being heard.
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
    // confidence 0; the real final carries a confidence. Elsewhere a final is
    // a final whatever its confidence.
    const isFinal = (result: SpeechRecognitionResultLike) =>
      result.isFinal && !(kind === "android" && result[0]?.confidence === 0);

    if (hot) {
      engineRef.current = {
        recognition,
        skip: () => {
          delivered = seen;
          recentFinalsRef.current = [];
          forgetSentence();
        },
      };
    }

    recognition.onaudiostart = () => {
      // The microphone opened: whatever was refused before is over.
      refusalsRef.current = 0;
    };

    recognition.onresult = (event) => {
      seen = event.results.length;
      if (!hot && finalHandledRef.current) return;
      // Read from the first result not yet handed over, not from the event's
      // own index: an engine reports what it is sure of and what it is still
      // deciding as separate results, and the sentence is all of them.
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
        // The engine's own runners-up for this same sentence.
        const finalAlternatives: string[] = [];
        for (
          let rank = 1;
          rank < Math.min(result.length, MAX_ALTERNATIVES);
          rank += 1
        ) {
          const alternative = result[rank]?.transcript?.trim() ?? "";
          // The engine repeats itself when it is confident; one guess is one
          // guess however many times it is ranked.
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
        if (!hot) {
          recognition.stop();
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
          interimCallbackRef.current?.(offered);
        }
      }
    };

    recognition.onerror = (event) => {
      recognitionRef.current = undefined;
      finalHandledRef.current = false;
      errorsRef.current = [...errorsRef.current, event.error].slice(-3);
      if (event.error !== "no-speech") failed = true;
      const refused =
        event.error === "not-allowed" || event.error === "service-not-allowed";
      if (event.error === "no-speech") {
        setState("no-speech");
      } else if (
        refused &&
        heardEarlier &&
        refusalsRef.current < MAX_REFUSALS_AFTER_HEARING
      ) {
        // The mic worked a moment ago: this is the browser refusing a start
        // that overlapped the last engine. Recover like any engine error,
        // a little later each time.
        refusalsRef.current += 1;
        setState("error");
      } else if (refused) {
        setState("permission-denied");
      } else {
        // «network», «audio-capture», «aborted»…: worth another try, but not
        // forever. See MAX_TRANSIENT_ERRORS.
        transientErrorsRef.current += 1;
        setState("error");
      }
    };

    recognition.onend = () => {
      if (recognitionRef.current === recognition) {
        recognitionRef.current = undefined;
      }
      if (engineRef.current?.recognition === recognition) {
        engineRef.current = undefined;
      }
      if (failed) return;
      if (hot) {
        if (lastReading) deliver(lastReading, [], "end");
        if (heardSomething) {
          // It heard the player and let go: the next engine opens at once.
          quickRestartRef.current = true;
          setState("idle");
          return;
        }
        // Ended the moment it started, having heard nothing: something is
        // wrong with it, and asking again at full speed will not help.
        if (Date.now() - startedAt < EMPTY_END_MS) emptyEndsRef.current += 1;
        setState((current) =>
          current === "listening" ? "no-speech" : current,
        );
        return;
      }
      if (!finalHandledRef.current && lastReading) {
        deliver(lastReading, [], "end");
        return;
      }
      if (!finalHandledRef.current) {
        setState((current) =>
          current === "listening" ? "no-speech" : current,
        );
      }
    };

    try {
      recognition.start();
    } catch {
      recognitionRef.current = undefined;
      if (engineRef.current?.recognition === recognition) {
        engineRef.current = undefined;
      }
      transientErrorsRef.current += 1;
      setState("error");
    }
  }, [connection, enabled, lang, stop]);

  const startRef = useRef(start);
  useEffect(() => {
    startRef.current = start;
  }, [start]);

  const toggleMute = useCallback(() => {
    // A tap on the mic is the player asking for it: every count of past
    // failures starts again, including a refusal that had been believed.
    const retry = !mutedRef.current && gaveUp();
    refusalsRef.current = 0;
    emptyEndsRef.current = 0;
    transientErrorsRef.current = 0;
    stop("idle");
    // A mic that gave up after engine errors is not listening, so muting it
    // would mean nothing: the tap asks it to try again, and listening resumes.
    if (retry) return;
    setMuted((current) => !current);
    // `gaveUp` reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stop]);

  /**
   * Listening again by itself, for as long as it is this player's turn.
   *
   * One tap per answer was the real cost of the old shape: the engine stops
   * after every sentence and every pause, and القنبلة's clock does not. The
   * fairness this was protecting is structural and still holds — only the phone
   * holding the bomb is ever `enabled`, so a loud room cannot answer for anyone.
   * The mic button stays, with the opposite meaning: it mutes.
   */
  useEffect(() => {
    if (!autoListen || muted || !enabled || connection !== "connected") return;
    // Deliberately not after `permission-denied` or `unsupported`: retrying
    // those is how a page starts asking every quarter second. An engine
    // `error` comes back here as `idle` (see the connection effect above), and
    // is counted in `struggles`, until MAX_TRANSIENT_ERRORS leaves it `error`.
    if (state !== "idle" && state !== "no-speech") return;
    // Through a ref, deliberately. This effect arms a timer, and القنبلة's panel
    // re-renders on every clock tick: if the restart depended on `start`'s
    // identity, any future change that made `start` churn would clear and
    // re-arm the timer faster than it could fire, and the mic would never open.
    // A struggling engine is asked again a little later each time: a refused
    // start, or one that ends the moment it begins, at full speed is a loop.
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
  }, [autoListen, connection, enabled, muted, state]);

  // A new turn, item or question unmutes: silence is for the moment a player
  // asked for it, not for the rest of the challenge.
  useEffect(() => {
    setMuted(false);
  }, [lifecycleKey]);

  const meta = useCallback(() => metaRef.current, []);

  return { state, transcript, muted, start, stop, toggleMute, meta };
}
