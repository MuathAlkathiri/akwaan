import { micIsOpen, onMicChange } from "../match/components/stage/phone-sound";

/**
 * When the call must be silent both ways: while this phone listens for an
 * answer or records a voice, and while a song or a clip plays on it, or in the
 * copy of the TV standing in its page. It is read
 * from what is happening now, never counted, so nothing can leave it on.
 */

/** The call's own players: they are not a clip. */
const callSounds = new WeakSet<HTMLMediaElement>();
export const markCallSound = (element: HTMLMediaElement) =>
  void callSounds.add(element);

/** The copy of the TV in this page is playing a clip; it says so itself. */
let copyPlays = false;
const copyListeners = new Set<() => void>();
export function setCopyPlays(plays: boolean) {
  if (plays === copyPlays) return;
  copyPlays = plays;
  copyListeners.forEach((listener) => listener());
}

/** A clip that stands still this long is not playing, whatever it says. */
export const CLIP_STUCK_MS = 4_000;
const LOOK_MS = 500;

interface Clip {
  at: number;
  movedAt: number;
}

const ENDS = ["pause", "ended", "error", "emptied", "volumechange"] as const;

/** Calls `onChange` each time the quiet begins or ends. Returns the way out. */
export function watchQuiet(onChange: (quiet: boolean) => void): () => void {
  const clips = new Map<HTMLMediaElement, Clip>();
  let quiet = false;
  let timer: ReturnType<typeof setInterval> | undefined;

  const heard = (element: HTMLMediaElement, clip: Clip): boolean => {
    if (element.paused || element.ended || element.error) return false;
    if (element.muted || element.volume === 0) return false;
    const now = Date.now();
    if (element.currentTime !== clip.at) {
      clip.at = element.currentTime;
      clip.movedAt = now;
    }
    return now - clip.movedAt < CLIP_STUCK_MS;
  };
  const look = () => {
    let clip = false;
    for (const [element, state] of clips) {
      if (heard(element, state)) clip = true;
      else if (element.paused || element.ended || element.error) forget(element);
    }
    const next = micIsOpen() || copyPlays || clip;
    // Looked at while there is something to look at, and no longer.
    if (clips.size && !timer) timer = setInterval(look, LOOK_MS);
    if (!clips.size && timer) {
      clearInterval(timer);
      timer = undefined;
    }
    if (next === quiet) return;
    quiet = next;
    onChange(quiet);
  };
  const forget = (element: HTMLMediaElement) => {
    clips.delete(element);
    for (const end of ENDS) element.removeEventListener(end, look);
  };
  const follow = (element: HTMLMediaElement) => {
    if (callSounds.has(element)) return;
    if (!clips.has(element)) {
      for (const end of ENDS) element.addEventListener(end, look);
    }
    clips.set(element, { at: element.currentTime, movedAt: Date.now() });
    look();
  };

  // Most clips never enter the page, so they are met where they all pass; one
  // started by its own controls is met by the event it sends.
  const { prototype } = HTMLMediaElement;
  const play = prototype.play;
  const through = function (this: HTMLMediaElement) {
    const started = play.call(this);
    follow(this);
    return started;
  };
  prototype.play = through;
  const onPlay = (event: Event) => {
    if (event.target instanceof HTMLMediaElement) follow(event.target);
  };
  document.addEventListener("play", onPlay, true);
  const stopMic = onMicChange(look);
  copyListeners.add(look);
  look();

  return () => {
    if (prototype.play === through) prototype.play = play;
    document.removeEventListener("play", onPlay, true);
    stopMic();
    copyListeners.delete(look);
    clearInterval(timer);
    for (const element of [...clips.keys()]) forget(element);
  };
}
