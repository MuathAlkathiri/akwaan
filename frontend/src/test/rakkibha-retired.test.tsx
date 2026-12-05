import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

/**
 * ركّبها is switched off, not deleted (owner decision, 2026-12-05).
 *
 * Its source, panels and stage-router case stay so an in-flight runtime still
 * renders. What these pin is that no player, host or author is offered a way in.
 */

const mocks = vi.hoisted(() => ({
  scopes: [] as unknown[],
  configurations: [] as unknown[],
}));

vi.mock("@/components/ui/toast", () => ({ showToast: vi.fn() }));

vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useScopes: () => ({ data: mocks.scopes }),
  useWorldBoard: () => ({ data: { configurations: mocks.configurations } }),
  useWorldContentMetadata: () => ({
    data: {
      answerModeCompatibility: [
        {
          challengeAnswerMode: "match",
          itemAnswerModes: ["match"],
          contentPattern: "generic",
        },
        {
          challengeAnswerMode: "rakkibha",
          itemAnswerModes: ["match"],
          contentPattern: "generic",
        },
      ],
    },
  }),
  useCreateContentItem: () => ({ mutateAsync: vi.fn(), isPending: false }),
  useUpdateContentItem: () => ({ mutateAsync: vi.fn(), isPending: false }),
}));

import {
  RETIRED_MECHANIC_KEYS,
  isRetiredMechanic,
} from "@/features/live-game-session/match/challenge-identity";
import { isSelectableScope, playableSlots } from "@/features/worlds/utils/scopes";
import { worldSignatureLabel } from "@/features/worlds/utils/world-signature";
import type { PlayableScope, PlayableWorld } from "@/features/worlds/types";
import {
  SUPPORTED_TUTORIAL_KINDS,
  SUPPORTED_TUTORIAL_MECHANIC_KEYS,
} from "@/features/challenge-explainer";
import { BoardPreview } from "@/features/how-to-play/components/product-visuals";
import { HowToPlayDetails } from "@/features/how-to-play/components/how-to-play-details";
import WorldsIndexPage from "@/app/worlds/page";
import { ContentItemForm } from "@/features/world-management/components/content-items/content-item-form";
import { offeredToAuthors } from "@/features/world-management/services/world-content-forms";
import { localizeReadinessIssue } from "@/features/world-management/utils/readiness.util";
import type { ContentItem } from "@/features/world-management/types";

const RAKKIBHA_NAME = /ركّبها|ركبها/;

describe("the retired list", () => {
  it("names ركّبها under its runtime key and its legacy Production slug", () => {
    expect(RETIRED_MECHANIC_KEYS).toEqual(
      expect.arrayContaining(["rakkibha", "distributed-information"]),
    );
    expect(isRetiredMechanic("rakkibha")).toBe(true);
    expect(isRetiredMechanic("distributed-information")).toBe(true);
  });

  it("leaves every live mechanic alone and matches exactly", () => {
    for (const key of ["top-5", "combo", "marhala", "moving-xo", "bomb"]) {
      expect(isRetiredMechanic(key)).toBe(false);
    }
    expect(isRetiredMechanic("Rakkibha")).toBe(false);
    expect(isRetiredMechanic(undefined)).toBe(false);
  });
});

describe("match setup", () => {
  const slot = (challengeTypeSlug: string, sortOrder: number) => ({
    slotKey: `slot_${sortOrder + 1}`,
    challengeTypeSlug,
    family: challengeTypeSlug,
    displayName: challengeTypeSlug,
    sortOrder,
  });
  const scope = (...slugs: string[]): PlayableScope => ({
    id: "scope",
    worldId: "world",
    name: "نطاق",
    slug: "scope",
    sortOrder: 0,
    readyContentItemCount: 6,
    usableSlots: slugs.map(slot),
  });

  it("does not count ركّبها among a Scope's playable challenges", () => {
    expect(
      playableSlots(scope("read-your-opponent", "rakkibha", "closest")).map(
        (entry) => entry.challengeTypeSlug,
      ),
    ).toEqual(["read-your-opponent", "closest"]);
  });

  it("does not offer a Scope whose only challenge is retired", () => {
    expect(isSelectableScope(scope("rakkibha"))).toBe(false);
    expect(isSelectableScope(scope("distributed-information"))).toBe(false);
    expect(isSelectableScope(scope("rakkibha", "closest"))).toBe(true);
  });
});

describe("how to play and the Worlds pages", () => {
  const puzzles = { slug: "puzzles", name: "عالم الالغاز" } as PlayableWorld;

  it("gives the Puzzles World no ركّبها signature", () => {
    expect(worldSignatureLabel(puzzles)).toBeUndefined();
    expect(
      worldSignatureLabel({ slug: "football", name: "كرة القدم" } as PlayableWorld),
    ).toBe("أفضل 5");
  });

  it("lists no retired mechanic among the tutorials", () => {
    for (const key of [
      ...SUPPORTED_TUTORIAL_KINDS,
      ...SUPPORTED_TUTORIAL_MECHANIC_KEYS,
    ]) {
      expect(isRetiredMechanic(key)).toBe(false);
    }
  });

  it("does not show ركّبها on the product board mockup", () => {
    render(<BoardPreview />);
    expect(screen.queryByText(RAKKIBHA_NAME)).toBeNull();
  });

  it("does not name ركّبها in the how-to-play copy", () => {
    const { container } = render(<HowToPlayDetails />);
    expect(container.textContent).not.toMatch(RAKKIBHA_NAME);
  });

  it("does not name ركّبها on the Worlds explainer", () => {
    const { container } = render(<WorldsIndexPage />);
    expect(container.textContent).not.toMatch(RAKKIBHA_NAME);
  });
});

describe("admin authoring", () => {
  const configuration = (
    id: string,
    slug: string,
    name: string,
    answerMode = "match",
  ) => ({
    id: `cfg-${slug}`,
    challengeTypeId: id,
    slotKey: "slot_1",
    isEnabled: true,
    challengeType: { id, slug, name, answerMode },
  });

  beforeEach(() => {
    mocks.scopes = [
      { id: "scope-1", name: "نطاق", excludedChallengeTypeIds: [] },
    ];
    mocks.configurations = [
      configuration("ct-rakkibha", "rakkibha", "ركّبها", "rakkibha"),
      configuration("ct-legacy", "distributed-information", "معلومات مقسمة"),
      configuration("ct-closest", "closest", "مين أقرب"),
    ];
  });

  it("offers no retired mechanic to a new ContentItem", () => {
    render(
      <ContentItemForm
        worldId="world-puzzles"
        defaultScopeId="scope-1"
        onSuccess={() => {}}
      />,
    );

    expect(screen.getByRole("checkbox", { name: /مين أقرب/ })).toBeTruthy();
    expect(screen.queryByRole("checkbox", { name: RAKKIBHA_NAME })).toBeNull();
    expect(
      screen.queryByRole("checkbox", { name: /معلومات مقسمة/ }),
    ).toBeNull();
  });

  it("keeps an existing ركّبها item readable with its mechanic still ticked", () => {
    const item = {
      id: "item-1",
      scopeId: "scope-1",
      worldId: "world-puzzles",
      prompt: { ar: "سؤال" },
      compatibleChallengeTypeIds: ["ct-rakkibha"],
      answerPayload: { mode: "match", acceptedAnswers: ["جواب"] },
      isReusableAcrossSessions: false,
      status: "draft",
    } as unknown as ContentItem;
    render(
      <ContentItemForm
        worldId="world-puzzles"
        contentItem={item}
        onSuccess={() => {}}
      />,
    );

    const kept = screen.getByRole("checkbox", { name: RAKKIBHA_NAME });
    expect(kept).toHaveAttribute("data-state", "checked");
    // Unticking it is allowed; the legacy slug still is not offered.
    fireEvent.click(kept);
    expect(
      screen.queryByRole("checkbox", { name: /معلومات مقسمة/ }),
    ).toBeNull();
  });

  it("tells the author why a board holding it is not ready", () => {
    expect(
      localizeReadinessIssue({
        code: "CHALLENGE_MECHANIC_RETIRED",
        message: "This board position holds a mechanic that has been switched off.",
      } as Parameters<typeof localizeReadinessIssue>[0]),
    ).toBe("هذا التحدي موقوف حالياً. استبدله بتحدٍ آخر في اللوحة.");
  });

  it("does not offer a retired mechanic for a new board slot", () => {
    expect(offeredToAuthors({ id: "ct-r", slug: "rakkibha" })).toBe(false);
    expect(
      offeredToAuthors({ id: "ct-d", slug: "distributed-information" }),
    ).toBe(false);
    expect(offeredToAuthors({ id: "ct-c", slug: "closest" })).toBe(true);
    // A slot already holding it keeps showing what it holds.
    expect(offeredToAuthors({ id: "ct-r", slug: "rakkibha" }, ["ct-r"])).toBe(
      true,
    );
  });
});
