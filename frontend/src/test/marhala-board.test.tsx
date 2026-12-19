import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import {
  MarhalaBoard,
  marhalaStationPoint,
} from "@/features/live-game-session/match/components/marhala-board";
import {
  MARHALA_BOARD,
  MARHALA_BOOSTS,
  MARHALA_DICE_MS,
  MARHALA_FINISH_POSITION,
  MARHALA_LADDER_MS,
  MARHALA_ROW_COUNT,
  MARHALA_ROW_LENGTH,
  MARHALA_SLIDE_MS,
  MARHALA_STEP_MS,
  MARHALA_TRAPS,
  marhalaBeatAt,
  marhalaBeatPosition,
  marhalaBoardRows,
  marhalaFramePosition,
  marhalaMoveFrom,
  marhalaPossibleLandings,
  marhalaRoutes,
  marhalaSteps,
  marhalaTileDestination,
  marhalaTileKind,
  marhalaTurnBeatMs,
  marhalaTurnFrames,
  type MarhalaTurn,
} from "@/features/live-game-session/match/marhala.presentation";

/**
 * The board, the previews, the replay and the beat narration — all of it pure.
 *
 * Everything the room *sees* about a race is derived here, so this is where it can
 * be pinned down without waiting on a clock: one continuous path from 1 to 21, the
 * approved tile identities, the landings a band could reach from a tile, and the
 * order a committed turn is narrated in. None of these functions can produce a
 * roll or resolve a tile — that is the server's, and the tests hold that line too.
 */

const TEAMS = [
  { id: "team-alpha", slot: "1" as const },
  { id: "team-beta", slot: "2" as const },
];

describe("the serpentine path", () => {
  it("has twenty-one stations in three rows of seven, numbered once each", () => {
    expect(MARHALA_FINISH_POSITION).toBe(21);
    expect(MARHALA_ROW_LENGTH).toBe(7);
    expect(MARHALA_ROW_COUNT).toBe(3);
    expect(MARHALA_BOARD).toHaveLength(21);
    expect(MARHALA_BOARD.map((tile) => tile.position)).toEqual(
      Array.from({ length: 21 }, (_unused, index) => index + 1),
    );
  });

  it("snakes: row 1 one way, row 2 back, row 3 the first way again", () => {
    const columns = (row: number) =>
      MARHALA_BOARD.filter((tile) => tile.row === row)
        .sort((left, right) => left.column - right.column)
        .map((tile) => tile.position);
    // Read from the start side, the rows alternate direction — which is exactly
    // what makes 1 → 21 one line instead of three disconnected rows.
    expect(columns(1)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(columns(2)).toEqual([14, 13, 12, 11, 10, 9, 8]);
    expect(columns(3)).toEqual([15, 16, 17, 18, 19, 20, 21]);
  });

  it("never jumps across the board between consecutive tiles", () => {
    // Every step is one column sideways or one row up. A row end that moved
    // sideways as well would read as a teleport during the walk animation.
    for (let position = 1; position < MARHALA_FINISH_POSITION; position += 1) {
      const here = MARHALA_BOARD[position - 1]!;
      const next = MARHALA_BOARD[position]!;
      const columnDelta = Math.abs(next.column - here.column);
      const rowDelta = next.row - here.row;
      expect(columnDelta + rowDelta).toBe(1);
      expect(rowDelta === 1 ? columnDelta : rowDelta).toBe(0);
    }
  });

  it("draws the finish row first and the start row last", () => {
    const rows = marhalaBoardRows();
    expect(rows.map((row) => row[0]!.row)).toEqual([3, 2, 1]);
    expect(rows[0]!.map((tile) => tile.position)).toEqual([
      15, 16, 17, 18, 19, 20, 21,
    ]);
    expect(rows[2]!.map((tile) => tile.position)).toEqual([
      1, 2, 3, 4, 5, 6, 7,
    ]);
  });
});

describe("tile identities", () => {
  it("matches the approved ladders", () => {
    expect(MARHALA_BOOSTS).toEqual({ 6: 11, 10: 17 });
    for (const [from, to] of Object.entries(MARHALA_BOOSTS)) {
      expect(marhalaTileKind(Number(from))).toBe("boost");
      expect(marhalaTileDestination(Number(from))).toBe(to);
    }
  });

  it("matches the approved slides", () => {
    expect(MARHALA_TRAPS).toEqual({ 12: 5, 13: 3, 16: 11, 18: 9 });
    for (const [from, to] of Object.entries(MARHALA_TRAPS)) {
      expect(marhalaTileKind(Number(from))).toBe("trap");
      expect(marhalaTileDestination(Number(from))).toBe(to);
    }
  });

  it("treats 21 as the finish and everything else as plain", () => {
    expect(marhalaTileKind(21)).toBe("finish");
    expect(marhalaTileDestination(21)).toBe(21);
    for (const position of [1, 2, 3, 5, 9, 11, 14, 17, 20]) {
      expect(marhalaTileKind(position)).toBe("normal");
      expect(marhalaTileDestination(position)).toBe(position);
    }
  });

  it("sends every ladder and slide to a tile that sends nowhere", () => {
    // This is why no client-side chaining is needed: a destination never fires.
    for (const destination of [
      ...Object.values(MARHALA_BOOSTS),
      ...Object.values(MARHALA_TRAPS),
    ]) {
      expect(marhalaTileKind(destination)).toBe("normal");
      expect(marhalaTileDestination(destination)).toBe(destination);
    }
  });

  it("joins only stations in neighbouring rows", () => {
    // The rule the drawing was approved on: a connection runs diagonally
    // between two rows and never across a whole row of stations.
    const at = (position: number) =>
      MARHALA_BOARD.find((tile) => tile.position === position)!;
    for (const route of marhalaRoutes()) {
      expect(Math.abs(at(route.from).row - at(route.to).row)).toBe(1);
    }
  });
});

describe("the routes are read off the tiles", () => {
  it("lists one route per ladder and slide, to its real destination", () => {
    expect(
      marhalaRoutes()
        .map((route) => `${route.kind}-${route.from}-${route.to}`)
        .sort(),
    ).toEqual(
      [
        "boost-6-11",
        "boost-10-17",
        "trap-12-5",
        "trap-13-3",
        "trap-16-11",
        "trap-18-9",
      ].sort(),
    );
  });

  it("follows a board it is handed, not the one it was written against", () => {
    const tiles = MARHALA_BOARD.map((tile) =>
      tile.position === 6
        ? { ...tile, kind: "normal" as const, destination: 6 }
        : tile.position === 2
          ? { ...tile, kind: "boost" as const, destination: 9 }
          : tile,
    );
    const drawn = marhalaRoutes(tiles).map(
      (route) => `${route.kind}-${route.from}-${route.to}`,
    );
    expect(drawn).not.toContain("boost-6-11");
    expect(drawn).toContain("boost-2-9");
  });
});

describe("possible landings before a choice", () => {
  it.each([
    ["easy", { min: 1, max: 2 }, [6, 7]],
    ["medium", { min: 2, max: 4 }, [7, 8, 9]],
    ["hard", { min: 4, max: 6 }, [9, 10, 11]],
  ] as const)("from tile 5, %s can reach %j", (_band, range, expected) => {
    expect(marhalaPossibleLandings(5, range)).toEqual(expected);
  });

  it("clamps to the finish rather than inventing tiles past 21", () => {
    // From 18, صعب rolls 4–6 — every one of which is the finish, not 22–24.
    expect(marhalaPossibleLandings(18, { min: 4, max: 6 })).toEqual([21]);
    expect(marhalaPossibleLandings(19, { min: 1, max: 2 })).toEqual([20, 21]);
    expect(
      marhalaPossibleLandings(17, { min: 4, max: 6 }).every(
        (position) => position <= MARHALA_FINISH_POSITION,
      ),
    ).toBe(true);
  });

  it("is a range and never a prediction", () => {
    // Three distinct outcomes for متوسط: the helper cannot know which one comes up.
    expect(marhalaPossibleLandings(1, { min: 2, max: 4 })).toHaveLength(3);
  });
});

const turn = (overrides: Partial<MarhalaTurn> = {}): MarhalaTurn => ({
  turnNumber: 1,
  teamId: "team-alpha",
  difficulty: "medium",
  correct: true,
  resolvedBy: "answer",
  movement: 3,
  fromPosition: 9,
  baseLanding: 12,
  tile: "trap",
  finalLanding: 5,
  ...overrides,
});

describe("replaying a committed turn", () => {
  it("walks tile by tile to the base landing", () => {
    const frames = marhalaTurnFrames(
      turn({ baseLanding: 9, tile: "normal", finalLanding: 9 }),
      6,
    );
    // The answer beat leads every replay: the room is told what the answer was
    // before anything moves.
    expect(frames.map((frame) => frame.kind)).toEqual([
      "answer",
      "reveal",
      "step",
      "step",
      "step",
      "base",
      "settled",
    ]);
    expect(
      frames
        .filter((frame) => frame.kind === "step")
        .map((frame) => (frame as { position: number }).position),
    ).toEqual([7, 8, 9]);
  });

  it("reveals the server's roll and never a number of its own", () => {
    const [, roll] = marhalaTurnFrames(
      turn({ movement: 5, baseLanding: 11, tile: "normal", finalLanding: 11 }),
      6,
    );
    expect(roll).toEqual({ kind: "reveal", movement: 5, from: 6 });
  });

  it("fires a slide after the base landing, using the committed destination", () => {
    const frames = marhalaTurnFrames(turn(), 9);
    expect(frames.slice(-3)).toEqual([
      { kind: "base", position: 12, tile: "trap" },
      { kind: "effect", tile: "trap", from: 12, to: 5 },
      { kind: "settled", position: 5 },
    ]);
  });

  it("fires a ladder the same way, and resolves nothing beyond it", () => {
    const frames = marhalaTurnFrames(
      turn({ movement: 2, baseLanding: 6, tile: "boost", finalLanding: 11 }),
      4,
    );
    expect(
      frames
        .filter((frame) => frame.kind === "step")
        .map((frame) => (frame as { position: number }).position),
    ).toEqual([5, 6]);
    expect(frames.filter((frame) => frame.kind === "effect")).toHaveLength(1);
    expect(frames.slice(-2)).toEqual([
      { kind: "effect", tile: "boost", from: 6, to: 11 },
      { kind: "settled", position: 11 },
    ]);
  });

  it("walks to the finish and no further on an overshoot", () => {
    // Rolled 6 from 18: the server clamps the landing to 21, and the replay must
    // not try to walk onto a tile 22 or 23 that the board does not have.
    const frames = marhalaTurnFrames(
      turn({
        movement: 6,
        baseLanding: MARHALA_FINISH_POSITION,
        tile: "finish",
        finalLanding: MARHALA_FINISH_POSITION,
      }),
      18,
    );
    expect(
      frames
        .filter((frame) => frame.kind === "step")
        .map((frame) => (frame as { position: number }).position),
    ).toEqual([19, 20, 21]);
    expect(frames.at(-1)).toEqual({ kind: "settled", position: 21 });
  });

  it("replays only the answer for a wrong answer or a timeout", () => {
    for (const resolvedBy of ["answer", "timeout"] as const) {
      expect(
        marhalaTurnFrames(
          {
            turnNumber: 2,
            teamId: "team-beta",
            difficulty: "easy",
            correct: false,
            resolvedBy,
          },
          4,
        ).map((frame) => frame.kind),
      ).toEqual(["answer"]);
    }
  });

  it("keeps the token on the tile that fired while the effect is announced", () => {
    expect(
      marhalaFramePosition(
        { kind: "effect", tile: "trap", from: 12, to: 5 },
        0,
      ),
    ).toBe(12);
    expect(marhalaFramePosition({ kind: "settled", position: 5 }, 0)).toBe(5);
  });
});

describe("narrating a resolved turn on the server's clock", () => {
  const ladder = turn({
    movement: 2,
    fromPosition: 4,
    baseLanding: 6,
    tile: "boost",
    finalLanding: 11,
  });

  it("runs dice → hop per station → effect → settled, by elapsed time", () => {
    const at = (elapsed: number) => marhalaBeatAt(ladder, elapsed);
    expect(at(0)).toMatchObject({ kind: "dice", from: 4, base: 6 });
    expect(at(MARHALA_DICE_MS - 1)?.kind).toBe("dice");
    expect(at(MARHALA_DICE_MS)).toMatchObject({ kind: "hop", step: 1 });
    expect(at(MARHALA_DICE_MS + MARHALA_STEP_MS)).toMatchObject({
      kind: "hop",
      step: 2,
    });
    expect(at(MARHALA_DICE_MS + 2 * MARHALA_STEP_MS)).toMatchObject({
      kind: "effect",
      tile: "boost",
      to: 11,
    });
    expect(
      at(MARHALA_DICE_MS + 2 * MARHALA_STEP_MS + MARHALA_LADDER_MS),
    ).toMatchObject({ kind: "settled", to: 11 });
    // And then it is over: the screen goes back to the turn in play.
    expect(at(marhalaTurnBeatMs(ladder))).toBeUndefined();
    expect(at(-1)).toBeUndefined();
  });

  it("puts the token where each beat says, never past the base mid-walk", () => {
    const position = (elapsed: number) =>
      marhalaBeatPosition(marhalaBeatAt(ladder, elapsed)!);
    expect(position(0)).toBe(4);
    expect(position(MARHALA_DICE_MS)).toBe(5);
    expect(position(MARHALA_DICE_MS + MARHALA_STEP_MS)).toBe(6);
    expect(position(MARHALA_DICE_MS + 2 * MARHALA_STEP_MS)).toBe(11);
  });

  it("times a move from its roll and the tile it hit", () => {
    expect(marhalaTurnBeatMs(ladder)).toBe(
      MARHALA_DICE_MS + 2 * MARHALA_STEP_MS + MARHALA_LADDER_MS + 1_600,
    );
    expect(marhalaTurnBeatMs(turn())).toBe(
      MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + MARHALA_SLIDE_MS + 1_600,
    );
    expect(
      marhalaTurnBeatMs(turn({ tile: "normal", finalLanding: 12 })),
    ).toBe(MARHALA_DICE_MS + 3 * MARHALA_STEP_MS + 1_600);
  });

  it("holds a miss as one beat, with no position of its own", () => {
    const miss = turn({
      correct: false,
      movement: undefined,
      baseLanding: undefined,
      tile: undefined,
      finalLanding: undefined,
    });
    expect(marhalaBeatAt(miss, 0)).toMatchObject({ kind: "miss" });
    expect(marhalaBeatAt(miss, 2_999)).toMatchObject({ kind: "miss" });
    expect(marhalaBeatAt(miss, 3_000)).toBeUndefined();
    expect(marhalaBeatPosition(marhalaBeatAt(miss, 0)!)).toBeUndefined();
  });

  it("narrates nothing without a turn or a clock", () => {
    expect(marhalaBeatAt(undefined, 0)).toBeUndefined();
    expect(marhalaBeatAt(ladder, undefined)).toBeUndefined();
    expect(marhalaBeatAt(ladder, Number.NaN)).toBeUndefined();
  });

  it("starts from the recorded tile, or derives it from an older record", () => {
    expect(marhalaMoveFrom(ladder)).toBe(4);
    expect(
      marhalaMoveFrom({ ...ladder, fromPosition: undefined, baseLanding: 9 }),
    ).toBe(7);
    // Never before the start, even when the base landing is clamped.
    expect(
      marhalaMoveFrom({ ...ladder, fromPosition: undefined, baseLanding: 1 }),
    ).toBe(1);
  });

  it("walks only to the finish on an overshoot", () => {
    const overshoot = turn({
      movement: 6,
      fromPosition: 18,
      baseLanding: 21,
      tile: "finish",
      finalLanding: 21,
    });
    const hops: number[] = [];
    for (let elapsed = 0; elapsed < marhalaTurnBeatMs(overshoot); elapsed += 50) {
      const beat = marhalaBeatAt(overshoot, elapsed)!;
      const at = marhalaBeatPosition(beat)!;
      if (hops.at(-1) !== at) hops.push(at);
    }
    expect(hops).toEqual([18, 19, 20, 21]);
  });

  it("counts steps the way the room says them", () => {
    expect(marhalaSteps(1)).toBe("خطوة");
    expect(marhalaSteps(2)).toBe("خطوتين");
    expect(marhalaSteps(3)).toBe("3 خطوات");
    expect(marhalaSteps(10)).toBe("10 خطوات");
    expect(marhalaSteps(12)).toBe("12 خطوة");
  });
});

describe("the board on screen", () => {
  const renderBoard = (
    positions: Record<string, number>,
    extra: Partial<Parameters<typeof MarhalaBoard>[0]> = {},
  ) =>
    render(
      <MarhalaBoard
        teams={TEAMS}
        positions={positions}
        activeTeamId="team-alpha"
        {...extra}
      />,
    );
  const station = (position: number) =>
    document.querySelector(`[data-station="${position}"]`);

  it("renders all twenty-one stations, each named by its number", () => {
    renderBoard({ "team-alpha": 1, "team-beta": 1 });
    expect(document.querySelectorAll("[data-station]")).toHaveLength(21);
    // The finish is named rather than numbered.
    for (let position = 1; position < 21; position += 1) {
      expect(station(position)).toHaveTextContent(String(position));
    }
    expect(station(0)).toBeNull();
    expect(station(22)).toBeNull();
  });

  it("marks each station's kind, and names the start and the finish", () => {
    renderBoard({ "team-alpha": 1, "team-beta": 1 });
    expect(station(6)).toHaveAttribute("data-kind", "boost");
    expect(station(10)).toHaveAttribute("data-kind", "boost");
    for (const trap of [12, 13, 16, 18]) {
      expect(station(trap)).toHaveAttribute("data-kind", "trap");
    }
    expect(station(21)).toHaveAttribute("data-kind", "finish");
    expect(station(21)).toHaveTextContent("النهاية");
    expect(station(1)).toHaveTextContent("البداية");
    expect(station(2)).toHaveAttribute("data-kind", "normal");
  });

  it("writes where a ladder or slide leads on the station that fires it", () => {
    renderBoard({});
    expect(station(6)).toHaveTextContent("11");
    expect(station(12)).toHaveTextContent("5");
    expect(station(18)).toHaveTextContent("9");
  });

  it("draws exactly the configured ladders and slides", () => {
    renderBoard({});
    const drawn = [...document.querySelectorAll("[data-route]")]
      .map((node) => node.getAttribute("data-route"))
      .sort();
    const configured = marhalaRoutes()
      .map((route) => `${route.kind}-${route.from}-${route.to}`)
      .sort();
    expect(drawn).toEqual(configured);
  });

  it("uses no red on the board: red means a wrong answer and nothing else", () => {
    renderBoard({ "team-alpha": 12, "team-beta": 1 });
    const html = screen.getByTestId("marhala-board").innerHTML;
    expect(html).not.toContain("destructive");
    expect(html).not.toMatch(/#E1474C|#B81E23/i);
  });

  it("puts both tokens on their own authoritative stations", () => {
    renderBoard({ "team-alpha": 5, "team-beta": 9 });
    expect(screen.getByTestId("marhala-token-team-alpha")).toHaveAttribute(
      "data-position",
      "5",
    );
    expect(screen.getByTestId("marhala-token-team-beta")).toHaveAttribute(
      "data-position",
      "9",
    );
  });

  it("stands a team with no position on the start", () => {
    renderBoard({});
    expect(screen.getByTestId("marhala-token-team-alpha")).toHaveAttribute(
      "data-position",
      "1",
    );
  });

  it("keeps both tokens apart when they share a station", () => {
    renderBoard({ "team-alpha": 7, "team-beta": 7 });
    const alpha = screen.getByTestId("marhala-token-team-alpha");
    const beta = screen.getByTestId("marhala-token-team-beta");
    expect(alpha.style.transform).not.toBe(beta.style.transform);
  });

  it("rings the stations it is handed as candidates, and no others", () => {
    renderBoard({ "team-alpha": 5, "team-beta": 1 }, { candidates: [7, 8, 9] });
    for (const position of [7, 8, 9]) {
      expect(
        screen.getByTestId(`marhala-candidate-${position}`),
      ).toBeInTheDocument();
    }
    expect(document.querySelectorAll("[data-testid^='marhala-candidate-']"))
      .toHaveLength(3);
  });

  it("rings nothing by default", () => {
    renderBoard({ "team-alpha": 5, "team-beta": 1 });
    expect(
      document.querySelector("[data-testid^='marhala-candidate-']"),
    ).toBeNull();
    expect(screen.queryByTestId("marhala-route-lit")).toBeNull();
  });

  it("lights the ladder or slide being taken", () => {
    renderBoard(
      { "team-alpha": 11, "team-beta": 1 },
      { route: { from: 6, to: 11 }, movingTeamId: "team-alpha", motion: "ladder" },
    );
    expect(screen.getByTestId("marhala-route-lit")).toBeInTheDocument();
  });

  it("animates a moving token, and holds it still under reduced motion", () => {
    const { unmount } = renderBoard(
      { "team-alpha": 6, "team-beta": 1 },
      { movingTeamId: "team-alpha", motion: "slide" },
    );
    expect(screen.getByTestId("marhala-token-team-alpha").style.transition)
      .toContain(`${MARHALA_SLIDE_MS}ms`);
    expect(screen.getByTestId("marhala-token-team-beta").style.transition).toBe(
      "",
    );
    unmount();
    renderBoard(
      { "team-alpha": 6, "team-beta": 1 },
      { movingTeamId: "team-alpha", motion: "slide", reducedMotion: true },
    );
    expect(screen.getByTestId("marhala-token-team-alpha").style.transition).toBe(
      "",
    );
  });
});

describe("the board keeps the approved layout", () => {
  it("starts the race at the bottom right, where an Arabic line starts", () => {
    const start = marhalaStationPoint(1);
    const rowEnd = marhalaStationPoint(7);
    const finish = marhalaStationPoint(21);
    expect(start.x).toBeGreaterThan(rowEnd.x);
    expect(start.y).toBe(rowEnd.y);
    // The finish is on the top row, on the left.
    expect(finish.y).toBeLessThan(start.y);
    expect(finish.x).toBeLessThan(marhalaStationPoint(15).x);
  });

  it("goes straight up at a row's end", () => {
    expect(marhalaStationPoint(8).x).toBe(marhalaStationPoint(7).x);
    expect(marhalaStationPoint(15).x).toBe(marhalaStationPoint(14).x);
  });

  it("clamps a station off the board onto it", () => {
    expect(marhalaStationPoint(0)).toEqual(marhalaStationPoint(1));
    expect(marhalaStationPoint(25)).toEqual(marhalaStationPoint(21));
  });

  it("puts a token on its station's point", () => {
    render(
      <MarhalaBoard
        teams={TEAMS}
        positions={{ "team-alpha": 1, "team-beta": 7 }}
        activeTeamId="team-alpha"
      />,
    );
    const x = (id: string) =>
      Number.parseFloat(
        /translate\(([-\d.]+)px/.exec(
          screen.getByTestId(`marhala-token-${id}`).style.transform,
        )![1]!,
      );
    // Slot 1 sits left of its station's centre, slot 2 further left still;
    // the start-side token is still further right than the row-end one.
    expect(x("team-alpha")).toBeGreaterThan(x("team-beta"));
  });
});

describe("a board of another size", () => {
  it("leaves the Match's own board exactly as it was", () => {
    const { container } = render(
      <MarhalaBoard
        teams={TEAMS}
        positions={{ "team-alpha": 6, "team-beta": 18 }}
        activeTeamId="team-alpha"
        candidates={[8, 9, 10]}
        trail={[4, 5, 6]}
        route={{ from: 6, to: 11 }}
      />,
    );
    expect(container.innerHTML).toMatchSnapshot();
  });

  describe("ten stations in two rows", () => {
    const spec = {
      length: 10,
      rowLength: 5,
      boosts: { 3: 6 },
      traps: { 9: 4 },
    };
    const short = () =>
      render(
        <MarhalaBoard
          spec={spec}
          teams={TEAMS}
          positions={{ "team-alpha": 10, "team-beta": 5 }}
        />,
      ).container;

    it("draws its own stations, ladder and slide", () => {
      const board = short();
      const stations = [...board.querySelectorAll("[data-station]")];
      expect(stations).toHaveLength(10);
      expect(stations[9]).toHaveAttribute("data-kind", "finish");
      expect(
        stations.filter((node) => node.getAttribute("data-kind") === "finish"),
      ).toHaveLength(1);
      expect(
        [...board.querySelectorAll("[data-route]")].map((node) =>
          node.getAttribute("data-route"),
        ),
      ).toEqual(["trap-9-4", "boost-3-6"]);
      expect(board.querySelector("svg")).toHaveAttribute(
        "viewBox",
        "-74 -136 750 412",
      );
    });

    it("turns up at the end of its own row", () => {
      const end = marhalaStationPoint(5, spec);
      const above = marhalaStationPoint(6, spec);
      expect(above.x).toBe(end.x);
      expect(above.y).toBeLessThan(end.y);
      expect(marhalaStationPoint(99, spec)).toEqual(
        marhalaStationPoint(10, spec),
      );
      expect(
        short().querySelector('[data-testid="marhala-token-team-alpha"]'),
      ).toHaveStyle({
        transform: `translate(${marhalaStationPoint(10, spec).x - 14}px, ${marhalaStationPoint(10, spec).y - 136}px)`,
      });
    });

    it("caps what a level could reach at its own finish", () => {
      expect(marhalaPossibleLandings(8, { min: 3, max: 4 }, 10)).toEqual([10]);
      expect(marhalaPossibleLandings(1, { min: 3, max: 4 }, 10)).toEqual([
        4, 5,
      ]);
    });
  });
});
