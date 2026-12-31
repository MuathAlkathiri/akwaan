"use client";

import { useSyncExternalStore } from "react";

/**
 * One switch for everything a copy of the TV can sound: the cues, the songs,
 * the clips. The room's own TV is often heard through the call as well, so a
 * friend must be able to silence theirs.
 *
 * The sounds come from many places, several of them media elements that never
 * enter the page. So the switch sits where they all pass: starting a media
 * element, and reaching a Web Audio destination. It exists only while a copy is
 * on screen; the TV and the phones never load it into use.
 */
let muted = false;
/** The phone this copy stands on is listening: the cues wait, a clip does not. */
let cuesHeld = false;
let installed = false;
const listeners = new Set<() => void>();
/** What is playing now. */
const playing = new Set<HTMLMediaElement>();
/** Elements silenced here, so one that was silent by itself stays so. */
const silenced = new WeakSet<HTMLMediaElement>();
const outputs = new Map<BaseAudioContext, GainNode>();

function silence(element: HTMLMediaElement) {
  if (element.muted) return;
  silenced.add(element);
  element.muted = true;
}

const cueVolume = () => (muted || cuesHeld ? 0 : 1);

function apply() {
  outputs.forEach((gain) => {
    gain.gain.value = cueVolume();
  });
  playing.forEach(applyTo);
}

function applyTo(element: HTMLMediaElement) {
  if (muted) silence(element);
  else if (silenced.delete(element)) element.muted = false;
}

export function setPageMuted(next: boolean) {
  muted = next;
  apply();
  listeners.forEach((notify) => notify());
}

/**
 * Silences the cues alone while the player answers by voice: the microphone
 * would hear a tick as speech. A question's own sound is the question, and keeps
 * playing.
 */
export function holdPageCues(held: boolean) {
  cuesHeld = held;
  apply();
}

export function usePageMuted() {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => listeners.delete(notify);
    },
    () => muted,
    () => false,
  );
}

/** Puts the switch in place. Returns the way back, with the sound on. */
export function installPageSound(): () => void {
  if (installed) return () => undefined;
  installed = true;
  const play = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (this: HTMLMediaElement) {
    if (!playing.has(this)) {
      playing.add(this);
      // Fires at the end of a clip too; another start adds it again.
      this.addEventListener("pause", () => playing.delete(this), {
        once: true,
      });
    }
    applyTo(this);
    return play.call(this);
  };

  const connect =
    typeof AudioNode === "undefined" ? undefined : AudioNode.prototype.connect;
  if (connect) {
    const through = function (this: AudioNode, ...args: unknown[]) {
      const context = this.context;
      if (
        !(context instanceof AudioContext) ||
        args[0] !== context.destination ||
        outputs.get(context) === this
      ) {
        return Reflect.apply(connect, this, args);
      }
      let gain = outputs.get(context);
      if (!gain) {
        gain = context.createGain();
        gain.gain.value = cueVolume();
        outputs.set(context, gain);
        gain.connect(context.destination);
      }
      Reflect.apply(connect, this, [gain]);
      return args[0];
    };
    AudioNode.prototype.connect = through as typeof connect;
  }

  return () => {
    cuesHeld = false;
    setPageMuted(false);
    HTMLMediaElement.prototype.play = play;
    if (connect) AudioNode.prototype.connect = connect;
    installed = false;
  };
}
