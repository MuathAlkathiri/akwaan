import { describe, expect, it } from "vitest";
import type { ReviewCandidate } from "@/features/content-engine-review/types";
import { voiceReviewQueue } from "@/features/content-engine-review/voice-clip-review-queue";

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

const clip = (n: number) => ({
  videoId: `v${n}`,
  downloadUrl: youtube(`v${n}`).downloadUrl,
  rank: n,
  startSeconds: 12,
  seconds: 8,
  audioUrl: `/uploads/clip-${n}.mp3`,
});

const candidate = (
  id: string,
  slot: Record<string, unknown>,
  over: Record<string, unknown> = {},
): ReviewCandidate =>
  ({
    candidateId: id,
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 0,
    publishedContentItemId: null,
    mediaPlan: [
      {
        slotKey: "item-audio",
        purpose: "gameplay",
        required: true,
        status: "planned",
        voiceClip: true,
        suggestions: [youtube("a")],
        ...slot,
      },
    ],
    ...over,
  }) as unknown as ReviewCandidate;

const ids = (candidates: ReviewCandidate[]) =>
  voiceReviewQueue(candidates).map((item) => [item.candidate.candidateId, item.state]);

describe("voiceReviewQueue", () => {
  it("orders ready, then preparing, then manual, keeping order within a group", () => {
    const finished = { finishedAt: "2026-12-18T10:00:00Z", notes: [] };
    expect(
      ids([
        candidate("manual-1", { preparation: finished }),
        candidate("preparing-1", {}),
        candidate("ready-1", { preparedClips: [clip(0)] }),
        candidate("preparing-2", { preparedClips: [], preparation: null }),
        candidate("ready-2", { preparedClips: [clip(0), clip(1)], preparation: finished }),
        candidate("manual-2", { preparedClips: [], preparation: finished }),
      ]),
    ).toEqual([
      ["ready-1", "ready"],
      ["ready-2", "ready"],
      ["preparing-1", "preparing"],
      ["preparing-2", "preparing"],
      ["manual-1", "manual"],
      ["manual-2", "manual"],
    ]);
  });

  it("returns the voice slot with each item", () => {
    const [item] = voiceReviewQueue([candidate("c1", { preparedClips: [clip(0)] })]);
    expect(item.slot.slotKey).toBe("item-audio");
  });

  it("leaves out slots that already have a sound, or wait for a chosen fetch", () => {
    expect(
      ids([
        candidate("with-asset", {
          status: "resolved",
          asset: { url: "/uploads/x.wav", mimetype: "audio/wav" },
          preparedClips: [clip(0)],
        }),
        candidate("chosen", {
          pendingFetch: {
            provider: "youtube",
            downloadUrl: youtube("a").downloadUrl,
            title: "video a",
            chosenAt: "2026-12-18T10:00:00Z",
          },
        }),
        candidate("open", {}),
      ]),
    ).toEqual([["open", "preparing"]]);
  });

  it("leaves out slots with no YouTube result", () => {
    expect(
      ids([
        candidate("wiki", {
          suggestions: [{ ...youtube("a"), provider: "fandom" }],
        }),
        candidate("none", { suggestions: [] }),
      ]),
    ).toEqual([]);
  });

  it("leaves out YouTube slots the server does not mark as a voice line", () => {
    expect(
      ids([
        candidate("game-sound", { voiceClip: undefined }),
        candidate("marked-false", { voiceClip: false }),
        candidate("voice", {}),
      ]),
    ).toEqual([["voice", "preparing"]]);
  });

  it("leaves out decided and published candidates", () => {
    expect(
      ids([
        candidate("approved", {}, { reviewStatus: "approved" }),
        candidate("rejected", {}, { reviewStatus: "rejected" }),
        candidate("published", {}, { publishedContentItemId: "item-1" }),
        candidate("open", {}),
      ]),
    ).toEqual([["open", "preparing"]]);
  });
});
