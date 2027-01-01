"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { LookStage } from "@/components/look/look-stage";
import look from "@/components/look/look.module.css";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { RyoClip } from "../hooks/use-ryo-clip";
import { useStageGlow } from "../match/components/stage/stage-context";
import styles from "../match/components/stage/stage.module.css";
import { RyoTopRow } from "./ryo-tv-screen";

/** Where the challenge's one player sits on the screen that is up. */
export function RyoClipSlot({
  element,
  className,
}: {
  element: HTMLVideoElement | null;
  className?: string;
}) {
  const slot = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const host = slot.current;
    if (!host || !element) return;
    element.className = "block h-full w-full object-contain";
    host.appendChild(element);
    return () => {
      // The next screen's slot may already have taken it.
      if (element.parentNode === host) host.removeChild(element);
    };
  }, [element]);
  return <div ref={slot} className={className} />;
}

/** What stands over a clip that is not playing, if anything has to. */
function ClipTrouble({ clip }: { clip: RyoClip }) {
  if (!clip.failed && !clip.blocked) return null;
  return (
    <div className="absolute inset-0 grid place-items-center p-3 text-center">
      {clip.failed ? (
        <p
          role="status"
          data-testid="ryo-clip-failed"
          className="m-0 text-body font-bold text-white"
        >
          تعذّر تحميل المقطع
        </p>
      ) : (
        <Button
          type="button"
          onClick={clip.play}
          data-testid="ryo-clip-play"
          className="font-black"
        >
          تشغيل المقطع
        </Button>
      )}
    </div>
  );
}

/** The clip alone on the shared screen, before its question. */
export function RyoTvClip({
  clip,
  itemIndex,
  scope,
  rayColor,
}: {
  clip: RyoClip;
  itemIndex: number;
  scope?: string;
  rayColor: string;
}) {
  const glow = useStageGlow(rayColor);
  return (
    <LookStage
      glow={glow}
      data-testid="ryo-tv-clip"
      className="relative isolate flex min-h-[635px] flex-1 flex-col overflow-hidden rounded-[28px]"
    >
      <RyoTopRow
        {...(scope ? { scope } : {})}
        itemNumber={Math.min(3, itemIndex + 1)}
      />
      {/* Sized by the stage, never by the clip: an upright phone clip and a
          wide one both fill the height or the width, whichever ends first. */}
      <div className="relative mx-8 mb-6 mt-4 min-h-0 flex-1">
        <RyoClipSlot
          element={clip.element}
          className={cn("absolute inset-0", styles.fadeUp)}
        />
        <ClipTrouble clip={clip} />
      </div>
    </LookStage>
  );
}

/** The clip beside its question, where a replay plays. */
export function RyoClipPanel({
  clip,
  children,
}: {
  clip: RyoClip;
  /** «إعادة المقطع», when the server offers it. */
  children?: ReactNode;
}) {
  return (
    <div
      data-testid="ryo-tv-side-clip"
      className={cn(
        look.light,
        "box-border flex w-[168px] flex-col items-stretch gap-2 rounded-[22px] bg-[var(--look-cream)] p-2 text-[color:var(--look-ink)]",
      )}
    >
      <div className="relative h-[270px] overflow-hidden rounded-[16px] bg-black">
        <RyoClipSlot element={clip.element} className="h-full w-full" />
        <ClipTrouble clip={clip} />
      </div>
      {children}
    </div>
  );
}
