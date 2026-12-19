import type { ChallengeResult } from "./rules";

/**
 * Where a player is in the trial. A brief stands before every challenge, so a
 * clock never starts before «يلا».
 */
export type TrialState =
  | { step: "intro"; results: ChallengeResult[] }
  | { step: "brief" | "playing"; index: number; results: ChallengeResult[] }
  | { step: "result"; results: ChallengeResult[] };

export type TrialAction =
  | { type: "start" }
  | { type: "resume"; results: ChallengeResult[] }
  | { type: "play" }
  | { type: "finish"; index: number; result: ChallengeResult }
  | { type: "replay" };

export const INTRO: TrialState = { step: "intro", results: [] };

/**
 * An action that does not belong to the current step is dropped and the same
 * state returned: a double tap can neither skip a challenge nor score it twice.
 */
export function trialReducer(challengeCount: number) {
  const after = (results: ChallengeResult[]): TrialState =>
    results.length >= challengeCount
      ? { step: "result", results }
      : { step: "brief", index: results.length, results };

  return (state: TrialState, action: TrialAction): TrialState => {
    switch (action.type) {
      case "start":
        return state.step === "intro" ? after([]) : state;
      case "resume":
        return state.step === "intro" ? after(action.results) : state;
      case "play":
        return state.step === "brief" ? { ...state, step: "playing" } : state;
      case "finish":
        return state.step === "playing" && state.index === action.index
          ? after([...state.results, action.result])
          : state;
      case "replay":
        return state.step === "result" ? after([]) : state;
    }
  };
}
