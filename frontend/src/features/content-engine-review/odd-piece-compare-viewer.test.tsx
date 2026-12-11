import { fireEvent, render, screen, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { CandidateMediaPanel } from "./candidate-media-panel";
import { OddPieceCompareViewer } from "./odd-piece-compare-viewer";
import type {
  CandidateMediaReadiness,
  CandidateMediaSlot,
  ReviewCandidate,
} from "./types";

const ORIGINAL_URL = `/uploads/world-content/content-items/engine-${"a".repeat(64)}.png`;
const MODIFIED_URL = `/uploads/world-content/content-items/engine-${"b".repeat(64)}.png`;

function makeSlot(
  slotKey: "original-image" | "modified-image",
  overrides: Partial<CandidateMediaSlot> = {},
): CandidateMediaSlot {
  return {
    slotKey,
    purpose: "gameplay",
    required: true,
    status: "resolved",
    asset: {
      url: slotKey === "original-image" ? ORIGINAL_URL : MODIFIED_URL,
      mimetype: "image/png",
      width: 1200,
      height: 800,
    },
    provenance: {
      acquisition: slotKey === "original-image" ? "retrieve" : "edit",
      provider: slotKey === "original-image" ? "wikimedia" : "image-edit",
    },
    rights: { status: "CLEARED", source: "media-rights" },
    review: null,
    ...overrides,
  };
}

function makeOddPieceCandidate(
  overrides: Partial<ReviewCandidate> = {},
): ReviewCandidate {
  const readiness: CandidateMediaReadiness = {
    governed: true,
    slots: [
      {
        slotKey: "original-image",
        purpose: "gameplay",
        required: true,
        mediaType: "image",
        uploadSupported: false,
        uploadUnsupportedReason: "ODD_PIECE_V2_IMAGE_FIELDS_NOT_SUPPORTED",
      },
      {
        slotKey: "modified-image",
        purpose: "gameplay",
        required: true,
        mediaType: "image",
        uploadSupported: false,
        uploadUnsupportedReason: "ODD_PIECE_V2_IMAGE_FIELDS_NOT_SUPPORTED",
      },
    ],
    contractVersion: "media-contract-v1",
    requirementsDigest: "d".repeat(64),
    mediaReviewRevision: 1,
    requiredSlotKeys: ["original-image", "modified-image"],
    ready: false,
    blockers: [],
    warnings: [],
  };

  return {
    id: "id-odd-1",
    candidateId: "odd-1",
    jobId: "job-odd-1",
    status: "awaiting_review",
    reviewStatus: "pending",
    reviewRevision: 1,
    draft: {
      prompt: { ar: "حدد القطعة الدخيلة في هذه السيارة" },
      answerPayload: { mode: "odd_piece" },
      mechanicPayload: {
        variant: "odd-piece",
        version: 2,
        difficulty: "medium",
        targetVehicleLabel: "BMW M4 G82",
        intruderVehicleLabel: "Mercedes-AMG C63 W206",
        intruderPartLabel: "المصباح الأمامي",
        originalImage: { width: 1200, height: 800 },
        modifiedImage: { width: 1200, height: 800 },
        hotspot: {
          polygon: [
            { x: 0.4, y: 0.4 },
            { x: 0.6, y: 0.4 },
            { x: 0.6, y: 0.6 },
            { x: 0.4, y: 0.6 },
          ],
          tolerance: 0.02,
        },
      },
    } as ReviewCandidate["draft"],
    authoring: null,
    factualClaims: [],
    findings: [],
    factVerification: null,
    qualityEvaluation: null,
    compatibilityEvaluation: null,
    humanAssessment: null,
    reviewDecision: null,
    reviewEvents: [],
    publishedContentItemId: null,
    mediaPlan: [makeSlot("original-image"), makeSlot("modified-image")],
    mediaReviewRevision: 1,
    mediaEvents: [],
    job: {
      id: "job-odd-1",
      mechanicKey: "odd-piece",
      worldKey: "cars",
      scopeKey: "sports-cars",
      status: "awaiting_review",
    },
    reviewEligibility: {
      assessmentCurrent: true,
      assessmentStale: false,
      evidenceCount: 0,
      requiresFactualOverride: false,
      allowedFactualOverrideCodes: [],
      canApprove: false,
      canCreateDraft: false,
      approvalBlockers: [],
      mediaReadiness: readiness,
    },
    ...overrides,
  };
}

describe("OddPieceCompareViewer", () => {
  it("renders both original and modified images with vehicle labels, dimensions match badge, and native aspect ratio", () => {
    render(<OddPieceCompareViewer candidate={makeOddPieceCandidate()} />);

    const viewer = screen.getByTestId("odd-piece-compare-viewer");
    expect(viewer).toHaveAttribute("dir", "rtl");

    const modifiedImg = screen.getByTestId(
      "odd-piece-modified-img",
    ) as HTMLImageElement;
    const originalImg = screen.getByTestId(
      "odd-piece-original-img",
    ) as HTMLImageElement;

    expect(modifiedImg.src).toContain(MODIFIED_URL.replace(/^\//, ""));
    expect(originalImg.src).toContain(ORIGINAL_URL.replace(/^\//, ""));

    // §30.22 Invariant 3: native aspect ratio preserved, never object-cover
    expect(modifiedImg.className).toContain("w-full");
    expect(modifiedImg.className).toContain("h-auto");
    expect(modifiedImg.className).not.toMatch(/object-cover/);
    expect(originalImg.className).toContain("w-full");
    expect(originalImg.className).toContain("h-auto");
    expect(originalImg.className).not.toMatch(/object-cover/);

    expect(screen.getByTestId("odd-piece-target-vehicle")).toHaveTextContent(
      "BMW M4 G82",
    );
    expect(screen.getByTestId("odd-piece-intruder-vehicle")).toHaveTextContent(
      "Mercedes-AMG C63 W206",
    );
    expect(screen.getByTestId("odd-piece-intruder-part")).toHaveTextContent(
      "المصباح الأمامي",
    );
    expect(screen.getByTestId("odd-piece-difficulty")).toHaveTextContent("متوسط");

    const badge = screen.getByTestId("odd-piece-dimensions-badge");
    expect(badge).toHaveAttribute("data-status", "match");
    expect(badge).toHaveTextContent("1200×800");
  });

  it("switches between slider, toggle, and side-by-side modes", () => {
    render(<OddPieceCompareViewer candidate={makeOddPieceCandidate()} />);

    // Default: slider mode
    expect(screen.getByTestId("odd-piece-slider-view")).toBeInTheDocument();
    const slider = screen.getByTestId(
      "odd-piece-slider-input",
    ) as HTMLInputElement;
    expect(slider.value).toBe("50");

    fireEvent.change(slider, { target: { value: "75" } });
    expect(slider.value).toBe("75");
    expect(screen.getByTestId("odd-piece-original-clip")).toHaveStyle({
      clipPath: "inset(0 25% 0 0)",
    });

    // Switch to toggle mode
    fireEvent.click(screen.getByTestId("odd-piece-mode-toggle"));
    expect(screen.getByTestId("odd-piece-toggle-view")).toBeInTheDocument();
    expect(screen.getByTestId("odd-piece-modified-img")).toBeInTheDocument();
    expect(
      screen.queryByTestId("odd-piece-original-img"),
    ).not.toBeInTheDocument();

    fireEvent.click(screen.getByTestId("odd-piece-toggle-switch"));
    expect(screen.getByTestId("odd-piece-original-img")).toBeInTheDocument();
    expect(
      screen.queryByTestId("odd-piece-modified-img"),
    ).not.toBeInTheDocument();

    // Switch to side-by-side mode
    fireEvent.click(screen.getByTestId("odd-piece-mode-side-by-side"));
    const sideBySide = screen.getByTestId("odd-piece-side-by-side-view");
    expect(
      within(sideBySide).getByTestId("odd-piece-modified-img"),
    ).toBeInTheDocument();
    expect(
      within(sideBySide).getByTestId("odd-piece-original-img"),
    ).toBeInTheDocument();
  });

  it("renders the SVG hotspot polygon by default and toggles it off and on", () => {
    render(<OddPieceCompareViewer candidate={makeOddPieceCandidate()} />);

    const overlay = screen.getByTestId("odd-piece-hotspot-overlay");
    expect(overlay).toHaveAttribute("viewBox", "0 0 100 100");
    expect(overlay).toHaveAttribute("preserveAspectRatio", "none");

    const polygon = screen.getByTestId("odd-piece-hotspot-polygon");
    expect(polygon.getAttribute("points")).toBe(
      "40.00,40.00 60.00,40.00 60.00,60.00 40.00,60.00",
    );

    const toggleBtn = screen.getByTestId("odd-piece-hotspot-toggle");
    expect(toggleBtn).toHaveTextContent("إخفاء منطقة التعديل");

    fireEvent.click(toggleBtn);
    expect(
      screen.queryByTestId("odd-piece-hotspot-overlay"),
    ).not.toBeInTheDocument();
    expect(toggleBtn).toHaveTextContent("إظهار منطقة التعديل");

    fireEvent.click(toggleBtn);
    expect(screen.getByTestId("odd-piece-hotspot-overlay")).toBeInTheDocument();
    expect(toggleBtn).toHaveTextContent("إخفاء منطقة التعديل");
  });

  it("draws the second answer area of a paired part", () => {
    const base = makeOddPieceCandidate();
    const payload = (base.draft as { mechanicPayload: Record<string, unknown> })
      .mechanicPayload;
    const candidate = {
      ...base,
      draft: {
        ...base.draft,
        mechanicPayload: {
          ...payload,
          hotspot: {
            ...(payload.hotspot as object),
            secondaryPolygon: [
              { x: 0.7, y: 0.4 },
              { x: 0.9, y: 0.4 },
              { x: 0.9, y: 0.6 },
              { x: 0.7, y: 0.6 },
            ],
          },
        },
      },
    } as ReviewCandidate;
    render(<OddPieceCompareViewer candidate={candidate} />);
    expect(
      screen.getByTestId("odd-piece-hotspot-polygon-secondary").getAttribute("points"),
    ).toBe("70.00,40.00 90.00,40.00 90.00,60.00 70.00,60.00");
  });

  it("shows a dimension mismatch warning when widths or heights differ", () => {
    const mismatched = makeOddPieceCandidate({
      mediaPlan: [
        makeSlot("original-image", {
          asset: { url: ORIGINAL_URL, width: 1200, height: 800 },
        }),
        makeSlot("modified-image", {
          asset: { url: MODIFIED_URL, width: 1024, height: 768 },
        }),
      ],
    });

    render(<OddPieceCompareViewer candidate={mismatched} />);

    const badge = screen.getByTestId("odd-piece-dimensions-badge");
    expect(badge).toHaveAttribute("data-status", "mismatch");
    expect(badge).toHaveTextContent("1200×800");
    expect(badge).toHaveTextContent("1024×768");
  });

  it("renders gracefully with a missing-twin note when only one image is resolved", () => {
    const onlyModified = makeOddPieceCandidate({
      mediaPlan: [
        makeSlot("original-image", { status: "planned", asset: null }),
        makeSlot("modified-image"),
      ],
    });

    render(<OddPieceCompareViewer candidate={onlyModified} />);

    expect(screen.getByTestId("odd-piece-single-preview")).toBeInTheDocument();
    expect(screen.getByTestId("odd-piece-missing-twin-note")).toHaveTextContent(
      "الصورة الأصلية غير متوفرة بعد",
    );
    expect(screen.getByTestId("odd-piece-modified-img")).toBeInTheDocument();
    expect(screen.getByTestId("odd-piece-hotspot-overlay")).toBeInTheDocument();
    expect(
      screen.queryByTestId("odd-piece-mode-slider"),
    ).not.toBeInTheDocument();
  });

  it("mounts inside CandidateMediaPanel for odd-piece candidates and stays absent for non-odd-piece candidates", () => {
    const client = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });

    const { rerender } = render(
      <QueryClientProvider client={client}>
        <CandidateMediaPanel candidate={makeOddPieceCandidate()} />
      </QueryClientProvider>,
    );

    expect(screen.getByTestId("odd-piece-compare-viewer")).toBeInTheDocument();

    const ekshifniCandidate = makeOddPieceCandidate({
      job: {
        id: "job-ek-1",
        mechanicKey: "ekshifni",
        worldKey: "celebrities",
        scopeKey: "arab-media-stars",
        status: "awaiting_review",
      },
      draft: {
        prompt: { ar: "من هذه الشخصية؟" },
      } as ReviewCandidate["draft"],
      mediaPlan: [
        {
          slotKey: "subject-image",
          purpose: "gameplay",
          required: true,
          status: "resolved",
          asset: { url: ORIGINAL_URL, width: 600, height: 600 },
        },
      ],
      reviewEligibility: {
        assessmentCurrent: true,
        assessmentStale: false,
        evidenceCount: 0,
        requiresFactualOverride: false,
        allowedFactualOverrideCodes: [],
        canApprove: false,
        canCreateDraft: false,
        approvalBlockers: [],
        mediaReadiness: {
          governed: true,
          slots: [
            {
              slotKey: "subject-image",
              purpose: "gameplay",
              required: true,
              mediaType: "image",
              uploadSupported: true,
              uploadUnsupportedReason: null,
            },
          ],
          contractVersion: "media-contract-v1",
          requirementsDigest: "e".repeat(64),
          mediaReviewRevision: 1,
          requiredSlotKeys: ["subject-image"],
          ready: true,
          blockers: [],
          warnings: [],
        },
      },
    });

    rerender(
      <QueryClientProvider client={client}>
        <CandidateMediaPanel candidate={ekshifniCandidate} />
      </QueryClientProvider>,
    );

    expect(
      screen.queryByTestId("odd-piece-compare-viewer"),
    ).not.toBeInTheDocument();
  });
});
