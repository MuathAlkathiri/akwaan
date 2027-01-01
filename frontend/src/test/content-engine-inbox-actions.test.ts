import { afterEach, describe, expect, it, vi } from "vitest";
import * as api from "@/features/content-engine-review/api";
import {
  acceptCandidate,
  isStaleDecision,
  rejectWithReason,
} from "@/features/content-engine-review/publish-candidate";
import { OWNER_REJECT_REASONS, rejectReasonsOf, rejectionBody } from "@/features/content-engine-review/reject-reasons";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

const card = (over: Record<string, unknown> = {}): ReviewCandidate =>
  ({
    id: "c1",
    candidateId: "c1",
    reviewStatus: "pending",
    reviewRevision: 3,
    mediaReviewRevision: 1,
    mediaPlan: [],
    reviewEligibility: { quickReview: { eligible: true, reasons: [], mediaSteps: [] } },
    ...over,
  }) as unknown as ReviewCandidate;

const withPicture = (over: Record<string, unknown> = {}) =>
  card({
    mediaPlan: [
      {
        slotKey: "item-image",
        purpose: "gameplay",
        required: true,
        status: "resolved",
        asset: { url: "https://img.test/a.jpg" },
        provenance: { provider: "wikimedia-commons" },
      },
    ],
    reviewEligibility: {
      quickReview: {
        eligible: false,
        eligibleWithMediaSteps: true,
        reasons: ["x"],
        mediaSteps: [{ slotKey: "item-image", review: true, acknowledgeRights: false }],
      },
    },
    ...over,
  });

const published = {
  results: [{ candidateId: "c1", status: "approved" as const, contentItemId: "i1" }],
  approvedCount: 1,
  failedCount: 0,
};
const httpError = (status: number, data: unknown = {}) =>
  Object.assign(new Error("http"), { response: { status, data } });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("the rejection body", () => {
  it("carries the owner's note beside the bare reason", () => {
    expect(rejectionBody(3, "LOW_QUALITY", "سهل", " الكل يعرفها ")).toEqual({
      expectedRevision: 3,
      reasonCode: "LOW_QUALITY",
      explanation: "سهل",
      note: "الكل يعرفها",
    });
  });

  it("leaves a blank note out and keeps a note on any reason", () => {
    expect(rejectionBody(3, "LOW_QUALITY", "سهل", "  ")).not.toHaveProperty("note");
    expect(rejectionBody(3, "DUPLICATE", null, "جا أمس")).toEqual({
      expectedRevision: 3,
      reasonCode: "DUPLICATE",
      note: "جا أمس",
    });
  });
});

describe("accepting one question", () => {
  it("reviews the media first, then publishes with the returned revision", async () => {
    const order: string[] = [];
    const media = vi.spyOn(api, "reviewCandidateMedia").mockImplementation(async () => {
      order.push("media");
      return card({ mediaReviewRevision: 7 });
    });
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockImplementation(async () => {
      order.push("publish");
      return published;
    });
    expect(await acceptCandidate(withPicture())).toBeNull();
    expect(order).toEqual(["media", "publish"]);
    expect(media).toHaveBeenCalledWith("c1", "item-image", {
      expectedMediaReviewRevision: 1,
      status: "approved",
    });
    expect(bulk).toHaveBeenCalledWith([
      {
        candidateId: "c1",
        expectedRevision: 3,
        mediaReviewRevision: 7,
        approveComposerMedia: true,
      },
    ]);
  });

  it("returns why it was not published", async () => {
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [{ candidateId: "c1", status: "failed", errorCode: "X", errorMessage: "السؤال مكرر" }],
      approvedCount: 0,
      failedCount: 1,
    });
    expect(await acceptCandidate(card())).toBe("السؤال مكرر");
  });

  it("names the rule by the code of the refusal, not by its English sentence", async () => {
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [
        {
          candidateId: "c1",
          status: "failed",
          errorCode: "MENTIONS_ISRAEL",
          errorMessage: "Fresh screening has blocking findings",
        },
      ],
      approvedCount: 0,
      failedCount: 1,
    });
    expect(await acceptCandidate(card())).toBe("فيه ذكر إسرائيل، وهذا ممنوع في كل الأسئلة.");
  });

  it("reviews no media for a question accepted before", async () => {
    const media = vi.spyOn(api, "reviewCandidateMedia");
    vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue(published);
    expect(await acceptCandidate(withPicture({ reviewStatus: "approved" }))).toBeNull();
    expect(media).not.toHaveBeenCalled();
  });

  it("throws when the question moved on, and when the network drops", async () => {
    const bulk = vi.spyOn(api, "bulkApproveAndPublishCandidates").mockResolvedValue({
      results: [
        {
          candidateId: "c1",
          status: "failed",
          errorCode: "ConflictException",
          errorMessage: "Candidate changed",
          currentRevision: 5,
        },
      ],
      approvedCount: 0,
      failedCount: 1,
    });
    const stale = await acceptCandidate(card()).catch((error: unknown) => error);
    expect(isStaleDecision(stale)).toBe(true);

    bulk.mockRejectedValue(new Error("Network Error"));
    const offline = await acceptCandidate(card()).catch((error: unknown) => error);
    expect(offline).toBeInstanceOf(Error);
    expect(isStaleDecision(offline)).toBe(false);
  });

  it("turns any other refusal into its reason", async () => {
    vi.spyOn(api, "reviewCandidateMedia").mockRejectedValue(
      httpError(409, { code: "MEDIA_LOCKED", message: "مقفلة" }),
    );
    expect(await acceptCandidate(withPicture())).toBe("مقفلة");
  });
});

describe("rejecting one question", () => {
  const easy = OWNER_REJECT_REASONS.find((reason) => reason.key === "easy")!;

  it("sends the reason and the note", async () => {
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue(card());
    expect(await rejectWithReason(card(), easy, "الكل يعرفها")).toBeNull();
    expect(reject).toHaveBeenCalledWith("c1", {
      expectedRevision: 3,
      reasonCode: "LOW_QUALITY",
      explanation: "سهل",
      note: "الكل يعرفها",
    });
  });

  it("offers to drop a song for good, and only in a question that plays one", async () => {
    expect(rejectReasonsOf(card())).toEqual(OWNER_REJECT_REASONS);
    const heard = card({
      authoring: {
        songSound: {
          answer: "x",
          songs: [
            { title: "عفتني", singer: "ا", source: "library", trackId: 9 },
            { title: "شارة", singer: "", source: "live" },
          ],
        },
      },
    } as never);
    const extra = rejectReasonsOf(heard).slice(OWNER_REJECT_REASONS.length);
    expect(extra.map(({ label }) => label)).toEqual(["لا نستخدم «عفتني» أبد"]);
    const reject = vi.spyOn(api, "rejectCandidate").mockResolvedValue(card());
    await rejectWithReason(heard, extra[0]);
    expect(reject).toHaveBeenCalledWith("c1", {
      expectedRevision: 3,
      reasonCode: "LOW_QUALITY",
      explanation: "بسبب أغنية",
      blockSongs: [9],
    });
  });

  it("reads a revision conflict and a missing question as moved on", () => {
    expect(isStaleDecision(httpError(409, { currentRevision: 4 }))).toBe(true);
    expect(isStaleDecision(httpError(404))).toBe(true);
    expect(isStaleDecision(httpError(409, { message: "x" }))).toBe(false);
    expect(isStaleDecision(httpError(500))).toBe(false);
  });
});
