import type { ReactNode } from "react";
import { LookStage } from "@/components/look/look-stage";
import { cn } from "@/lib/utils";
import { TapGuard } from "./challenges/shared";
import type { Side } from "./rules";
import styles from "./trial-frame.module.css";

/** The page's light once the trial is over: the winner's own, as in the Match. */
export const RESULT_GLOW: Record<Side, string> = {
  player: "#2347b5",
  opponent: "#a3245c",
};

/**
 * The trial's page: the charcoal ground across the window, and one phone's
 * width in its middle. Below the shortest phone it is drawn for, the page
 * scrolls instead of cutting.
 */
export function TrialFrame({
  glow,
  children,
}: {
  /** The games' purple when there is none. */
  glow?: string;
  children: ReactNode;
}) {
  return (
    <LookStage {...(glow ? { glow } : {})}>
      <TapGuard
        className={cn(
          "relative isolate mx-auto flex h-[100dvh] min-h-[600px] w-full max-w-[430px] flex-col overflow-hidden",
          styles.frame,
        )}
      >
        {children}
      </TapGuard>
    </LookStage>
  );
}
