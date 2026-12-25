import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";

/**
 * Where the active-team accent is allowed to land — and where it isn't.
 *
 * The board says whose turn it is once, in a heading above the three orbits,
 * in that team's own colour. A challenge circle is a position, not a team's
 * property, so it may only take a team's colour once that team has *won* it —
 * never because they happen to be choosing right now. And the Match logo is a
 * real way home: a link to `/` with a spoken label, so a host can always leave
 * without corrupting the live Match through some back-door route.
 */
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("the active-team accent lives on the turn heading only", () => {
  const board = read(
    "src/features/live-game-session/match/components/unified-board.tsx",
  );

  it("colours the turn heading from the selecting team's own identity", () => {
    // The dot is the identity token, chosen from the selecting team's slot —
    // never a hand-written colour.
    expect(board).toContain("selecting-team-board");
    expect(board).toMatch(/activeIdentity\?\.dot/);
    expect(board).toMatch(/teamIdentityOf\(\s*unified\.selectingTeamId/);
  });

  it("gives a challenge circle a team colour only once that team has won it", () => {
    const orbit = read(
      "src/features/live-game-session/match/components/world-orbit.tsx",
    );
    // The only identity a circle may carry is the winner's, as its fill, and
    // `PositionDisc` paints it on a finished challenge alone.
    expect(orbit).toContain("ownerFill: owner.dot");
    expect(
      read(
        "src/features/live-game-session/match/components/position-disc.tsx",
      ),
    ).toMatch(/completed\s*\? cn\("text-white", ownerFill \?\? DRAW\)/);
    expect(orbit).not.toContain("owner.solid");
    expect(orbit).not.toContain("activeIdentity");
    expect(orbit).not.toContain("selectingTeamId");
  });
});

describe("the Match logo is a safe way home", () => {
  it("makes the match-variant logo a labelled link to the home route", () => {
    const header = read("src/components/layout/header.tsx");
    // The Match header is its own compact bar; its logo is a Link to `/` carrying
    // a spoken label, so the logo is both reachable and announced.
    expect(header).toMatch(/function MatchHeaderBar/);
    expect(header).toMatch(/variant === "match"/);
    expect(header).toMatch(/href="\/"/);
    expect(header).toContain("العودة للرئيسية");
  });
});
