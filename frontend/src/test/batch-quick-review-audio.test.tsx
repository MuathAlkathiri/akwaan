import { describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { audioClipToWav } from "@/features/content-engine-review/audio-clip-to-wav";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

vi.mock("@/features/content-engine-review/audio-clip-to-wav", () => ({
  audioClipToWav: vi.fn(),
}));

/**
 * Overwatch sound questions (D-130), 2026-12-06: the batch screen drew each
 * wiki clip as a broken picture, so nothing played and nothing could be
 * picked. A sound question's clip plays where a picture would show.
 */
const clip = (name: string) => ({
  title: `${name}.ogg`,
  mediaType: "audio" as const,
  downloadUrl: `https://static.wikia.nocookie.net/overwatch/${name}.ogg`,
  previewUrl: `https://static.wikia.nocookie.net/overwatch/${name}.ogg`,
});

const soundCard = (over: Record<string, unknown>): ReviewCandidate =>
  ({
    candidateId: "s1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 4,
    draft: {
      prompt: { ar: "صوت مين هذا؟" },
      answerPayload: {
        mode: "multiple_choice",
        options: [{ id: "a", label: { ar: "Tracer" } }],
        correctOptionId: "a",
      },
    },
    ...over,
  }) as unknown as ReviewCandidate;

const show = (candidates: ReviewCandidate[], onChanged = vi.fn()) =>
  render(
    <BatchQuickReview
      candidates={candidates}
      onChanged={onChanged}
      onOpenDetail={vi.fn()}
    />,
  );

describe("a sound question on the batch screen", () => {
  it("lists the wiki clips as players, not pictures", () => {
    show([
      soundCard({
        mediaPlan: [
          {
            slotKey: "item-audio",
            purpose: "gameplay",
            required: true,
            status: "planned",
            suggestions: [clip("Tracer_1"), clip("Tracer_2")],
          },
        ],
      }),
    ]);

    const card = screen.getByTestId("batch-card-s1");
    expect(card.querySelector("img")).toBeNull();
    expect(within(card).queryByText(/ما فيه صورة/)).toBeNull();
    expect(within(card).getByText(/ما فيه صوت/)).toBeInTheDocument();
    // Played through a no-referrer fetch, never a hotlinked <audio src>.
    expect(card.querySelectorAll("audio")).toHaveLength(0);
    expect(
      within(card).getByRole("button", { name: `اسمع ${clip("Tracer_1").title}` }),
    ).toBeInTheDocument();
    expect(
      within(card).getAllByRole("button", { name: "استخدم هذا الصوت" }),
    ).toHaveLength(2);
  });

  it("uploads the chosen clip as WAV from this browser", async () => {
    const api = await import("@/features/content-engine-review/api");
    const wav = new File([new Uint8Array(4)], "Tracer_2.wav", {
      type: "audio/wav",
    });
    vi.mocked(audioClipToWav).mockResolvedValue(wav);
    const attach = vi
      .spyOn(api, "attachCandidateMedia")
      .mockResolvedValue({} as never);
    const onChanged = vi.fn();
    show(
      [
        soundCard({
          mediaPlan: [
            {
              slotKey: "item-audio",
              purpose: "gameplay",
              required: true,
              status: "planned",
              suggestions: [clip("Tracer_1"), clip("Tracer_2")],
            },
          ],
        }),
      ],
      onChanged,
    );

    const card = screen.getByTestId("batch-card-s1");
    fireEvent.click(
      within(card).getAllByRole("button", { name: "استخدم هذا الصوت" })[1],
    );

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(audioClipToWav).toHaveBeenCalledWith(
      clip("Tracer_2").downloadUrl,
      "Tracer_2.ogg",
    );
    expect(attach).toHaveBeenCalledWith(
      "s1",
      "item-audio",
      4,
      wav,
      clip("Tracer_2").downloadUrl,
    );
  });

  it("plays the attached clip where the picture would be", () => {
    show([
      soundCard({
        mediaPlan: [
          {
            slotKey: "item-audio",
            purpose: "gameplay",
            required: true,
            status: "resolved",
            asset: { url: "/uploads/tracer.wav", mimetype: "audio/wav" },
          },
        ],
      }),
    ]);

    const card = screen.getByTestId("batch-card-s1");
    expect(card.querySelector("img")).toBeNull();
    expect(within(card).getByTestId("batch-card-audio")).toHaveAttribute(
      "src",
      expect.stringContaining("/uploads/tracer.wav"),
    );
  });

  it("attaches a MyInstants audio clip through chooseCandidateMediaSuggestion without browser decoding", async () => {
    const api = await import("@/features/content-engine-review/api");
    vi.mocked(audioClipToWav).mockClear();
    const chooseSuggestion = vi
      .spyOn(api, "chooseCandidateMediaSuggestion")
      .mockResolvedValue({} as never);
    const onChanged = vi.fn();
    show(
      [
        soundCard({
          mediaPlan: [
            {
              slotKey: "item-audio",
              purpose: "gameplay",
              required: true,
              status: "planned",
              suggestions: [
                {
                  provider: "myinstants",
                  title: "Zoro Oni Giri",
                  mediaType: "audio" as const,
                  downloadUrl:
                    "https://www.myinstants.com/media/sounds/zoro-onigiri.mp3",
                  previewUrl:
                    "https://www.myinstants.com/media/sounds/zoro-onigiri.mp3",
                },
              ],
            },
          ],
        }),
      ],
      onChanged,
    );

    const card = screen.getByTestId("batch-card-s1");
    fireEvent.click(
      within(card).getByRole("button", { name: "استخدم هذا الصوت" }),
    );

    await waitFor(() => expect(onChanged).toHaveBeenCalled());
    expect(audioClipToWav).not.toHaveBeenCalled();
    expect(chooseSuggestion).toHaveBeenCalledWith("s1", "item-audio", {
      expectedMediaReviewRevision: 4,
      downloadUrl: "https://www.myinstants.com/media/sounds/zoro-onigiri.mp3",
    });
  });
});
