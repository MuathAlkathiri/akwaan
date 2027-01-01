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

const start = (
  result: TrialResult,
  shared = result,
  replyTo?: string,
) => {
  const onReplay = vi.fn();
  const onEvent = vi.fn();
  render(
    <ResultScreen
      pack={games1}
      result={result}
      shared={shared}
      replyTo={replyTo}
      rounds={[
        { name: "تذكّر اللون", winner: "player" },
        { name: "اقرأ خصمك", winner: "opponent" },
        { name: "المرحلة", winner: null },
      ]}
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
      "غلبت مقمق 3-0",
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

  it("has the opponent answer this run, not the one that is shared", () => {
    start(win, loss);
    expect(screen.getByTestId("trial-taunt")).toHaveTextContent(
      "مقمق: «طيب، لا تنشرها. خلها بيننا.»",
    );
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
        text: "مقمق غلبني 2-1 ويقول محد من أصحابي يقدر عليه. وروه.",
        url: "https://playakwaan.com/try/games-1?from=friends",
      }),
    );
  });

  it("offers a reply on X above «انشر نتيجتك», with the first result", () => {
    const { onEvent } = start(win, loss, "2004857312345678901");
    const reply = screen.getByRole("link", { name: "ردّ بنتيجتك على X" });
    const { searchParams } = new URL(reply.getAttribute("href")!);
    expect(searchParams.get("in_reply_to")).toBe("2004857312345678901");
    expect(searchParams.get("url")).toBe(
      "https://playakwaan.com/try/games-1/r/1-2-54?from=friends",
    );
    expect(
      reply.compareDocumentPosition(button("انشر نتيجتك")) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    reply.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(reply);
    expect(onEvent).toHaveBeenCalledWith("reply-x");
    expect(onEvent).not.toHaveBeenCalledWith("share");
  });

  it("has no reply button without a post", () => {
    start(win);
    expect(screen.queryByRole("link", { name: /على X/ })).toBeNull();
    expect(button("انشر نتيجتك")).toBeInTheDocument();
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

  it("goes straight to the site, counted on the way", () => {
    const { onEvent } = start(win);
    const link = screen.getByRole("link", { name: "العب أكوان مع أصحابك" });
    expect(link).toHaveAttribute("href", "/");
    expect(
      screen.getByText("عوالم وتحديات أكثر، على شاشة كبيرة وجوالاتكم"),
    ).toBeInTheDocument();
    // Nothing but the browser handles the click after the count.
    link.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(link);
    expect(onEvent).toHaveBeenCalledWith("with-friends");
    expect(screen.queryByText("أرسلها للقروب")).toBeNull();
  });

  it("links the logo home too", () => {
    start(win);
    expect(
      screen.getByRole("link", { name: "أكوان، الصفحة الرئيسية" }),
    ).toHaveAttribute("href", "/");
  });

  it("says who took each challenge", () => {
    start(loss);
    expect(
      screen.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual(["تذكّر اللون: لك", "اقرأ خصمك: لمقمق", "المرحلة: تعادل"]);
  });

  it("plays again", () => {
    const { onReplay } = start(win);
    fireEvent.click(button("العب مرة ثانية"));
    expect(onReplay).toHaveBeenCalledTimes(1);
  });
});
