"use client";

import { Check, Copy } from "lucide-react";
import { STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";

/**
 * The three steps under the QR, lit from what is really happening in the room.
 *
 * Always drawn, and drawn the same size in every state: a step changes colour
 * and swaps its number for a check, never its box. The room is fitted to the
 * television by its height, so a guide that opened or closed moved everything.
 */
export function LobbySteps({
  someoneJoined,
  everySideHasPlayer,
}: {
  someoneJoined: boolean;
  /** The start button's own rule, passed in rather than worked out again. */
  everySideHasPlayer: boolean;
}) {
  const steps = [
    { text: "امسحوا الرمز بجوالاتكم", done: someoneJoined },
    { text: "كل واحد يختار شخصيته وفريقه", done: everySideHasPlayer },
    // Pressing start leaves this screen, so the last step is never seen done.
    { text: "اضغطوا ابدأ المباراة", done: false },
  ];
  const current = steps.findIndex((step) => !step.done);
  return (
    <ol
      data-testid="lobby-steps"
      className="m-0 grid w-full list-none gap-3 p-0 sm:grid-cols-3"
    >
      {steps.map((step, index) => {
        const state = step.done
          ? "done"
          : index === current
            ? "current"
            : "next";
        return (
          <li
            key={step.text}
            data-testid={`lobby-step-${index + 1}`}
            data-state={state}
            aria-current={state === "current" ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 text-body font-bold leading-heading transition-colors",
              state === "next" ? "text-brand-plum" : "text-brand-navy",
            )}
          >
            <span
              className={cn(
                "grid size-[34px] shrink-0 place-items-center rounded-full border-2 text-body font-extrabold transition-colors",
                state === "done"
                  ? "border-brand-navy bg-brand-mint text-brand-navy"
                  : state === "current"
                    ? "border-brand-navy bg-brand-gold text-brand-navy"
                    : "border-dashed border-brand-dash bg-white text-brand-plum",
              )}
            >
              {state === "done" ? (
                <Check className="size-4" strokeWidth={3} aria-label="تم" />
              ) : (
                index + 1
              )}
            </span>
            {step.text}
          </li>
        );
      })}
    </ol>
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
