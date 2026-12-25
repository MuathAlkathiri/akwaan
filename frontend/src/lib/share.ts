export type ShareOutcome = "shared" | "copied" | "cancelled" | "failed";

/** Copies plain text to the clipboard, returning true on success. */
export async function copyToClipboard(text: string): Promise<boolean> {
  if (typeof navigator === "undefined" || !navigator.clipboard?.writeText) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

/**
 * Opens the native mobile Share Sheet when available (WhatsApp, Snap, X, Mail),
 * falling back cleanly to copying the formatted message to clipboard.
 */
export async function shareOrCopy(input: {
  title: string;
  text: string;
  url?: string;
}): Promise<ShareOutcome> {
  const fullText = input.url ? `${input.text}\n${input.url}` : input.text;

  if (
    typeof navigator !== "undefined" &&
    typeof navigator.share === "function"
  ) {
    try {
      await navigator.share({
        title: input.title,
        text: input.text,
        ...(input.url ? { url: input.url } : {}),
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "cancelled";
      }
    }
  }

  const copied = await copyToClipboard(fullText);
  return copied ? "copied" : "failed";
}

/**
 * The invite into a room: its join link and the words that go with it.
 *
 * The one source for both, whoever sends it — the host's screen or a player's
 * phone. Always the join link, never the room's own address: whoever opens it
 * sits down as a player. Client only, since the link carries this origin.
 *
 * With a `teamId` it is that team's own link: whoever opens it is not asked
 * for a team (`teamInLink` reads it back).
 */
export function buildJoinInvite(
  joinCode: string,
  teamId?: string,
): {
  title: string;
  text: string;
  url: string;
} {
  return {
    title: "انضم لمباراتنا في أكوان",
    text: `يلا ادخلوا غرفة أكوان — المنافسة بتبدأ الحين! (كود الغرفة: ${joinCode})`,
    url: `${window.location.origin}/join/live-session/${joinCode}${
      teamId ? `?${TEAM_PARAM}=${encodeURIComponent(teamMark(teamId))}` : ""
    }`,
  };
}

/** Where a join link carries its team. */
export const TEAM_PARAM = "t";
const TEAM_MARK_LENGTH = 6;

/**
 * The start of the team's id: a rename leaves it alone, and it is short enough
 * that the QR keeps the large squares a sofa needs.
 */
const teamMark = (teamId: string) => teamId.slice(0, TEAM_MARK_LENGTH);

/**
 * The team a join link names. Nothing when it names none, one this room does
 * not have, or cannot tell two apart: the player is then asked.
 */
export function teamInLink<T extends { id: string }>(
  mark: string | null | undefined,
  teams: readonly T[],
): T | undefined {
  if (!mark) return undefined;
  const named = teams.filter((team) => teamMark(team.id) === mark);
  return named.length === 1 ? named[0] : undefined;
}

/** Builds a direct WhatsApp share URL that works on both mobile and desktop. */
export function buildWhatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

/** Saves a generated file to the device. False where the browser cannot. */
export function downloadBlob(blob: Blob, filename: string): boolean {
  if (typeof URL === "undefined" || typeof document === "undefined") {
    return false;
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    return true;
  } catch {
    return false;
  } finally {
    window.setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
  }
}

/**
 * Shares a generated image file via the native Share Sheet when supported,
 * otherwise triggers a clean browser download of the PNG.
 *
 * With a `url`, the link is what matters: it travels on its own line under the
 * text, and where files cannot be shared the text and link are shared or copied
 * instead of a picture being downloaded.
 */
export async function shareImageOrDownload(input: {
  blob: Blob;
  filename: string;
  title: string;
  text: string;
  url?: string;
}): Promise<"shared" | "copied" | "downloaded" | "cancelled" | "failed"> {
  if (typeof File !== "undefined" && typeof navigator !== "undefined") {
    const file = new File([input.blob], input.filename, {
      type: input.blob.type || "image/png",
    });
    if (
      typeof navigator.share === "function" &&
      typeof navigator.canShare === "function" &&
      navigator.canShare({ files: [file] })
    ) {
      try {
        await navigator.share({
          title: input.title,
          text: input.url ? `${input.text}\n${input.url}` : input.text,
          files: [file],
        });
        return "shared";
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return "cancelled";
        }
      }
    }
  }

  if (input.url) {
    return shareOrCopy({
      title: input.title,
      text: input.text,
      url: input.url,
    });
  }
  return downloadBlob(input.blob, input.filename) ? "downloaded" : "failed";
}

/**
 * Extracts a clean join code whether a player typed the code directly
 * (e.g. "yq6w-btn") or pasted a full invite URL.
 */
export function extractJoinCode(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";

  const urlMatch = trimmed.match(/\/join\/live-session\/([^/?#\s]+)/i);
  const candidate = urlMatch ? decodeURIComponent(urlMatch[1]) : trimmed;
  return candidate.replace(/[\s-]+/g, "").toUpperCase();
}
