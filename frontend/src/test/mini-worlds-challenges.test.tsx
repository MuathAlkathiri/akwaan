import { render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { combo } from "@/app/dev/host-screens/fixtures/combo";
import { laTahriqha } from "@/app/dev/host-screens/fixtures/la-tahriqha";
import { movingXo } from "@/app/dev/host-screens/fixtures/moving-xo";
import type { MechanicBenchFixture } from "@/app/dev/host-screens/fixtures/types";
import { ComboGameplayPanel } from "@/features/live-game-session/components/combo-gameplay-panel";
import { LaTahriqhaGameplayPanel } from "@/features/live-game-session/components/la-tahriqha-gameplay-panel";
import { MovingXoPhonePanel } from "@/features/live-game-session/components/moving-xo-phone-panel";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { ComboResultRecap } from "@/features/live-game-session/match/components/combo-result-recap";
import { MovingXoResultRecap } from "@/features/live-game-session/match/components/moving-xo-result-recap";
import { MatchGameplayRenderer } from "@/features/live-game-session/match/match-stage-router";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import { miniSnapshot } from "./mini-match-fixture";

/**
 * الكومبو, لا تحرقها and إكس أو when there is no TV: what the room would have
 * read there is on the phones, in one player's words. Every moment is also
 * drawn in a Match with a TV, whose phones must not get more than they have.
 * The bench's teams play as نورة (`p1`, `t1`) and فهد (`p2`, `t2`).
 */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
}));

beforeEach(() => {
  // The bench's states are dated.
  vi.useFakeTimers({
    toFake: ["Date"],
    now: Date.parse("2026-12-15T18:00:00.000Z"),
  });
});
afterEach(() => {
  vi.useRealTimers();
});

type Panel = (props: { runtime: GameplayRuntimeSnapshot }) => React.ReactNode;

function draw(
  Panel: Panel,
  fixture: MechanicBenchFixture,
  variant: string,
  screens: "phones" | "tv" = "phones",
) {
  const phone = fixture.phone?.[variant];
  if (!phone) throw new Error(`no ${variant}`);
  const mini = <T,>(value: T): T =>
    JSON.parse(
      JSON.stringify(value)
        .replace(/team-a/g, "t1")
        .replace(/team-b/g, "t2")
        .replace(/p-a\d/g, "p1")
        .replace(/p-b\d/g, "p2"),
    ) as T;
  const { participantId, runtime } = mini(phone);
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
      <MobileGameplayShell participantId={participantId} turnAlert={false}>
        <Panel
          runtime={
            {
              runtimeId: "r1",
              sessionId: "s1",
              mode: { key: fixture.modeKey, version: 1, stateSchemaVersion: 1 },
              revision: 4,
              availableActions: [],
              completedRounds: [],
              transitions: [],
              serverTimestamp: new Date().toISOString(),
              ...runtime,
            } as unknown as GameplayRuntimeSnapshot
          }
        />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
}

/** A screen they do not have, a team, or two people spoken to as one. */
const NOT_FOR_ONE =
  /الشاشة|عيونكم|شوفوا|فريق|ثبّتوا|كمّلوا|أرسلوا|جاوبوا|عليكم|رصيدكم|طبقكم|جوابكم|علامتكم|ورّطوا/;

describe.each([
  ["الكومبو", ComboGameplayPanel, combo],
  ["لا تحرقها", LaTahriqhaGameplayPanel, laTahriqha],
  ["إكس أو", MovingXoPhonePanel, movingXo],
] as [string, Panel, MechanicBenchFixture][])(
  "%s on two phones",
  (_name, Panel, fixture) => {
    // A teammate's phone is not a phone this game has.
    const own = Object.keys(fixture.phone ?? {}).filter(
      (key) => !/mate|count$/.test(key),
    );
    it.each(own)("speaks to one player: %s", (variant) => {
      const { container } = draw(Panel, fixture, variant);
      expect(container.textContent).not.toMatch(NOT_FOR_ONE);
    });
  },
);

describe("الكومبو without a TV", () => {
  const QUESTION = /كاناي/;

  it("shows the other player the question, and the trick to play", () => {
    draw(ComboGameplayPanel, combo, "trick");
    const run = screen.getByTestId("combo-phone-opponent-run");
    expect(run).toHaveTextContent(QUESTION);
    expect(within(run).getByTestId("combo-phone-force")).toBeEnabled();
  });

  it("never tells the one playing that a trick is waiting", () => {
    // The server says it to nobody but its owner; if it ever did, the
    // player's own screen still has no words for it.
    const { container } = draw(ComboGameplayPanel, combo, "question");
    expect(container.textContent).not.toMatch(/ورّط|توريط|تورّط/);
  });

  it("shows both the answer once it is given", () => {
    draw(ComboGameplayPanel, combo, "beat-other");
    const verdict = screen.getByTestId("combo-phone-verdict");
    expect(verdict).toHaveTextContent(QUESTION);
    expect(screen.getByTestId("combo-phone-right-answer")).toHaveTextContent(
      "دوما",
    );
  });

  it("leaves a room with a TV as it was", () => {
    draw(ComboGameplayPanel, combo, "trick", "tv");
    const run = screen.getByTestId("combo-phone-opponent-run");
    expect(run).not.toHaveTextContent(QUESTION);
    expect(run).toHaveTextContent("ورّطوهم!");
  });

  it("does not show the other team the question in its beat with a TV", () => {
    draw(ComboGameplayPanel, combo, "beat-other", "tv");
    expect(screen.getByTestId("combo-phone-verdict")).not.toHaveTextContent(
      QUESTION,
    );
  });
});

describe("لا تحرقها without a TV", () => {
  it.each(["score", "burn-navigator"])(
    "shows what was really in the dish: %s",
    (variant) => {
      draw(LaTahriqhaGameplayPanel, laTahriqha, variant);
      const truth = screen.getByTestId("la-tahriqha-phone-truth");
      expect(truth).toHaveTextContent("لومي");
      expect(truth).toHaveTextContent("زيتون");
    },
  );

  it("keeps it to the TV when there is one", () => {
    draw(LaTahriqhaGameplayPanel, laTahriqha, "score", "tv");
    expect(
      screen.queryByTestId("la-tahriqha-phone-truth"),
    ).not.toBeInTheDocument();
  });

  it("shows the waiting player only their own dish", () => {
    draw(LaTahriqhaGameplayPanel, laTahriqha, "wait");
    expect(screen.getByTestId("la-tahriqha-phone-wait")).toHaveTextContent(
      "ننتظر الخصم",
    );
    expect(
      screen.queryByTestId("la-tahriqha-phone-truth"),
    ).not.toBeInTheDocument();
  });
});

describe("إكس أو without a TV", () => {
  it("shows the waiting player the puzzle and the board", () => {
    draw(MovingXoPhonePanel, movingXo, "wait");
    const wait = screen.getByTestId("moving-xo-phone-waiting");
    expect(wait).toHaveTextContent("نص اللوحة مراية");
    expect(screen.getByTestId("moving-xo-question-image")).toBeInTheDocument();
    expect(within(wait).queryByRole("button")).not.toBeInTheDocument();
  });

  it("leaves a room with a TV as it was", () => {
    draw(MovingXoPhonePanel, movingXo, "wait", "tv");
    expect(screen.getByTestId("moving-xo-phone-waiting")).not.toHaveTextContent(
      "نص اللوحة مراية",
    );
  });

  it("does not letter an option that is only its letter", () => {
    draw(MovingXoPhonePanel, movingXo, "answer");
    const [first] = within(
      screen.getByTestId("moving-xo-options"),
    ).getAllByRole("button");
    expect(first?.textContent?.replace(/[\u2066-\u2069]/g, "")).toBe("أ");
  });
});

describe("the results on two phones", () => {
  const result = (fixture: MechanicBenchFixture, details: object) =>
    ({
      challengeKey: fixture.challengeKey,
      challengeName: fixture.challengeName,
      winnerTeamId: "t1",
      tie: false,
      details,
    }) as never;
  const show = (card: React.ReactNode) =>
    render(
      <LiveSessionContext.Provider
        value={{ snapshot: miniSnapshot(), connection: "connected" } as never}
      >
        <MobileGameplayShell participantId="p1" turnAlert={false}>
          {card}
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );
  /** A verb for several people, about one. */
  const SEVERAL = /وا(?![\u0621-\u064A])|رصيدهم|وقتهم|ورّطوهم/;
  const rows = (id: string) =>
    ["t1", "t2"].map((team) => screen.getByTestId(`${id}-${team}`));

  it.each([
    ["cash-out", null, "ثبتت 3 نقاط"],
    ["final-question", null, "ثبتت 3 نقاط"],
    ["timeout", null, "خلص الوقت وطاح الرصيد"],
    ["combo-break", null, "طاح الرصيد"],
    ["combo-break", "t2", "توريطة طيّحت الرصيد"],
  ])("الكومبو, %s by %s", (endedBy, brokenByTeamId, title) => {
    show(
      <ComboResultRecap
        sound={false}
        snapshot={miniSnapshot()}
        result={result(combo, {
          points: { t1: 3, t2: 0 },
          runs: ["t1", "t2"].map((teamId) => ({
            teamId,
            bankedPoints: 3,
            questionsAnswered: 3,
            endedBy,
            brokenByTeamId,
          })),
        })}
      />,
    );
    for (const row of rows("combo-result")) {
      expect(row).toHaveTextContent(title);
      expect(row.textContent).not.toMatch(SEVERAL);
    }
  });

  it("إكس أو", () => {
    show(
      <MovingXoResultRecap
        sound={false}
        snapshot={miniSnapshot()}
        result={result(movingXo, {
          endedBy: "win",
          correctByTeam: { t1: 5, t2: 4 },
        })}
      />,
    );
    const table = screen.getByTestId("moving-xo-result-rows");
    expect(table).toHaveTextContent("3 على خط!");
    expect(table).toHaveTextContent("ما اكتمل الخط");
    expect(table.textContent).not.toMatch(SEVERAL);
  });
});

describe("the gap between two questions", () => {
  const gap = (key: string) =>
    render(
      <LiveSessionContext.Provider
        value={
          {
            snapshot: {
              ...miniSnapshot(),
              gameplay: {
                runtimeId: "r1",
                revision: 20,
                mode: { key, version: 1 },
                status: "active",
                presentationSurface: { generation: 2, required: false },
                modeState: { awaitingPresentation: true },
                transitions: [],
                availableActions: [],
              },
            },
            connection: "connected",
            connectionEpoch: 1,
            resync: vi.fn(),
          } as never
        }
      >
        <MobileGameplayShell participantId="p1" turnAlert={false}>
          <MatchGameplayRenderer actor="participant" />
        </MobileGameplayShell>
      </LiveSessionContext.Provider>,
    );

  it.each(["bomb", "combo", "la-tahriqha", "moving-xo"])(
    "stands on the questions' own ground: %s",
    (key) => {
      gap(key);
      const wait = screen.getByTestId("challenge-preparing");
      expect(wait).toHaveTextContent("السؤال التالي بعد لحظة");
      expect(wait).toHaveAttribute("data-question-frame");
    },
  );

  it("leaves a challenge that has not moved as it is", () => {
    gap("eraser");
    expect(screen.getByTestId("challenge-preparing")).not.toHaveAttribute(
      "data-question-frame",
    );
  });
});
