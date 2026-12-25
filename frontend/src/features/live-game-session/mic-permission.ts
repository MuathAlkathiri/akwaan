"use client";

import { useEffect, useSyncExternalStore } from "react";

/**
 * Asking for the microphone before the game needs it.
 *
 * القنبلة is played against a clock, so its first picture is the worst moment
 * for the browser's question. A phone asks while its player is joining instead.
 * Nothing is recorded or sent: what was opened is let go the moment the browser
 * answers, and joining never waits for it.
 *
 * Safari (every iPhone browser) is asked through speech recognition itself. It
 * keeps that answer until the page is loaded again, while an answer given to
 * `getUserMedia` is forgotten after minutes without the mic, and does not cover
 * the speech service at all. Every other browser has one microphone permission
 * for both, so `getUserMedia` asks there, without Android's listening beep.
 */
export type MicPermission =
  /** Not known yet: show nothing. */
  | "checking"
  /** The browser would ask. */
  | "unasked"
  /** Its question is open. */
  | "asking"
  | "allowed"
  /** The browser refuses without asking; only the player can undo that. */
  | "blocked"
  /** No speech recognition, or no microphone: there is nothing to ask for. */
  | "unsupported";

/** A question the browser never reports back on must not hold the mic. */
export const MIC_ASK_TIMEOUT_MS = 20_000;

let current: MicPermission = "checking";
const listeners = new Set<() => void>();

function set(next: MicPermission) {
  if (next === current) return;
  current = next;
  listeners.forEach((listener) => listener());
}

const recognitionClass = () =>
  window.SpeechRecognition ?? window.webkitSpeechRecognition;

/** What the browser says without asking the player; Safari may not know. */
async function readBrowser(): Promise<MicPermission> {
  try {
    const status = await navigator.permissions.query({
      name: "microphone" as PermissionName,
    });
    if (status.state === "granted") return "allowed";
    if (status.state === "denied") return "blocked";
  } catch {
    // No Permissions API, or not for the microphone.
  }
  return "unasked";
}

async function check() {
  // Read again on every screen while it is unasked: it may have been answered
  // somewhere else since, in the bomb or in the browser's own settings.
  if (current !== "checking" && current !== "unasked") return;
  if (!recognitionClass()) {
    set("unsupported");
    return;
  }
  const found = await readBrowser();
  // An ask that started meanwhile knows better.
  if (current === "checking" || current === "unasked") set(found);
}

function askSpeech(): Promise<MicPermission> {
  return new Promise((resolve) => {
    const recognition = new (recognitionClass()!)();
    const finish = (result: MicPermission) => {
      window.clearTimeout(timer);
      resolve(result);
      try {
        recognition.abort();
      } catch {
        // Already ended.
      }
    };
    const timer = window.setTimeout(
      () => finish("unasked"),
      MIC_ASK_TIMEOUT_MS,
    );
    recognition.onaudiostart = () => finish("allowed");
    recognition.onerror = ({ error }) =>
      finish(
        error === "not-allowed" || error === "service-not-allowed"
          ? "blocked"
          : error === "audio-capture"
            ? "unsupported"
            : "unasked",
      );
    recognition.onend = () => finish("unasked");
    try {
      recognition.start();
    } catch {
      finish("unasked");
    }
  });
}

async function askMicrophone(): Promise<MicPermission> {
  try {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    stream.getTracks().forEach((track) => track.stop());
    return "allowed";
  } catch (error) {
    if ((error as { name?: string })?.name === "NotFoundError") {
      return "unsupported";
    }
    // Closing the question is not a refusal; the browser knows which it was.
    return readBrowser();
  }
}

/**
 * Asks, when there is something to ask. Call it from a tap, and never wait for
 * it: it has no result and does not throw.
 */
export function askForMic(): void {
  if (!recognitionClass()) return;
  if (current !== "checking" && current !== "unasked") return;
  set("asking");
  const safari = navigator.vendor.startsWith("Apple");
  void (safari ? askSpeech() : askMicrophone()).then(set);
}

/** What listening in a challenge showed, so no button asks again after it. */
export function noteMicAnswer(answer: "allowed" | "blocked"): void {
  if (current !== "asking") set(answer);
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The microphone's permission on this page, without asking for it. */
export function useMicPermission(): MicPermission {
  useEffect(() => void check(), []);
  return useSyncExternalStore(
    subscribe,
    () => current,
    () => "checking",
  );
}

/** Tests only: a fresh page. */
export function resetMicPermission(): void {
  current = "checking";
}
