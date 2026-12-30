import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BombHolderSetup } from "@/features/live-game-session/components/bomb-holder-setup";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { CHALLENGE_CARD_CAPTIONS } from "@/features/live-game-session/match/challenge-card.presentation";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { ParticipantMatchView } from "@/features/live-game-session/match/views";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { miniSnapshot } from "./mini-match-fixture";

/** «كيف تنلعب» before each challenge of a game on two phones: asked for, never shown by itself. */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: undefined }),
  usePlayableScopes: () => ({ data: undefined }),
}));

const CHALLENGES = [
  ["bomb", "القنبلة"],
  ["closest", "مين أقرب"],
  ["read-your-opponent", "اقرأ خصمك"],
  ["top-5", "أفضل 5"],
] as const;

const startPicked = vi.fn(async () => undefined);
beforeEach(() => {
  startPicked.mockClear();
  window.history.replaceState({ page: "game" }, "");
});

const page = (
  who: "p1" | "p2",
  [challengeKey, challengeName]: readonly [string, string],
  screens: "phones" | "tv" = "phones",
  stage = "preflight",
) => (
  <QueryClientProvider client={new QueryClient()}>
    <LiveSessionContext.Provider
      value={
        {
          snapshot: miniSnapshot({
            stage,
            screens,
            match: {
              availableActions: who === "p1" ? ["match:start-challenge"] : [],
              unified: {
                picker: { participantId: "p1", teamId: "t1", isCaptain: true },
                ...(stage === "preflight"
                  ? {
                      preflight: {
                        positionKey: "0#slot_1",
                        occurrenceIndex: 0,
                        slotKey: "slot_1",
                        worldName: "عالم كرة القدم",
                        challengeKey,
                        challengeName,
                        requiresPhones: true,
                        readyToLaunch: true,
                        blockingReasons: [],
                        teams: [],
                      },
                    }
                  : {}),
              },
            },
          }),
          connection: "connected",
          snapshotReceivedAtMs: Date.now(),
          startPickedChallenge: startPicked,
          command: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      <LiveSessionClockContext.Provider value={Date.now()}>
        <ParticipantMatchView participantId={who} />
      </LiveSessionClockContext.Provider>
    </LiveSessionContext.Provider>
  </QueryClientProvider>
);

const button = () => screen.queryByRole("button", { name: "كيف تنلعب" });
const card = () => screen.queryByTestId("challenge-card");

describe("«كيف تنلعب» before a challenge", () => {
  it.each(CHALLENGES)("opens the card of %s for both players", (...one) => {
    for (const who of ["p1", "p2"] as const) {
      const view = render(page(who, one));
      expect(card()).toBeNull();
      fireEvent.click(button()!);
      for (const caption of Object.values(CHALLENGE_CARD_CAPTIONS[one[0]]!)) {
        expect(card()!.textContent).toContain(caption);
      }
      view.unmount();
    }
  });

  it("leaves «ابدأ التحدي» the main button, waiting for nothing", async () => {
    render(page("p1", CHALLENGES[1]));
    expect(screen.getByTestId("picker-start")).toHaveAttribute(
      "data-tone",
      "gold",
    );
    expect(button()).toHaveAttribute("data-tone", "quiet");
    await act(async () => {
      fireEvent.click(screen.getByTestId("picker-start"));
    });
    expect(startPicked).toHaveBeenCalledTimes(1);
  });

  it("closes by its button, by Escape and by a tap outside", async () => {
    render(page("p2", CHALLENGES[1]));
    fireEvent.click(button()!);
    fireEvent.click(screen.getByRole("button", { name: "إغلاق" }));
    await waitFor(() => expect(card()).toBeNull());
    fireEvent.click(button()!);
    fireEvent.keyDown(document.activeElement ?? document.body, {
      key: "Escape",
    });
    await waitFor(() => expect(card()).toBeNull());
    fireEvent.click(button()!);
    const overlay = document.querySelector('[data-slot="dialog-overlay"]')!;
    await waitFor(() => {
      fireEvent.pointerDown(overlay, { button: 0 });
      fireEvent.click(overlay);
      expect(card()).toBeNull();
    });
  });

  it("closes by the phone's Back, and stays in the game", async () => {
    render(page("p2", CHALLENGES[1]));
    fireEvent.click(button()!);
    expect(window.history.state).not.toEqual({ page: "game" });
    act(() => window.history.back());
    await waitFor(() => expect(card()).toBeNull());
    expect(window.history.state).toEqual({ page: "game" });
  });

  it("leaves no extra step behind it when closed another way", async () => {
    render(page("p2", CHALLENGES[1]));
    fireEvent.click(button()!);
    fireEvent.click(screen.getByRole("button", { name: "إغلاق" }));
    await waitFor(() =>
      expect(window.history.state).toEqual({ page: "game" }),
    );
  });

  it("closes by itself when the challenge starts", async () => {
    const view = render(page("p2", CHALLENGES[1]));
    fireEvent.click(button()!);
    expect(card()).not.toBeNull();
    view.rerender(page("p2", CHALLENGES[1], "phones", "challenge"));
    await waitFor(() => expect(card()).toBeNull());
    await waitFor(() =>
      expect(window.history.state).toEqual({ page: "game" }),
    );
  });

  it("is not on the phones of a Match with a TV", () => {
    for (const who of ["p1", "p2"] as const) {
      const view = render(page(who, CHALLENGES[1], "tv"));
      expect(button()).toBeNull();
      view.unmount();
    }
  });
});

describe("«كيف تنلعب» beside القنبلة's own start", () => {
  const holders = (who: "p1" | "p2", screens: "phones" | "tv") => {
    const runtime = {
      runtimeId: "r1",
      mode: { key: "bomb", version: 1, stateSchemaVersion: 1 },
      status: "round-active",
      availableActions: who === "p1" ? ["mode:start-bomb"] : [],
      navigator: { participantId: "p1", teamId: "t1" },
      modeState: {
        holderSetupJson: JSON.stringify({
          teams: [
            { teamId: "t1", holderParticipantId: "p1", autoAssigned: true },
            { teamId: "t2", holderParticipantId: "p2", autoAssigned: true },
          ],
        }),
      },
      activeRound: { id: "round", sequence: 1, status: "active", modeState: {} },
    } as unknown as GameplayRuntimeSnapshot;
    return render(
      <LiveSessionContext.Provider
        value={
          {
            snapshot: miniSnapshot({ screens }),
            snapshotReceivedAtMs: Date.now(),
            connection: "connected",
            gameplayCommand: vi.fn(),
          } as never
        }
      >
        <MobileGameplayShell participantId={who} turnAlert={false}>
          <BombHolderSetup runtime={runtime} actor="participant" />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
  };

  it("is on both phones, and on neither beside a TV", () => {
    for (const who of ["p1", "p2"] as const) {
      const alone = holders(who, "phones");
      fireEvent.click(button()!);
      expect(card()!.textContent).toContain("جاوبوا صح وارموها عليهم");
      alone.unmount();
      const room = holders(who, "tv");
      expect(button()).toBeNull();
      room.unmount();
    }
  });
});
