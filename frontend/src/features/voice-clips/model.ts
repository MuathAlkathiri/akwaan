import type { VoiceClip } from "./api";

const EXTENSIONS: Array<[mime: string, extension: string]> = [
  ["audio/wav", "wav"],
  ["audio/mp4", "m4a"],
  ["audio/webm", "webm"],
  ["audio/ogg", "ogg"],
  ["audio/mpeg", "mp3"],
];

export function clipFileName(
  clip: Pick<VoiceClip, "id" | "consentAt" | "mimeType">,
): string {
  const extension =
    EXTENSIONS.find(([mime]) => clip.mimeType.startsWith(mime))?.[1] ?? "audio";
  return `akwaan-voice-${clip.consentAt.slice(0, 10)}-${clip.id.slice(0, 8)}.${extension}`;
}

export const clipSeconds = (durationMs: number | null) =>
  durationMs === null ? "—" : `${(durationMs / 1000).toFixed(1)} ث`;
