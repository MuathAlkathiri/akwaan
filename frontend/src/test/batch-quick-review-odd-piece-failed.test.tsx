import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

const makeOddPieceCandidate = (
  overrides: Partial<ReviewCandidate> = {},
): ReviewCandidate =>
  ({
    candidateId: overrides.candidateId ?? "odd-1",
    reviewStatus: "pending",
    reviewRevision: 0,
    job: {
      id: "job-1",
      mechanicKey: "odd-piece",
      worldKey: "cars",
      scopeKey: "american-cars",
      status: "awaiting_review",
    },
    draft: {
      mechanicKey: "odd-piece",
      prompt: { ar: "وين القطعة الدخيلة في فورد F-150؟" },
      answerPayload: { mode: "odd_piece" },
    },
    reviewEligibility: {
      quickReview: {
        eligible: false,
        reasons: ["القطعة المطلوبة غير واضحة في الصورة"],
      },
    },
    ...overrides,
  }) as unknown as ReviewCandidate;

describe("BatchQuickReview — broken odd-piece cards", () => {
  it("renders a failed odd-piece card as broken with Arabic reason, hides raw photo, excludes it from waiting count, and keeps reject button", () => {
    const brokenMask = makeOddPieceCandidate({
      candidateId: "odd-mask",
      mediaPlan: [
        {
          slotKey: "original-image",
          purpose: "gameplay",
          required: true,
          status: "resolved",
          asset: { url: "/uploads/wrong-manila-museum.jpg" },
        },
        {
          slotKey: "modified-image",
          purpose: "gameplay",
          required: true,
          status: "failed",
          failureReason: "MASK_AREA_TOO_SMALL",
        },
      ],
    });

    const brokenNoPhoto = makeOddPieceCandidate({
      candidateId: "odd-nophoto",
      mediaPlan: [
        {
          slotKey: "original-image",
          purpose: "gameplay",
          required: true,
          status: "failed",
          failureReason: "ODD_PIECE_NO_MATCHING_PHOTO",
        },
      ],
    });

    const brokenEdit = makeOddPieceCandidate({
      candidateId: "odd-edit",
      mediaPlan: [
        {
          slotKey: "original-image",
          purpose: "gameplay",
          required: true,
          status: "resolved",
          asset: { url: "/uploads/camaro.jpg" },
        },
        {
          slotKey: "modified-image",
          purpose: "gameplay",
          required: true,
          status: "failed",
          failureReason: "IMAGE_EDIT_HTTP_ERROR",
        },
      ],
    });

    render(
      <BatchQuickReview
        candidates={[brokenMask, brokenNoPhoto, brokenEdit]}
        onChanged={vi.fn()}
        onOpenDetail={vi.fn()}
      />,
    );

    // Header must NOT count broken cards under "يحتاج صورة أو صوت أو مراجعة تفصيلية"
    const section = screen.getByTestId("batch-quick-review");
    expect(within(section).queryByText(/يحتاج صورة أو صوت أو مراجعة تفصيلية/)).toBeNull();
    expect(within(section).getByText(/3 فشل تجهيز صورته/)).toBeInTheDocument();

    // Card 1: MASK_AREA_TOO_SMALL — shows failed banner, not raw photo or generic mechanic line
    const maskCard = screen.getByTestId("batch-card-odd-mask");
    expect(maskCard).toHaveAttribute("data-media-failed", "true");
    expect(maskCard.querySelector("img")).toBeNull();
    expect(within(maskCard).getByTestId("batch-card-media-failed")).toHaveTextContent(
      "القطعة المطلوبة غير واضحة في الصورة",
    );
    expect(within(maskCard).queryByText(/تتطلب الميكانيكية مراجعة تفصيلية/)).toBeNull();

    // Card 2: ODD_PIECE_NO_MATCHING_PHOTO — shows Arabic reason, not "ما فيه صورة. اختر وحدة"
    const noPhotoCard = screen.getByTestId("batch-card-odd-nophoto");
    expect(within(noPhotoCard).getByTestId("batch-card-media-failed")).toHaveTextContent(
      "ما لقينا صورة مطابقة للسيارة المطلوبة",
    );
    expect(within(noPhotoCard).queryByText(/ما فيه صورة/)).toBeNull();

    // Card 3: IMAGE_EDIT_HTTP_ERROR
    const editCard = screen.getByTestId("batch-card-odd-edit");
    expect(within(editCard).getByTestId("batch-card-media-failed")).toHaveTextContent(
      "فشل تعديل الصورة عند المزوّد",
    );

    // Reject button still works and moves the card into "للرفض"
    fireEvent.click(within(maskCard).getByRole("button", { name: /رفض/ }));
    fireEvent.click(within(maskCard).getByRole("button", { name: "غامض" }));
    expect(within(section).getByText(/1 للرفض/)).toBeInTheDocument();
    expect(within(section).getByText(/2 فشل تجهيز صورته/)).toBeInTheDocument();
  });

  it("maps SEGMENTATION_FAILED and IMAGE_EDIT_FAILED to Arabic provider failure labels", () => {
    const segFailed = makeOddPieceCandidate({
      candidateId: "odd-seg-failed",
      mediaPlan: [
        {
          slotKey: "modified-image",
          purpose: "gameplay",
          required: true,
          status: "failed",
          failureReason: "SEGMENTATION_FAILED",
        },
      ],
    });
    const editFailed = makeOddPieceCandidate({
      candidateId: "odd-edit-failed",
      mediaPlan: [
        {
          slotKey: "modified-image",
          purpose: "gameplay",
          required: true,
          status: "failed",
          failureReason: "IMAGE_EDIT_FAILED",
        },
      ],
    });

    render(
      <BatchQuickReview
        candidates={[segFailed, editFailed]}
        onChanged={vi.fn()}
        onOpenDetail={vi.fn()}
      />,
    );

    expect(
      within(screen.getByTestId("batch-card-odd-seg-failed")).getByTestId("batch-card-media-failed"),
    ).toHaveTextContent("فشل تحديد القطعة عند المزوّد");
    expect(
      within(screen.getByTestId("batch-card-odd-edit-failed")).getByTestId("batch-card-media-failed"),
    ).toHaveTextContent("فشل تعديل الصورة عند المزوّد");
  });
});
