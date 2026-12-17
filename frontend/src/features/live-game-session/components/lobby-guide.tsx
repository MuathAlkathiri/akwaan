"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Copy, X } from "lucide-react";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";

const STORAGE_KEY = "akwaan.lobbyGuideSeen";

/**
 * Whether the host guide is open: by itself the first time this device opens a
 * waiting room, and from «؟» every time after.
 */
export function useLobbyGuide() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    try {
      if (window.localStorage.getItem(STORAGE_KEY) !== null) return;
      window.localStorage.setItem(STORAGE_KEY, "1");
    } catch {
      // Without storage nobody can say this is not the first time.
    }
    setOpen(true);
  }, []);
  return {
    open,
    show: useCallback(() => setOpen(true), []),
    hide: useCallback(() => setOpen(false), []),
  };
}

/** The small «؟» the guide folds away behind. */
export function LobbyGuideButton({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      data-testid="lobby-guide-open"
      aria-label="كيف نبدأ؟"
      onClick={onClick}
      className={cn(
        "grid size-11 shrink-0 place-items-center rounded-full bg-white font-display text-h3 font-extrabold text-brand-navy transition-transform hover:-translate-y-0.5 motion-reduce:transform-none",
        STICKER.small,
      )}
    >
      ؟
    </button>
  );
}

/**
 * The room explained to a host who has never seen it: three steps that light up
 * from what is really happening in it, so the guide is never ahead of the room
 * or behind it.
 */
export function LobbyGuide({
  someoneJoined,
  everySideHasPlayer,
  onClose,
}: {
  someoneJoined: boolean;
  /** The start button's own rule, passed in rather than worked out again. */
  everySideHasPlayer: boolean;
  onClose: () => void;
}) {
  const steps = [
    { text: "هذي الشاشة للكل، خلّوها قدامكم", lit: true, done: false },
    {
      text: "كل واحد يمسح الكود بجواله",
      lit: someoneJoined,
      done: someoneJoined,
    },
    {
      text: "إذا صار في كل فريق لاعب، اضغط ابدأ المباراة",
      lit: everySideHasPlayer,
      done: everySideHasPlayer,
    },
  ];
  return (
    <section
      aria-label="كيف نبدأ؟"
      data-testid="lobby-guide"
      className="flex shrink-0 items-start gap-3 rounded-[22px] border-[3px] border-brand-navy bg-brand-paper px-4 py-2 md:items-center"
    >
      <ol className="m-0 flex min-w-0 flex-1 list-none flex-col gap-2 p-0 md:flex-row md:flex-wrap md:items-center md:justify-between md:gap-x-6">
        {steps.map((step, index) => (
          <li
            key={step.text}
            data-testid={`lobby-guide-step-${index + 1}`}
            data-lit={step.lit}
            className={cn(
              "flex items-center gap-2.5 text-body font-bold transition-colors",
              step.lit ? "text-brand-navy" : "text-brand-plum",
            )}
          >
            <span
              className={cn(
                "grid size-8 shrink-0 place-items-center rounded-full border-2 text-body font-extrabold transition-colors",
                step.done
                  ? "border-brand-navy bg-brand-mint text-brand-navy"
                  : step.lit
                    ? "border-brand-navy bg-[hsl(var(--brand-gold))] text-brand-navy"
                    : "border-dashed border-brand-dash bg-white text-brand-plum",
              )}
            >
              {step.done ? (
                <Check className="size-4" strokeWidth={3} aria-label="تم" />
              ) : (
                index + 1
              )}
            </span>
            {step.text}
          </li>
        ))}
      </ol>
      <button
        type="button"
        data-testid="lobby-guide-close"
        aria-label="إخفاء الشرح"
        onClick={onClose}
        className="grid size-11 shrink-0 place-items-center rounded-full text-brand-navy hover:bg-brand-lavender focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-navy"
      >
        <X className="size-5" aria-hidden />
      </button>
    </section>
  );
}

/**
 * A room opened on a phone: the screen everybody should be watching is in one
 * hand, so the first thing it offers is the way onto a bigger one. Hidden from
 * `md` up, where this already is the big screen.
 */
export function BigScreenLink({
  copied,
  onCopy,
}: {
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <div
      data-testid="lobby-big-screen"
      className="flex shrink-0 items-center justify-between gap-3 md:hidden"
    >
      <p className="m-0 text-body font-bold text-brand-navy">
        افتح هالرابط على التلفزيون أو اللابتوب عشان يشوفه الكل
      </p>
      <button
        type="button"
        data-testid="lobby-copy-screen-link"
        onClick={onCopy}
        className={cn(
          "inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full bg-white px-4 text-small font-extrabold text-brand-navy transition-transform hover:-translate-y-0.5",
          STICKER.small,
        )}
      >
        {copied ? (
          <Check className="size-4" aria-hidden />
        ) : (
          <Copy className="size-4" aria-hidden />
        )}
        {copied ? "تم النسخ" : "انسخ الرابط"}
      </button>
    </div>
  );
}
