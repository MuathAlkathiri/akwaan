import type { MechanicBenchFixture } from "./types";

/** Served by the dev server itself, so `getMediaUrl` leaves it alone. */
const MEDIA = "http://localhost:3477/tutorial-media/bomb";
const image = (path: string, altText: string) => ({
  type: "image" as const,
  url: `${MEDIA}/${path}`,
  altText,
});

const progress = (
  a: { solved: number; wrong: number; locked?: number },
  b: { solved: number; wrong: number; locked?: number },
) =>
  JSON.stringify([
    { teamId: "team-a", solved: a.solved, wrongAttempts: a.wrong, locked: a.locked ?? 0 },
    { teamId: "team-b", solved: b.solved, wrongAttempts: b.wrong, locked: b.locked ?? 0 },
  ]);

export const rakkibha: MechanicBenchFixture = {
  modeKey: "rakkibha",
  challengeKey: "rakkibha",
  challengeName: "ركّبها",
  requiresPhones: true,
  challenge: {
    // Mid-race: one team ahead, the other locked for a wrong pick.
    race: {
      status: "round-active",
      scope: { name: "دوري أبطال أوروبا" },
      modeState: {
        phase: "active",
        puzzleCount: 3,
        puzzlePosition: 2,
        deadlineAt: "2026-12-15T18:02:15.000Z",
        progressJson: progress(
          { solved: 2, wrong: 1 },
          { solved: 1, wrong: 2, locked: Date.parse("2026-12-15T18:00:08.000Z") },
        ),
      },
    },
    completed: {
      status: "completed",
      modeState: {
        phase: "completed",
        puzzleCount: 3,
        progressJson: progress({ solved: 3, wrong: 1 }, { solved: 2, wrong: 3 }),
        resultJson: JSON.stringify({ winnerTeamId: "team-a", tie: false }),
      },
    },
  },
  result: {
    winnerTeamId: "team-a",
    details: {
      puzzles: [
        {
          teamId: "team-a",
          contentItemId: "rk-1",
          instruction: "اختاروا الصورة اللي تكمّل تشكيلة الفريق في نهائي دوري أبطال أوروبا",
          selections: [
            { selected: { content: "ملعب أنفيلد", media: image("football/anfield.jpg", "ملعب") }, correct: true },
          ],
          correctSelection: { content: "ملعب أنفيلد", media: image("football/anfield.jpg", "ملعب") },
          outcome: "solved",
        },
        {
          teamId: "team-b",
          contentItemId: "rk-2",
          instruction: "اختاروا السيارة اللي تطابق الصوت والوصف المرجعي",
          selections: [
            { selected: { content: "تويوتا سوبرا", media: image("cars/toyota-supra.jpg", "سيارة") }, correct: false },
            { selected: { content: "بورشه 911", media: image("cars/porsche-911.jpg", "سيارة") }, correct: true },
          ],
          correctSelection: { content: "بورشه 911", media: image("cars/porsche-911.jpg", "سيارة") },
          outcome: "solved",
        },
        {
          teamId: "team-b",
          contentItemId: "rk-3",
          instruction: "اختاروا الشخصية اللي تكمّل المشهد",
          selections: [],
          correctSelection: { content: "ناروتو أوزوماكي", media: image("anime/naruto.jpg", "شخصية") },
          outcome: "unfinished",
        },
      ],
    },
  },
};
