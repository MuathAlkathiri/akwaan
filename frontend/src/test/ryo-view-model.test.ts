import { describe, expect, it } from "vitest";
import {
  RYO_COUNTDOWN_MS,
  ryoAfterPhoneCopy,
  ryoCountWindow,
  ryoDecisionText,
  ryoNavigatorName,
  ryoNavigatorOf,
  ryoNoPoints,
  ryoPointsOf,
} from "@/features/live-game-session/components/ryo-view-model";
import {
  CHALLENGE_COUNT_MS,
  countStepAt,
} from "@/features/live-game-session/match/components/stage/challenge-count";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

const VISIBLE = "2026-01-01T00:00:10.000Z";
const visibleMs = Date.parse(VISIBLE);

describe("the count before the first question", () => {
  it("is the server's 2650 ms: three beats of 650 and «يلا!» for 700", () => {
    expect(RYO_COUNTDOWN_MS).toBe(2650);
    expect(CHALLENGE_COUNT_MS).toBe(2650);
    expect(countStepAt(0)).toBe(0);
    expect(countStepAt(649)).toBe(0);
    expect(countStepAt(650)).toBe(1);
    expect(countStepAt(1300)).toBe(2);
    expect(countStepAt(1950)).toBe(3);
  });

  it("starts at visibleFrom − 2650, read from the server's clock", () => {
    const start = ryoCountWindow({
      itemIndex: 0,
      visibleFrom: VISIBLE,
      serverNowMs: visibleMs - RYO_COUNTDOWN_MS,
    });
    expect(start).toEqual({
      startServerMs: visibleMs - RYO_COUNTDOWN_MS,
      elapsedMs: 0,
      before: false,
      step: 0,
    });
  });

  it("joins mid-count on a reload, where the room already is", () => {
    // A screen that came back 1.8 s into the count shows «1», not «3».
    const rejoined = ryoCountWindow({
      itemIndex: 0,
      visibleFrom: VISIBLE,
      serverNowMs: visibleMs - RYO_COUNTDOWN_MS + 1_800,
    });
    expect(rejoined?.elapsedMs).toBe(1_800);
    expect(rejoined?.step).toBe(2);
    const go = ryoCountWindow({
      itemIndex: 0,
      visibleFrom: VISIBLE,
      serverNowMs: visibleMs - 100,
    });
    expect(go?.step).toBe(3);
  });

  it("is gone once the question is visible, and never runs before items 2 and 3", () => {
    expect(
      ryoCountWindow({ itemIndex: 0, visibleFrom: VISIBLE, serverNowMs: visibleMs }),
    ).toBeUndefined();
    expect(
      ryoCountWindow({
        itemIndex: 1,
        visibleFrom: VISIBLE,
        serverNowMs: visibleMs - 1_000,
      }),
    ).toBeUndefined();
    expect(
      ryoCountWindow({ itemIndex: 0, visibleFrom: undefined, serverNowMs: 0 }),
    ).toBeUndefined();
  });
});

describe("a question's points", () => {
  const teams = { answeringTeamId: "a", opposingTeamId: "b" };

  it("reads pointsByTeamJson, with both teams always present", () => {
    expect(
      ryoPointsOf({ pointsByTeamJson: JSON.stringify({ a: 0, b: -1 }) }, teams),
    ).toEqual({ a: 0, b: -1 });
  });

  it("reads a recap item's real pointsByTeam object", () => {
    expect(ryoPointsOf({ pointsByTeam: { a: 1, b: -1 } }, teams)).toEqual({
      a: 1,
      b: -1,
    });
  });

  it("falls back to the flat fields, then to the minted events", () => {
    expect(
      ryoPointsOf({ answeringTeamPoints: 1, opposingTeamPoints: -1 }, teams),
    ).toEqual({ a: 1, b: -1 });
    expect(
      ryoPointsOf({}, teams, [{ teamId: "b", delta: 1 }]),
    ).toEqual({ a: 0, b: 1 });
  });

  it("says «محد» only when nothing moved for anyone", () => {
    expect(ryoNoPoints({ a: 0, b: 0 })).toBe(true);
    expect(ryoNoPoints({ a: 0, b: -1 })).toBe(false);
  });
});

describe("who moves the room on", () => {
  const runtime = (extra: Record<string, unknown>) =>
    ({
      modeState: {},
      activeRound: undefined,
      ...extra,
    }) as unknown as GameplayRuntimeSnapshot;

  it("reads the server's top-level navigator", () => {
    expect(
      ryoNavigatorOf(
        runtime({
          ryoNavigator: { teamId: "a", participantId: "p1", isCaptain: true },
        }),
      ),
    ).toEqual({ teamId: "a", participantId: "p1", isCaptain: true });
    expect(ryoNavigatorOf(runtime({ ryoNavigator: null }))).toBeUndefined();
  });

  it("names a captain by the team, and anyone else by their own name", () => {
    const names = { team: () => "معذه", person: () => "سارة" };
    expect(
      ryoNavigatorName({ teamId: "a", participantId: "p", isCaptain: true }, names),
    ).toBe("كابتن معذه");
    expect(
      ryoNavigatorName({ teamId: "a", participantId: "p", isCaptain: false }, names),
    ).toBe("سارة");
  });
});

describe("what a phone says after a question", () => {
  const base = {
    correct: true,
    answered: true,
    decision: "trust",
    decisionSubmitted: true,
    correctAnswer: "ميرسي",
    answeringName: "معذه",
    opposingName: "الذيب",
  };

  it("after-right, from the answering side", () => {
    expect(ryoAfterPhoneCopy({ ...base, side: "answering", delta: 1 })).toEqual({
      delta: 1,
      title: "جاوبتوا صح: ميرسي",
      line: "والذيب كان شاكك فيكم",
    });
  });

  it("after-wrong, from the reading side", () => {
    expect(ryoAfterPhoneCopy({ ...base, side: "opposing", delta: -1 })).toEqual({
      delta: -1,
      title: "طلعوا يعرفونها!",
      line: "شكّيتوا في معذه وجاوبوا صح: ميرسي",
    });
  });

  it("says «ما قرروا» for a read nobody made", () => {
    expect(ryoDecisionText("trust", false)).toBe("ما قرروا");
    expect(ryoDecisionText("steal", true)).toBe("متأكد منهم");
  });
});
