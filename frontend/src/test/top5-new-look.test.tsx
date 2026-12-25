import { act, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Top5Panel } from "@/features/live-game-session/components/top5-panel";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { Top5ResultReveal } from "@/features/live-game-session/match/components/top5-result-reveal";
import type { MatchChallengeResult } from "@/features/live-game-session/match/types";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

/**
 * «أفضل 5» in the new look: the deciding team's character holds the card, a
 * slipped card wears the slipping team's fingerprint, and nothing in the page
 * marks a bad card before it is turned.
 */

const NOW = Date.parse("2026-01-01T00:00:10.000Z");
const at = (ms: number) => new Date(NOW + ms).toISOString();
const A = "team-alpha";
const B = "team-beta";
const TEAMS = [
  { id: A, name: "أسود الشمال", active: true },
  { id: B, name: "صقور الرياض", active: true },
];

/** `owners` in deal order; the teams decide in turn, A first. */
const playing = (
  owners: string[],
  over: Record<string, unknown> = {},
  deadlineMs = 12_000,
) => {
  const activeTeamId = owners.length % 2 === 0 ? A : B;
  return {
    runtimeId: "r",
    sessionId: "s",
    mode: { key: "top-5", version: 1 },
    status: "round-active",
    revision: 1,
    availableActions: [],
    modeState: {
      title: "أكثر 5 لاعبين تسجيلًا",
      phase: "deciding",
      teamPlaces: 5,
      deadlineAt: at(deadlineMs),
      ownershipJson: JSON.stringify(
        owners.map((ownerTeamId, turn) => {
          const actingTeamId = turn % 2 === 0 ? A : B;
          return {
            turn,
            entryId: `e-${turn}`,
            label: `اسم ${turn}`,
            actingTeamId,
            ownerTeamId,
            action: actingTeamId === ownerTeamId ? "keep" : "give",
            resolutionReason: "submitted",
          };
        }),
      ),
      ...over,
    },
    activeRound: {
      id: "round",
      sequence: 1,
      status: "active",
      modeState: {
        phase: "deciding",
        cardNumber: owners.length + 1,
        cardCount: 10,
        activeTeamId,
        activeParticipantId: activeTeamId === A ? "p-a" : "p-b",
        currentCardJson: JSON.stringify({
          id: `e-${owners.length}`,
          label: `اسم ${owners.length}`,
        }),
      },
    },
  } as never;
};

const tree = (runtime: never, phone?: string) => (
  <LiveSessionContext.Provider
    value={
      {
        snapshot: {
          sessionId: "s",
          revision: 1,
          serverTimestamp: at(0),
          teams: TEAMS,
          participants: [
            { id: "p-a", displayName: "معاذ", teamId: A, role: "player" },
            { id: "p-b", displayName: "سالم", teamId: B, role: "player" },
          ],
          availableActions: [],
        },
        connection: "connected",
        snapshotReceivedAtMs: NOW,
        gameplayCommand: vi.fn(),
        resync: vi.fn(),
      } as never
    }
  >
    <LiveSessionClockContext.Provider value={NOW}>
      {phone ? (
        <MobileGameplayShell participantId={phone}>
          <Top5Panel runtime={runtime} />
        </MobileGameplayShell>
      ) : (
        <Top5Panel runtime={runtime} />
      )}
    </LiveSessionClockContext.Provider>
  </LiveSessionContext.Provider>
);

const filled = (team: string) =>
  screen
    .getByLabelText(`بطاقات ${team}`)
    .querySelectorAll<HTMLElement>("[data-filled='true']");

describe("the big screen", () => {
  it("a reload in the middle lands on the current step", () => {
    render(tree(playing([A, A, B])));
    expect(screen.getByTestId("top5-current-card")).toHaveTextContent("اسم 3");
    expect(filled("أسود الشمال")).toHaveLength(2);
    expect(filled("صقور الرياض")).toHaveLength(1);
    // Nothing arrives again for a room that was already there.
    expect(document.querySelector("[data-fresh='true']")).toBeNull();
  });

  it("brings in only what changed while the room watched", () => {
    const view = render(tree(playing([A, A, B])));
    view.rerender(tree(playing([A, A, B, B])));
    const fresh = [...document.querySelectorAll("[data-fresh='true']")];
    expect(fresh.map((node) => node.textContent)).toEqual(
      expect.arrayContaining(["اسم 3", "اسم 4"]),
    );
    expect(fresh).toHaveLength(2);
  });

  it("puts the deciding team's character under the card, on its charcoal stage", () => {
    const view = render(tree(playing([A, A])));
    expect(screen.getByTestId("top5-panel")).toHaveAttribute("data-look-stage");
    expect(screen.getByTestId("top5-holder")).toHaveAttribute("data-slot", "1");
    view.rerender(tree(playing([A, A, A])));
    expect(screen.getByTestId("top5-holder")).toHaveAttribute("data-slot", "2");
    // The two phones stay.
    expect(screen.getByTestId("play-field-phone-1")).toBeInTheDocument();
    expect(screen.getByTestId("play-field-phone-2")).toBeInTheDocument();
  });

  it("marks a slipped card with the slipping team's fingerprint, in words too", () => {
    render(tree(playing([A, A])));
    const tag = within(screen.getByLabelText("بطاقات أسود الشمال")).getByTestId(
      "top5-slipped-tag",
    );
    expect(tag).toHaveAttribute("data-from", "2");
    expect(tag).toHaveTextContent("مدسوسة");
  });

  it("stays charcoal while the reveal is prepared", () => {
    render(tree(playing([A, A, A], { phase: "completed" })));
    expect(
      screen.getByTestId("top5-awaiting-result").closest("[data-look-stage]"),
    ).not.toBeNull();
  });
});

describe("the phone", () => {
  it("keeps the small line under each decision in the reading face", () => {
    const runtime = playing([A, A]) as { availableActions: string[] };
    runtime.availableActions = ["mode:decide-card"];
    render(tree(runtime as never, "p-a"));
    for (const id of ["top5-keep", "top5-give"]) {
      const line = screen.getByTestId(id).lastElementChild!;
      expect(line).toHaveTextContent("تحسها");
      expect(line.className).toContain("[font-family:var(--font-play)]");
    }
  });


  it("marks the slipped card with the same fingerprint as the big screen", () => {
    render(tree(playing([A, A, A]), "p-a"));
    expect(screen.getByTestId("top5-slipped-tag")).toHaveAttribute(
      "data-from",
      "2",
    );
  });
});

describe("the reveal", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  const card = (
    id: string,
    rank: number | null,
    turn: number,
    owner: string,
  ) => ({
    entry: { id, label: `اسم ${id}`, rank, valueLabel: `${turn} هدف` },
    record: { entryId: id, ownerTeamId: owner, actingTeamId: A, turn },
  });
  const cards = [
    card("good", 1, 0, A),
    card("bad", null, 1, B),
    card("last", 2, 2, A),
  ];
  const result = {
    id: "result",
    challengeKey: "top-5",
    winnerTeamId: A,
    tie: false,
    details: {
      entries: cards.map((c) => c.entry),
      ownership: cards.map((c) => c.record),
      top5Counts: { [A]: 2, [B]: 0 },
      trapCounts: { [A]: 0, [B]: 1 },
      revealOrder: ["good", "bad", "last"],
      winnerTeamId: A,
    },
  } as unknown as MatchChallengeResult;
  const show = () =>
    render(
      <Top5ResultReveal
        result={result}
        snapshot={{ teams: TEAMS } as unknown as LiveSessionSnapshot}
        stepMs={1000}
        sound={false}
      />,
    );
  const step = () =>
    act(async () => {
      vi.advanceTimersByTime(1000);
    });

  it("a hidden bad card is not named before the reveal", async () => {
    vi.useFakeTimers();
    show();
    await step();
    const good = screen.getByTestId("top5-field-good");
    const bad = screen.getByTestId("top5-field-bad");
    const last = screen.getByTestId("top5-field-last");
    expect(good.dataset.inTop5).toBe("true");
    // The bad card and the good one still to come are drawn the same.
    const drawn = (node: HTMLElement) =>
      node.outerHTML
        .replace(/اسم \w+|top5-field-\w+|team-\w+/g, "")
        .replace(/data-given="\w+"/, "")
        .replace(/<span[^>]*top5-slipped-tag[\s\S]*?<\/svg><\/span>/, "");
    expect(drawn(bad)).toBe(drawn(last));
    expect(bad.dataset.inTop5).toBe("");
    const page = screen.getByTestId("top5-result-reveal");
    expect(page.innerHTML).not.toContain("برا أفضل 5");
    expect(page.innerHTML).not.toContain("1 هدف");
    expect(page.innerHTML).not.toContain("--look-wrong");

    await step();
    expect(bad.dataset.inTop5).toBe("false");
    expect(screen.getByTestId("top5-reveal-verdict")).toHaveTextContent(
      "برا أفضل 5!",
    );
  });

  it("keeps the two phones and the running count on a charcoal page, then the podium", async () => {
    vi.useFakeTimers();
    show();
    await step();
    expect(screen.getByTestId("play-field-phone-1")).toBeInTheDocument();
    expect(screen.getByTestId("play-field-phone-2")).toBeInTheDocument();
    expect(screen.getByTestId(`top5-live-count-${A}`).dataset.count).toBe("1");
    await step();
    await step();
    await step();
    expect(screen.getByTestId("top5-winner")).toHaveAttribute(
      "data-look-stage",
    );
    expect(screen.getByTestId("top5-podium-count-1")).toHaveTextContent("2");
    expect(screen.getByTestId("top5-result-rank-2")).toHaveTextContent(
      "اسم last",
    );
  });
});
