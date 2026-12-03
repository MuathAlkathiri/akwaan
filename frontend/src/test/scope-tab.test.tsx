import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ChallengeFrame } from "@/features/live-game-session/match/components/challenge-frame";
import { runtimeScopeName } from "@/features/live-game-session/match/components/scope-tab";

/**
 * Which Scope a question came from, on the card itself.
 *
 * «مين فاز بنهائي 2014؟» has one answer in أبطال أوروبا and another in كأس
 * العالم, and the player is reading a sentence on its own. The tab is the
 * approved design («بادج السكوب أ — التبويب»): a sticker on the card's top
 * edge, there when the runtime names a Scope and simply absent when it does not.
 */
describe("the Scope tab on the challenge card", () => {
  const LONG = "دوري أبطال أوروبا";

  for (const compact of [false, true]) {
    const surface = compact ? "phone" : "shared screen";

    it(`stamps the whole Scope name on the ${surface} card`, () => {
      render(
        <ChallengeFrame compact={compact} scope={LONG}>
          <p>مين فاز بنهائي 2014؟</p>
        </ChallengeFrame>,
      );

      const tab = screen.getByTestId("scope-tab");
      expect(tab).toHaveTextContent(LONG);
      expect(tab).toHaveAccessibleName(`السكوب: ${LONG}`);
      expect(tab.className).toContain("whitespace-nowrap");
      // Positioned against the card it rides on.
      expect(screen.getByTestId("challenge-frame").className).toContain(
        "relative",
      );
    });

    it(`leaves the ${surface} card exactly as it was without a Scope`, () => {
      const { rerender } = render(
        <ChallengeFrame compact={compact}>
          <p>سؤال</p>
        </ChallengeFrame>,
      );
      const bare = screen.getByTestId("challenge-frame").className;
      expect(screen.queryByTestId("scope-tab")).toBeNull();

      // A blank name is no name: no tab, and no room kept for one.
      rerender(
        <ChallengeFrame compact={compact} scope="   ">
          <p>سؤال</p>
        </ChallengeFrame>,
      );
      expect(screen.queryByTestId("scope-tab")).toBeNull();
      expect(screen.getByTestId("challenge-frame").className).toBe(bare);
    });
  }

  it("reads the name off a runtime, and nothing off a runtime without one", () => {
    expect(runtimeScopeName({ scope: { name: " ناروتو " } })).toBe("ناروتو");
    expect(runtimeScopeName({ scope: { name: "" } })).toBeUndefined();
    expect(runtimeScopeName({ scope: null })).toBeUndefined();
    expect(runtimeScopeName({})).toBeUndefined();
    expect(runtimeScopeName(undefined)).toBeUndefined();
  });
});
