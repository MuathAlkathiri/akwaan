import { describe, expect, it } from "vitest";
import { ALL_TRIAL_PACKS } from "./packs";
import { games1 } from "./packs/games-1";
import {
  packMax,
  readResultCode,
  resultPath,
} from "./result-link";
import { isPostId, xReplyUrl } from "@/lib/x-reply";
import { trialShareText } from "./trial-card-image";

describe("a result's own link", () => {
  it.each([
    ["2-1-78", 2, 1, "player", 78],
    ["1-2-54", 1, 2, "opponent", 54],
    ["1-1-0", 1, 1, null, 0],
    ["3-0-100", 3, 0, "player", 100],
  ])("%s is read back as it was written", (code, player, opponent, winner, score) => {
    const result = readResultCode(games1, code);
    expect(result).toEqual({
      wins: { player, opponent },
      winner,
      score,
      max: 100,
    });
    expect(resultPath("games-1", result!)).toBe(`/try/games-1/r/${code}`);
  });

  it.each([
    "",
    "2-1",
    "2-1-101",
    "2-1-999",
    "2-1-1000",
    "2-2-50",
    "4-0-50",
    "2-1-07",
    "02-1-7",
    "-2-1-7",
    "2-1-7.5",
    "2-1-7 ",
    "2-1-78\n",
    "٢-١-٧٨",
    "2-1-78-hello",
    "أي كلام",
    "<b>2</b>-1-78",
  ])("refuses %j", (code) => {
    expect(readResultCode(games1, code)).toBeNull();
  });

  it("holds each pack to its own best score", () => {
    for (const pack of ALL_TRIAL_PACKS) {
      const max = packMax(pack);
      expect(readResultCode(pack, `3-0-${max}`)?.max).toBe(max);
      expect(readResultCode(pack, `3-0-${max + 1}`)).toBeNull();
      // His name is part of the finished pictures in `link-card/`.
      expect(pack.opponent.name).toBe("مقمق");
    }
    expect(packMax(games1)).toBe(100);
  });
});

describe("the reply on X", () => {
  const result = readResultCode(games1, "2-1-78")!;
  const url = xReplyUrl(
    "2004857312345678901",
    `${resultPath("games-1", result)}?from=friends`,
    trialShareText(result, "مقمق"),
  );

  it("opens X's composer on the post, with the words and the link", () => {
    const { origin, pathname, searchParams } = new URL(url);
    expect(origin + pathname).toBe("https://x.com/intent/tweet");
    expect(Object.fromEntries(searchParams)).toEqual({
      in_reply_to: "2004857312345678901",
      text: "غلبت مقمق 2-1 ويقول إنه حظ. وريني حظك أنت.",
      url: "https://playakwaan.com/try/games-1/r/2-1-78?from=friends",
    });
  });

  it("encodes everything, a space as %20", () => {
    expect(url).toMatch(/^[\x21-\x7e]+$/);
    expect(url).not.toContain("+");
    expect(url).toContain("%3Ffrom%3Dfriends");
    expect(xReplyUrl("1", "/try", "أ & ب = ج #د")).toContain(
      `text=${encodeURIComponent("أ & ب = ج #د")}&url=`,
    );
  });

  it("sends no words when it is given none", () => {
    expect(xReplyUrl("12", "/bomb/r/s-5")).toBe(
      "https://x.com/intent/tweet?in_reply_to=12&url=https%3A%2F%2Fplayakwaan.com%2Fbomb%2Fr%2Fs-5",
    );
  });

  it("takes a post's number and nothing else", () => {
    expect(isPostId("2004857312345678901")).toBe(true);
    for (const value of [null, undefined, 12, "", "0", "12a", "1&text=x", "9".repeat(20)])
      expect(isPostId(value)).toBe(false);
  });
});
