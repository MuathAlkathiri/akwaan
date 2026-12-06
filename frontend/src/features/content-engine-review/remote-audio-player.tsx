"use client";

import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";

/**
 * Plays a clip hosted on another site (a wiki or soundboard suggestion).
 *
 * An `<audio src>` cannot be used: Chrome sends our site as the Referer and
 * ignores `referrerPolicy` on media elements, and Fandom's CDN answers such a
 * request with a 404 placeholder picture, so the player sat at 0:00. The clip
 * is fetched without a referrer instead and played from memory, on the first
 * click so a batch of cards does not download every clip up front.
 */
export function RemoteAudioPlayer({
  src,
  title,
  className,
}: {
  src: string;
  title: string;
  className?: string;
}) {
  const [objectUrl, setObjectUrl] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "loading" | "failed">("idle");

  useEffect(
    () => () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    },
    [objectUrl],
  );

  if (objectUrl) {
    return (
      <audio
        controls
        autoPlay
        src={objectUrl}
        className={className}
        data-testid="remote-audio"
      />
    );
  }

  async function load() {
    setState("loading");
    try {
      const response = await fetch(src, { referrerPolicy: "no-referrer" });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      if (blob.type.startsWith("image/") || blob.type.startsWith("text/"))
        throw new Error(blob.type);
      setObjectUrl(URL.createObjectURL(blob));
      setState("idle");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className="flex items-center gap-2">
      <Button
        type="button"
        size="sm"
        variant="secondary"
        disabled={state === "loading"}
        aria-label={`اسمع ${title}`}
        onClick={() => void load()}
      >
        {state === "loading" ? "يحمّل…" : "▶ اسمع"}
      </Button>
      {state === "failed" ? (
        <span className="text-caption text-destructive" role="alert">
          ما قدرنا نشغّل المقطع.
        </span>
      ) : null}
    </div>
  );
}
