import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import { miniSnapshot } from "./mini-match-fixture";

/**
 * What a phone shows when there is no TV: everything the room would have read
 * there. Every case also draws the same moment in a Match with a TV, whose
 * phones must not change. نورة is `p1` on `t1`, فهد is `p2` on `t2`.
 */
vi.mock("@/features/live-game-session/hooks/use-bomb-voice-input", () => ({
  useBombVoiceInput: () => ({
    state: "idle",
    listening: false,
    stalled: false,
    transcript: "",
    muted: false,
    start: vi.fn(),
    stop: vi.fn(),
    toggleMute: vi.fn(),
    micStatus: () => undefined,
  }),
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
}));

const runtimeOf = (
  key: string,
  over: Record<string, unknown>,
): GameplayRuntimeSnapshot =>
  ({
    runtimeId: "r1",
    sessionId: "s1",
    mode: { key, version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: [],
    completedRounds: [],
    transitions: [],
    serverTimestamp: new Date().toISOString(),
    ...over,
  }) as unknown as GameplayRuntimeSnapshot;

function draw(
  Panel: (props: { runtime: GameplayRuntimeSnapshot }) => React.ReactNode,
  runtime: GameplayRuntimeSnapshot,
  who: "p1" | "p2",
  screens: "phones" | "tv" = "phones",
) {
  return render(
    <LiveSessionContext.Provider
      value={
        {
          snapshot: miniSnapshot({ screens }),
          snapshotReceivedAtMs: Date.now(),
          connection: "connected",
          gameplayCommand: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      <MobileGameplayShell participantId={who} turnAlert={false}>
        <Panel runtime={runtime} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
}

/** Lines that send a player to a screen they do not have, or to a team. */
const NO_TV = /الشاشة|عيونكم|شوفوا|فريق/;

describe("القنبلة without a TV", () => {
  const bomb = (over: Record<string, unknown> = {}, phase = "presenting") =>
    runtimeOf("bomb", {
      activeTeamId: "t1",
      prompt: "مين هذا اللاعب؟",
      currentItem: {
        id: "i1",
        index: 1,
        totalItems: 10,
        media: { type: "image", url: "https://media.test/a.webp" },
      },
      modeState: {},
      activeRound: {
        id: "round",
        sequence: 1,
        status: "active",
        activeTeamId: "t1",
        activeParticipantId: "p1",
        modeState: { phase, itemIndex: 1, itemCount: 10 },
      },
      ...over,
    });
  const beat = {
    modeState: {
      lastOutcomeJson: JSON.stringify({
        itemIndex: 0,
        teamId: "t1",
        outcome: "correct",
        correctAnswer: "أنفيلد",
        resolvedAt: new Date().toISOString(),
      }),
      beatJson: JSON.stringify({
        until: new Date(Date.now() + 5_000).toISOString(),
        itemIndex: 0,
        teamId: "t1",
        prompt: "وش اسم هذا الملعب؟",
        mediaType: "none",
        mediaUrl: "",
        altText: "",
      }),
    },
  };

  it("shows the waiting player the question and its picture", () => {
    draw(BombGameplayPanel, bomb(), "p2");
    const wait = screen.getByTestId("bomb-phone-wait");
    expect(wait).toHaveTextContent("القنبلة عند نورة");
    expect(wait).toHaveTextContent("مين هذا اللاعب؟");
    expect(screen.getByTestId("bomb-phone-image")).toBeInTheDocument();
    expect(wait).toHaveTextContent("وقتك واقف على");
    expect(wait).not.toHaveTextContent(/جاوبوا|تجهزوا|وقتكم/);
  });

  it("shows them the answer once the question is closed", () => {
    draw(BombGameplayPanel, bomb(beat), "p2");
    const wait = screen.getByTestId("bomb-phone-wait");
    expect(wait).toHaveTextContent("وش اسم هذا الملعب؟");
    expect(wait).toHaveTextContent("أنفيلد");
    expect(wait).not.toHaveTextContent("مين هذا اللاعب؟");
  });

  it("speaks to one player, about one player", () => {
    draw(
      BombGameplayPanel,
      bomb({ availableActions: ["mode:submit-answer", "mode:skip"] }),
      "p1",
    );
    const holder = screen.getByTestId("bomb-phone");
    expect(holder).toHaveTextContent("القنبلة عندك!");
    expect(screen.getByTestId("bomb-phone-submit")).toHaveTextContent(
      "ارمها على فهد!",
    );
    expect(screen.getByTestId("bomb-phone-other")).toHaveTextContent(
      "الباقي عند فهد: 30",
    );
  });

  it("tells the winner the challenge is theirs", () => {
    draw(BombGameplayPanel, bomb({}, "boom"), "p2");
    expect(screen.getByTestId("bomb-phone-boom")).toHaveTextContent(
      "التحدي لك!",
    );
  });

  it("leaves a room with a TV as it was", () => {
    draw(BombGameplayPanel, bomb(), "p2", "tv");
    const wait = screen.getByTestId("bomb-phone-wait");
    expect(wait).not.toHaveTextContent("مين هذا اللاعب؟");
    expect(wait).toHaveTextContent("لو جاوبوا صح تجيكم، تجهزوا");
    expect(wait).toHaveTextContent("وقتكم واقف على");
  });
});

describe("مين أقرب without a TV", () => {
  const NUMBER = { mode: "numeric-range", min: 0, max: 100, step: 1 };
  const HUE = { mode: "colour-hue", min: 0, max: 360, step: 1 };
  const LINE = {
    mode: "between-anchors",
    min: 0,
    max: 100,
    leftAnchor: "يناير",
    rightAnchor: "ديسمبر",
  };
  const closest = (
    state: Record<string, unknown> = {},
    slider: object = NUMBER,
    who: "t1" | "t2" = "t1",
  ) =>
    runtimeOf("closest", {
      availableActions: ["mode:submit-estimate"],
      modeState: {
        currentItemJson: JSON.stringify({
          id: "i1",
          prompt: "كم هدف؟",
          media: {
            type: "image",
            url: "https://media.test/shirt.webp",
            altText: "قميص",
          },
          slider,
        }),
        teamIdsJson: JSON.stringify(["t1", "t2"]),
        submissionStatusJson: JSON.stringify({ t1: false, t2: false }),
        assignedParticipantIdsJson: JSON.stringify({ t1: "p1", t2: "p2" }),
        currentItemIndex: 0,
        phase: "answering",
        actorTeamId: who,
        isAssignedActor: true,
        ...state,
      },
      activeRound: { id: "round", sequence: 1, status: "active", modeState: {} },
    });
  const revealed = (over: Record<string, unknown> = {}) => ({
    phase: "revealed",
    revealedResultJson: JSON.stringify({
      correctValue: 40,
      answers: { t1: 38, t2: 55 },
      distances: { t1: 2, t2: 15 },
      winnerTeamId: "t1",
      tie: false,
      ...over,
    }),
  });
  const picture = () => screen.queryByTestId("closest-question-image");

  it("shows the question's picture above the pointer", () => {
    draw(ClosestGameplayPanel, closest(), "p1");
    expect(picture()).toHaveAttribute("src", "https://media.test/shirt.webp");
    expect(screen.getByTestId("closest-submit")).toHaveTextContent("ثبّت الرقم");
  });

  it("shows the colour on the phone while it may be seen", () => {
    const greyAt = new Date(Date.now() + 5_000).toISOString();
    draw(ClosestGameplayPanel, closest({ mediaGreyAt: greyAt }, HUE), "p1");
    expect(picture()).toBeInTheDocument();
    expect(picture()).not.toHaveClass("grayscale");
    expect(document.body).toHaveTextContent("احفظ اللون!");
    expect(document.body).not.toHaveTextContent(NO_TV);
  });

  it("takes the colour away when its time is over", () => {
    const greyAt = new Date(Date.now() - 1_000).toISOString();
    draw(ClosestGameplayPanel, closest({ mediaGreyAt: greyAt }, HUE), "p1");
    expect(picture()).toBeNull();
    expect(screen.getByTestId("closest-submit")).toHaveTextContent("ثبّت اللون");
  });

  it("waits on the other player by name, not on a screen", () => {
    draw(
      ClosestGameplayPanel,
      closest({
        submissionStatusJson: JSON.stringify({ t1: true, t2: false }),
        ownSubmittedValue: 38,
      }),
      "p1",
    );
    const locked = screen.getByTestId("closest-phone-locked");
    expect(locked).toHaveTextContent("38");
    expect(locked).toHaveTextContent("ننتظر فهد");
    expect(locked).not.toHaveTextContent(NO_TV);
    expect(locked).not.toHaveTextContent("يحرّكون");
  });

  it.each([
    ["p1", "t1", "أنت الأقرب!", "رقمك38", "رقم فهد55"],
    ["p2", "t2", "نورة أقرب", "رقمك55", "رقم نورة38"],
  ] as const)(
    "shows %s the answer beside both numbers",
    (who, team, title, own, other) => {
      draw(ClosestGameplayPanel, closest(revealed(), NUMBER, team), who);
      const after = screen.getByTestId("ryo-phone-after");
      expect(after).toHaveTextContent(title);
      expect(after).toHaveTextContent("الصح40");
      expect(after).toHaveTextContent(own);
      expect(after).toHaveTextContent(other);
    },
  );

  it("shows the true colour and both colours", () => {
    draw(ClosestGameplayPanel, closest(revealed(), HUE), "p1");
    const after = screen.getByTestId("ryo-phone-after");
    expect(picture()).not.toHaveClass("grayscale");
    expect(after).toHaveTextContent("لونك");
    expect(after).toHaveTextContent("لون فهد");
    expect(screen.getAllByTestId("closest-phone-swatch")).toHaveLength(2);
  });

  it("shows both places on the line, and the answer's name", () => {
    draw(
      ClosestGameplayPanel,
      closest(revealed({ answerLabel: "مايو" }), LINE),
      "p1",
    );
    const after = screen.getByTestId("ryo-phone-after");
    expect(after).toHaveTextContent("مايو");
    expect(screen.getAllByTestId("closest-phone-place")).toHaveLength(3);
  });

  it("says so when a player sent nothing", () => {
    draw(
      ClosestGameplayPanel,
      closest(
        revealed({ answers: { t1: 38, t2: null }, distances: { t1: 2, t2: null } }),
      ),
      "p1",
    );
    expect(screen.getByTestId("ryo-phone-after")).toHaveTextContent(
      "رقم فهدما فيه",
    );
  });

  it("leaves a room with a TV as it was", () => {
    draw(ClosestGameplayPanel, closest(), "p1", "tv").unmount();
    const first = draw(ClosestGameplayPanel, closest(), "p1", "tv");
    expect(picture()).toBeNull();
    expect(screen.getByTestId("closest-submit")).toHaveTextContent(
      "ثبّتوا الرقم",
    );
    first.unmount();
    draw(ClosestGameplayPanel, closest(revealed()), "p1", "tv");
    const after = screen.getByTestId("ryo-phone-after");
    expect(after).toHaveTextContent("نورة أقرب!");
    expect(after).not.toHaveTextContent("رقمك");
  });
});
