import { describe, expect, it } from "vitest";
import { playableMatches } from "./token-balance";

describe("how many Matches an account can start", () => {
  it("counts the free first Match, so the header never says zero beside it", () => {
    expect(playableMatches({ balance: 0, firstMatchFree: true })).toBe(1);
    expect(
      playableMatches({
        balance: 2,
        weekly: { limit: 0, used: 0, remaining: 0 },
        firstMatchFree: true,
      }),
    ).toBe(3);
  });

  it("does not count it twice while the week has free Matches", () => {
    expect(
      playableMatches({
        balance: 0,
        weekly: { limit: 3, used: 0, remaining: 3 },
        firstMatchFree: true,
      }),
    ).toBe(3);
  });
});
