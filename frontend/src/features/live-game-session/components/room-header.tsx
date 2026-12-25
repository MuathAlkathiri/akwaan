"use client";

import { toast } from "sonner";
import { matchBoardRoute } from "@/features/match-setup/routes";
import { copyToClipboard } from "@/lib/share";
import { useLiveSession } from "../hooks/live-session-context";

/**
 * «افتحها على شاشة ثانية»: copies this screen's own address — not the
 * invite, which would sit the television down as a player. It opens for the
 * host's account only.
 */
export function OpenOnSecondScreen() {
  const { snapshot } = useLiveSession();
  if (!snapshot) return null;
  return (
    <button
      type="button"
      data-testid="room-second-screen"
      onClick={async () => {
        const copied = await copyToClipboard(
          `${window.location.origin}${matchBoardRoute(snapshot.sessionId)}`,
        );
        if (copied) {
          toast.success("نسخنا رابط الشاشة — افتحه هناك وأنت داخل بنفس حسابك.");
        } else {
          toast.error("ما قدرنا ننسخ الرابط تلقائيًا.");
        }
      }}
      className="h-11 whitespace-nowrap rounded-full bg-[var(--look-surface-3)] px-[18px] text-[17px] font-bold text-white transition-colors hover:bg-[var(--look-edge)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)] max-sm:h-10 max-sm:px-3 max-sm:text-small"
    >
      افتحها على شاشة ثانية
    </button>
  );
}
