import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import * as api from "@/features/content-engine-review/api";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";
import { VoiceClipReview } from "@/features/content-engine-review/voice-clip-review";

const youtube = (id: string) => ({
  provider: "youtube",
  title: `video ${id}`,
  downloadUrl: `https://www.youtube.com/watch?v=${id.padEnd(11, "x")}`,
  pageUrl: `https://www.youtube.com/watch?v=${id.padEnd(11, "x")}`,
  width: 0,
  height: 0,
  licenceNote: "",
  mediaType: "audio" as const,
});

const clip = (n: number, over: Record<string, unknown> = {}) => ({
  videoId: `v${n}`,
  downloadUrl: youtube(`v${n}`).downloadUrl,
  rank: n,
  startSeconds: 12,
  seconds: 8,
  transcript: `قال شيء رقم ${n}`,
  audioUrl: `/uploads/clip-${n}.mp3`,
  ...over,
});

const voice = (
  id: string,
  prompt: string,
  answer: string,
  slot: Record<string, unknown>,
): ReviewCandidate =>
  ({
    candidateId: id,
    reviewStatus: "pending",
    reviewRevision: 3,
    mediaReviewRevision: 6,
    publishedContentItemId: null,
    draft: {
      prompt: { ar: prompt },
      answerPayload: {
        mode: "multiple_choice",
        options: [{ id: "a", label: { ar: answer } }],
        correctOptionId: "a",
      },
    },
    mediaPlan: [
      {
        slotKey: "item-audio",
        purpose: "gameplay",
        required: true,
        status: "planned",
        voiceClip: true,
        suggestions: [youtube("a"), youtube("b")],
        ...slot,
      },
    ],
  }) as unknown as ReviewCandidate;

const first = voice("c1", "صوت مين هذا الأول؟", "Tracer", {
  preparedClips: [clip(0, { voiceOk: true }), clip(1)],
});
const second = voice("c2", "صوت مين هذا الثاني؟", "Genji", {
  preparedClips: [clip(0)],
});

const show = (candidates: ReviewCandidate[], onChanged = vi.fn(), onClose = vi.fn()) =>
  render(<VoiceClipReview candidates={candidates} onChanged={onChanged} onClose={onClose} />);

/** Two key presses before React renders in between, as a fast double press. */
const pressTwice = (key: string) =>
  act(() => {
    window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
    window.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });

const audio = () => screen.getByTestId("voice-review-audio") as HTMLAudioElement;

beforeEach(() => {
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("voice review mode", () => {
  it("shows the question, its answer, the first clip and the counter", () => {
    show([first, second]);
    expect(screen.getByText("صوت مين هذا الأول؟")).toBeInTheDocument();
    expect(screen.getByText("Tracer")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("مقطع 1/2")).toBeInTheDocument();
    expect(screen.getByText("✓ صوت شخصية")).toBeInTheDocument();
    expect(screen.getByText("قال شيء رقم 0")).toBeInTheDocument();
    expect(audio()).toHaveAttribute("src", expect.stringContaining("/uploads/clip-0.mp3"));
    expect(audio().autoplay).toBe(true);
  });

  it("warns before the choice when the search disagrees; Enter on its source never publishes", () => {
    const choose = vi.spyOn(api, "choosePreparedClip");
    show([
      {
        ...first,
        searchContradiction: {
          sources: [{ name: "Wiki", url: "https://wiki.test/a", excerpt: "voiced by another hero" }],
        },
      },
      second,
    ]);
    const warning = screen.getByRole("region", { name: "البحث لقى كلام يخالف الجواب" });
    expect(warning).toHaveTextContent("voiced by another hero");
    expect(
      warning.compareDocumentPosition(audio()) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("link", { name: "Wiki" }), { key: "Enter" });
    expect(choose).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Enter" });
    expect(choose).toHaveBeenCalledTimes(1);
  });

  it("Enter takes the clip, approves with the returned revision, and moves on", async () => {
    const choose = vi
      .spyOn(api, "choosePreparedClip")
      .mockResolvedValue({ ...first, mediaReviewRevision: 8 } as ReviewCandidate);
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [{ candidateId: "c1", status: "approved" }],
      approvedCount: 1,
      failedCount: 0,
    });
    const onChanged = vi.fn();
    show([first, second], onChanged);

    fireEvent.keyDown(window, { key: "Enter" });

    await waitFor(() => expect(screen.getByText("صوت مين هذا الثاني؟")).toBeInTheDocument());
    expect(choose).toHaveBeenCalledWith("c1", "item-audio", {
      expectedMediaReviewRevision: 6,
      audioUrl: "/uploads/clip-0.mp3",
    });
    expect(bulk).toHaveBeenCalledWith([
      {
        candidateId: "c1",
        expectedRevision: 3,
        mediaReviewRevision: 8,
        approveComposerMedia: true,
      },
    ]);
    expect(onChanged).toHaveBeenCalled();
  });

  it("stays on the question and says why when the choice fails", async () => {
    vi.spyOn(api, "choosePreparedClip").mockRejectedValue({
      response: { data: { message: "تغيّر الصوت من مكان ثاني" } },
    });
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates");
    show([first, second]);

    fireEvent.keyDown(window, { key: "Enter" });

    expect(await screen.findByText("تغيّر الصوت من مكان ثاني")).toBeInTheDocument();
    expect(screen.getByText("صوت مين هذا الأول؟")).toBeInTheDocument();
    expect(bulk).not.toHaveBeenCalled();
  });

  it("stays on the question when the approval itself fails", async () => {
    vi.spyOn(api, "choosePreparedClip").mockResolvedValue({
      ...first,
      mediaReviewRevision: 8,
    } as ReviewCandidate);
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [
        { candidateId: "c1", status: "failed", errorCode: "X", errorMessage: "ما انعتمد" },
      ],
      approvedCount: 0,
      failedCount: 1,
    });
    show([first, second]);

    fireEvent.keyDown(window, { key: "Enter" });

    expect(await screen.findByText("ما انعتمد")).toBeInTheDocument();
    expect(screen.getByText("صوت مين هذا الأول؟")).toBeInTheDocument();
  });

  it("says a refused approval in the owner's words", async () => {
    vi.spyOn(api, "choosePreparedClip").mockResolvedValue({ ...first, mediaReviewRevision: 8 } as never);
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [
        { candidateId: "c1", status: "failed", errorCode: "DUPLICATE_HISTORICAL_CONTENT", errorMessage: "Fresh screening has blocking findings" },
      ],
      approvedCount: 0,
      failedCount: 1,
    });
    show([first, second]);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(await screen.findByText(/فيه سؤال ثاني مثله\./)).toBeInTheDocument();
    expect(screen.getByText(/كمّله من صندوق المراجعة/)).toBeInTheDocument();
    expect(screen.queryByText(/Fresh screening/)).toBeNull();
  });

  it("a held Enter (key repeat) approves nothing", () => {
    const choose = vi.spyOn(api, "choosePreparedClip");
    show([first, second]);
    fireEvent.keyDown(window, { key: "Enter", repeat: true });
    expect(choose).not.toHaveBeenCalled();
  });

  it("two Enter presses in the same tick take the clip once", async () => {
    const choose = vi
      .spyOn(api, "choosePreparedClip")
      .mockResolvedValue({ ...first, mediaReviewRevision: 8 } as ReviewCandidate);
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [{ candidateId: "c1", status: "approved" }],
      approvedCount: 1,
      failedCount: 0,
    });
    show([first, second]);

    pressTwice("Enter");

    await waitFor(() => expect(screen.getByText("صوت مين هذا الثاني؟")).toBeInTheDocument());
    expect(choose).toHaveBeenCalledTimes(1);
    expect(bulk).toHaveBeenCalledTimes(1);
  });

  it("two x presses in the same tick reject once", async () => {
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue({} as never);
    show([first, second]);

    pressTwice("x");

    await waitFor(() => expect(screen.getByText("صوت مين هذا الثاني؟")).toBeInTheDocument());
    expect(reject).toHaveBeenCalledTimes(1);
  });

  it("ArrowRight plays the next prepared clip, and wraps", () => {
    show([first, second]);
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(audio()).toHaveAttribute("src", expect.stringContaining("/uploads/clip-1.mp3"));
    expect(screen.getByText("مقطع 2/2")).toBeInTheDocument();
    expect(screen.getByText("ما تأكدنا")).toBeInTheDocument();
    fireEvent.keyDown(window, { key: "ArrowRight" });
    expect(audio()).toHaveAttribute("src", expect.stringContaining("/uploads/clip-0.mp3"));
  });

  it("ArrowLeft goes back to the previous question; Enter there only moves on", async () => {
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue({} as never);
    const choose = vi.spyOn(api, "choosePreparedClip");
    show([first, second]);
    fireEvent.keyDown(window, { key: "x" });
    await waitFor(() => expect(screen.getByText("صوت مين هذا الثاني؟")).toBeInTheDocument());

    fireEvent.keyDown(window, { key: "ArrowLeft" });
    expect(screen.getByText("صوت مين هذا الأول؟")).toBeInTheDocument();
    expect(screen.getByText("1/2")).toBeInTheDocument();
    expect(screen.getByText("انرفض")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Enter" });
    expect(screen.getByText("صوت مين هذا الثاني؟")).toBeInTheDocument();
    expect(choose).not.toHaveBeenCalled();
    expect(reject).toHaveBeenCalledTimes(1);
  });

  it("Space replays from the start without scrolling", () => {
    show([first, second]);
    const play = vi.mocked(HTMLMediaElement.prototype.play);
    play.mockClear();
    audio().currentTime = 5;
    const event = new KeyboardEvent("keydown", { key: " ", bubbles: true, cancelable: true });
    window.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(true);
    expect(audio().currentTime).toBe(0);
    expect(play).toHaveBeenCalled();
  });

  it("x rejects the question and moves on", async () => {
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue({} as never);
    show([first, second]);

    fireEvent.keyDown(window, { key: "x" });

    await waitFor(() => expect(screen.getByText("صوت مين هذا الثاني؟")).toBeInTheDocument());
    expect(reject).toHaveBeenCalledWith("c1", {
      expectedRevision: 3,
      reasonCode: "LOW_QUALITY",
      explanation: "ما فيه مقطع صوت صالح",
    });
  });

  it("ignores keys typed inside an input", () => {
    const choose = vi.spyOn(api, "choosePreparedClip");
    const reject = vi.spyOn(api, "rejectCandidate");
    show([first, second]);
    fireEvent.click(screen.getByRole("button", { name: "خيارات ثانية" }));
    const input = screen.getAllByPlaceholderText("تلقائي")[0];

    fireEvent.keyDown(input, { key: "Enter" });
    fireEvent.keyDown(input, { key: "x" });
    fireEvent.keyDown(input, { key: "ArrowRight" });

    expect(choose).not.toHaveBeenCalled();
    expect(reject).not.toHaveBeenCalled();
    expect(audio()).toHaveAttribute("src", expect.stringContaining("/uploads/clip-0.mp3"));
  });

  it("shows the check's note when the voice check said no", () => {
    show([
      voice("c3", "صوت مين؟", "Mercy", {
        preparedClips: [clip(0, { voiceOk: false, checkNote: "موسيقى بس" })],
      }),
    ]);
    expect(screen.getByText("⚠ موسيقى بس")).toBeInTheDocument();
  });

  it("falls back to a default note when the check gave none", () => {
    show([
      voice("c3", "صوت مين؟", "Mercy", { preparedClips: [clip(0, { voiceOk: false })] }),
    ]);
    expect(screen.getByText("⚠ يمكن مو صوت شخصية")).toBeInTheDocument();
  });

  it("a slot still being prepared says so and plays nothing", () => {
    show([voice("c4", "صوت مين؟", "Ana", {})]);
    expect(screen.getByText("يتجهّز…")).toBeInTheDocument();
    expect(screen.queryByTestId("voice-review-audio")).toBeNull();
  });

  it("a slot prepared with no clip opens today's result list", () => {
    show([
      voice("c5", "صوت مين؟", "Ana", {
        preparedClips: [],
        preparation: { finishedAt: "2026-12-18T10:00:00Z", notes: [] },
      }),
    ]);
    expect(screen.getByText("ما لقينا مقطع جاهز — اختر من النتائج")).toBeInTheDocument();
    expect(screen.getAllByTestId("media-youtube-suggestion")).toHaveLength(2);
  });

  it("Enter on a question still being prepared moves on without a call", () => {
    const choose = vi.spyOn(api, "choosePreparedClip");
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates");
    show([voice("c4", "صوت مين هذا الجاري؟", "Ana", {})]);
    expect(screen.getByText("يتجهّز…")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Enter" });

    expect(screen.getByText("خلصت الأصوات")).toBeInTheDocument();
    expect(choose).not.toHaveBeenCalled();
    expect(bulk).not.toHaveBeenCalled();
  });

  it("Enter on a question with no prepared clip moves on without a call", () => {
    const choose = vi.spyOn(api, "choosePreparedClip");
    show([
      voice("c5", "صوت مين هذا اليدوي؟", "Ana", {
        preparedClips: [],
        preparation: { finishedAt: "2026-12-18T10:00:00Z", notes: [] },
      }),
    ]);
    expect(screen.getByText("صوت مين هذا اليدوي؟")).toBeInTheDocument();

    fireEvent.keyDown(window, { key: "Enter" });

    expect(screen.getByText("خلصت الأصوات")).toBeInTheDocument();
    expect(choose).not.toHaveBeenCalled();
  });

  it("the key legend says Enter approves or moves on", () => {
    show([first]);
    expect(screen.getByText(/Enter اعتمد\/التالي/)).toBeInTheDocument();
  });

  it("«خيارات ثانية» chooses a YouTube result the way the batch card does", async () => {
    const chooseSuggestion = vi
      .spyOn(api, "chooseCandidateMediaSuggestion")
      .mockResolvedValue({} as never);
    const onChanged = vi.fn();
    show([first], onChanged);
    fireEvent.click(screen.getByRole("button", { name: "خيارات ثانية" }));
    fireEvent.click(screen.getAllByRole("button", { name: "اختر هذا" })[1]);

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(chooseSuggestion).toHaveBeenCalledWith("c1", "item-audio", {
      expectedMediaReviewRevision: 6,
      downloadUrl: youtube("b").downloadUrl,
    });
  });

  it("looks again every 8 s while a slot is being prepared", () => {
    vi.useFakeTimers();
    try {
      const onChanged = vi.fn();
      show([voice("c4", "صوت مين؟", "Ana", {})], onChanged);
      vi.advanceTimersByTime(8_000);
      expect(onChanged).toHaveBeenCalledTimes(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("a failed look-again while preparing is swallowed", async () => {
    vi.useFakeTimers();
    const unhandled = vi.fn();
    process.on("unhandledRejection", unhandled);
    try {
      const onChanged = vi.fn().mockRejectedValue(new Error("offline"));
      show([voice("c4", "صوت مين؟", "Ana", {})], onChanged);
      await vi.advanceTimersByTimeAsync(8_000);
      vi.useRealTimers();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(onChanged).toHaveBeenCalledTimes(1);
      expect(unhandled).not.toHaveBeenCalled();
    } finally {
      process.off("unhandledRejection", unhandled);
      vi.useRealTimers();
    }
  });

  it("Escape and «رجوع» go back", () => {
    const onClose = vi.fn();
    show([first], vi.fn(), onClose);
    fireEvent.keyDown(window, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "رجوع" }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });
});

describe("the batch screen's way in", () => {
  it("offers «راجع الأصوات (n)» and opens the mode", () => {
    render(
      <BatchQuickReview candidates={[first, second]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: "راجع الأصوات (2)" }));
    expect(screen.getByTestId("voice-clip-review")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "رجوع" }));
    expect(screen.getByTestId("batch-quick-review")).toBeInTheDocument();
  });

  it("shows no entry when no question has a voice slot", () => {
    render(
      <BatchQuickReview
        candidates={[voice("c9", "صوت؟", "A", { suggestions: [] })]}
        onChanged={vi.fn()}
        onOpenDetail={vi.fn()}
      />,
    );
    expect(screen.queryByRole("button", { name: /راجع الأصوات/ })).toBeNull();
  });
});
