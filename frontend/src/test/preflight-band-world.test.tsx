import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ChallengePreflight } from "@/features/live-game-session/match/components/challenge-preflight";
import type { UnifiedPreflight } from "@/features/live-game-session/match/types";

/**
 * The World's planet in the pre-challenge band.
 *
 * World pictures are transparent squares with the planet filling about four
 * fifths of them. Stretched over the whole band with `cover` they showed a
 * blurry slice and the transparent margin at the edge; the band now lays the
 * planet into its left end only, faded into the navy, behind the title.
 */
const preflight = {
  positionKey: "1#slot_1",
  occurrenceIndex: 1,
  slotKey: "slot_1",
  worldId: "w",
  worldName: "عالم الالغاز",
  challengeTypeId: "t",
  challengeKey: "closest",
  challengeName: "مين أقرب",
  requiresPhones: true,
  selectedScopes: [],
  requirement: {
    minParticipantsPerTeam: 1,
    maxParticipantsPerTeam: 3,
    requiresBothTeams: true,
  },
  teams: [],
  readyToLaunch: false,
} as unknown as UnifiedPreflight;

function renderBand(worldImageUrl?: string) {
  return render(
    <ChallengePreflight
      preflight={preflight}
      sessionId="s"
      {...(worldImageUrl ? { worldImageUrl } : {})}
      launching={false}
      cancelling={false}
      onCancel={() => {}}
      onLaunch={() => {}}
    />,
  );
}

describe("the pre-challenge band", () => {
  it("lays the World's picture into the band's left end, not across it", () => {
    renderBand("https://cdn.example/planet.webp");

    const layer = screen.getByTestId("preflight-band-world");
    expect(layer).toHaveAttribute("aria-hidden");
    expect(layer).toHaveClass("left-0", "w-[41%]", "overflow-hidden");
    expect(layer.style.maskImage).toContain("transparent 100%");
    const img = layer.querySelector("img")!;
    expect(img).toHaveAttribute("src", "https://cdn.example/planet.webp");
    expect(img).not.toHaveClass("object-cover");
    expect(img).toHaveClass("w-[127%]", "-translate-x-[16%]");
    expect(img.className).not.toMatch(/blur/);
  });

  it("is plain navy when the World has no picture", () => {
    renderBand();

    expect(screen.queryByTestId("preflight-band-world")).toBeNull();
    expect(screen.getByTestId("preflight-band")).toHaveTextContent("مين أقرب");
  });
});
