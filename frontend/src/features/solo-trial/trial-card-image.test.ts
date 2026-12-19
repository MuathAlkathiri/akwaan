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
    [result(2, 1, 78), "غلبت مقمق 2-1 وجبت 78 من 100. تقدر عليه؟"],
    [result(1, 2, 54), "مقمق غلبني 2-1 وجبت 54 من 100. تقدر عليه؟"],
    [result(1, 1, 66), "تعادلت مع مقمق 1-1 وجبت 66 من 100. تقدر عليه؟"],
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
    expect(written).toContain("غلبت مقمق!");
    expect(written).toContain("78");
    expect(written).toContain("playakwaan.com/try");
    expect(sources.join()).not.toContain("/try/");
  });
});
