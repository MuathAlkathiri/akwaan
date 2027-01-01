import { act, cleanup, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import {
  BombHolderSetup,
  START_BOMB_ACTION,
} from "@/features/live-game-session/components/bomb-holder-setup";
import { ClosestGameplayPanel } from "@/features/live-game-session/components/closest-gameplay-panel";
import { RyoGameplayPanel } from "@/features/live-game-session/components/ryo-gameplay-panel";
import { Top5Panel } from "@/features/live-game-session/components/top5-panel";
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
      "ارمها على فهد!لو جوابك صح، تروح للخصم",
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

  it("shows a counted picture for its moment, then only the pointer", () => {
    const CROWD = { ...NUMBER, pictureSeconds: 6 };
    const until = (ms: number) => new Date(Date.now() + ms).toISOString();
    const { unmount } = draw(
      ClosestGameplayPanel,
      closest({ mediaHiddenAt: until(5_000) }, CROWD),
      "p1",
    );
    expect(picture()).toBeInTheDocument();
    expect(screen.queryByTestId("closest-submit")).toBeNull();
    expect(document.body).not.toHaveTextContent(NO_TV);
    unmount();
    // Its moment passed, or the server has not named one: never the picture.
    for (const mediaHiddenAt of [until(-1_000), null]) {
      const drawn = draw(ClosestGameplayPanel, closest({ mediaHiddenAt }, CROWD), "p1");
      expect(picture()).toBeNull();
      expect(screen.getByTestId("closest-submit")).toBeInTheDocument();
      drawn.unmount();
    }
    // Locked in, it stays away; the reveal brings it back.
    const locked = draw(
      ClosestGameplayPanel,
      closest(
        {
          mediaHiddenAt: until(-1_000),
          submissionStatusJson: JSON.stringify({ t1: true, t2: false }),
          ownSubmittedValue: 38,
        },
        CROWD,
      ),
      "p1",
    );
    expect(picture()).toBeNull();
    locked.unmount();
    draw(ClosestGameplayPanel, closest({ mediaHiddenAt: null, ...revealed() }, CROWD), "p1");
    expect(picture()).toBeInTheDocument();
  });

  it("shows a card whole at the reveal when it was asked with something off it", async () => {
    const WHOLE = "https://media.test/whole.webp";
    const item = (revealMedia?: object) =>
      JSON.stringify({
        id: "i1",
        prompt: "كم ريت هالبطاقة؟",
        media: { type: "image", url: "https://media.test/card.webp" },
        ...(revealMedia ? { revealMedia } : {}),
        slider: NUMBER,
      });
    const told = {
      currentItemJson: item({ type: "image", url: WHOLE }),
      ...revealed(),
    };
    const width = vi
      .spyOn(HTMLImageElement.prototype, "naturalWidth", "get")
      .mockReturnValue(800);
    const asked: string[] = [];
    let arrive = () => {};
    Object.defineProperty(HTMLImageElement.prototype, "decode", {
      configurable: true,
      value(this: HTMLImageElement) {
        asked.push(this.src);
        return new Promise<void>((done) => (arrive = done));
      },
    });
    try {
      draw(ClosestGameplayPanel, closest(told), "p1");
      // The asked one stands in its place until the whole one is here.
      expect(picture()).toHaveAttribute("src", "https://media.test/card.webp");
      await act(async () => arrive());
      expect(picture()).toHaveAttribute("src", WHOLE);
      cleanup();
      // A phone beside a TV draws no picture then, and asks for none.
      asked.length = 0;
      draw(ClosestGameplayPanel, closest(told), "p1", "tv");
      expect(asked).toEqual([]);
      cleanup();
      // Every other number question ends as it did.
      draw(
        ClosestGameplayPanel,
        closest({ currentItemJson: item(), ...revealed() }),
        "p1",
      );
      expect(picture()).toBeNull();
    } finally {
      width.mockRestore();
      delete (HTMLImageElement.prototype as { decode?: unknown }).decode;
    }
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
    ["p1", "t1", "أنت الأقرب!", ["38", "رقمك"], ["55", "فهد"]],
    ["p2", "t2", "نورة أقرب", ["55", "رقمك"], ["38", "نورة"]],
  ] as const)(
    "shows %s the answer beside both numbers",
    (who, team, title, own, other) => {
      draw(ClosestGameplayPanel, closest(revealed(), NUMBER, team), who);
      const after = screen.getByTestId("ryo-phone-after");
      expect(after).toHaveTextContent(title);
      expect(screen.getByTestId("closest-phone-line-answer")).toHaveTextContent(
        "40",
      );
      const mine = who === "p1" ? "1" : "2";
      const theirs = who === "p1" ? "2" : "1";
      for (const [slot, [value, name]] of [
        [mine, own],
        [theirs, other],
      ] as const) {
        const guess = screen.getByTestId(`closest-phone-guess-${slot}`);
        expect(guess).toHaveTextContent(value);
        expect(guess).toHaveTextContent(name);
      }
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
    expect(screen.getAllByTestId("closest-phone-place")).toHaveLength(2);
    expect(screen.getByTestId("closest-phone-line-answer")).toHaveTextContent(
      "مايو",
    );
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
      "رقم فهد: ما فيه",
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

describe("the bomb's opening without a TV", () => {
  it.each([
    [{ teamId: "t1", participantId: "p1", isCaptain: true }, "جاهزين، والبداية عند نورة"],
    // The one who starts has just dropped.
    [null, "جاهزين"],
  ])("names who starts, and no team or screen", (navigator, line) => {
    const runtime = runtimeOf("bomb", {
      navigator,
      activeRound: {
        id: "round",
        sequence: 1,
        status: "active",
        modeState: {},
      },
      modeState: {
        holderSetupJson: JSON.stringify({
          teams: ["t1", "t2"].map((teamId, index) => ({
            teamId,
            captainParticipantId: null,
            holderParticipantId: `p${index + 1}`,
            autoAssigned: true,
          })),
        }),
      },
    });
    const Setup = (props: { runtime: GameplayRuntimeSnapshot }) => (
      <BombHolderSetup {...props} actor="participant" />
    );
    draw(Setup, runtime, "p2");
    const wait = screen.getByTestId("bomb-holder-waiting");
    expect(wait).toHaveTextContent(line);
    expect(wait).not.toHaveTextContent(NO_TV);
    // Each phone holds its own bomb: saying so on both reads as two holders.
    expect(wait).not.toHaveTextContent("القنبلة عند");
    expect(wait.querySelector("h1")).toBeNull();
  });

  it("gives the one who starts the button, and no holder either", () => {
    const runtime = runtimeOf("bomb", {
      navigator: { teamId: "t1", participantId: "p1", isCaptain: true },
      availableActions: [START_BOMB_ACTION],
      activeRound: { id: "round", sequence: 1, status: "active", modeState: {} },
      modeState: {
        holderSetupJson: JSON.stringify({
          teams: ["t1", "t2"].map((teamId, index) => ({
            teamId,
            captainParticipantId: null,
            holderParticipantId: `p${index + 1}`,
            autoAssigned: true,
          })),
        }),
      },
    });
    const Setup = (props: { runtime: GameplayRuntimeSnapshot }) => (
      <BombHolderSetup {...props} actor="participant" />
    );
    draw(Setup, runtime, "p1");
    const ready = screen.getByTestId("bomb-holder-phone-ready");
    expect(ready).toHaveTextContent("جاهزين، والبداية عند نورة");
    expect(ready).not.toHaveTextContent("القنبلة عند");
    expect(screen.getByTestId("bomb-holder-phone-start")).toBeEnabled();
  });
});

describe("اقرأ خصمك without a TV", () => {
  const opened = () => new Date(Date.now() - 20_000).toISOString();
  const ryo = (
    who: "p1" | "p2",
    outcome?: Record<string, unknown>,
    phase = "collecting",
  ) =>
    runtimeOf("read-your-opponent", {
      availableActions: ["submission:create"],
      modeState: { currentItemIndex: 1, phase, resultsJson: "[]" },
      activeRound: {
        id: "round",
        sequence: 1,
        status: "active",
        modeState: {
          phase: "collecting",
          answeringTeamId: "t1",
          opposingTeamId: "t2",
        },
        interaction: {
          id: "i1",
          revision: 1,
          status: outcome ? "resolved" : "open",
          submissions: [],
          prompt: {
            id: "q1",
            type: "ryo",
            schemaVersion: 1,
            visibleFrom: opened(),
            deadlineAt: new Date(Date.now() + 30_000).toISOString(),
            metadata: {},
            payload: {
              actorRole: who === "p1" ? "answering" : "opposing",
              isAssignedActor: true,
              answererParticipantId: "p1",
              deciderParticipantId: "p2",
              itemJson: JSON.stringify({
                id: "i1",
                prompt: "مين سجل الهدف؟",
                answerMode: "multiple_choice",
                media: { type: "image", url: "https://media.test/goal.webp" },
                options: [
                  { id: "a", label: "سالم" },
                  { id: "b", label: "ياسر" },
                ],
              }),
            },
          },
          ...(outcome
            ? { outcome: { type: "ryo", schemaVersion: 1, payload: outcome } }
            : {}),
        },
      },
    });
  const settled = (msAgo: number) => ({
    itemIndex: 1,
    answeringTeamId: "t1",
    opposingTeamId: "t2",
    answererParticipantId: "p1",
    deciderParticipantId: "p2",
    correct: false,
    answerSubmitted: true,
    selectedAnswer: "ياسر",
    correctAnswer: "سالم",
    decisionSubmitted: true,
    decision: "trust",
    secret: "guess",
    scoreEventsJson: "[]",
    resolvedAt: new Date(Date.now() - msAgo).toISOString(),
  });

  it("shows the reader the question, its picture and its options", () => {
    draw(RyoGameplayPanel, ryo("p2"), "p2");
    const read = screen.getByTestId("ryo-phone-read");
    expect(read).toHaveTextContent("مين سجل الهدف؟");
    expect(read).toHaveTextContent("سالم");
    expect(read).toHaveTextContent("ياسر");
    expect(screen.getByTestId("ryo-phone-image")).toBeInTheDocument();
    expect(read).not.toHaveTextContent(/قريتوهم|لكم/);
    // Still only a read to give: the options are not buttons here.
    expect(screen.queryByRole("button", { name: "سالم" })).toBeNull();
  });

  it("shows the answerer the picture too", () => {
    draw(RyoGameplayPanel, ryo("p1"), "p1");
    expect(screen.getByTestId("ryo-phone-choose")).toContainElement(
      screen.getByTestId("ryo-phone-image"),
    );
  });

  it.each([
    ["p1", "جوابك", "سرك"],
    ["p2", "جواب نورة", "سر نورة"],
  ] as const)("tells %s the whole story after it", (who, answer, secret) => {
    draw(
      RyoGameplayPanel,
      ryo(who, settled(9_000), "between_items"),
      who,
    );
    const after = screen.getByTestId("ryo-phone-after");
    expect(after).toHaveTextContent("الجواب الصحسالم");
    expect(after).toHaveTextContent(`${answer}ياسر`);
    expect(after).toHaveTextContent(`${secret}بهبد`);
    expect(after).not.toHaveTextContent(/كم[!\s،]|أخذوا|جاوبوا/);
  });

  it("does not hold the reveal for a screen nobody has", () => {
    draw(
      RyoGameplayPanel,
      ryo("p1", settled(2_500), "between_items"),
      "p1",
    );
    expect(screen.getByTestId("ryo-phone-after")).toBeInTheDocument();
  });

  it("leaves a room with a TV as it was", () => {
    const first = draw(RyoGameplayPanel, ryo("p2"), "p2", "tv");
    expect(screen.getByTestId("ryo-phone-read")).not.toHaveTextContent(
      "مين سجل الهدف؟",
    );
    first.unmount();
    const second = draw(RyoGameplayPanel, ryo("p1"), "p1", "tv");
    expect(screen.queryByTestId("ryo-phone-image")).toBeNull();
    second.unmount();
    draw(
      RyoGameplayPanel,
      ryo("p1", settled(2_500), "between_items"),
      "p1",
      "tv",
    );
    expect(screen.getByTestId("ryo-phone-reveal-wait")).toBeInTheDocument();
  });
});

describe("أفضل 5 without a TV", () => {
  const top5 = (
    who: "p1" | "p2",
    runtimeState: Record<string, unknown> = {},
    roundState: Record<string, unknown> = {},
  ) =>
    runtimeOf("top-5", {
      availableActions: who === "p1" ? ["mode:decide-card"] : [],
      modeState: {
        title: "أكثر الهدافين",
        phase: "deciding",
        teamPlaces: 5,
        deadlineAt: new Date(Date.now() + 20_000).toISOString(),
        ownershipJson: JSON.stringify([
          {
            turn: 0,
            entryId: "e0",
            label: "سالم",
            actingTeamId: "t1",
            ownerTeamId: "t2",
            action: "give",
            resolutionReason: "submitted",
          },
        ]),
        ...runtimeState,
      },
      activeRound: {
        id: "round",
        sequence: 1,
        status: "active",
        modeState: {
          currentCardJson: JSON.stringify({ id: "e1", label: "ياسر" }),
          cardNumber: 2,
          cardCount: 10,
          activeTeamId: "t1",
          activeParticipantId: "p1",
          ...roundState,
        },
      },
    });

  it("speaks to the one who decides, about the other by name", () => {
    draw(Top5Panel, top5("p1"), "p1");
    const page = screen.getByTestId("top5-panel");
    expect(screen.getByTestId("top5-give")).toHaveTextContent("دسّها على فهد");
    expect(screen.getByTestId("top5-give")).toHaveTextContent(
      "لو فخ، تاكل مكان عند الخصم",
    );
    expect(screen.getByTestId("top5-keep")).toHaveTextContent(
      "لو من أفضل 5، لك نقطة",
    );
    expect(screen.getByTestId("top5-places-own")).toHaveTextContent(
      "باقي لك 5 أماكن",
    );
    expect(screen.getByTestId("top5-places-other")).toHaveTextContent(
      "الباقي عند فهد: 4 أماكن",
    );
    expect(page).not.toHaveTextContent(/عليهم|عندكم|لكم|لهم/);
  });

  it("shows the other player the card being decided", () => {
    draw(Top5Panel, top5("p2"), "p2");
    const wait = screen.getByTestId("top5-waiting");
    expect(wait).toHaveTextContent("أكثر الهدافين");
    expect(wait).toHaveTextContent("ياسر");
    expect(wait).toHaveTextContent("القرار عند نورة");
    expect(wait).toHaveTextContent("بطاقاتك");
    expect(wait).not.toHaveTextContent(/يقررون|عليكم|بطاقاتكم/);
  });

  it.each([
    ["p2", "امتلأت أماكن نورة!", "الباقي يجيك"],
    ["p1", "امتلأت أماكنك", "الباقي يروح عند فهد"],
  ] as const)("tells %s whose places are full", (who, title, line) => {
    draw(
      Top5Panel,
      top5(who, { phase: "placing", placingTeamId: "t2", deadlineAt: null }),
      who,
    );
    const page = screen.getByTestId("top5-placing");
    expect(page).toHaveTextContent(title);
    expect(page).toHaveTextContent(line);
    expect(page).not.toHaveTextContent(/أماكنكم|أماكنهم|يجيكم|عندهم/);
  });

  it("does not send anybody to a screen at the end", () => {
    draw(Top5Panel, top5("p1", { phase: "completed" }), "p1");
    expect(screen.getByTestId("top5-awaiting-result")).not.toHaveTextContent(
      NO_TV,
    );
  });

  it("leaves a room with a TV as it was", () => {
    draw(Top5Panel, top5("p2"), "p2", "tv");
    const wait = screen.getByTestId("top5-waiting");
    expect(wait).toHaveTextContent("نورة يقررون");
    expect(wait).not.toHaveTextContent("ياسر");
  });
});
