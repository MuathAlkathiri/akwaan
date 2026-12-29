import type { ReviewCandidate } from "./types";

/**
 * What «جودة ضعيفة» meant (owner, 2026-12-05). Three in four video-games
 * rejections carried that one code and no note, so nobody could tell a
 * missing picture from a boring question. One press records the detail in the
 * rejection's existing explanation; the reason code stays LOW_QUALITY.
 */
export const QUALITY_DETAILS = [
  "بدون صورة",
  "سهل ينحل",
  "غامض",
  "ممل",
  "الفكرة مكررة",
] as const;

export type QualityDetail = (typeof QUALITY_DETAILS)[number];

/** The body of a rejection, with the detail and the owner's note only when given. */
export function rejectionBody(
  expectedRevision: number,
  reasonCode: string,
  detail?: string | null,
  note?: string | null,
  blockSongs?: readonly number[],
): {
  expectedRevision: number;
  reasonCode: string;
  explanation?: string;
  note?: string;
  blockSongs?: readonly number[];
} {
  const explanation = reasonCode === "LOW_QUALITY" ? detail?.trim() : undefined;
  const words = note?.trim();
  return {
    expectedRevision,
    reasonCode,
    ...(explanation ? { explanation } : {}),
    ...(words ? { note: words } : {}),
    ...(blockSongs?.length ? { blockSongs } : {}),
  };
}

/**
 * The reasons the owner rejects with, one tap each (owner, 2026-12-16; «سهل»
 * added 2026-12-22). «ممل», «غامض» and «سهل» teach the next batch.
 * They are recorded under the existing codes, through `rejectionBody`, so the
 * record reads the same as a rejection from the detailed page. The detailed
 * page keeps its full list for audits.
 */
export interface OwnerRejectReason {
  key: string;
  label: string;
  reasonCode: string;
  detail: string | null;
  /** The question goes because of this song, and the song with it. */
  blockSongs?: readonly number[];
}

export const OWNER_REJECT_REASONS: readonly OwnerRejectReason[] = [
  { key: "duplicate", label: "مكرر", reasonCode: "DUPLICATE", detail: null },
  { key: "boring", label: "ممل", reasonCode: "LOW_QUALITY", detail: "ممل" },
  { key: "ambiguous", label: "غامض", reasonCode: "LOW_QUALITY", detail: "غامض" },
  { key: "easy", label: "سهل", reasonCode: "LOW_QUALITY", detail: "سهل" },
  { key: "wrong", label: "معلومة غلط", reasonCode: "FACTUAL_ERROR", detail: null },
];

/**
 * The owner's reasons for one question. A question that plays songs can also
 * go because of one of them: that song is then never used again.
 */
export function rejectReasonsOf(candidate: Pick<ReviewCandidate, "authoring"> | undefined): readonly OwnerRejectReason[] {
  const track = candidate?.authoring?.audioIntent?.songTrack;
  const songs = [
    ...(candidate?.authoring?.songSound?.songs ?? []),
    ...(track ? [{ trackId: track.trackId, title: track.trackName }] : []),
  ];
  return [
    ...OWNER_REJECT_REASONS,
    ...songs.flatMap(({ trackId, title }) =>
      trackId
        ? [
            {
              key: `song-${trackId}`,
              label: `لا نستخدم «${title}» أبد`,
              reasonCode: "LOW_QUALITY",
              detail: "بسبب أغنية",
              blockSongs: [trackId],
            },
          ]
        : [],
    ),
  ];
}

/** Cards marked for rejection: candidate id → the reason tapped. */
export type RejectMarks = ReadonlyMap<string, OwnerRejectReason>;
