import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi, type MockInstance } from "vitest";
import * as api from "@/features/content-engine-review/api";
import { OWNER_REJECT_REASONS } from "@/features/content-engine-review/reject-reasons";
import type { ReviewCandidate } from "@/features/content-engine-review/types";
import { UNDO_MS, useInboxDecisions } from "@/features/content-engine-review/use-inbox-decisions";

const card = (id: string): ReviewCandidate =>
  ({ candidateId: id, reviewStatus: "pending", reviewRevision: 1, mediaPlan: [] }) as unknown as ReviewCandidate;

type Response = Awaited<ReturnType<typeof api.bulkApproveAndPublishCandidates>>;
const answer = (over: Partial<Response["results"][number]> = {}): Response => ({
  results: [{ candidateId: "x", status: "approved", contentItemId: "i", ...over }],
  approvedCount: 1,
  failedCount: 0,
});

const setup = () => {
  const onSaved = vi.fn();
  const onFailed = vi.fn();
  const hook = renderHook(() => useInboxDecisions({ onSaved, onFailed }));
  const accept = (id: string) =>
    act(() => hook.result.current.decide({ kind: "accept", candidate: card(id) }));
  return { ...hook, onSaved, onFailed, accept };
};
const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("inbox decisions", () => {
  let bulk: MockInstance<Parameters<typeof api.bulkApproveAndPublishCandidates>, ReturnType<typeof api.bulkApproveAndPublishCandidates>>;
  const sent = () => bulk.mock.calls.map(([items]) => items[0].candidateId);

  beforeEach(() => {
    vi.useFakeTimers();
    bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue(answer());
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("sends nothing for 5 seconds, then once", async () => {
    const t = setup();
    t.accept("a");
    expect(t.result.current.held?.candidate.candidateId).toBe("a");
    await pass(UNDO_MS - 1);
    expect(bulk).not.toHaveBeenCalled();
    await pass(1);
    await pass(UNDO_MS * 3);
    expect(sent()).toEqual(["a"]);
    expect(t.onSaved).toHaveBeenCalledWith("a");
    expect(t.result.current.held).toBeNull();
    expect(t.result.current.saving).toBe(0);
  });

  it("undo inside 5 seconds sends nothing and returns the question", async () => {
    const t = setup();
    t.accept("a");
    let back: ReviewCandidate | null = null;
    act(() => {
      back = t.result.current.undo();
    });
    expect(back).toMatchObject({ candidateId: "a" });
    expect(t.result.current.held).toBeNull();
    await pass(UNDO_MS * 2);
    t.unmount();
    expect(bulk).not.toHaveBeenCalled();
    expect(t.result.current.undo()).toBeNull();
  });

  it("a new decision sends the held one at once and holds the new one for its own 5 seconds", async () => {
    const t = setup();
    t.accept("a");
    await pass(4_000);
    t.accept("b");
    await pass(0);
    expect(sent()).toEqual(["a"]);
    expect(t.result.current.held?.candidate.candidateId).toBe("b");
    await pass(4_000);
    expect(sent()).toEqual(["a"]);
    await pass(1_000);
    expect(sent()).toEqual(["a", "b"]);
  });

  it("sends decisions one after another", async () => {
    let finish: (value: Response) => void = () => {};
    bulk.mockImplementationOnce(() => new Promise((resolve) => (finish = resolve)));
    const t = setup();
    t.accept("a");
    t.accept("b");
    t.accept("c");
    await pass(0);
    expect(sent()).toEqual(["a"]);
    expect(t.result.current.saving).toBe(2);
    await act(async () => finish(answer()));
    await pass(0);
    expect(sent()).toEqual(["a", "b"]);
    expect(t.result.current.saving).toBe(0);
    t.unmount();
    await pass(0);
    expect(sent()).toEqual(["a", "b", "c"]);
  });

  it("sends the held decision on leaving the page", async () => {
    const t = setup();
    t.accept("a");
    t.unmount();
    await pass(0);
    expect(sent()).toEqual(["a"]);
    await pass(UNDO_MS);
    expect(sent()).toEqual(["a"]);
  });

  it("sends the held decision when the page is hidden", async () => {
    const t = setup();
    t.accept("a");
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("visible");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await pass(0);
    expect(bulk).not.toHaveBeenCalled();
    visibility.mockReturnValue("hidden");
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await pass(0);
    expect(sent()).toEqual(["a"]);
  });

  it("a refusal calls onFailed with its reason, and the next decision still goes", async () => {
    bulk.mockResolvedValueOnce(answer({ status: "failed", errorMessage: "السؤال مكرر" }));
    const t = setup();
    t.accept("a");
    t.accept("b");
    await pass(UNDO_MS);
    expect(t.onFailed).toHaveBeenCalledTimes(1);
    expect(t.onFailed).toHaveBeenCalledWith(expect.objectContaining({ candidateId: "a" }), "السؤال مكرر");
    expect(t.onSaved).toHaveBeenCalledWith("b");
  });

  it("a network error calls onFailed", async () => {
    bulk.mockRejectedValue(new Error("Network Error"));
    const t = setup();
    t.accept("a");
    await pass(UNDO_MS);
    expect(t.onFailed).toHaveBeenCalledWith(
      expect.objectContaining({ candidateId: "a" }),
      "ما انحفظ القرار. تأكد من النت وجرّب مرة ثانية.",
    );
    expect(t.onSaved).not.toHaveBeenCalled();
  });

  it("a question decided elsewhere counts as saved", async () => {
    vi.spyOn(api, "rejectCandidate").mockRejectedValue(
      Object.assign(new Error("409"), { response: { status: 409, data: { currentRevision: 4 } } }),
    );
    const t = setup();
    act(() =>
      t.result.current.decide({
        kind: "reject",
        candidate: card("a"),
        reason: OWNER_REJECT_REASONS[0],
        note: "جا أمس",
      }),
    );
    await pass(UNDO_MS);
    expect(api.rejectCandidate).toHaveBeenCalledWith("a", {
      expectedRevision: 1,
      reasonCode: "DUPLICATE",
      note: "جا أمس",
    });
    expect(t.onSaved).toHaveBeenCalledWith("a");
    expect(t.onFailed).not.toHaveBeenCalled();
  });
});
