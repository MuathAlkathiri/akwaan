import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import * as api from "@/features/content-engine-review/api";
import { ReviewInbox } from "@/features/content-engine-review/review-inbox";
import type { InboxEntry, ReviewCandidate } from "@/features/content-engine-review/types";
import { SAME_TAP_MS, UNDO_MS } from "@/features/content-engine-review/use-inbox-decisions";

const entry = (candidateId: string, over: Partial<InboxEntry> = {}): InboxEntry => ({
  candidateId,
  worldKey: "movies",
  scopeKey: "heroes",
  mechanicKey: "closest",
  section: "ready",
  createdAt: null,
  ...over,
});

const card = (id: string, over: Record<string, unknown> = {}): ReviewCandidate =>
  ({
    id,
    candidateId: id,
    reviewStatus: "pending",
    reviewRevision: 1,
    mediaPlan: [],
    findings: [],
    factVerification: null,
    reviewEligibility: { quickReview: { eligible: true, reasons: [], mediaSteps: [] } },
    draft: { prompt: { ar: `سؤال ${id}` }, answerPayload: { mode: "closest", correctValue: 30 } },
    ...over,
  }) as unknown as ReviewCandidate;

const options = {
  worlds: [
    { worldKey: "movies", name: "الأفلام", scopes: [{ scopeKey: "heroes", worldKey: "movies", name: "أبطال خارقين" }] },
    { worldKey: "animals", name: "الحيوانات", scopes: [{ scopeKey: "birds", worldKey: "animals", name: "الطيور" }] },
  ],
  scopes: [],
  mechanics: [
    { mechanicKey: "closest", name: "مين أقرب", aliases: [] },
    { mechanicKey: "bomb", name: "القنبلة", aliases: [] },
  ],
} as unknown as api.EngineAuthoringOptions;

const countsOf = (entries: InboxEntry[]) => {
  const counts = { ready: 0, publish_failed: 0, needs_work: 0 };
  for (const { section } of entries) counts[section] += 1;
  return counts;
};

const published = { results: [{ candidateId: "x", status: "approved" as const }], approvedCount: 1, failedCount: 0 };
const refused = (errorMessage: string, errorCode = "X") => ({
  results: [{ candidateId: "x", status: "failed" as const, errorCode, errorMessage }],
  approvedCount: 0,
  failedCount: 1,
});

let inbox: MockInstance<Parameters<typeof api.getInbox>, ReturnType<typeof api.getInbox>>;
let cards: MockInstance<Parameters<typeof api.getInboxCards>, ReturnType<typeof api.getInboxCards>>;
let publish: MockInstance<Parameters<typeof api.bulkApproveAndPublishCandidates>, ReturnType<typeof api.bulkApproveAndPublishCandidates>>;
let reject: MockInstance<Parameters<typeof api.rejectCandidate>, ReturnType<typeof api.rejectCandidate>>;

const open = async (entries: InboxEntry[], rows: ReviewCandidate[] = entries.map((e) => card(e.candidateId))) => {
  const server = { entries, rows };
  inbox.mockImplementation(async () => ({ entries: server.entries, counts: countsOf(server.entries) }));
  cards.mockImplementation(async (ids) => ids.flatMap((id) => server.rows.filter((row) => row.candidateId === id)));
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const view = render(
    <QueryClientProvider client={client}>
      <ReviewInbox />
    </QueryClientProvider>,
  );
  await pass(0);
  // A question takes an accept half a second after it appears.
  await pass(SAME_TAP_MS);
  return { server, ...view };
};
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
const tap = (name: string | RegExp) => fireEvent.click(screen.getByRole("button", { name }));
const question = () => screen.queryByText(/^سؤال /)?.textContent;

beforeEach(() => {
  vi.useFakeTimers();
  vi.spyOn(api, "getAuthoringOptions").mockResolvedValue(options);
  inbox = vi.spyOn(api, "getInbox");
  cards = vi.spyOn(api, "getInboxCards");
  publish = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue(published);
  reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue({} as never);
});
afterEach(async () => {
  // Leaving saves a held decision: do it while the API is still mocked.
  cleanup();
  await vi.advanceTimersByTimeAsync(0);
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("the review inbox", () => {
  it("shows one question with its place, and moves on without waiting for the save", async () => {
    publish.mockReturnValue(new Promise(() => {}));
    await open([entry("1"), entry("2"), entry("3")]);
    expect(screen.getByText("تنتظرك: 3")).toBeInTheDocument();
    expect(screen.getByText("الأفلام · أبطال خارقين · مين أقرب")).toBeInTheDocument();
    expect(question()).toBe("سؤال 1");
    expect(screen.queryByText("سؤال 2")).toBeNull();
    tap("قبول");
    expect(question()).toBe("سؤال 2");
    await pass(SAME_TAP_MS);
    tap("قبول");
    await pass(0);
    expect(question()).toBe("سؤال 3");
    expect(screen.getByText("تنتظرك: 1")).toBeInTheDocument();
    expect(publish).toHaveBeenCalledTimes(1);
  });

  it("«عجبني» accepts and marks, and «قبول» never marks", async () => {
    await open([entry("1"), entry("2")]);
    tap("عجبني");
    expect(question()).toBe("سؤال 2");
    await pass(SAME_TAP_MS);
    tap("قبول");
    await pass(UNDO_MS);
    expect(publish.mock.calls[0][0][0]).toMatchObject({ candidateId: "1", favourite: true });
    expect(publish.mock.calls[1][0][0]).toMatchObject({ candidateId: "2" });
    expect(publish.mock.calls[1][0][0]).not.toHaveProperty("favourite");
  });

  it("forgets «عجبني» when it is undone, and keeps it for a second try", async () => {
    await open([entry("1")]);
    tap("عجبني");
    tap("تراجع");
    await pass(SAME_TAP_MS);
    tap("قبول");
    await pass(UNDO_MS);
    expect(publish.mock.calls[0][0][0]).not.toHaveProperty("favourite");
    cleanup();

    publish.mockClear();
    publish.mockResolvedValueOnce(refused("السؤال مكرر"));
    await open([entry("1")]);
    tap("عجبني");
    await pass(UNDO_MS);
    await pass(SAME_TAP_MS);
    // One tap less to read on a question that already failed once.
    expect(screen.queryByRole("button", { name: "عجبني" })).toBeNull();
    tap("جرّب مرة ثانية");
    await pass(UNDO_MS);
    expect(publish.mock.calls[1][0][0]).toMatchObject({ candidateId: "1", favourite: true });
  });

  it("a second tap of a double tap never marks the next question", async () => {
    await open([entry("1"), entry("2")]);
    tap("عجبني");
    tap("عجبني");
    expect(question()).toBe("سؤال 2");
  });

  it("asks for a reason, with a note typed before it", async () => {
    await open([entry("1"), entry("2")]);
    expect(screen.queryByRole("group", { name: "سبب الرفض" })).toBeNull();
    tap("رفض");
    expect(question()).toBe("سؤال 1");
    const reasons = within(screen.getByRole("group", { name: "سبب الرفض" })).getAllByRole("button");
    expect(reasons.map((reason) => reason.textContent)).toEqual(["مكرر", "ممل", "غامض", "سهل", "معلومة غلط"]);
    fireEvent.change(screen.getByLabelText("ملاحظة (اختياري)"), { target: { value: "الكل يعرفها" } });
    tap("سهل");
    expect(question()).toBe("سؤال 2");
    expect(screen.queryByRole("group", { name: "سبب الرفض" })).toBeNull();
    await pass(UNDO_MS);
    expect(reject).toHaveBeenCalledWith("1", {
      expectedRevision: 1,
      reasonCode: "LOW_QUALITY",
      explanation: "سهل",
      note: "الكل يعرفها",
    });
    tap("رفض");
    expect(screen.getByLabelText("ملاحظة (اختياري)")).toHaveValue("");
  });

  it("undo brings the question back as the current one, even the last one", async () => {
    await open([entry("1")]);
    expect(screen.queryByRole("button", { name: "تراجع" })).toBeNull();
    tap("قبول");
    expect(screen.getByText("ما فيه شي ينتظرك.")).toBeInTheDocument();
    tap("تراجع");
    expect(question()).toBe("سؤال 1");
    expect(screen.queryByRole("button", { name: "تراجع" })).toBeNull();
    await pass(UNDO_MS * 2);
    expect(publish).not.toHaveBeenCalled();
  });

  it("brings a refused question back at the end, with its reason and a retry on fresh data", async () => {
    publish.mockResolvedValueOnce(refused("السؤال مكرر (DUPLICATE_ACCEPTED_ANSWER)"));
    const { server } = await open([entry("1"), entry("2")]);
    tap("قبول");
    server.rows = [card("1", { reviewStatus: "approved", reviewRevision: 2 }), card("2")];
    await pass(UNDO_MS);
    expect(question()).toBe("سؤال 2");
    expect(screen.getByText("تنتظرك: 2")).toBeInTheDocument();
    tap("قبول");
    await pass(0);
    expect(question()).toBe("سؤال 1");
    expect(screen.getByText("السؤال مكرر")).toBeInTheDocument();
    expect(screen.queryByText(/DUPLICATE/)).toBeNull();
    expect(screen.queryByRole("button", { name: "قبول" })).toBeNull();
    await pass(SAME_TAP_MS);
    tap("جرّب مرة ثانية");
    await pass(UNDO_MS);
    expect(publish.mock.lastCall?.[0][0]).toMatchObject({ candidateId: "1", expectedRevision: 2 });
  });

  it("says an English refusal in plain words", async () => {
    await open(
      [entry("1", { section: "publish_failed" })],
      [
        card("1", {
          publishFailure: { code: "HISTORICAL_DUPLICATE_OR_OVERLAP", message: "Historical duplicate screening changed" },
        }),
      ],
    );
    expect(screen.getByText("فيه سؤال ثاني مثله.")).toBeInTheDocument();
    expect(screen.queryByText(/Historical/)).toBeNull();
  });

  it("never offers to publish a question whose rejection was not saved as a retry", async () => {
    reject.mockRejectedValueOnce(new Error("Network Error"));
    await open([entry("1")]);
    tap("رفض");
    tap("ممل");
    await pass(UNDO_MS);
    expect(question()).toBe("سؤال 1");
    expect(screen.getByText("ما انحفظ القرار. تأكد من النت وجرّب مرة ثانية.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "جرّب مرة ثانية" })).toBeNull();
    expect(screen.getByRole("button", { name: "رفض" })).toBeEnabled();
  });

  it("drops a question whose save was lost but reached the server", async () => {
    publish.mockRejectedValueOnce(new Error("Network Error"));
    const { server } = await open([entry("1")]);
    tap("قبول");
    server.rows = [];
    server.entries = [];
    await pass(UNDO_MS);
    expect(screen.getByText("ما فيه شي ينتظرك.")).toBeInTheDocument();
  });

  it("offers a retry for a question accepted before that never published", async () => {
    await open([entry("1", { section: "publish_failed" })], [card("1", { reviewStatus: "approved" })]);
    expect(screen.getByText("قبلته قبل وما انتشر.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "جرّب مرة ثانية" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "رفض" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "قبول" })).toBeNull();
  });

  it("offers no «رفض» for an accepted question that already has a draft: the server cannot take it", async () => {
    await open(
      [entry("1", { section: "publish_failed" })],
      [card("1", { reviewStatus: "approved", publishedContentItemId: "item-1" })],
    );
    expect(screen.queryByRole("button", { name: "رفض" })).toBeNull();
    expect(screen.getByRole("button", { name: "جرّب مرة ثانية" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "افتحه وكمّله" })).toBeInTheDocument();
  });

  it("says the network failed, and not the older refusal stored with the question", async () => {
    publish.mockRejectedValueOnce(new Error("Network Error"));
    await open(
      [entry("1", { section: "publish_failed" })],
      [card("1", { publishFailure: { code: "HISTORICAL_DUPLICATE_OR_OVERLAP", message: "changed" } })],
    );
    tap("جرّب مرة ثانية");
    await pass(UNDO_MS);
    expect(screen.getByText("ما انحفظ القرار. تأكد من النت وجرّب مرة ثانية.")).toBeInTheDocument();
  });

  const against = (sources: Array<{ name: string | null; url: string | null; excerpt: string }>) => ({
    searchContradiction: { sources },
  });

  it("warns what the search found, with its words and source, and still takes «قبول»", async () => {
    await open(
      [entry("1"), entry("2")],
      [
        card("1", against([
          { name: "ESPN", url: "https://espn.test/a", excerpt: "equalised in the 52nd minute" },
          { name: null, url: null, excerpt: "نص بدون رابط" },
        ])),
        card("2"),
      ],
    );
    const warning = screen.getByRole("region", { name: "البحث لقى كلام يخالف الجواب" });
    expect(within(warning).getByText("equalised in the 52nd minute")).toBeVisible();
    expect(within(warning).getByText("نص بدون رابط")).toBeVisible();
    expect(warning.closest("details")).toBeNull();
    expect(within(warning).getByRole("link", { name: "ESPN" })).toHaveAttribute("href", "https://espn.test/a");
    expect(within(warning).getAllByRole("link")).toHaveLength(1);
    // A long text scrolls, so its source has to come before it.
    expect(
      within(warning).getByRole("link").compareDocumentPosition(
        within(warning).getByText("equalised in the 52nd minute"),
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    tap("قبول");
    expect(question()).toBe("سؤال 2");
    expect(screen.queryByText("البحث لقى كلام يخالف الجواب")).toBeNull();
  });

  it("warns even when there is no text to show, and never links an unsafe address", async () => {
    await open([entry("1"), entry("2")], [
      card("1", against([])),
      card("2", against([{ name: "x", url: "javascript:alert(1)", excerpt: "نص" }])),
    ]);
    expect(screen.getByText("البحث لقى كلام يخالف الجواب")).toBeInTheDocument();
    tap("قبول");
    expect(screen.queryByRole("link", { name: "x" })).toBeNull();
    expect(screen.getByText("x")).toBeInTheDocument();
  });

  it("offers no retry that cannot succeed, but a way out and the real reason", async () => {
    await open(
      [entry("1", { section: "publish_failed" })],
      [
        card("1", {
          publishFailure: {
            code: "MENTIONS_ISRAEL",
            message: "Fresh screening has blocking findings",
            retry: false,
          },
        }),
      ],
    );
    expect(screen.getByText("فيه ذكر إسرائيل، وهذا ممنوع في كل الأسئلة.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "جرّب مرة ثانية" })).toBeNull();
    expect(screen.queryByRole("button", { name: "قبول" })).toBeNull();
    expect(screen.getByRole("button", { name: "رفض" })).toBeEnabled();
    expect(screen.getByRole("link", { name: "افتحه وكمّله" })).toBeInTheDocument();
  });

  const repeat = {
    code: "DUPLICATE_HISTORICAL_CONTENT",
    message: "Fresh screening has blocking findings",
    retry: true,
  };

  it("lets a repeat be tried again: the other question may be gone", async () => {
    await open([entry("1", { section: "publish_failed" })], [card("1", { publishFailure: repeat })]);
    expect(screen.getByText("فيه سؤال ثاني مثله.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "رفض" })).toBeEnabled();
    expect(screen.getByRole("button", { name: "جرّب مرة ثانية" })).toBeEnabled();
  });

  it("offers one way out for a hopeless question with a draft", async () => {
    await open(
      [entry("1", { section: "publish_failed" })],
      [
        card("1", {
          reviewStatus: "approved",
          publishedContentItemId: "item-1",
          publishFailure: { code: "APPROVED_CONTENT_CHANGED", message: "x", retry: false },
        }),
      ],
    );
    expect(screen.getAllByRole("link", { name: "افتحه وكمّله" })).toHaveLength(1);
    expect(screen.queryByRole("button", { name: "جرّب مرة ثانية" })).toBeNull();
  });

  it("shows the finding's reason after an accept that a duplicate refused", async () => {
    const { server } = await open([entry("1")]);
    publish.mockResolvedValueOnce(refused(repeat.message, repeat.code));
    tap("قبول");
    server.rows = [card("1", { publishFailure: repeat })];
    await pass(UNDO_MS);
    expect(screen.getByText("فيه سؤال ثاني مثله.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "جرّب مرة ثانية" })).toBeEnabled();
  });

  it("says what just happened here before the refusal stored with the question", async () => {
    const stored = { code: "Conflict", message: "Candidate changed", retry: true };
    const { server } = await open([entry("1", { section: "publish_failed" })], [card("1", { publishFailure: stored })]);
    publish.mockResolvedValueOnce(refused(repeat.message, repeat.code));
    server.rows = [card("1", { publishFailure: stored })];
    tap("جرّب مرة ثانية");
    await pass(UNDO_MS);
    expect(screen.getByText("فيه سؤال ثاني مثله.")).toBeInTheDocument();
  });

  it("sends a question that needs work to the review screen", async () => {
    await open(
      [entry("a/1", { section: "needs_work" })],
      [
        card("a/1", {
          reviewEligibility: {
            quickReview: { eligible: false, reasons: ["ما فيه صورة مرفقة للسؤال.", "ثاني"], mediaSteps: [] },
          },
        }),
      ],
    );
    expect(screen.getByText("ما فيه صورة مرفقة للسؤال.")).toBeInTheDocument();
    expect(screen.queryByText("ثاني")).toBeNull();
    expect(screen.getByRole("link", { name: "افتحه وكمّله" })).toHaveAttribute(
      "href",
      "/admin/content-engine?surface=review&candidate=a%2F1",
    );
    expect(screen.getByRole("button", { name: "رفض" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "قبول" })).toBeNull();
  });

  it("a double tap on «قبول» sends one question, not the next one unread", async () => {
    await open([entry("1"), entry("2")]);
    tap("قبول");
    await pass(100);
    tap("قبول");
    expect(question()).toBe("سؤال 2");
    await pass(UNDO_MS);
    expect(publish.mock.calls.map(([items]) => items[0].candidateId)).toEqual(["1"]);
    tap("قبول");
    await pass(UNDO_MS);
    expect(publish.mock.calls.map(([items]) => items[0].candidateId)).toEqual(["1", "2"]);
  });

  it("holds «جرّب مرة ثانية» and «افتحه وكمّله» the same way", async () => {
    await open([entry("1"), entry("2", { section: "publish_failed" }), entry("3", { section: "needs_work" })]);
    tap("قبول");
    tap("جرّب مرة ثانية");
    expect(question()).toBe("سؤال 2");
    await pass(SAME_TAP_MS);
    tap("جرّب مرة ثانية");
    expect(question()).toBe("سؤال 3");
    const link = screen.getByRole("link", { name: "افتحه وكمّله" });
    // False when the page stopped the link from opening.
    expect(fireEvent.click(link)).toBe(false);
  });

  it("«رفض» opens its reasons at once, even right after «تراجع»", async () => {
    await open([entry("1"), entry("2")]);
    tap("قبول");
    tap("تراجع");
    await pass(100);
    tap("رفض");
    tap("ممل");
    expect(question()).toBe("سؤال 2");
    await pass(UNDO_MS);
    expect(reject.mock.calls[0][0]).toBe("1");
    expect(publish).not.toHaveBeenCalled();
  });

  it("loads cards ahead, five at a time, when two loaded ones are left", async () => {
    const ids = Array.from({ length: 12 }, (_, index) => String(index + 1));
    await open(ids.map((id) => entry(id)));
    const asked = () => cards.mock.calls.map(([list]) => list.join(","));
    expect(asked()).toEqual(["1,2,3,4,5"]);
    tap("قبول");
    await pass(SAME_TAP_MS);
    tap("قبول");
    await pass(SAME_TAP_MS);
    expect(asked()).toHaveLength(1);
    tap("قبول");
    await pass(0);
    expect(asked()).toEqual(["1,2,3,4,5", "6,7,8,9,10"]);
    expect(question()).toBe("سؤال 4");
  });

  it("skips a question decided somewhere else before it was shown", async () => {
    await open([entry("1"), entry("gone"), entry("3")], [card("1"), card("3")]);
    expect(screen.getByText("تنتظرك: 2")).toBeInTheDocument();
    tap("قبول");
    expect(question()).toBe("سؤال 3");
  });

  it("narrows by World and challenge", async () => {
    await open([
      entry("1"),
      entry("2", { worldKey: "animals", scopeKey: "birds" }),
      entry("3", { worldKey: "animals", scopeKey: "birds", mechanicKey: "bomb" }),
    ]);
    fireEvent.change(screen.getByLabelText("العالم"), { target: { value: "animals" } });
    await pass(0);
    expect(question()).toBe("سؤال 2");
    expect(screen.getByText("تنتظرك: 2")).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("التحدي"), { target: { value: "bomb" } });
    await pass(0);
    expect(question()).toBe("سؤال 3");
    expect(screen.getByText("الحيوانات · الطيور · القنبلة")).toBeInTheDocument();
  });

  it("keeps «قبول» and «رفض» last in the bar, so «تراجع» never lands under a second tap", async () => {
    await open([entry("1"), entry("2")]);
    tap("قبول");
    const names = screen.getAllByRole("button").map((button) => button.textContent);
    expect(names.slice(-4)).toEqual(["تراجع", "رفض", "قبول", "عجبني"]);
  });

  it("undo shows the question even after the filter moved away from it", async () => {
    await open([entry("1"), entry("2", { worldKey: "animals", scopeKey: "birds" })]);
    tap("قبول");
    fireEvent.change(screen.getByLabelText("العالم"), { target: { value: "animals" } });
    await pass(0);
    tap("تراجع");
    expect(question()).toBe("سؤال 1");
  });

  it("looks again when the queue is finished", async () => {
    const { server } = await open([entry("1")]);
    tap("قبول");
    server.entries = [entry("new")];
    server.rows = [card("new")];
    await pass(UNDO_MS);
    expect(question()).toBe("سؤال new");
    expect(inbox).toHaveBeenCalledTimes(2);
  });

  it("shows the picture, the options and the sources", async () => {
    await open(
      [entry("1")],
      [
        card("1", {
          draft: {
            prompt: { ar: "سؤال 1" },
            media: { type: "image", assets: [{ url: "https://img.test/a.jpg" }] },
            answerPayload: {
              options: [
                { id: "a", label: { ar: "أول" } },
                { id: "b", label: { ar: "ثاني" } },
              ],
              correctOptionId: "b",
            },
          },
          factVerification: { claims: [{ evidence: [{ sourceName: "ويكيبيديا", url: "https://w.test/x" }] }] },
        }),
      ],
    );
    expect(screen.getByRole("img", { name: "صورة السؤال" })).toHaveAttribute("src", "https://img.test/a.jpg");
    expect(screen.getByText("أول")).toBeInTheDocument();
    expect(screen.getByLabelText("الجواب الصحيح")).toBeInTheDocument();
    expect(screen.getByText("المصدر").closest("details")).not.toHaveAttribute("open");
    expect(screen.getByRole("link", { name: "ويكيبيديا", hidden: true })).toHaveAttribute("href", "https://w.test/x");
  });

  it("says when nothing waits, and when loading failed", async () => {
    const { unmount } = await open([]);
    expect(screen.getByText("ما فيه شي ينتظرك.")).toBeInTheDocument();
    unmount();

    await open([entry("1")]);
    expect(question()).toBe("سؤال 1");
  });

  it("retries a failed load of the queue and of the cards", async () => {
    inbox.mockRejectedValueOnce(new Error("x"));
    cards.mockRejectedValueOnce(new Error("x"));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    render(
      <QueryClientProvider client={client}>
        <ReviewInbox />
      </QueryClientProvider>,
    );
    await pass(0);
    expect(screen.getByRole("alert")).toHaveTextContent("ما قدرنا نجيب الأسئلة.");
    inbox.mockResolvedValue({ entries: [entry("1")], counts: countsOf([entry("1")]) });
    tap("إعادة المحاولة");
    await pass(0);
    expect(screen.getByRole("alert")).toHaveTextContent("ما قدرنا نجيب الأسئلة.");
    cards.mockResolvedValue([card("1")]);
    tap("إعادة المحاولة");
    await pass(0);
    expect(question()).toBe("سؤال 1");
  });
});
