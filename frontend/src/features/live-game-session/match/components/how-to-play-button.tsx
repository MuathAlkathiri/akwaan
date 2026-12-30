"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { LookButton } from "@/components/look/look-button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import { ChallengeCard } from "./challenge-card";

const TITLE = "كيف تنلعب";
/** The history entry the open card owns, so the phone's Back closes it. */
const MARK = "akwaan:how-to-play";
const onOwnEntry = () =>
  Boolean((window.history.state as Record<string, unknown> | null)?.[MARK]);

/**
 * «كيف تنلعب», for a game on phones only: the TV's pre-challenge card, asked
 * for from the phone. It is never shown by itself and nothing waits for it.
 * It lives on the pre-challenge screens, so it goes with them when the
 * challenge starts.
 */
export function HowToPlayButton({
  challengeKey,
  className,
}: {
  challengeKey: string;
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  /** Whether this card's history entry is still to be taken away. */
  const entry = useRef(false);

  const dropEntry = useCallback(() => {
    if (!entry.current) return;
    entry.current = false;
    if (onOwnEntry()) window.history.back();
  }, []);

  const change = (next: boolean) => {
    if (next) {
      window.history.pushState({ [MARK]: true }, "");
      entry.current = true;
    } else {
      dropEntry();
    }
    setOpen(next);
  };

  useEffect(() => {
    const onBack = () => {
      if (!entry.current || onOwnEntry()) return;
      entry.current = false;
      setOpen(false);
    };
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      dropEntry();
    };
  }, [dropEntry]);

  return (
    <>
      <LookButton
        tone="quiet"
        data-testid="how-to-play-button"
        aria-haspopup="dialog"
        onClick={() => change(true)}
        className={cn(
          // The outline keeps it a button on the dark page as well.
          "min-h-[48px] flex-none border border-solid border-white/25 px-6 py-1 text-[19px]",
          className,
        )}
      >
        {TITLE}
      </LookButton>
      <Dialog open={open} onOpenChange={change}>
        <DialogContent
          dir="rtl"
          showCloseButton={false}
          aria-describedby={undefined}
          data-testid="how-to-play"
          className="max-h-[calc(100dvh-1.5rem)] max-w-[min(calc(100%-1.5rem),420px)] overflow-y-auto overscroll-contain rounded-[22px] bg-transparent p-0 ring-0 motion-reduce:animate-none"
        >
          {/* The card says it on screen. */}
          <DialogTitle className="sr-only">{TITLE}</DialogTitle>
          <ChallengeCard
            challengeKey={challengeKey}
            // Room for the close button beside the title, and an edge on the
            // dark page.
            className="border border-solid border-white/20 pt-2.5 [&>h2]:leading-[44px]"
          />
          <DialogClose asChild>
            <button
              type="button"
              aria-label="إغلاق"
              className="absolute end-2 top-2 grid size-11 place-items-center rounded-full bg-[var(--look-surface-3)] text-white outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)]"
            >
              <X className="size-6" aria-hidden />
            </button>
          </DialogClose>
        </DialogContent>
      </Dialog>
    </>
  );
}
