import { useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import * as api from "@/features/content-engine-review/api";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

/**
 * Owner, 2026-12-17, from production: on the batch cards a picture could not be
 * replaced, and a card with no picture and no clean suggestion sent the owner
 * away to the detail page to upload one. The card itself now changes the
 * picture, through the same routes and checks the detail panel uses.
 */
const suggestion = (name: string) => ({
  title: name,
  downloadUrl: `https://upload.wikimedia.org/${name}.jpg`,
  previewUrl: `https://upload.wikimedia.org/thumb/${name}.jpg`,
});

const pictureCard = (over: {
  candidateId?: string;
  asset?: string | null;
  suggestions?: ReturnType<typeof suggestion>[];
  uploadSupported?: boolean;
  uploadUnsupportedReason?: string | null;
}): ReviewCandidate =>
  ({
    candidateId: over.candidateId ?? "p1",
    reviewStatus: "pending",
    reviewRevision: 2,
    mediaReviewRevision: 7,
    draft: {
      prompt: { ar: "مين هذا اللاعب؟" },
      answerPayload: {
        mode: "multiple_choice",
        options: [{ id: "a", label: { ar: "ميسي" } }],
        correctOptionId: "a",
      },
    },
    mediaPlan: [
      {
        slotKey: "item-image",
        purpose: "gameplay",
        required: true,
        status: over.asset ? "resolved" : "planned",
        ...(over.asset ? { asset: { url: over.asset } } : {}),
        suggestions: over.suggestions ?? [],
      },
    ],
    reviewEligibility: {
      quickReview: {
        eligible: Boolean(over.asset),
        eligibleWithMediaSteps: false,
        reasons: [],
      },
      mediaReadiness: {
        governed: true,
        contractVersion: "1",
        requirementsDigest: "d",
        mediaReviewRevision: 7,
        requiredSlotKeys: ["item-image"],
        slots: [
          {
            slotKey: "item-image",
            purpose: "gameplay",
            required: true,
            mediaType: "image",
            uploadSupported: over.uploadSupported ?? true,
            uploadUnsupportedReason: over.uploadUnsupportedReason ?? null,
          },
        ],
      },
    },
  }) as unknown as ReviewCandidate;

/** The page as it behaves: after a change, the batch reloads the candidate. */
function Page({
  first,
  after,
}: {
  first: ReviewCandidate;
  after: ReviewCandidate;
}) {
  const [candidates, setCandidates] = useState([first]);
  return (
    <BatchQuickReview
      candidates={candidates}
      onChanged={async () => setCandidates([after])}
      onOpenDetail={vi.fn()}
    />
  );
}

const png = () =>
  new File([new Uint8Array(8)], "messi.png", { type: "image/png" });

const fileInput = (card: HTMLElement) =>
  within(card).getByLabelText("ارفع صورة من جهازك") as HTMLInputElement;

afterEach(() => {
  vi.restoreAllMocks();
});

describe("changing a picture on a batch card", () => {
  it("replaces the picture with a suggestion and keeps the card approved", async () => {
    const choose = vi
      .spyOn(api, "chooseCandidateMediaSuggestion")
      .mockResolvedValue({} as never);
    render(
      <Page
        first={pictureCard({
          asset: "/uploads/old.png",
          suggestions: [suggestion("one"), suggestion("two")],
        })}
        after={pictureCard({
          asset: "/uploads/two.png",
          suggestions: [suggestion("one")],
        })}
      />,
    );

    const card = screen.getByTestId("batch-card-p1");
    // Closed until asked: the card stays a card.
    expect(within(card).queryByTestId("batch-card-picture-picker")).toBeNull();
    fireEvent.click(within(card).getByRole("button", { name: "بدّل الصورة" }));
    fireEvent.click(within(card).getByTitle("two"));

    await waitFor(() =>
      expect(card.querySelector("img")).toHaveAttribute(
        "src",
        expect.stringContaining("/uploads/two.png"),
      ),
    );
    expect(choose).toHaveBeenCalledWith("p1", "item-image", {
      expectedMediaReviewRevision: 7,
      downloadUrl: suggestion("two").downloadUrl,
    });
    expect(within(card).queryByTestId("batch-card-picture-picker")).toBeNull();
    expect(screen.getByTestId("button-approve-batch")).toHaveTextContent(
      "انشر الكل (1)",
    );
  });

  it("uploads a file from the device over an existing picture", async () => {
    const attach = vi
      .spyOn(api, "attachCandidateMedia")
      .mockResolvedValue({} as never);
    render(
      <Page
        first={pictureCard({ asset: "/uploads/old.png" })}
        after={pictureCard({ asset: "/uploads/messi.png" })}
      />,
    );

    const card = screen.getByTestId("batch-card-p1");
    fireEvent.click(within(card).getByRole("button", { name: "بدّل الصورة" }));
    expect(fileInput(card).accept).toBe("image/jpeg,image/png,image/webp");
    const file = png();
    fireEvent.change(fileInput(card), { target: { files: [file] } });

    await waitFor(() =>
      expect(card.querySelector("img")).toHaveAttribute(
        "src",
        expect.stringContaining("/uploads/messi.png"),
      ),
    );
    expect(attach).toHaveBeenCalledWith("p1", "item-image", 7, file);
  });

  it("uploads on an empty card with no suggestions, without sending the owner to the details", async () => {
    const attach = vi
      .spyOn(api, "attachCandidateMedia")
      .mockResolvedValue({} as never);
    render(
      <Page
        first={pictureCard({ asset: null })}
        after={pictureCard({ asset: "/uploads/messi.png" })}
      />,
    );

    const card = screen.getByTestId("batch-card-p1");
    expect(within(card).queryByText(/افتح التفاصيل/)).toBeNull();
    const file = png();
    fireEvent.change(fileInput(card), { target: { files: [file] } });

    await waitFor(() =>
      expect(attach).toHaveBeenCalledWith("p1", "item-image", 7, file),
    );
    await waitFor(() =>
      expect(card.querySelector("img")).toHaveAttribute(
        "src",
        expect.stringContaining("/uploads/messi.png"),
      ),
    );
  });

  it("refuses a file the server would refuse, before sending it", () => {
    const attach = vi.spyOn(api, "attachCandidateMedia");
    render(
      <Page
        first={pictureCard({ asset: null })}
        after={pictureCard({ asset: null })}
      />,
    );

    const card = screen.getByTestId("batch-card-p1");
    const gif = new File([new Uint8Array(8)], "x.gif", { type: "image/gif" });
    fireEvent.change(fileInput(card), { target: { files: [gif] } });

    expect(attach).not.toHaveBeenCalled();
    expect(
      within(card).getByTestId("batch-card-picture-error"),
    ).toHaveTextContent("JPG أو PNG أو WEBP");
  });

  it("says in Arabic why the server refused, on the card", async () => {
    vi.spyOn(api, "attachCandidateMedia").mockRejectedValue({
      response: {
        status: 409,
        data: {
          code: "MEDIA_REVISION_CONFLICT",
          message: "Candidate media changed",
        },
      },
    });
    const onChanged = vi.fn();
    render(
      <BatchQuickReview
        candidates={[pictureCard({ asset: null })]}
        onChanged={onChanged}
        onOpenDetail={vi.fn()}
      />,
    );

    const card = screen.getByTestId("batch-card-p1");
    fireEvent.change(fileInput(card), { target: { files: [png()] } });

    expect(
      await within(card).findByTestId("batch-card-picture-error"),
    ).toHaveTextContent("حدّث الصفحة");
    expect(onChanged).not.toHaveBeenCalled();
  });

  it("shows the slot's reason instead of the upload when the contract refuses uploads", () => {
    render(
      <BatchQuickReview
        candidates={[
          pictureCard({
            asset: null,
            suggestions: [suggestion("one")],
            uploadSupported: false,
            uploadUnsupportedReason: "UPLOAD_NOT_ACCEPTED",
          }),
        ]}
        onChanged={vi.fn()}
        onOpenDetail={vi.fn()}
      />,
    );

    const card = screen.getByTestId("batch-card-p1");
    expect(within(card).queryByLabelText("ارفع صورة من جهازك")).toBeNull();
    expect(
      within(card).getByTestId("batch-card-upload-unsupported"),
    ).toHaveTextContent("هذه الخانة لا تقبل الرفع اليدوي.");
    // The suggestions are still on offer.
    expect(within(card).getByTitle("one")).toBeInTheDocument();
  });
});
