import { describe, expect, it } from "vitest";
import {
  hasTitles,
  matchWinnerHeadline,
  ownTitleOf,
  resultTimeline,
} from "@/features/live-game-session/match/match-end";
import type { MatchTitles } from "@/features/live-game-session/match/types/match";

const player = (participantId: string, teamId: string) =>
  ({ kind: "player", participantId, name: participantId, avatarKey: "star", teamId }) as const;

const titles: MatchTitles = {
  awarded: [
    { key: "ryo-camera", modeKey: "read-your-opponent", titleAr: "كاميرا مراقبة", holder: player("p-1", "a"), statAr: "قرأ خصمه صح 5 مرات", value: 5 },
    { key: "bomb-fridge", modeKey: "bomb", titleAr: "الثلاجة", holder: { kind: "team", teamId: "b", name: "الأحمر" }, statAr: "9 أجوبة", value: 9 },
    { key: "closest-mm", modeKey: "closest", titleAr: "بالمليمتر", holder: { kind: "team", teamId: "b", name: "الأحمر" }, statAr: "4 مرات", value: 4 },
  ],
  mvp: { holder: player("p-2", "a"), correct: 14, statAr: "14 جواب صح في المباراة" },
};

describe("match end (batch 7)", () => {
  it("joins the preposition to the winner's name", () => {
    expect(matchWinnerHeadline("الأزرق")).toBe("المباراة للأزرق!");
    expect(matchWinnerHeadline("أسود الشمال")).toBe("المباراة لأسود الشمال!");
    expect(matchWinnerHeadline("Falcons")).toBe("المباراة لـFalcons!");
  });

  it("finds a phone's own title: MVP, player, then its team's", () => {
    expect(ownTitleOf(titles, "p-2", "a")).toMatchObject({ kind: "mvp" });
    expect(ownTitleOf(titles, "p-1", "a")).toMatchObject({ kind: "title", title: { key: "ryo-camera" } });
    // A team holding several titles shows each phone on it the first.
    expect(ownTitleOf(titles, "p-9", "b")).toMatchObject({ kind: "title", title: { key: "bomb-fridge" } });
    expect(ownTitleOf(titles, "p-3", "a")).toBeUndefined();
  });

  it("skips the titles quietly for an old Match", () => {
    expect(hasTitles(null)).toBe(false);
    expect(hasTitles(undefined)).toBe(false);
    expect(ownTitleOf(null, "p-1", "a")).toBeUndefined();
    expect(hasTitles({ awarded: [], mvp: null })).toBe(false);
    expect(hasTitles(titles)).toBe(true);
  });

  it("moves on to the titles 20 s after the crown", () => {
    const beats = resultTimeline(3);
    expect(beats.titlesAt - beats.doneAt).toBe(20_000);
    expect(beats.crownAt).toBeGreaterThan(beats.rollAt);
  });
});
