import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as share from "@/lib/share";
import { games1 } from "./packs/games-1";
import { ResultScreen } from "./result-screen";
import type { TrialResult } from "./rules";
import * as card from "./trial-card-image";

const loss: TrialResult = {
  wins: { player: 1, opponent: 2 },
  winner: "opponent",
  score: 54,
  max: 100,
};
const win: TrialResult = {
  wins: { player: 3, opponent: 0 },
  winner: "player",
  score: 100,
  max: 100,
};
const blob = new Blob(["png"], { type: "image/png" });
const button = (name: string) => screen.getByRole("button", { name });

beforeEach(() => {
  vi.spyOn(card, "renderTrialCardPng").mockResolvedValue(blob);
  URL.createObjectURL = vi.fn(() => "blob:card");
  URL.revokeObjectURL = vi.fn();
});
afterEach(() => {
  vi.restoreAllMocks();
});

const start = (result: TrialResult, shared = result) => {
  const onReplay = vi.fn();
  const onEvent = vi.fn();
  render(
    <ResultScreen
      pack={games1}
      result={result}
      shared={shared}
      onReplay={onReplay}
      onEvent={onEvent}
    />,
  );
  return { onReplay, onEvent };
};

describe("the trial's result", () => {
  it("says who won and the score, and that no studio is behind it", () => {
    start(win);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "غلبت معذه 3-0",
    );
    expect(screen.getByTestId("trial-score-total")).toHaveTextContent(
      "100 من 100",
    );
    expect(
      screen.getByText(
        "أسئلة من محبين الألعاب، وما لها علاقة رسمية بالشركات المالكة",
      ),
    ).toBeInTheDocument();
  });

  it("shares the first result, however good the replay was", async () => {
    const send = vi
      .spyOn(share, "shareImageOrDownload")
      .mockResolvedValue("shared");
    const { onEvent } = start(win, loss);
    expect(card.renderTrialCardPng).toHaveBeenCalledWith(
      expect.objectContaining({ result: loss }),
    );
    expect(screen.getByText(/أول نتيجة لك/)).toHaveTextContent("54");
    await waitFor(() => expect(button("انشر نتيجتك")).toBeEnabled());
    fireEvent.click(button("انشر نتيجتك"));
    await waitFor(() => expect(onEvent).toHaveBeenCalledWith("share"));
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({
        blob,
        text: "معذه غلبني 2-1 وجبت 54 من 100. تقدر عليه؟",
        url: "https://playakwaan.com/try/games-1?from=friends",
      }),
    );
  });

  it("shares the words where the picture could not be drawn", async () => {
    vi.mocked(card.renderTrialCardPng).mockResolvedValue(null);
    const send = vi.spyOn(share, "shareOrCopy").mockResolvedValue("copied");
    start(win);
    await waitFor(() => expect(button("انشر نتيجتك")).toBeEnabled());
    fireEvent.click(button("انشر نتيجتك"));
    expect(await screen.findByText("انتسخ النص والرابط")).toBeInTheDocument();
    expect(send).toHaveBeenCalledTimes(1);
  });

  it("does not count a share the player backed out of", async () => {
    vi.spyOn(share, "shareImageOrDownload").mockResolvedValue("cancelled");
    const { onEvent } = start(win);
    await waitFor(() => expect(button("انشر نتيجتك")).toBeEnabled());
    fireEvent.click(button("انشر نتيجتك"));
    await Promise.resolve();
    expect(onEvent).not.toHaveBeenCalled();
  });

  it("saves the picture, and shows it for a browser that will not", async () => {
    const save = vi.spyOn(share, "downloadBlob").mockReturnValue(true);
    start(win);
    fireEvent.click(await screen.findByRole("button", { name: "احفظ الصورة" }));
    expect(save).toHaveBeenCalledWith(blob, "akwaan-games-1.png");
    expect(screen.getByRole("img", { name: "بطاقة نتيجتك" })).toHaveAttribute(
      "src",
      "blob:card",
    );
  });

  it("takes the game to friends through a small step", async () => {
    const send = vi.spyOn(share, "shareOrCopy").mockResolvedValue("shared");
    const { onEvent } = start(win);
    fireEvent.click(button("العبها مع أصحابك"));
    expect(onEvent).toHaveBeenCalledWith("with-friends");
    expect(
      screen.getByText("تحتاجون شاشة كبيرة وجوالاتكم"),
    ).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "ابدأ الحين" })).toHaveAttribute(
      "href",
      "/",
    );
    fireEvent.click(button("أرسلها للقروب"));
    expect(send).toHaveBeenCalledWith(
      expect.objectContaining({ url: "https://playakwaan.com" }),
    );
  });

  it("plays again", () => {
    const { onReplay } = start(win);
    fireEvent.click(button("العب مرة ثانية"));
    expect(onReplay).toHaveBeenCalledTimes(1);
  });
});
