import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "@/features/content-engine-review/api";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import { MediaFetchServiceNotice, MediaFetchServicePanel } from "@/features/content-engine-review/media-fetch-service";
import type { CandidateMediaSlot, ReviewCandidate } from "@/features/content-engine-review/types";
import { YoutubeAudioSuggestion } from "@/features/content-engine-review/youtube-audio-suggestion";

const URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const suggestion = {
  provider: "youtube",
  title: "الأغنية الأصلية",
  downloadUrl: URL,
  pageUrl: URL,
  width: 0,
  height: 0,
  licenceNote: "",
  mediaType: "audio" as const,
  durationSeconds: 300,
};

afterEach(() => {
  vi.restoreAllMocks();
});

const row = (props: Partial<Parameters<typeof YoutubeAudioSuggestion>[0]> = {}) => {
  const onChoose = vi.fn();
  render(<YoutubeAudioSuggestion suggestion={suggestion} disabled={false} waiting={false} onChoose={onChoose} {...props} />);
  return onChoose;
};
const start = () => screen.getByLabelText(/يبدأ/) as HTMLInputElement;
const end = () => screen.getByLabelText(/ينتهي/) as HTMLInputElement;

describe("the start and the end of a YouTube clip", () => {
  it("opens on the clip the question has, and sends the moved one", () => {
    const onChoose = row({ clip: { startSeconds: 41.5, durationSeconds: 16.2 } });
    expect(start().value).toBe("0:41.5");
    expect(end().value).toBe("0:57.7");
    fireEvent.change(start(), { target: { value: "0:40" } });
    fireEvent.click(screen.getByRole("button", { name: "اقطعه من جديد" }));
    expect(onChoose).toHaveBeenCalledWith(40, 17.7);
  });

  it("still takes a start alone, or nothing", () => {
    const onChoose = row();
    fireEvent.click(screen.getByRole("button", { name: "اختر هذا" }));
    expect(onChoose).toHaveBeenLastCalledWith(undefined, undefined);
    fireEvent.change(start(), { target: { value: "95" } });
    fireEvent.click(screen.getByRole("button", { name: "اختر هذا" }));
    expect(onChoose).toHaveBeenLastCalledWith(95, undefined);
  });

  it.each([
    ["", "0:20"],
    ["0:20", "0:20"],
    ["0:20", "0:10"],
    ["0:20", "1:00"],
  ])("refuses from «%s» to «%s», and says why", (from, to) => {
    row();
    fireEvent.change(start(), { target: { value: from } });
    fireEvent.change(end(), { target: { value: to } });
    expect(screen.getByRole("button", { name: "اختر هذا" })).toBeDisabled();
    expect(screen.getByRole("alert")).toBeInTheDocument();
  });

  it("says which clip is on its way", () => {
    row({ waiting: true, waitingStart: 41.5, clip: { startSeconds: 41.5, durationSeconds: 16.2 } });
    expect(screen.getByRole("button", { name: /بانتظار الجلب · من 0:41.5 إلى 0:57.7/ })).toBeInTheDocument();
  });
});

const slot = (over: Partial<CandidateMediaSlot>): CandidateMediaSlot => ({
  slotKey: "song-audio",
  purpose: "gameplay",
  required: true,
  status: "resolved",
  suggestions: [suggestion],
  ...over,
});
const attached: Partial<CandidateMediaSlot> = {
  asset: { url: "/uploads/clip.mp3", mimetype: "audio/mpeg" },
  provenance: {
    acquisition: "retrieve",
    provider: "youtube",
    sourceUrl: URL,
    clip: { startSeconds: 41.5, durationSeconds: 16.2 },
  },
};
const card = (media: Partial<CandidateMediaSlot>, eligible = true) =>
  ({
    candidateId: "c1",
    reviewStatus: "pending",
    reviewRevision: 1,
    mediaReviewRevision: 4,
    draft: { prompt: { ar: "وش الأغنية؟" }, answerPayload: { mode: "text", acceptedAnswers: ["س"] } },
    mediaPlan: [slot(media)],
    reviewEligibility: { quickReview: { eligible, reasons: eligible ? [] : ["المقطع الجديد في الطريق؛ انتظره ثم اسمعه."] } },
  }) as unknown as ReviewCandidate;

describe("a batch card with a YouTube clip", () => {
  it("lets the owner move the clip it plays", async () => {
    const choose = vi.spyOn(api, "chooseCandidateMediaSuggestion").mockResolvedValue({} as ReviewCandidate);
    render(<BatchQuickReview candidates={[card(attached)]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    expect(screen.getByTestId("batch-card-audio")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "عدّل المقطع" }));
    fireEvent.change(end(), { target: { value: "0:59" } });
    fireEvent.click(screen.getByRole("button", { name: "اقطعه من جديد" }));
    await waitFor(() =>
      expect(choose).toHaveBeenCalledWith("c1", "song-audio", {
        expectedMediaReviewRevision: 4,
        downloadUrl: URL,
        startSeconds: 41.5,
        durationSeconds: 17.5,
      }),
    );
  });

  it("keeps the old clip playable while the new one is on its way, and looks again by itself", () => {
    vi.useFakeTimers();
    try {
      const onChanged = vi.fn();
      const pendingFetch = { provider: "youtube", downloadUrl: URL, title: "t", startSeconds: 40, durationSeconds: 17, chosenAt: "" };
      render(<BatchQuickReview candidates={[card({ ...attached, pendingFetch }, false)]} onChanged={onChanged} onOpenDetail={vi.fn()} />);
      expect(screen.getByTestId("batch-card-audio")).toBeInTheDocument();
      expect(screen.getByTestId("batch-card-clip-waiting")).toHaveTextContent("في الطريق");
      vi.advanceTimersByTime(9_000);
      expect(onChanged).toHaveBeenCalled();
    } finally {
      vi.useRealTimers();
    }
  });

  it("says that the engine chose a clip still on its way", () => {
    const pendingFetch = { provider: "youtube", downloadUrl: URL, title: "t", startSeconds: 41.5, durationSeconds: 16.2, chosenBy: "engine:listen", chosenAt: "" };
    render(<BatchQuickReview candidates={[card({ status: "failed", pendingFetch }, false)]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    expect(screen.getByTestId("batch-card-clip-waiting")).toHaveTextContent("المحرك سمع");
  });
});

const service = (over: Partial<api.MediaFetchServiceStatus> = {}): api.MediaFetchServiceStatus => ({
  state: "ok",
  linked: true,
  linkedAt: "2026-12-25T10:00:00.000Z",
  lastSeenAt: "2026-12-25T10:00:00.000Z",
  waiting: 0,
  ...over,
});
const show = (node: React.ReactNode) =>
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>{node}</QueryClientProvider>);

describe("the fetch service in Admin", () => {
  it.each([
    ["silent", /ما عاد يرد/],
    ["refused", /يرفض/],
    ["not-linked", /مو مربوط/],
    ["never-seen", /ما وصل/],
  ] as const)("says plainly that it is %s, with what is waiting", async (state, words) => {
    vi.spyOn(api, "getMediaFetchService").mockResolvedValue(service({ state, waiting: 3 }));
    show(<MediaFetchServiceNotice />);
    const notice = await screen.findByRole("alert");
    expect(notice).toHaveTextContent(words);
    expect(notice).toHaveTextContent("3");
  });

  it("stays quiet while it works", async () => {
    const read = vi.spyOn(api, "getMediaFetchService").mockResolvedValue(service({ waiting: 3 }));
    show(<MediaFetchServiceNotice />);
    await waitFor(() => expect(read).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("does not nag about a machine nobody needs yet", async () => {
    const read = vi.spyOn(api, "getMediaFetchService").mockResolvedValue(service({ state: "not-linked", linked: false }));
    show(<MediaFetchServiceNotice />);
    await waitFor(() => expect(read).toHaveBeenCalled());
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("links with the pasted code, and takes nothing that is not one", async () => {
    vi.spyOn(api, "getMediaFetchService").mockResolvedValue(service({ state: "not-linked", linked: false }));
    const link = vi.spyOn(api, "linkMediaFetchService").mockResolvedValue(service({ state: "never-seen" }));
    show(<MediaFetchServicePanel />);
    const code = await screen.findByLabelText("رمز الربط");
    const press = screen.getByRole("button", { name: "اربط" });
    fireEvent.change(code, { target: { value: "akf_secret" } });
    expect(press).toBeDisabled();
    fireEvent.change(code, { target: { value: ` ${"A1".repeat(32)} ` } });
    fireEvent.click(press);
    await waitFor(() => expect(link).toHaveBeenCalledWith("a1".repeat(32)));
    expect(await screen.findByText(/ما وصل/)).toBeInTheDocument();
  });

  it("revokes only after a second press", async () => {
    vi.spyOn(api, "getMediaFetchService").mockResolvedValue(service());
    const revoke = vi.spyOn(api, "revokeMediaFetchService").mockResolvedValue(service({ state: "not-linked", linked: false }));
    show(<MediaFetchServicePanel />);
    fireEvent.click(await screen.findByRole("button", { name: "ألغِ الربط" }));
    expect(revoke).not.toHaveBeenCalled();
    fireEvent.click(within(screen.getByTestId("media-fetch-service")).getByRole("button", { name: "أكيد، ألغِه" }));
    await waitFor(() => expect(revoke).toHaveBeenCalled());
  });
});
