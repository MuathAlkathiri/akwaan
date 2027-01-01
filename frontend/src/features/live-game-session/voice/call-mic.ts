/**
 * The call's microphone, from the tap that joins to the room the tap leads to.
 *
 * A browser asks for the microphone only for a tap, and the room opens a page
 * later. So the tap asks, what it opened waits here, and the room takes it.
 * Asked with `getUserMedia` and never through speech recognition: an iPhone
 * hears nothing in the recognitions after its first.
 */
export type OpenedMic = MediaStreamTrack | "refused" | "blocked" | "none";

/** Nobody came for it: the join failed, or the page went elsewhere. */
const WAITS_MS = 60_000;
/** From one game to the next: the same players, a new room. */
const BETWEEN_GAMES_MS = 6_000;

let held: { mic: Promise<OpenedMic>; timer: number } | undefined;

const granted = async (): Promise<PermissionState | undefined> => {
  try {
    return (
      await navigator.permissions.query({ name: "microphone" as PermissionName })
    ).state;
  } catch {
    // No Permissions API, or not for the microphone.
    return undefined;
  }
};

export async function openMic(): Promise<OpenedMic> {
  if (!navigator.mediaDevices?.getUserMedia) return "none";
  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    return stream.getAudioTracks()[0] ?? "none";
  } catch (error) {
    if ((error as { name?: string })?.name === "NotFoundError") return "none";
    return (await granted()) === "denied" ? "blocked" : "refused";
  }
}

/** Opened again with no tap: only where the browser would not ask. */
export async function openMicIfAllowed(): Promise<OpenedMic> {
  const state = await granted();
  if (state === "granted") return openMic();
  return state === "denied" ? "blocked" : "refused";
}

function hold(mic: Promise<OpenedMic>, ms: number) {
  held = { mic, timer: window.setTimeout(dropMic, ms) };
}

/** From the tap that joins. Never waited for: joining goes on without it. */
export function askMicForCall(): void {
  if (!held) hold(openMic(), WAITS_MS);
}

/** What the tap opened; nothing when no tap did. */
export function takeMic(): Promise<OpenedMic> | undefined {
  const taken = held;
  held = undefined;
  window.clearTimeout(taken?.timer);
  return taken?.mic;
}

/** The room closed. The next game takes it, or it is let go in a moment. */
export function leaveMic(track: MediaStreamTrack): void {
  dropMic();
  hold(Promise.resolve(track), BETWEEN_GAMES_MS);
}

export function dropMic(): void {
  void takeMic()?.then((mic) => {
    if (typeof mic !== "string") mic.stop();
  });
}
