import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import {
  LiveSessionContext,
  type GameplayCommandDelivery,
} from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import { miniSnapshot } from "./mini-match-fixture";

/**
 * «القنبلة» in a game on phones is typed first, and the same bomb in a Match
 * with a TV is what it was: every case that matters is drawn for both.
 */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
}));

const engines: Array<{ start: ReturnType<typeof vi.fn> }> = [];
class Recognition {
  onend?: () => void;
  start = vi.fn();
  stop = vi.fn();
  abort = vi.fn(() => this.onend?.());
  constructor() {
    engines.push(this);
  }
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true });
  engines.length = 0;
  vi.stubGlobal("SpeechRecognition", Recognition);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const wrongAt = (revision: number) => ({
  id: `w${revision}`,
  type: "bomb-answer-incorrect",
  revision,
  roundId: "round",
});

const bomb = (
  team: "t1" | "t2",
  over: Record<string, unknown> = {},
  itemIndex = 1,
): GameplayRuntimeSnapshot =>
  ({
    runtimeId: "r1",
    sessionId: "s1",
    mode: { key: "bomb", version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: team === "t1" ? ["mode:submit-answer", "mode:skip"] : [],
    completedRounds: [],
    transitions: [],
    serverTimestamp: new Date().toISOString(),
    activeTeamId: team,
    prompt: `سؤال ${itemIndex}`,
    currentItem: { id: `i${itemIndex}`, index: itemIndex, totalItems: 10 },
    modeState: {
      holderSetupJson: JSON.stringify({
        teams: [
          { teamId: "t1", holderParticipantId: "p1" },
          { teamId: "t2", holderParticipantId: "p2" },
        ],
      }),
    },
    activeRound: {
      id: "round",
      sequence: 1,
      status: "active",
      activeTeamId: team,
      activeParticipantId: team === "t1" ? "p1" : "p2",
      modeState: { phase: "presenting", itemIndex, itemCount: 10 },
    },
    ...over,
  }) as unknown as GameplayRuntimeSnapshot;

function play(
  screens: "phones" | "tv",
  first = bomb("t1"),
  mates: readonly (readonly ["t1" | "t2", string])[] = [],
) {
  const sent: Array<{ answer?: string; follow: GameplayCommandDelivery }> = [];
  const command = vi.fn(
    (
      _: string,
      body: { payload: { answer?: string } },
      follow: GameplayCommandDelivery,
    ) => {
      sent.push({ ...body.payload, follow });
    },
  );
  const tree = (runtime: GameplayRuntimeSnapshot) => (
    <LiveSessionContext.Provider
      value={
        {
          snapshot: miniSnapshot({ screens, mates }),
          snapshotReceivedAtMs: Date.now(),
          connection: "connected",
          gameplayCommand: command,
          resync: vi.fn(),
        } as never
      }
    >
      <MobileGameplayShell participantId="p1" turnAlert={false}>
        <BombGameplayPanel runtime={runtime} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  );
  const view = render(tree(first));
  return {
    sent,
    command,
    show: (runtime: GameplayRuntimeSnapshot) => view.rerender(tree(runtime)),
  };
}

const field = () => screen.getByTestId<HTMLInputElement>("bomb-phone-answer");
const type = (value: string) =>
  fireEvent.change(field(), { target: { value } });
const send = () => fireEvent.click(screen.getByTestId("bomb-phone-submit"));
const wait = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms));

describe("the mini bomb is typed first", () => {
  it("starts with the field focused and the microphone closed", async () => {
    play("phones");
    await wait(3_000);
    expect(field()).toHaveFocus();
    expect(engines).toHaveLength(0);
    expect(screen.getByTestId("bomb-phone-voice")).toHaveTextContent(
      "قلها بصوتك",
    );
    expect(screen.queryByTestId("bomb-phone-voice-state")).toBeNull();
  });

  it("listens from the tap, until the next tap", async () => {
    play("phones");
    type("مي");
    const mic = screen.getByTestId("bomb-phone-voice");
    fireEvent.click(mic);
    // Inside the tap: a phone may refuse a microphone asked for later.
    expect(engines).toHaveLength(1);
    expect(engines[0]!.start).toHaveBeenCalledOnce();
    expect(mic).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(mic);
    await wait(5_000);
    expect(engines).toHaveLength(1);
    expect(mic).toHaveAttribute("aria-pressed", "false");
    expect(field()).toHaveValue("مي");
  });

  it("keeps listening over a new question, and not into the next turn", async () => {
    const { show } = play("phones");
    fireEvent.click(screen.getByTestId("bomb-phone-voice"));
    show(bomb("t1", {}, 2));
    await wait(1_000);
    expect(screen.getByTestId("bomb-phone-voice")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    show(bomb("t2", {}, 3));
    await wait(3_000);
    const opened = engines.length;
    show(bomb("t1", {}, 4));
    await wait(3_000);
    expect(engines).toHaveLength(opened);
    expect(screen.getByTestId("bomb-phone-voice")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("never closes the field on a try, and clears it for the next one", async () => {
    const { sent, show } = play("phones");
    type("رونالدو");
    send();
    expect(field()).toBeEnabled();
    expect(field()).toHaveValue("");
    expect(field()).toHaveFocus();
    act(() => sent[0]!.follow.onOutcome({ status: "accepted", runtimeRevision: 5 } as never));
    show(bomb("t1", { revision: 5, transitions: [wrongAt(5)] }));
    await wait(10);
    expect(screen.getByTestId("bomb-phone-answer-notice")).toHaveTextContent(
      "«رونالدو» غلط",
    );
    expect(field()).toHaveFocus();
  });

  it("sends a try typed before the last verdict, once it is in", async () => {
    const { sent, show } = play("phones");
    type("رونالدو");
    send();
    type("ميسي");
    send();
    type("نيم");
    expect(sent).toHaveLength(1);
    act(() => sent[0]!.follow.onOutcome({ status: "accepted", runtimeRevision: 5 } as never));
    show(bomb("t1", { revision: 5, transitions: [wrongAt(5)] }));
    await wait(10);
    expect(sent.map((one) => one.answer)).toEqual(["رونالدو", "ميسي"]);
    expect(field()).toHaveValue("نيم");
  });

  it("gives back an answer that was not accepted", async () => {
    const { sent } = play("phones");
    type("ميسي");
    send();
    act(() => sent[0]!.follow.onOutcome({ status: "unknown" } as never));
    await wait(10);
    expect(field()).toHaveValue("ميسي");
  });

  it("keeps the same field focused through the other side's turn", () => {
    const { show, command } = play("phones");
    const before = field();
    show(bomb("t2", {}, 2));
    expect(screen.getByTestId("bomb-phone-wait")).toHaveTextContent("سؤال 2");
    expect(field()).toBe(before);
    expect(before).toHaveFocus();
    type("ميسي");
    fireEvent.submit(before.form!);
    expect(before).toHaveValue("");
    expect(command).not.toHaveBeenCalled();
    show(bomb("t1", {}, 3));
    expect(field()).toBe(before);
    expect(before).toHaveFocus();
  });

  it("in teams keeps the field on a phone that has held the bomb, and no other", () => {
    const mates = [
      ["t1", "سارة"],
      ["t2", "معاذ"],
    ] as const;
    const first = play("phones", bomb("t2"), mates);
    expect(screen.queryByTestId("bomb-phone-answer")).toBeNull();
    first.show(bomb("t1", {}, 2));
    const before = field();
    first.show(bomb("t2", {}, 3));
    expect(field()).toBe(before);
  });

  it("leaves an iPhone's field for the tap that can open its keyboard", () => {
    vi.stubGlobal("navigator", {
      ...navigator,
      userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 27_0 like Mac OS X)",
      vendor: "Apple Computer, Inc.",
      maxTouchPoints: 5,
    });
    play("phones");
    expect(field()).not.toHaveFocus();
    fireEvent.click(screen.getByTestId("bomb-phone-skip"));
    expect(field()).toHaveFocus();
  });
});

describe("the bomb of a Match with a TV", () => {
  it("still listens by itself, and still closes its field on a try", async () => {
    play("tv");
    await wait(1_000);
    expect(engines.length).toBeGreaterThan(0);
    expect(field()).toHaveAttribute("placeholder", "الجواب هنا");
    type("ميسي");
    send();
    expect(field()).toBeDisabled();
  });

  it("has no field in the other team's turn", () => {
    play("tv", bomb("t2"));
    expect(screen.queryByTestId("bomb-phone-answer")).toBeNull();
    expect(screen.getByTestId("bomb-phone-wait")).not.toHaveTextContent(
      "سؤال 1",
    );
  });
});
