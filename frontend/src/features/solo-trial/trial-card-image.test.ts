import { afterEach, describe, expect, it, vi } from "vitest";
import type { TrialResult } from "./rules";
import { renderTrialCardPng, trialShareText } from "./trial-card-image";

const result = (
  player: number,
  opponent: number,
  score: number,
): TrialResult => ({
  wins: { player, opponent },
  winner:
    player === opponent ? null : player > opponent ? "player" : "opponent",
  score,
  max: 100,
});

describe("the words that go with a result", () => {
  it.each([
    [result(2, 1, 78), "غلبت مقمق 2-1 ويقول إنه حظ. وريني حظك أنت."],
    [result(1, 2, 54), "مقمق غلبني 2-1 ويقول محد من أصحابي يقدر عليه. وروه."],
    [result(1, 1, 66), "تعادلت مع مقمق ويقول كان يسخّن. مين يكسره؟"],
  ])("%j", (given, text) => {
    expect(trialShareText(given, "مقمق")).toBe(text);
  });
});

describe("the share picture", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("is nothing where the browser cannot draw", async () => {
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(null);
    await expect(
      renderTrialCardPng({
        result: result(2, 1, 78),
        opponentName: "مقمق",
        siteLabel: "playakwaan.com/try",
      }),
    ).resolves.toBeNull();
  });

  it("carries the result, the score and the address, at 1080×1350", async () => {
    const written: string[] = [];
    const ctx = new Proxy(
      {},
      {
        get: (_target, key) =>
          key === "measureText"
            ? () => ({ width: 100 })
            : key === "createRadialGradient"
              ? () => ({ addColorStop: () => undefined })
            : key === "fillText"
              ? (text: string) => written.push(text)
              : () => undefined,
        set: () => true,
      },
    );
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(
      ctx as never,
    );
    let size = "";
    vi.spyOn(HTMLCanvasElement.prototype, "toBlob").mockImplementation(
      function (this: HTMLCanvasElement, done: BlobCallback) {
        size = `${this.width}x${this.height}`;
        done(new Blob(["png"]));
      },
    );
    const sources: string[] = [];
    vi.stubGlobal(
      "Image",
      class {
        onload?: () => void;
        set src(value: string) {
          sources.push(value);
          queueMicrotask(() => this.onload?.());
        }
      },
    );
    const blob = await renderTrialCardPng({
      result: result(2, 1, 78),
      opponentName: "مقمق",
      siteLabel: "playakwaan.com/try",
    });
    expect(blob).toBeInstanceOf(Blob);
    expect(size).toBe("1080x1350");
    // The name in gold after the verb, as on the Match's card.
    expect(written).toContain("غلبت ");
    expect(written).toContain("مقمق!");
    // Both characters whole, the winner cheering.
    expect(
      sources.filter((source) => source.includes(encodeURIComponent('width="560"'))),
    ).toHaveLength(2);
    expect(written).toContain("78");
    expect(written).toContain("«حظ. خل واحد من أصحابك يجرب ونشوف.»");
    expect(written).toContain("playakwaan.com/try");
    expect(sources.join()).not.toContain("/try/");
  });
});
