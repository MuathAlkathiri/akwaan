import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { combo } from "@/app/dev/host-screens/fixtures/combo";
import { firstNote } from "@/app/dev/host-screens/fixtures/first-note";
import { laqatha } from "@/app/dev/host-screens/fixtures/laqatha";
import { laTahriqha } from "@/app/dev/host-screens/fixtures/la-tahriqha";
import { marhala } from "@/app/dev/host-screens/fixtures/marhala";
import { movingXo } from "@/app/dev/host-screens/fixtures/moving-xo";
import { qassaAthar } from "@/app/dev/host-screens/fixtures/qassa-athar";
import type { MechanicBenchFixture } from "@/app/dev/host-screens/fixtures/types";
import { ComboGameplayPanel } from "@/features/live-game-session/components/combo-gameplay-panel";
import { FirstNoteGameplayPanel } from "@/features/live-game-session/components/first-note-gameplay-panel";
import { LaqathaGameplayPanel } from "@/features/live-game-session/components/laqatha-gameplay-panel";
import { LaTahriqhaGameplayPanel } from "@/features/live-game-session/components/la-tahriqha-gameplay-panel";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { QassaAtharGameplayPanel } from "@/features/live-game-session/components/qassa-athar-gameplay-panel";
import { MovingXoPhonePanel } from "@/features/live-game-session/components/moving-xo-phone-panel";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { ComboResultRecap } from "@/features/live-game-session/match/components/combo-result-recap";
import { FirstNoteResultRecap } from "@/features/live-game-session/match/components/first-note-result-recap";
import { QuestionRevealLayer } from "@/features/live-game-session/match/components/question-reveal-layer";
import { MarhalaResultRecap } from "@/features/live-game-session/match/components/marhala-result-recap";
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
  command.mockReset();
  vi.restoreAllMocks();
  vi.useRealTimers();
});

const command = vi.fn();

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
          gameplayCommand: command,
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

const LaqathaPanel: Panel = (props) => (
  <LaqathaGameplayPanel {...props} actor="participant" />
);
const FirstNotePanel: Panel = (props) => (
  <FirstNoteGameplayPanel {...props} actor="participant" />
);

/** A screen they do not have, a team, or two people spoken to as one. */
const NOT_FOR_ONE =
  /الشاشة|عيونكم|شوفوا|فريق(?!يا)|ثبّتوا|كمّلوا|أرسلوا|جاوبوا|عليكم|رصيدكم|طبقكم|جوابكم|علامتكم|ورّطوا|اختاروا|خمّنوا|فكروا|ارموا|جاكم|أنتم|اكتبوا|تتقدمون|تختارون|تتحركون|قريبين|غلطوا|وقتهم|شغّلوا|عرفتوا|عرفوا|القطوها|سرقوها|تسرقونها|يقررون|يسمعون|يجاوبون|تعرفون|نعرفها|ننسحب|قالوا|لكم/;

describe.each([
  ["الكومبو", ComboGameplayPanel, combo],
  ["لا تحرقها", LaTahriqhaGameplayPanel, laTahriqha],
  ["إكس أو", MovingXoPhonePanel, movingXo],
  ["المرحلة", MarhalaPhonePanel, marhala],
  ["خمّن المخفي", QassaAtharGameplayPanel, qassaAthar],
  ["القطها", LaqathaPanel, laqatha],
  ["من أول نغمة", FirstNotePanel, firstNote],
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

describe("المرحلة without a TV", () => {
  const PROMPT = /الطفيليات/;

  it("shows the waiting player the question, its choices and no way in", () => {
    draw(MarhalaPhonePanel, marhala, "wait");
    const wait = screen.getByTestId("marhala-phone-waiting");
    expect(wait).toHaveTextContent(PROMPT);
    expect(wait).toHaveTextContent("Las Plagas");
    expect(within(wait).queryByRole("button")).not.toBeInTheDocument();
    expect(screen.getByTestId("ring-timer")).toBeInTheDocument();
  });

  it.each(["level", "throw", "up", "down"])(
    "has the board in the hand: %s",
    (variant) => {
      draw(MarhalaPhonePanel, marhala, variant);
      expect(screen.getByTestId("marhala-board")).toBeInTheDocument();
    },
  );

  it("says what each level gives, and shows the right answer of a miss", () => {
    draw(MarhalaPhonePanel, marhala, "level");
    expect(screen.getByTestId("marhala-difficulty-easy")).toHaveTextContent(
      "لو صح، تتقدم 1 أو 2",
    );
    cleanup();
    draw(MarhalaPhonePanel, marhala, "wrong");
    const wrong = screen.getByTestId("marhala-phone-wrong");
    expect(wrong).toHaveTextContent(PROMPT);
    expect(wrong).toHaveTextContent("Las Plagas");
    expect(wrong).toHaveTextContent("T-Virus");
  });

  it.each(["level", "throw", "up", "down", "wrong", "wait"])(
    "leaves a room with a TV its board and its question: %s",
    (variant) => {
      const { container } = draw(MarhalaPhonePanel, marhala, variant, "tv");
      expect(screen.queryByTestId("marhala-board")).not.toBeInTheDocument();
      expect(container).not.toHaveTextContent(PROMPT);
    },
  );
});

describe("خمّن المخفي without a TV", () => {
  const TABLE = "qassa-athar-phone-table";

  it("has the whole table while the other player chooses", () => {
    draw(QassaAtharGameplayPanel, qassaAthar, "wait");
    const wait = screen.getByTestId("qassa-athar-phone-wait");
    expect(wait).toHaveTextContent("التخمين 4 من 8");
    expect(wait).toHaveTextContent("نقطتين");
    expect(screen.getByTestId("ring-timer")).toBeInTheDocument();
    const table = within(wait).getByTestId(TABLE);
    for (const name of ["الأسد", "النعامة", "الفيل"])
      expect(table).toHaveTextContent(name);
    expect(table).toHaveTextContent("أثقل من 199 كجم");
  });

  it("says in words what was ruled out", () => {
    draw(QassaAtharGameplayPanel, qassaAthar, "search");
    expect(screen.getByTestId("qassa-athar-search")).toBeInTheDocument();
    expect(document.querySelectorAll("main svg.lucide")).toHaveLength(0);
    expect(screen.getByTestId("qassa-athar-chips")).toHaveTextContent("ثدييات");
  });

  it.each(["won-navigator", "none"])(
    "keeps the table after it: %s",
    (variant) => {
      draw(QassaAtharGameplayPanel, qassaAthar, variant);
      expect(
        within(screen.getByTestId("ryo-phone-after")).getByTestId(TABLE),
      ).toHaveTextContent("الأسد");
    },
  );

  it.each(["search", "wait", "won-other"])(
    "leaves the table on the room's TV: %s",
    (variant) => {
      draw(QassaAtharGameplayPanel, qassaAthar, variant, "tv");
      expect(screen.queryByTestId(TABLE)).not.toBeInTheDocument();
    },
  );
});

describe("القطها without a TV", () => {
  it("shows every clue so far beside the button, and when the next one comes", () => {
    draw(LaqathaPanel, laqatha, "clues");
    const race = screen.getByTestId("laqatha-claim-cta");
    expect(race).toHaveTextContent("مزارع كان طيار");
    expect(screen.getByTestId("laqatha-phone-clue")).toHaveTextContent(
      "ثقب دودي",
    );
    expect(screen.getByTestId("laqatha-phone-reward")).toHaveTextContent("3");
    expect(screen.getByTestId("ring-timer")).toBeInTheDocument();
    expect(screen.getByTestId("laqatha-claim")).toBeEnabled();
  });

  it("never describes a picture clue", () => {
    draw(LaqathaPanel, laqatha, "clues-image");
    const picture = screen.getByTestId("laqatha-phone-picture");
    expect(picture.outerHTML).not.toContain("صورة الدليل");
  });

  it.each(["type", "wait"])(
    "hides the clues while one types: %s",
    (variant) => {
      const { container } = draw(LaqathaPanel, laqatha, variant);
      expect(container).not.toHaveTextContent("مزارع كان طيار");
    },
  );

  it("tells the one still in what the other wrote", () => {
    draw(LaqathaPanel, laqatha, "clues-last-chance");
    expect(screen.getByTestId("laqatha-phone-question")).toHaveTextContent(
      "جواب الخصم غلط: Inception",
    );
    expect(screen.getByTestId("laqatha-claim")).toHaveTextContent(
      "لو غلطت، يروح الفيلم",
    );
  });

  it("lets the one who is out read on, with nothing to press", () => {
    draw(LaqathaPanel, laqatha, "clues-out");
    const out = screen.getByTestId("laqatha-phone-out");
    expect(out).toHaveTextContent("ثقب دودي");
    expect(within(out).queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps every clue off a phone when there is a TV", () => {
    // Even if the server ever sent them.
    for (const variant of ["clues", "clues-out", "clues-last-chance"]) {
      const { container } = draw(LaqathaPanel, laqatha, variant, "tv");
      expect(container).not.toHaveTextContent("ثقب دودي");
      cleanup();
    }
  });

  it("names the film only once it is over", () => {
    for (const variant of ["clues", "type", "wait", "clues-out"]) {
      const { container } = draw(LaqathaPanel, laqatha, variant);
      expect(container.innerHTML).not.toContain("Interstellar");
      cleanup();
    }
    draw(LaqathaPanel, laqatha, "reveal-other");
    expect(screen.getByTestId("laqatha-phone-film")).toHaveTextContent(
      "Interstellar",
    );
  });
});

describe("من أول نغمة without a TV", () => {
  const PLAY = expect.objectContaining({ commandType: "play-first-note-clip" });
  const media = (play: () => Promise<void>) => {
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);
    return vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockImplementation(play);
  };
  const press = async () => {
    await act(async () => {
      fireEvent.click(screen.getByTestId("first-note-play-clip"));
    });
  };

  it("says the song once: the shared answer card stays off its screen", () => {
    const Both: Panel = ({ runtime }) => {
      const reveal = JSON.parse(String(runtime.modeState.revealJson));
      const resolvedAt = new Date(Date.now() - 500).toISOString();
      const over = {
        ...runtime,
        modeState: {
          ...runtime.modeState,
          revealJson: JSON.stringify({ ...reveal, resolvedAt }),
        },
      } as GameplayRuntimeSnapshot;
      return (
        <>
          <FirstNoteGameplayPanel actor="participant" runtime={over} />
          <QuestionRevealLayer runtime={over} />
        </>
      );
    };
    for (const screens of ["phones", "tv"] as const) {
      draw(Both, firstNote, "reveal-other", screens);
      expect(screen.queryByTestId("question-reveal")).toBeNull();
      cleanup();
    }
  });

  it("sounds inside the press, then tells the server", async () => {
    let start = () => {};
    const play = media(() => new Promise((resolve) => (start = resolve)));
    draw(FirstNotePanel, firstNote, "answer");
    expect(play).not.toHaveBeenCalled();
    expect(screen.getByTestId("first-note-play-clip")).toHaveTextContent(
      "4 ثواني، من جوالك",
    );
    await press();
    expect(play).toHaveBeenCalledTimes(1);
    // The minute has not started: there is no sound yet.
    expect(command).not.toHaveBeenCalled();
    await act(async () => start());
    expect(command).toHaveBeenCalledTimes(1);
    expect(command).toHaveBeenCalledWith("gameplay-command", PLAY);
  });

  it("says so when the browser blocks the sound, and starts no clock", async () => {
    const play = media(() => Promise.reject(new Error("NotAllowedError")));
    draw(FirstNotePanel, firstNote, "answer");
    await press();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "ما اشتغل الصوت، اضغط مرة ثانية",
    );
    expect(command).not.toHaveBeenCalled();
    play.mockResolvedValue(undefined);
    await press();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(command).toHaveBeenCalledTimes(1);
  });

  it("gives up on a sound that never comes", async () => {
    vi.useRealTimers();
    vi.useFakeTimers({ now: Date.parse("2026-12-15T18:00:00.000Z") });
    media(() => new Promise(() => {}));
    draw(FirstNotePanel, firstNote, "answer");
    await press();
    expect(screen.getByTestId("first-note-play-clip")).toBeDisabled();
    act(() => {
      vi.advanceTimersByTime(8100);
    });
    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByTestId("first-note-play-clip")).toBeEnabled();
    expect(command).not.toHaveBeenCalled();
  });

  it.each(["wait", "bid", "bid-wait", "steal-wait"])(
    "has no song on the phone that does not answer: %s",
    (variant) => {
      const { container } = draw(FirstNotePanel, firstNote, variant);
      expect(container.querySelector("audio")).toBeNull();
      expect(container.innerHTML).not.toContain("ala-baly");
    },
  );

  it("tells the one who steals why, and plays its own seconds", () => {
    draw(FirstNotePanel, firstNote, "steal");
    expect(screen.getByTestId("first-note-phone-why")).toHaveTextContent(
      "جواب الخصم غلط: يا طيب القلب",
    );
    expect(screen.getByTestId("first-note-play-clip")).toHaveTextContent(
      "7 ثواني",
    );
  });

  it("never sounds on a phone when there is a TV", async () => {
    const play = media(() => Promise.resolve());
    const { container } = draw(FirstNotePanel, firstNote, "answer", "tv");
    await press();
    expect(play).not.toHaveBeenCalled();
    expect(container.querySelector("audio")).toBeNull();
    expect(command).toHaveBeenCalledWith("gameplay-command", PLAY);
  });

  it("names the song only once it is over", () => {
    for (const variant of ["bid", "answer", "wait", "steal"]) {
      const { container } = draw(FirstNotePanel, firstNote, variant);
      expect(container.innerHTML).not.toContain("على البال");
      cleanup();
    }
    draw(FirstNotePanel, firstNote, "reveal-other");
    expect(screen.getByTestId("first-note-phone-song")).toHaveTextContent(
      "على البال",
    );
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

  it("المرحلة", () => {
    show(
      <MarhalaResultRecap
        sound={false}
        snapshot={miniSnapshot()}
        result={result(marhala, {
          endedBy: "finish",
          positions: { t1: 21, t2: 14 },
          turnsPlayed: 9,
        })}
      />,
    );
    const card = screen.getByTestId("marhala-result-recap");
    expect(card).toHaveTextContent("عند النهاية");
    expect(card).toHaveTextContent("عند المحطة 14");
    // To the two of them, not about a team.
    expect(card).toHaveTextContent("وين وصلتوا؟");
    expect(card.textContent).not.toMatch(/وصلوا|وقفوا/);
  });

  it("من أول نغمة", () => {
    show(
      <FirstNoteResultRecap
        sound={false}
        snapshot={miniSnapshot()}
        result={result(firstNote, {
          mechanicTotals: { t1: 9, t2: 0 },
          items: [
            {
              title: "على البال",
              finalBidSeconds: 4,
              winnerTeamId: "t1",
              stolen: true,
              points: { t1: 9, t2: 0 },
            },
          ],
        })}
      />,
    );
    const items = screen.getByTestId("first-note-result-items");
    expect(items).toHaveTextContent("سرقة");
    expect(items.textContent).not.toMatch(SEVERAL);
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

  it.each([
    "bomb",
    "combo",
    "eraser",
    "la-tahriqha",
    "marhala",
    "moving-xo",
    "qassa-athar",
  ])("stands on the questions' own ground: %s", (key) => {
    gap(key);
    const wait = screen.getByTestId("challenge-preparing");
    expect(wait).toHaveTextContent("السؤال التالي بعد لحظة");
    expect(wait).toHaveAttribute("data-question-frame");
  });

  it("leaves a challenge that has not moved as it is", () => {
    gap("ekshifni");
    expect(screen.getByTestId("challenge-preparing")).not.toHaveAttribute(
      "data-question-frame",
    );
  });
});
