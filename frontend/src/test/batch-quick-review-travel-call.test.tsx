import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { BatchQuickReview } from "@/features/content-engine-review/batch-quick-review";
import type { ReviewCandidate } from "@/features/content-engine-review/types";

const map = vi.fn((_props: Record<string, unknown>) => <div data-testid="map" />);
vi.mock("@/features/live-game-session/components/travel-call-map", () => ({
  TravelCallMap: (props: Record<string, unknown>) => map(props),
}));

const ARTICLE = "https://en.wikipedia.org/wiki/Mount_Fuji";

/**
 * رسالة من المسافر from the engine (2026-12-23): the owner does not know
 * geography, so the card shows the point on the game's own map beside
 * everything the players will meet.
 */
const place = (visualCheck: Record<string, unknown> = { status: "clear" }): ReviewCandidate =>
  ({
    candidateId: "p1",
    reviewStatus: "pending",
    reviewRevision: 0,
    mediaReviewRevision: 1,
    authoring: { travelCallPlace: { article: ARTICLE } },
    mediaPlan: [
      {
        slotKey: "place-photo",
        purpose: "gameplay",
        required: true,
        status: "resolved",
        asset: { url: "https://cdn.example/fuji.jpg" },
        provenance: {
          acquisition: "retrieve",
          provider: "wikimedia-commons",
          licenceNote: "CC BY-SA 4.0 — by Someone — via wikimedia-commons",
        },
        visualCheck,
      },
    ],
    draft: {
      prompt: { ar: "وين هذا المكان؟" },
      answerPayload: { mode: "travel_call" },
      mechanicPayload: {
        variant: "travel-call",
        mapKey: "east-asia",
        placeName: { ar: "جبل فوجي", en: "Mount Fuji" },
        country: { ar: "اليابان", en: "Japan" },
        lat: 35.36,
        lng: 138.73,
        forbidden: [
          { label: "فوجي", forms: ["فوجي", "Fuji"] },
          { label: "اليابان", forms: ["اليابان", "Japan"] },
          { label: "بركان", forms: ["بركان"] },
        ],
        clues: [{ ar: "الصعب" }, { ar: "الوسط" }, { ar: "السهل" }],
      },
    },
  }) as unknown as ReviewCandidate;

const show = (candidate: ReviewCandidate) => {
  render(<BatchQuickReview candidates={[candidate]} onChanged={vi.fn()} onOpenDetail={vi.fn()} />);
  return within(screen.getByTestId("batch-card-p1"));
};

describe("a رسالة من المسافر candidate on the batch screen", () => {
  beforeEach(() => {
    map.mockClear();
  });

  it("shows the place, its point on the game's map, the words and the clues in order", () => {
    const card = show(place());
    expect(card.getByTestId("batch-card-answer")).toHaveTextContent("جبل فوجي، اليابان");
    expect(map.mock.calls[0][0]).toMatchObject({
      mapKey: "east-asia",
      answer: { lat: 35.36, lng: 138.73 },
      pins: [],
    });
    expect(map.mock.calls[0][0]).not.toHaveProperty("onPin");
    const words = card.getAllByTestId("travel-call-word").map((node) => node.textContent);
    expect(words).toHaveLength(3);
    expect(words[0]).toContain("فوجي");
    expect(words[0]).toContain("Fuji");
    expect(card.getAllByTestId("travel-call-clue").map((node) => node.textContent)).toEqual([
      "الصعب",
      "الوسط",
      "السهل",
    ]);
  });

  it("shows a country lit on its map, once by name, and what its photo is of", () => {
    const jordan = place();
    const sources = [
      "https://a.example/1",
      "https://b.example/2",
      "https://c.example/3",
    ];
    jordan.draft!.prompt = { ar: "المسافر في أي دولة؟", en: "" };
    jordan.draft!.mechanicPayload = {
      variant: "travel-call",
      mapKey: "arab-countries",
      answer: "country",
      placeName: { ar: "الأردن", en: "Jordan" },
      country: { ar: "الأردن", en: "Jordan" },
      countryIso3: "JOR",
      sight: { ar: "البتراء", en: "Petra" },
      forbidden: [{ label: "الأردن", forms: ["الأردن", "Jordan"] }],
      clues: [{ ar: "الصعب" }, { ar: "الوسط" }, { ar: "السهل" }],
      clueSources: sources,
    } as never;
    const card = show(jordan);
    expect(card.getByText("المسافر في أي دولة؟")).toBeInTheDocument();
    expect(card.getByTestId("batch-card-answer")).toHaveTextContent(/^الأردن$/);
    expect(map.mock.calls[0][0]).toMatchObject({
      mapKey: "arab-countries",
      answer: { country: "JOR" },
    });
    expect(card.getByTestId("travel-call-sight")).toHaveTextContent(
      "في الصورة: البتراء",
    );
    // Its clues were written by hand, each from its own page.
    expect(
      card
        .getAllByTestId("travel-call-clue-source")
        .map((link) => link.getAttribute("href")),
    ).toEqual(sources);
    expect(card.queryByTestId("travel-call-source")).toBeNull();
  });

  it("links the article and names the photo's licence", () => {
    const card = show(place());
    expect(card.getByTestId("travel-call-source")).toHaveAttribute("href", ARTICLE);
    expect(card.getByTestId("travel-call-licence")).toHaveTextContent("CC BY-SA 4.0 — by Someone");
  });

  it("warns when an uploaded photo has no licence", () => {
    const upload = place();
    upload.mediaPlan![0].provenance = {
      acquisition: "upload",
      provider: "admin-upload",
    } as never;
    expect(show(upload).getByTestId("travel-call-licence-missing")).toBeInTheDocument();
  });

  it("says so when there is writing in the photo", () => {
    expect(show(place()).queryByTestId("travel-call-readable-text")).toBeNull();
    screen.getByTestId("batch-card-p1").remove();
    const card = show(place({ status: "clear", readableText: "BUS 12" }));
    expect(card.getByTestId("travel-call-readable-text")).toHaveTextContent("BUS 12");
  });
});
