import { describe, expect, it } from "vitest";
import {
  readRevealMoment,
  REVEAL_ADAPTERS,
  REVEAL_PENDING,
} from "@/features/live-game-session/match/reveal/read-reveal-moment";
import { revealKey } from "@/features/live-game-session/match/reveal/reveal-moment";
import { hueColour } from "@/features/live-game-session/closest-colour";

/**
 * One resolved question per mechanic, read into the reveal card's shape.
 *
 * Each fixture is the resolved state its backend plugin projects, field for
 * field, so a drift between what the server publishes and what an adapter
 * expects fails here rather than as an empty card in a room.
 */

const A = "team-alpha";
const B = "team-beta";
const AT = "2026-01-01T00:00:10.000Z";

const read = (modeKey: string, state: Record<string, unknown>) =>
  readRevealMoment(modeKey, state, {});

describe("combo", () => {
  const reveal = (over: Record<string, unknown> = {}) => ({
    phase: "decision",
    lastQuestionRevealJson: JSON.stringify({
      questionIndex: 1,
      teamId: A,
      submittedAnswer: "جدة",
      correctAnswer: "جدة",
      correct: true,
      resolvedBy: "answer",
      earned: 2,
      resolvedAt: AT,
      ...over,
    }),
  });

  it("combo: a correct answer names the team, its answer and its points", () => {
    expect(read("combo", reveal())).toEqual({
      key: `combo:1:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "جدة",
      teamId: A,
      submittedAnswer: "جدة",
      points: 2,
    });
  });

  it("combo: a wrong answer is wrong, with the canonical answer", () => {
    const moment = read(
      "combo",
      reveal({ submittedAnswer: "مكة", correct: false, earned: 0 }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.correctAnswer).toBe("جدة");
    expect(moment?.submittedAnswer).toBe("مكة");
  });

  it("combo: a timeout is nobody", () => {
    const moment = read(
      "combo",
      reveal({
        submittedAnswer: null,
        correct: false,
        resolvedBy: "timeout",
        earned: 0,
      }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("جدة");
  });

  it("combo: nothing resolved yet reads nothing", () => {
    expect(read("combo", { phase: "question" })).toBeUndefined();
    expect(
      read("combo", { lastQuestionRevealJson: "{not json" }),
    ).toBeUndefined();
  });
});

describe("marhala", () => {
  const turn = (over: Record<string, unknown> = {}) => ({
    phase: "difficulty-choice",
    lastTurnJson: JSON.stringify({
      turnNumber: 3,
      teamId: B,
      difficulty: "medium",
      correct: true,
      resolvedBy: "answer",
      submittedAnswer: "النيل",
      correctAnswer: "النيل",
      movement: 3,
      baseLanding: 6,
      tile: "normal",
      finalLanding: 6,
      resolvedAt: AT,
      ...over,
    }),
  });

  it("marhala: a correct turn names the movement and no points", () => {
    expect(read("marhala", turn())).toEqual({
      key: `marhala:3:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "النيل",
      teamId: B,
      submittedAnswer: "النيل",
      detail: "تقدّم 3 خانات",
    });
  });

  it("marhala: a wrong turn moves nothing and says no movement", () => {
    const moment = read(
      "marhala",
      turn({ correct: false, submittedAnswer: "الفرات", movement: undefined }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.detail).toBeUndefined();
    expect(moment?.points).toBeUndefined();
  });

  it("marhala: a timeout is nobody", () => {
    const moment = read(
      "marhala",
      turn({ correct: false, resolvedBy: "timeout", submittedAnswer: null }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("النيل");
  });

  it("marhala: no turn yet reads nothing", () => {
    expect(read("marhala", { phase: "difficulty-choice" })).toBeUndefined();
  });
});

describe("one-clue", () => {
  const result = (over: Record<string, unknown> = {}) => ({
    phase: "revealed",
    revealedResultJson: JSON.stringify({
      itemIndex: 2,
      contentItemId: "item-3",
      prompt: { ar: "مدينة" },
      correctAnswer: "الرياض",
      clueNumber: 2,
      clueValue: 3,
      answers: { [A]: "الرياض", [B]: null },
      statuses: { [A]: "correct", [B]: "no-answer" },
      points: { [A]: 3, [B]: 0 },
      winnerTeamIds: [A],
      resolvedAt: AT,
      ...over,
    }),
  });

  it("one-clue: the first winner headlines with its points", () => {
    expect(read("one-clue", result())).toEqual({
      key: `one-clue:2:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "الرياض",
      teamId: A,
      points: 3,
    });
  });

  it("one-clue: the other team's status is named when both answered", () => {
    const wrong = read(
      "one-clue",
      result({
        answers: { [A]: "الرياض", [B]: "جدة" },
        statuses: { [A]: "correct", [B]: "wrong" },
      }),
    );
    expect(wrong?.detail).toBe("الفريق الآخر جاوب غلط");
    const both = read(
      "one-clue",
      result({
        answers: { [A]: "الرياض", [B]: "الرياض" },
        statuses: { [A]: "correct", [B]: "correct" },
        points: { [A]: 3, [B]: 3 },
        winnerTeamIds: [A, B],
      }),
    );
    expect(both?.teamId).toBe(A);
    expect(both?.detail).toBe("الفريق الآخر جاوب صح أيضاً");
  });

  it("one-clue: no winner but a wrong answer is wrong, naming that team", () => {
    const moment = read(
      "one-clue",
      result({
        answers: { [A]: "جدة", [B]: null },
        statuses: { [A]: "wrong", [B]: "no-answer" },
        points: { [A]: 0, [B]: 0 },
        winnerTeamIds: [],
      }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.teamId).toBe(A);
    expect(moment?.correctAnswer).toBe("الرياض");
  });

  it("one-clue: both teams wrong is wrong with no single team", () => {
    const moment = read(
      "one-clue",
      result({
        answers: { [A]: "جدة", [B]: "مكة" },
        statuses: { [A]: "wrong", [B]: "wrong" },
        points: { [A]: 0, [B]: 0 },
        winnerTeamIds: [],
      }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.teamId).toBeNull();
  });

  it("one-clue: no answer from either team is nobody", () => {
    const moment = read(
      "one-clue",
      result({
        answers: { [A]: null, [B]: null },
        statuses: { [A]: "no-answer", [B]: "no-answer" },
        points: { [A]: 0, [B]: 0 },
        winnerTeamIds: [],
      }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.teamId).toBeNull();
    expect(moment?.correctAnswer).toBe("الرياض");
  });
});

describe("closest", () => {
  // The item stays projected through the reveal, slider and all, which is
  // what lets the card write the value the way the panel does.
  const item = (slider: Record<string, unknown>) =>
    JSON.stringify({ id: "item-1", prompt: { ar: "كم؟" }, slider });
  const YEAR = item({
    mode: "numeric-range",
    min: 1900,
    max: 2000,
    step: 1,
    displayFormat: "calendar-year",
  });
  const result = (
    over: Record<string, unknown> = {},
    currentItemJson: string | undefined = YEAR,
  ) => ({
    phase: "revealed",
    ...(currentItemJson ? { currentItemJson } : {}),
    revealedResultJson: JSON.stringify({
      itemIndex: 0,
      contentItemId: "item-1",
      prompt: { ar: "كم؟" },
      correctValue: 1932,
      answers: { [A]: 1930, [B]: 1940 },
      distances: { [A]: 2, [B]: 8 },
      assignedParticipantIds: { [A]: "p-1", [B]: "p-2" },
      winnerTeamId: A,
      tie: false,
      resolutionReason: "both-submitted",
      resolvedAt: AT,
      ...over,
    }),
  });

  it("closest: the closer team wins and the value is the answer", () => {
    expect(read("closest", result())).toEqual({
      key: `closest:0:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "1932",
      teamId: A,
    });
  });

  it("closest: a tie is correct with no single team", () => {
    const moment = read(
      "closest",
      result({
        answers: { [A]: 1930, [B]: 1934 },
        distances: { [A]: 2, [B]: 2 },
        winnerTeamId: null,
        tie: true,
      }),
    );
    expect(moment?.verdict).toBe("correct");
    expect(moment?.teamId).toBeNull();
  });

  it("closest: a quantity is grouped and carries its unit", () => {
    const moment = read(
      "closest",
      result(
        { correctValue: 1500000 },
        item({ mode: "numeric-range", min: 0, max: 2000000, unit: "نسمة" }),
      ),
    );
    expect(moment?.correctAnswer).toBe("1,500,000 نسمة");
  });

  it("closest: a between-anchors position is not read out as a number", () => {
    const moment = read(
      "closest",
      result(
        { correctValue: 62 },
        item({
          mode: "between-anchors",
          min: 0,
          max: 100,
          leftAnchor: "بارد",
          rightAnchor: "حار",
        }),
      ),
    );
    expect(moment?.correctAnswer).toBe("على المقياس");
  });

  it("closest: without a projected item the value is still formatted", () => {
    expect(
      read("closest", result({ correctValue: 2500 }, ""))?.correctAnswer,
    ).toBe("2,500");
  });

  it("closest: a colour question shows a swatch", () => {
    const moment = read(
      "closest",
      result({ correctValue: 210, sliderMode: "colour-hue" }),
    );
    expect(moment?.correctMedia).toEqual({
      kind: "colour",
      value: hueColour(210),
    });
    expect(moment?.correctAnswer).toBe("اللون الصحيح");
  });

  it("closest: no estimate from either team is nobody", () => {
    const moment = read(
      "closest",
      result({
        answers: { [A]: null, [B]: null },
        distances: { [A]: null, [B]: null },
        winnerTeamId: null,
        tie: true,
        resolutionReason: "deadline",
      }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("1932");
  });
});

describe("first-note", () => {
  const reveal = (over: Record<string, unknown> = {}) => ({
    phase: "resolved",
    currentSongIndex: 1,
    revealJson: JSON.stringify({
      answers: { [A]: "قارئة الفنجان", [B]: null },
      songIndex: 1,
      contentItemId: "song-2",
      title: "قارئة الفنجان",
      finalBidSeconds: 5,
      auctionTeamId: A,
      winnerTeamId: A,
      stolen: false,
      points: { [A]: 3, [B]: 0 },
      resolvedAt: AT,
      ...over,
    }),
  });

  it("first-note: the winner is correct with the song and its points", () => {
    expect(read("first-note", reveal())).toEqual({
      key: `first-note:1:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "قارئة الفنجان",
      teamId: A,
      points: 3,
    });
  });

  it("first-note: a steal says so", () => {
    const moment = read(
      "first-note",
      reveal({ winnerTeamId: B, stolen: true, points: { [A]: 0, [B]: 2 } }),
    );
    expect(moment?.teamId).toBe(B);
    expect(moment?.points).toBe(2);
    expect(moment?.detail).toBe("سُرقت!");
  });

  it("first-note: a named song that missed is wrong", () => {
    const moment = read(
      "first-note",
      reveal({
        answers: { [A]: "أنا لك على طول", [B]: null },
        winnerTeamId: null,
        points: { [A]: 0, [B]: 0 },
      }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.teamId).toBe(A);
  });

  it("first-note: no winner and no answer is nobody", () => {
    const moment = read(
      "first-note",
      reveal({
        answers: { [A]: null, [B]: null },
        winnerTeamId: null,
        points: { [A]: 0, [B]: 0 },
      }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.teamId).toBeNull();
    expect(moment?.correctAnswer).toBe("قارئة الفنجان");
  });
});

describe("laqatha", () => {
  const reveal = (over: Record<string, unknown> = {}) => ({
    phase: "resolved",
    currentQuestionIndex: 0,
    revealJson: JSON.stringify({
      title: "محمد عبده",
      answers: { [A]: null, [B]: "محمد عبده" },
      resolvedAt: AT,
      winnerTeamId: B,
      solvedAtClue: 2,
      points: { [A]: 0, [B]: 4 },
      failedTeamIds: [],
      clues: [],
      ...over,
    }),
  });

  it("laqatha: the winner, its points and the clue it solved at", () => {
    expect(read("laqatha", reveal())).toEqual({
      key: `laqatha:0:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "محمد عبده",
      teamId: B,
      points: 4,
      detail: "من الدليل 2",
    });
  });

  it("laqatha: a claim that missed is wrong", () => {
    const moment = read(
      "laqatha",
      reveal({
        answers: { [A]: "طلال مداح", [B]: null },
        winnerTeamId: null,
        solvedAtClue: null,
        points: { [A]: 0, [B]: 0 },
        failedTeamIds: [A],
      }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.teamId).toBe(A);
    expect(moment?.detail).toBeUndefined();
  });

  it("laqatha: no winner and no claim is nobody", () => {
    const moment = read(
      "laqatha",
      reveal({
        answers: { [A]: null, [B]: null },
        winnerTeamId: null,
        solvedAtClue: null,
        points: { [A]: 0, [B]: 0 },
      }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.detail).toBeUndefined();
    expect(moment?.correctAnswer).toBe("محمد عبده");
  });
});

describe("ekshifni", () => {
  const reveal = (over: Record<string, unknown> = {}) => ({
    phase: "resolved",
    currentImageIndex: 2,
    revealJson: JSON.stringify({
      imageIndex: 2,
      identity: "أم كلثوم",
      value: 3,
      winnerTeamId: A,
      resolvedBy: "answer",
      attempts: [{ teamId: A, answer: "أم كلثوم", correct: true }],
      points: { [A]: 3, [B]: 0 },
      revealedRegionIds: ["r1"],
      resolvedAt: AT,
      ...over,
    }),
  });

  it("ekshifni: the winner names the identity and its points", () => {
    expect(read("ekshifni", reveal())).toEqual({
      key: `ekshifni:2:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "أم كلثوم",
      teamId: A,
      points: 3,
    });
  });

  it("ekshifni: guesses that all missed are wrong", () => {
    const moment = read(
      "ekshifni",
      reveal({
        winnerTeamId: null,
        resolvedBy: "timeout",
        attempts: [
          { teamId: A, answer: "فيروز", correct: false },
          { teamId: B, answer: "وردة", correct: false },
        ],
        points: { [A]: 0, [B]: 0 },
      }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.teamId).toBeNull();
  });

  it("ekshifni: no winner and no guess is nobody", () => {
    const moment = read(
      "ekshifni",
      reveal({
        winnerTeamId: null,
        resolvedBy: "timeout",
        attempts: [],
        points: { [A]: 0, [B]: 0 },
      }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.teamId).toBeNull();
    expect(moment?.correctAnswer).toBe("أم كلثوم");
  });
});

describe("odd-piece", () => {
  // The plugin's projected reveal, plus the item record it appends to results.
  // The latest result carries the instant the puzzle resolved, as the plugin
  // writes it.
  const state = (result: Record<string, unknown>) => ({
    phase: "revealed",
    currentPuzzleIndex: 1,
    revealJson: JSON.stringify({
      originalImage: {
        width: 1,
        height: 1,
        orientation: "square",
        media: { type: "image", assets: [{ url: "/o.png" }] },
      },
      targetVehicleIdentity: "camry",
      targetVehicleLabel: "كامري",
      intruderVehicleIdentity: "patrol",
      intruderVehicleLabel: "باترول",
      intruderPartIdentity: "mirror",
      intruderPartLabel: "المرآة",
      hotspot: { polygon: [], tolerance: 0 },
    }),
    resultsJson: JSON.stringify([
      { puzzleIndex: 0, contentItemId: "p-0", winnerTeamId: B, attempts: [] },
      result,
    ]),
  });

  it("odd-piece: the winner names the intruder part", () => {
    const moment = read(
      "odd-piece",
      state({
        puzzleIndex: 1,
        contentItemId: "p-1",
        winnerTeamId: A,
        attempts: [{ teamId: A, correct: true, outcome: "correct" }],
        resolvedAt: AT,
      }),
    );
    expect(moment).toEqual({
      key: `odd-piece:1:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "المرآة",
      teamId: A,
    });
  });

  it("odd-piece: a point placed and missed is wrong", () => {
    const moment = read(
      "odd-piece",
      state({
        puzzleIndex: 1,
        contentItemId: "p-1",
        winnerTeamId: null,
        attempts: [
          { teamId: A, correct: false, outcome: "wrong" },
          { teamId: B, correct: false, outcome: "timeout" },
        ],
        resolvedAt: AT,
      }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.teamId).toBe(A);
  });

  it("odd-piece: no winner and no attempt is nobody", () => {
    const moment = read(
      "odd-piece",
      state({
        puzzleIndex: 1,
        contentItemId: "p-1",
        winnerTeamId: null,
        attempts: [],
        resolvedAt: AT,
      }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("المرآة");
  });

  it("odd-piece: a record from before the server kept the instant reads nothing", () => {
    expect(
      read(
        "odd-piece",
        state({
          puzzleIndex: 1,
          contentItemId: "p-1",
          winnerTeamId: A,
          attempts: [],
        }),
      ),
    ).toBeUndefined();
  });
});

describe("la-tahriqha", () => {
  const dish = {
    id: "dish-1",
    dishName: "كبسة",
    ingredients: [
      { localId: "i1", label: "رز" },
      { localId: "i2", label: "دجاج" },
      { localId: "i3", label: "هيل" },
      { localId: "i4", label: "شوكولاتة" },
      { localId: "i5", label: "طماطم" },
      { localId: "i6", label: "بصل" },
    ],
  };
  const team = (teamId: string, points: number, selected: string[]) => ({
    teamId,
    selected,
    correctIds: [],
    wrongIds: [],
    points,
    burned: false,
    perfect: false,
    understaffed: false,
    lockReason: "manual",
    captainParticipantId: `${teamId}-captain`,
  });
  const state = (teams: unknown[]) => ({
    phase: "revealed",
    currentDishIndex: 0,
    currentDishJson: JSON.stringify(dish),
    revealJson: JSON.stringify({
      dishIndex: 0,
      contentItemId: "dish-1",
      dishName: "كبسة",
      correctIngredientIds: ["i1", "i2", "i3", "i5", "i6"],
      teams,
      totalsAfter: {},
      resolutionReason: "both-locked",
      resolvedAt: AT,
    }),
  });

  it("la-tahriqha: the better team headlines and the five are the answer", () => {
    expect(
      read(
        "la-tahriqha",
        state([team(A, 2, ["i1", "i4"]), team(B, 5, ["i1", "i2", "i3"])]),
      ),
    ).toEqual({
      key: `la-tahriqha:0:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "رز، دجاج، هيل، طماطم، بصل",
      teamId: B,
      points: 5,
    });
  });

  it("la-tahriqha: an even grade names no single team", () => {
    const moment = read(
      "la-tahriqha",
      state([team(A, 3, ["i1"]), team(B, 3, ["i2"])]),
    );
    expect(moment?.verdict).toBe("correct");
    expect(moment?.teamId).toBeNull();
  });

  it("la-tahriqha: nothing chosen by anyone is nobody", () => {
    const moment = read("la-tahriqha", state([team(A, 0, []), team(B, 0, [])]));
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("رز، دجاج، هيل، طماطم، بصل");
  });
});

describe("read-your-opponent", () => {
  const result = (over: Record<string, unknown> = {}, event = {}) => ({
    phase: "between_items",
    currentItemIndex: 1,
    resultsJson: JSON.stringify([
      {
        selectedAnswer: "باريس",
        correctAnswer: "باريس",
        correct: true,
        decision: "trust",
        itemIndex: 0,
        promptText: "عاصمة فرنسا؟",
        answeringTeamId: A,
        opposingTeamId: B,
        answererParticipantId: "p-1",
        deciderParticipantId: "p-2",
        readMatchedOutcome: false,
        scoreEventJson: JSON.stringify({
          id: "event-1",
          matchId: "session-1",
          challengeSessionId: "runtime-1",
          scoringRuleId: "ryo-payoff-matrix",
          createdAt: AT,
          teamId: B,
          delta: -1,
          reason: "ryo.trust.wrong",
          ...event,
        }),
        ...over,
      },
    ]),
  });

  it("read-your-opponent: the answering team's verdict and the answer", () => {
    expect(read("read-your-opponent", result())).toEqual({
      key: `read-your-opponent:0:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "باريس",
      teamId: A,
      submittedAnswer: "باريس",
    });
  });

  it("read-your-opponent: points show when the score event is the answering team's", () => {
    const moment = read(
      "read-your-opponent",
      result({}, { teamId: A, delta: 1, reason: "ryo.trust.vindicated" }),
    );
    expect(moment?.points).toBe(1);
  });

  it("read-your-opponent: a wrong answer is wrong", () => {
    const moment = read(
      "read-your-opponent",
      result({ selectedAnswer: "لندن", correct: false }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.correctAnswer).toBe("باريس");
  });

  it("read-your-opponent: no answer is nobody", () => {
    const moment = read(
      "read-your-opponent",
      result({ selectedAnswer: null, correct: false }),
    );
    expect(moment?.verdict).toBe("nobody");
  });

  it("read-your-opponent: no item resolved yet reads nothing", () => {
    expect(
      read("read-your-opponent", { phase: "item", resultsJson: "[]" }),
    ).toBeUndefined();
  });
});

describe("moving-xo", () => {
  const last = (over: Record<string, unknown> = {}) => ({
    phase: "placement",
    lastAnswerRevealJson: JSON.stringify({
      teamId: B,
      submittedAnswer: "مربع",
      correct: true,
      correctAnswer: "مربع",
      resolvedAt: AT,
      ...over,
    }),
  });

  it("moving-xo: a correct answer names the team and what it sent", () => {
    expect(read("moving-xo", last())).toEqual({
      key: `moving-xo:${B}:${AT}`,
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "مربع",
      teamId: B,
      submittedAnswer: "مربع",
    });
  });

  it("moving-xo: a wrong answer shows what the team sent beside the right one", () => {
    const moment = read(
      "moving-xo",
      last({ correct: false, submittedAnswer: "مثلث" }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.submittedAnswer).toBe("مثلث");
    expect(moment?.correctAnswer).toBe("مربع");
  });

  it("moving-xo: a timeout (empty submitted answer) is nobody", () => {
    const moment = read(
      "moving-xo",
      last({ correct: false, submittedAnswer: "" }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("مربع");
  });

  it("moving-xo: a non-string team reads nothing", () => {
    expect(read("moving-xo", last({ teamId: 7 }))).toBeUndefined();
  });

  it("moving-xo: two answers resolved at different instants are two moments", () => {
    const later = "2026-01-01T00:00:40.000Z";
    expect(read("moving-xo", last())?.key).not.toBe(
      read("moving-xo", last({ resolvedAt: later }))?.key,
    );
  });

  it("moving-xo: no answer yet, a cleared field or garbage reads nothing", () => {
    expect(read("moving-xo", { phase: "answering" })).toBeUndefined();
    expect(
      read("moving-xo", { phase: "answering", lastAnswerRevealJson: null }),
    ).toBeUndefined();
    expect(
      read("moving-xo", { lastAnswerRevealJson: "not json" }),
    ).toBeUndefined();
    expect(read("moving-xo", last({ resolvedAt: undefined }))).toBeUndefined();
  });
});

describe("bomb", () => {
  // The public `lastOutcomeJson` the bomb plugin projects.
  const outcome = (over: Record<string, unknown> = {}) => ({
    phase: "ready",
    lastOutcomeJson: JSON.stringify({
      itemIndex: 2,
      teamId: A,
      outcome: "correct",
      correctAnswer: "ميسي",
      resolvedAt: AT,
      ...over,
    }),
  });

  it("bomb: a correct answer shows the answer the team said", () => {
    expect(read("bomb", outcome())).toEqual({
      key: revealKey("bomb", 2, AT),
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "ميسي",
      teamId: A,
    });
  });

  it("bomb: a wrong attempt is wrong with no answer", () => {
    const moment = read(
      "bomb",
      outcome({ outcome: "wrong", correctAnswer: undefined }),
    );
    expect(moment?.verdict).toBe("wrong");
    expect(moment?.correctAnswer).toBe("");
    expect(moment?.teamId).toBe(A);
  });

  it("bomb: a skip is nobody, says تخطّي, and shows no answer", () => {
    const moment = read(
      "bomb",
      outcome({ outcome: "skipped", correctAnswer: undefined }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("");
    expect(moment?.detail).toBe("تخطّي");
  });

  it("bomb: a timeout is nobody, says انتهى الوقت, and shows no answer", () => {
    const moment = read(
      "bomb",
      outcome({ outcome: "timeout", correctAnswer: undefined }),
    );
    expect(moment?.verdict).toBe("nobody");
    expect(moment?.correctAnswer).toBe("");
    expect(moment?.detail).toBe("انتهى الوقت");
  });

  it("bomb: only a correct outcome ever shows an answer", () => {
    // Bomb questions come back, so a stray answer on any other outcome must
    // not reach the room even if the server ever sent one.
    for (const kind of ["wrong", "skipped", "timeout"]) {
      expect(read("bomb", outcome({ outcome: kind }))?.correctAnswer).toBe("");
    }
  });

  it("bomb: two misses on one item are two moments", () => {
    const later = "2026-01-01T00:00:12.000Z";
    expect(read("bomb", outcome({ outcome: "wrong" }))?.key).not.toBe(
      read("bomb", outcome({ outcome: "wrong", resolvedAt: later }))?.key,
    );
  });

  it("bomb: no outcome yet, an unknown outcome or garbage reads nothing", () => {
    expect(read("bomb", { phase: "ready" })).toBeUndefined();
    expect(read("bomb", { lastOutcomeJson: null })).toBeUndefined();
    expect(read("bomb", { lastOutcomeJson: "not json" })).toBeUndefined();
    expect(read("bomb", outcome({ resolvedAt: undefined }))).toBeUndefined();
    expect(read("bomb", outcome({ outcome: "exploded" }))).toBeUndefined();
    expect(read("bomb", outcome({ itemIndex: "2" }))).toBeUndefined();
  });
});

describe("rakkibha", () => {
  // The `lastTeamResultJson` both rakkibha projections carry: a verdict only.
  const result = (over: Record<string, unknown> = {}) => ({
    phase: "active",
    lastTeamResultJson: JSON.stringify({
      teamId: A,
      correct: true,
      resolvedAt: AT,
      ...over,
    }),
  });
  const onPhone = (ownTeamId: string, state: Record<string, unknown>) =>
    readRevealMoment("rakkibha", state, { ownTeamId });

  it("rakkibha: a phone of the other team sees nothing", () => {
    expect(onPhone(B, result())).toBeUndefined();
    expect(onPhone(B, result({ correct: false }))).toBeUndefined();
  });

  it("rakkibha: the team's own phone sees its verdict without an answer", () => {
    expect(onPhone(A, result({ correct: false }))).toEqual({
      key: revealKey("rakkibha", A, AT),
      resolvedAt: AT,
      verdict: "wrong",
      correctAnswer: "",
      teamId: A,
    });
  });

  it("rakkibha: the stage shows the team and the verdict without an answer", () => {
    expect(read("rakkibha", result())).toEqual({
      key: revealKey("rakkibha", A, AT),
      resolvedAt: AT,
      verdict: "correct",
      correctAnswer: "",
      teamId: A,
    });
    expect(
      read("rakkibha", result({ teamId: B, correct: false })),
    ).toMatchObject({ verdict: "wrong", correctAnswer: "", teamId: B });
  });

  it("rakkibha: two locks by one team are two moments", () => {
    const later = "2026-01-01T00:00:16.000Z";
    expect(read("rakkibha", result())?.key).not.toBe(
      read("rakkibha", result({ resolvedAt: later }))?.key,
    );
  });

  it("rakkibha: no lock yet or garbage reads nothing", () => {
    expect(read("rakkibha", { phase: "active" })).toBeUndefined();
    expect(
      read("rakkibha", { lastTeamResultJson: "not json" }),
    ).toBeUndefined();
    expect(read("rakkibha", result({ correct: "yes" }))).toBeUndefined();
    expect(read("rakkibha", result({ teamId: null }))).toBeUndefined();
    expect(read("rakkibha", result({ resolvedAt: undefined }))).toBeUndefined();
  });
});

describe("registry", () => {
  it("every registered mechanic has an adapter, and none remains pending", () => {
    for (const key of [
      "combo",
      "marhala",
      "one-clue",
      "closest",
      "first-note",
      "laqatha",
      "ekshifni",
      "odd-piece",
      "la-tahriqha",
      "read-your-opponent",
      "moving-xo",
      "bomb",
      "rakkibha",
    ]) {
      expect(REVEAL_ADAPTERS[key], key).toBeTypeOf("function");
    }
    expect([...REVEAL_PENDING]).toEqual([]);
  });
});
