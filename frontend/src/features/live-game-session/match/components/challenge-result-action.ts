import { createContext } from "react";

export interface ChallengeResultContinueAction {
  label: string;
  disabled?: boolean;
  onClick?: () => void;
  /** Decorative preview inside an explainer: identical appearance, never fires. */
  inert?: boolean;
}

/**
 * The host's way on, lent to whichever result canvas is drawn. `null` on a
 * screen that may not move the Match.
 */
export const ChallengeResultActionContext =
  createContext<ChallengeResultContinueAction | null>(null);
