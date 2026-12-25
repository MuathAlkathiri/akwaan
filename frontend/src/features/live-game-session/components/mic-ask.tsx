"use client";

import { cn } from "@/lib/utils";
import { MicIcon } from "../match/components/stage/drawn-phone";
import { askForMic, useMicPermission } from "../mic-permission";

/**
 * The one line about the microphone on a waiting phone: a small button when
 * the browser still has to be asked, and how to undo a refusal where there is
 * room to say it. Nothing at all once it is allowed, or cannot be.
 */
export function MicAsk({
  explainBlocked = false,
  className,
}: {
  explainBlocked?: boolean;
  className?: string;
}) {
  const permission = useMicPermission();
  if (permission === "blocked" && explainBlocked) {
    return (
      <p
        data-testid="mic-blocked"
        className={cn(
          "m-0 text-balance text-[16px] leading-[25px] text-[color:var(--look-on-soft)]",
          className,
        )}
      >
        المايك مقفول. اسمح له من إعدادات الموقع في متصفحك وحدّث الصفحة، أو اكتب
        إجاباتك.
      </p>
    );
  }
  if (permission !== "unasked") return null;
  return (
    <div
      data-testid="mic-ask"
      className={cn("flex items-center justify-center gap-3", className)}
    >
      <span className="text-[17px] leading-[26px] text-[color:var(--look-on-soft)]">
        عشان تجاوب بصوتك
      </span>
      <button
        type="button"
        onClick={askForMic}
        className="flex h-11 flex-none items-center gap-2 rounded-full bg-brand-lavender px-4 font-play text-[17px] font-bold text-[color:var(--look-ink)] transition-transform active:scale-[0.98] motion-reduce:transition-none"
      >
        <MicIcon size={20} />
        شغّل المايك
      </button>
    </div>
  );
}
