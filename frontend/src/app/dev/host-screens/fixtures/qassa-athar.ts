import { stateFor } from "../../qassa-athar/preview";
import type { MechanicBenchFixture } from "./types";

/** The «خمّن المخفي» layout bench's own state, with the host bench's team ids. */
const tv = (rows: number, phase: string) =>
  JSON.parse(
    JSON.stringify(stateFor("tv", rows, phase))
      .replace(/team-1/g, "team-a")
      .replace(/team-2/g, "team-b"),
  ) as Record<string, string | number | boolean | null>;

export const qassaAthar: MechanicBenchFixture = {
  modeKey: "qassa-athar",
  challengeKey: "qassa-athar",
  challengeName: "خمّن المخفي",
  requiresPhones: true,
  challenge: {
    "rows-3": { status: "round-active", modeState: tv(3, "live") },
    "rows-0": { status: "round-active", modeState: tv(0, "live") },
    "rows-6": { status: "round-active", modeState: tv(6, "live") },
    "rows-8-exhausted": { status: "round-active", modeState: tv(8, "exhausted") },
    won: { status: "round-active", modeState: tv(5, "won") },
  },
  result: {
    winnerTeamId: "team-b",
    details: {
      totals: { "team-a": 2, "team-b": 5 },
      rounds: [
        { roundIndex: 0, nameAr: "الجمل", winnerTeamId: "team-b", points: 3, guessesUsed: 3, outcome: "won" },
        { roundIndex: 1, nameAr: "وحيد القرن", winnerTeamId: "team-a", points: 2, guessesUsed: 5, outcome: "won" },
        { roundIndex: 2, nameAr: "الأخطبوط", winnerTeamId: null, points: 0, guessesUsed: 8, outcome: "exhausted" },
      ],
    },
  },
};
