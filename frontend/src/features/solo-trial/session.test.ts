import { describe, expect, it } from "vitest";
import type { ChallengeResult } from "./rules";
import {
  INTRO,
  trialReducer,
  type TrialAction,
  type TrialState,
} from "./session";

const reduce = trialReducer(3);
const result = (points: number): ChallengeResult => ({
  winner: "player",
  points,
  max: 30,
});
const run = (actions: TrialAction[], from: TrialState = INTRO) =>
  actions.reduce(reduce, from);

describe("the trial session", () => {
  it("walks from the intro through each brief and challenge to the result", () => {
    let state = run([{ type: "start" }]);
    expect(state).toEqual({ step: "brief", index: 0, results: [] });
    state = reduce(state, { type: "play" });
    expect(state).toEqual({ step: "playing", index: 0, results: [] });
    state = reduce(state, { type: "finish", index: 0, result: result(1) });
    expect(state).toEqual({ step: "brief", index: 1, results: [result(1)] });
    state = run(
      [
        { type: "play" },
        { type: "finish", index: 1, result: result(2) },
        { type: "play" },
        { type: "finish", index: 2, result: result(3) },
      ],
      state,
    );
    expect(state).toEqual({
      step: "result",
      results: [result(1), result(2), result(3)],
    });
    expect(reduce(state, { type: "replay" })).toEqual({
      step: "brief",
      index: 0,
      results: [],
    });
  });

  it("finishes a challenge once, however often it is told to", () => {
    const playing = run([{ type: "start" }, { type: "play" }]);
    const finish: TrialAction = { type: "finish", index: 0, result: result(1) };
    const brief = reduce(playing, finish);
    expect(reduce(brief, finish)).toBe(brief);
    const next = reduce(brief, { type: "play" });
    expect(reduce(next, finish)).toBe(next);
  });

  it("ignores a play or a start that does not belong to the step", () => {
    const playing = run([{ type: "start" }, { type: "play" }]);
    expect(reduce(playing, { type: "play" })).toBe(playing);
    expect(reduce(playing, { type: "start" })).toBe(playing);
    expect(reduce(INTRO, { type: "play" })).toBe(INTRO);
    expect(reduce(INTRO, { type: "replay" })).toBe(INTRO);
  });

  it("picks a saved run up at the next challenge", () => {
    expect(run([{ type: "resume", results: [result(1)] }])).toEqual({
      step: "brief",
      index: 1,
      results: [result(1)],
    });
  });
});
