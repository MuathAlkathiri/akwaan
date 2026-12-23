import type { ReactNode } from "react";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "@/features/content-engine-review/api";
import apiClient from "@/lib/api/client";
import { acceptCandidate } from "@/features/content-engine-review/publish-candidate";
import { ReviewInbox } from "@/features/content-engine-review/review-inbox";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import { VoiceClipReview } from "@/features/content-engine-review/voice-clip-review";
import { ContentEngineReviewWorkspace } from "@/features/content-engine-review/content-engine-review-workspace";
import type { InboxEntry, ReviewCandidate } from "@/features/content-engine-review/types";
import { SAME_TAP_MS, UNDO_MS } from "@/features/content-engine-review/use-inbox-decisions";

function WithQueryClient({ children }: { children: ReactNode }) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, gcTime: 0 } } });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

const WARNING = "البحث لقى كلام يخالف الجواب";
const NOT_SHOWN = "البحث لقى كلام يخالف الجواب. حدّث الصفحة واقرأه، وبعدها قرّر.";
const NOT_FINISHED = "باقي نفحص هذا السؤال. حدّث الصفحة بعد ما تخلص الدفعة.";
const UPDATING = "ما انحفظ القرار لأننا نحدّث الموقع. جرّب بعد دقيقتين.";
const against = { searchContradiction: { sources: [{ name: "ESPN", url: "https://espn.test/a", excerpt: "in the 52nd minute" }] } };
const http = (status: number, data: unknown) => Object.assign(new Error("Request failed"), { response: { status, data } });
/** What production 857d345b answers to a field it does not know (pipe.ts). */
const OLD_SERVER_BULK = http(400, { statusCode: 400, error: "Bad Request", message: "candidates.0.property searchContradictionShown should not exist" });
const OLD_SERVER_ONE = http(400, { statusCode: 400, error: "Bad Request", message: "property searchContradictionShown should not exist" });
const published = { results: [{ candidateId: "c1", status: "approved" as const }], approvedCount: 1, failedCount: 0 };
const refusedBy = (errorCode: string, errorMessage: string) => ({ results: [{ candidateId: "c1", status: "failed" as const, errorCode, errorMessage }], approvedCount: 0, failedCount: 1 });

const card = (over: Record<string, unknown> = {}): ReviewCandidate =>
  ({
    id: "c1", candidateId: "c1", reviewStatus: "pending", reviewRevision: 3, mediaReviewRevision: 1, mediaPlan: [], findings: [],
    factVerification: null, reviewEvents: [],
    reviewEligibility: { quickReview: { eligible: true, reasons: [], mediaSteps: [] } },
    draft: { prompt: { ar: "سؤال c1" }, answerPayload: { mode: "closest", correctValue: 30 } },
    ...over,
  }) as unknown as ReviewCandidate;

afterEach(() => { cleanup(); vi.useRealTimers(); vi.restoreAllMocks(); });

describe("accepting one question", () => {
  it("says the warning was shown only for a question that carries one", async () => {
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue(published);
    await acceptCandidate(card(against));
    await acceptCandidate(card());
    expect(bulk.mock.calls[0][0][0]).toMatchObject({ searchContradictionShown: true });
    expect(bulk.mock.calls[1][0][0]).not.toHaveProperty("searchContradictionShown");
  });
  it("puts the server's refusal of an unknown field into plain words", async () => {
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockRejectedValue(OLD_SERVER_BULK);
    expect(await acceptCandidate(card(against))).toBe(UPDATING);
  });
});

describe("the inbox", () => {
  const entry = (over: Partial<InboxEntry> = {}): InboxEntry => ({ candidateId: "c1", worldKey: "movies", scopeKey: "heroes", mechanicKey: "closest", section: "ready", createdAt: null, ...over });
  const pass = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));
  const open = async (entries: InboxEntry[], first: ReviewCandidate, later = first) => {
    vi.useFakeTimers();
    vi.spyOn(api, "getAuthoringOptions").mockResolvedValue({ worlds: [], scopes: [], mechanics: [] } as never);
    vi.spyOn(api, "getInbox").mockResolvedValue({ entries, counts: { ready: 1, publish_failed: 0, needs_work: 0 } });
    vi.spyOn(api, "getInboxCards").mockResolvedValueOnce([first]).mockResolvedValue([later]);
    render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><ReviewInbox /></QueryClientProvider>);
    await pass(0);
    // A tap right after a question appears is the last one's second tap.
    await pass(SAME_TAP_MS);
  };
  const tap = (name: string) => fireEvent.click(screen.getByRole("button", { name }));

  it("sends it with the retry of a question accepted before", async () => {
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue(published);
    await open([entry({ section: "publish_failed" })], card({ reviewStatus: "approved", ...against }));
    expect(screen.getByRole("region", { name: WARNING })).toBeInTheDocument();
    tap("جرّب مرة ثانية");
    await pass(UNDO_MS);
    expect(bulk.mock.calls[0][0][0]).toMatchObject({ expectedRevision: 3, searchContradictionShown: true });
  });

  it("brings a refused question back with its warning, the reason, and an accept that says so", async () => {
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates")
      .mockResolvedValueOnce(refusedBy("SEARCH_CONTRADICTION_NOT_SHOWN", NOT_SHOWN)).mockResolvedValue(published);
    // The card in hand is older than what the search found.
    await open([entry()], card(), card(against));
    expect(screen.queryByRole("region", { name: WARNING })).toBeNull();
    tap("قبول");
    await pass(UNDO_MS);
    await pass(0);
    expect(bulk.mock.calls[0][0][0]).not.toHaveProperty("searchContradictionShown");
    expect(screen.getByText(NOT_SHOWN)).toBeInTheDocument();
    expect(screen.getByRole("region", { name: WARNING })).toHaveTextContent("in the 52nd minute");
    await pass(SAME_TAP_MS);
    tap("جرّب مرة ثانية");
    await pass(UNDO_MS);
    expect(bulk.mock.calls[1][0][0]).toMatchObject({ searchContradictionShown: true });
  });

  it("while the site is being updated, says so and keeps the question", async () => {
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockRejectedValue(OLD_SERVER_BULK);
    await open([entry()], card(against));
    tap("قبول");
    await pass(UNDO_MS);
    await pass(0);
    expect(screen.getByText(UPDATING)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "جرّب مرة ثانية" })).toBeEnabled();
  });

  it("shows both sentences as they are", async () => {
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue(refusedBy("SEARCH_NOT_FINISHED", NOT_FINISHED));
    await open([entry()], card());
    tap("قبول");
    await pass(UNDO_MS);
    await pass(0);
    expect(screen.getByText(NOT_FINISHED)).toBeInTheDocument();
  });
});

describe("the other lists", () => {
  it("«انشر الكل» never says a warning was shown", async () => {
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue(published);
    const options = { draft: { prompt: { ar: "سؤال" }, answerPayload: { mode: "multiple_choice", options: [{ id: "a", label: { ar: "جواب" } }], correctOptionId: "a" } } };
    render(<BatchQuickReview candidates={[card(options), card({ ...options, ...against, candidateId: "c2", id: "c2" })]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
    fireEvent.click(screen.getByTestId("button-approve-batch"));
    await waitFor(() => expect(bulk).toHaveBeenCalled());
    expect(JSON.stringify(bulk.mock.calls)).not.toContain("searchContradictionShown");
    expect(bulk.mock.calls[0][0].map((item) => item.candidateId)).toEqual(["c1"]);
  });

  const clip = { videoId: "v0", downloadUrl: "https://www.youtube.com/watch?v=v0xxxxxxxxx", rank: 0, startSeconds: 1, seconds: 8, transcript: "قال شيء", audioUrl: "/uploads/clip-0.mp3" };
  const voice = card({
    ...against,
    draft: { prompt: { ar: "صوت مين هذا؟" }, answerPayload: { mode: "multiple_choice", options: [{ id: "a", label: { ar: "Tracer" } }], correctOptionId: "a" } },
    mediaPlan: [{ slotKey: "item-audio", purpose: "gameplay", required: true, status: "planned", voiceClip: true, suggestions: [{ provider: "youtube", title: "v", downloadUrl: clip.downloadUrl, pageUrl: clip.downloadUrl, width: 0, height: 0, licenceNote: "", mediaType: "audio" }], preparedClips: [clip] }],
  });
  it("the voice screen sends it with the clip on screen, and explains an update", async () => {
    vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
    vi.spyOn(api, "choosePreparedClip").mockResolvedValue(card({ mediaReviewRevision: 8 }));
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockRejectedValue(OLD_SERVER_BULK);
    render(<VoiceClipReview candidates={[voice]} onChanged={vi.fn()} onClose={vi.fn()} />);
    fireEvent.keyDown(window, { key: "Enter" });
    expect(await screen.findByText(UPDATING)).toBeInTheDocument();
    expect(bulk.mock.calls[0][0]).toEqual([{ candidateId: "c1", expectedRevision: 3, mediaReviewRevision: 8, approveComposerMedia: true, searchContradictionShown: true }]);
  });
});

describe("the question's own page", () => {
  const eligibility = (over = {}) => ({ assessmentCurrent: false, assessmentStale: false, evidenceCount: 0, requiresFactualOverride: false, allowedFactualOverrideCodes: [], canApprove: false, canCreateDraft: true, approvalBlockers: [], quickReview: { eligible: true, reasons: [] }, ...over });
  const detail = (over: Record<string, unknown> = {}) => card({
    reviewRevision: 1, mediaReviewRevision: 0, humanAssessment: null, reviewDecision: null, qualityEvaluation: null, compatibilityEvaluation: null, publishedContentItemId: null,
    authoring: { concept: "x" }, factualClaims: ["x"],
    draft: { prompt: { ar: "سؤال" }, answerPayload: { mode: "multiple_choice", options: [{ id: "a", label: { ar: "أ" } }, { id: "b", label: { ar: "ب" } }], correctOptionId: "a" } },
    canonicalTarget: { worldId: "w-1", worldKey: "football", scopeId: "s-1", scopeKey: "premier-league", challengeTypeId: "c-1", mechanicKey: "read-your-opponent" },
    job: { id: "job-100", mechanicKey: "read-your-opponent", worldKey: "football", scopeKey: "premier-league", status: "awaiting_review", specVersion: "generation-spec-v1" },
    reviewEligibility: eligibility(), ...against, ...over,
  });
  const ready = { id: "draft-1", status: "ready", readiness: { readiness: "ready", blockers: [], warnings: [] } } as never;
  const openDetail = async (candidate: ReviewCandidate) => {
    vi.spyOn(api, "listCandidates").mockResolvedValue([candidate]);
    vi.spyOn(api, "getCandidate").mockResolvedValue(candidate);
    render(<WithQueryClient><ContentEngineReviewWorkspace /></WithQueryClient>);
    fireEvent.click(await screen.findByTestId("surface-tab-review"));
    fireEvent.click(await screen.findByTestId("candidate-row-c1"));
    await screen.findByTestId("decision-bar");
  };
  beforeEach(() => { window.sessionStorage.clear(); window.localStorage.clear(); window.history.replaceState(null, "", "/"); });
  const shown = { searchContradictionShown: true };
  const approvedWith = (over: Record<string, unknown> = {}) => detail({ reviewStatus: "approved", reviewRevision: 2, reviewDecision: { readyPublicationAuthorized: true }, ...over });

  it("one tap says it on all three steps, from what was on screen at the tap", async () => {
    await openDetail(detail());
    // The answers that come back carry no warning; the tap was made with one.
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(approvedWith({ searchContradiction: null }));
    const draft = vi.spyOn(api, "createCanonicalDraft").mockImplementation(async () => { vi.mocked(api.getCandidate).mockResolvedValue(approvedWith({ searchContradiction: null, reviewRevision: 3, publishedContentItemId: "draft-1" })); return { contentItemId: "draft-1", status: "draft", alreadyCreated: false }; });
    const publish = vi.spyOn(api, "publishCandidateReady").mockResolvedValue(ready);
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    await waitFor(() => expect(publish).toHaveBeenCalledWith("c1", 3, shown));
    expect(approve).toHaveBeenCalledWith("c1", { expectedRevision: 1, assessmentBasis: "HUMAN_DIRECT_REVIEW", readyPublicationAuthorized: true, ...shown });
    expect(draft).toHaveBeenCalledWith("c1", 2, shown);
  });

  it("the draft retry and the publish retry say it too", async () => {
    await openDetail(approvedWith());
    const draft = vi.spyOn(api, "createCanonicalDraft").mockRejectedValue(http(400, { code: "SEARCH_CONTRADICTION_NOT_SHOWN", message: NOT_SHOWN, issues: [{ message: NOT_SHOWN }] }));
    fireEvent.click(screen.getByTestId("button-create-canonical-draft"));
    await waitFor(() => expect(draft).toHaveBeenCalledWith("c1", 2, shown));
    expect((await screen.findAllByText(`حُفظ الاعتماد وتعذر إنشاء المسودة. ${NOT_SHOWN}`)).length).toBeGreaterThan(0);
    cleanup();
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/");
    vi.spyOn(api, "getOverlapContentItem").mockResolvedValue({ id: "draft-1", status: "draft", readiness: { readiness: "draft", blockers: [], warnings: [] } } as never);
    await openDetail(approvedWith({ publishedContentItemId: "draft-1", reviewRevision: 3 }));
    const publish = vi.spyOn(api, "publishCandidateReady").mockResolvedValue(ready);
    await waitFor(() => expect(screen.getByTestId("button-retry-ready")).toBeEnabled());
    fireEvent.click(screen.getByTestId("button-retry-ready"));
    await waitFor(() => expect(publish).toHaveBeenCalledWith("c1", 3, shown));
  });

  it("the detailed form says it on all three steps too", async () => {
    const humanAssessment = { assessedRevision: 1, factualState: "SUPPORTED", factualExplanation: "صحيح", evidence: [], quality: { correctness: 4, mechanicFit: 4, clarity: 4, multiplayerFit: 4, originality: 4, explanation: "زين" } };
    const form = detail({ humanAssessment, reviewEligibility: eligibility({ canApprove: true, assessmentCurrent: true, quickReview: { eligible: false, reasons: ["x"] } }) });
    await openDetail(form);
    vi.spyOn(api, "assessCandidate").mockResolvedValue({ ...form, reviewRevision: 2, searchContradiction: null });
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(approvedWith({ searchContradiction: null, reviewRevision: 3 }));
    const draft = vi.spyOn(api, "createCanonicalDraft").mockImplementation(async () => { vi.mocked(api.getCandidate).mockResolvedValue(approvedWith({ searchContradiction: null, reviewRevision: 4, publishedContentItemId: "draft-1" })); return { contentItemId: "draft-1", status: "draft", alreadyCreated: false }; });
    const publish = vi.spyOn(api, "publishCandidateReady").mockResolvedValue(ready);
    fireEvent.change(screen.getByPlaceholderText(/تفسير القرار/), { target: { value: "قرار" } });
    await waitFor(() => expect(screen.getByTestId("button-approve-candidate")).toBeEnabled());
    fireEvent.click(screen.getByTestId("button-approve-candidate"));
    await waitFor(() => expect(publish).toHaveBeenCalledWith("c1", 4, shown));
    expect(approve.mock.calls[0][1]).toMatchObject({ expectedRevision: 2, ...shown });
    expect(draft).toHaveBeenCalledWith("c1", 3, shown);
  });

  it("a draft without publication says it too", async () => {
    await openDetail(approvedWith({ reviewDecision: {} }));
    const draft = vi.spyOn(api, "createCanonicalDraft").mockResolvedValue({ contentItemId: "draft-1", status: "draft", alreadyCreated: false });
    fireEvent.click(screen.getByTestId("button-create-canonical-draft"));
    await waitFor(() => expect(draft).toHaveBeenCalledWith("c1", 2, shown));
  });

  it.each([
    ["the warning not said", http(400, { code: "SEARCH_CONTRADICTION_NOT_SHOWN", message: NOT_SHOWN }), NOT_SHOWN],
    ["the check not finished", http(400, { code: "SEARCH_NOT_FINISHED", message: NOT_FINISHED }), NOT_FINISHED],
    ["the site being updated", OLD_SERVER_ONE, UPDATING],
  ])("shows a refusal in its own words, never as another person's change (%s)", async (_name, error, words) => {
    await openDetail(detail());
    vi.spyOn(api, "approveCandidate").mockRejectedValue(error);
    const draft = vi.spyOn(api, "createCanonicalDraft");
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    expect((await screen.findAllByText(words)).length).toBeGreaterThan(0);
    expect(screen.queryByText(/تعارض في رقم مراجعة المرشح/)).toBeNull();
    expect(draft).not.toHaveBeenCalled();
  });

  it("asks nothing new of a question the search agrees with", async () => {
    await openDetail(detail({ searchContradiction: null }));
    const approve = vi.spyOn(api, "approveCandidate").mockResolvedValue(approvedWith({ searchContradiction: null }));
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: { contentItemId: "draft-1", status: "draft", alreadyCreated: false } } } as never);
    fireEvent.click(await screen.findByTestId("button-quick-approve-candidate"));
    await waitFor(() => expect(post).toHaveBeenCalledWith("/admin/content-engine/candidates/c1/create-draft", { expectedRevision: 2 }));
    expect(approve.mock.calls[0][1]).not.toHaveProperty("searchContradictionShown");
  });

  it("puts the field in the body of both single steps only when given", async () => {
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: { data: {} } } as never);
    await api.createCanonicalDraft("c1", 2, shown);
    await api.publishCandidateReady("c1", 3, shown);
    await api.publishCandidateReady("c1", 3);
    expect(post.mock.calls.map((call) => call[1])).toEqual([{ expectedRevision: 2, ...shown }, { expectedRevision: 3, ...shown }, { expectedRevision: 3 }]);
  });

  it("the warning stands in the decision bar, beside the button", async () => {
    await openDetail(detail());
    expect(within(screen.getByTestId("decision-bar")).getByRole("region", { name: WARNING })).toBeInTheDocument();
  });
});
