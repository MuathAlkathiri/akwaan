import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import look from "@/components/look/look.module.css";
import { ChallengeLobby } from "@/features/live-game-session/match/components/challenge-lobby";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { RyoTvConfrontation } from "@/features/live-game-session/components/ryo-round-tv";
import type { UnifiedPreflight } from "@/features/live-game-session/match/types";

/**
 * «اقرأ خصمك» in the new look, through the whole released stack: the bench's
 * snapshots on the real host screen and the real phone, one fresh mount each,
 * which is what a reload is.
 */
const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/host-screens",
  useParams: () => ({}),
}));
import { HostScreensBench } from "@/app/dev/host-screens/bench";

const realNow = Date.now;
afterEach(() => {
  cleanup();
  // A count's bench freezes the clock.
  Date.now = realNow;
});

function open(query: string) {
  nav.query = `mechanic=read-your-opponent&${query}`;
  return render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <HostScreensBench />
    </QueryClientProvider>,
  );
}
const phone = (variant: string) =>
  open(`screen=challenge&surface=phone&variant=${variant}`);
const tv = (variant: string) => open(`screen=challenge&variant=${variant}`);

/** What a phone would give away: the pick, its secret, or how it went. */
const SECRETS = /إنييستا|هدفان|أعرفها|بهبد|هبدة|جاوبوا|الصح |\+1/;

/** The colour the frame lights this phone's own choice in. */
const ownColour = (element: Element) =>
  element
    .closest<HTMLElement>("[data-question-frame]")!
    .style.getPropertyValue("--q-own");

describe("the opponent never sees the answer before the reveal", () => {
  it.each(["read", "read-teammate", "read-picked", "urgent", "confront", "confront-yes", "confront-teammate"])(
    "the reading team's phone, %s",
    (variant) => {
      const { container } = phone(variant);
      expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument();
      expect(container.textContent).not.toMatch(SECRETS);
      expect(container.querySelector("[data-correct]")).toBeNull();
    },
  );

  it("the answerer's own phone keeps the pick lit in its team's colour", () => {
    phone("choose-picked");
    const picked = within(
      screen.getByTestId("ryo-phone-answer-controls"),
    ).getByRole("button", { pressed: true });
    expect(picked).toHaveTextContent("Blades of Chaos");
    expect(ownColour(picked)).toBe("hsl(var(--team-1-base))");
  });

  it("the reader's own phone keeps the read lit in its team's colour", () => {
    phone("read-picked");
    const picked = within(
      screen.getByTestId("ryo-phone-decision-controls"),
    ).getByRole("button", { pressed: true });
    expect(ownColour(picked)).toBe("hsl(var(--team-2-base))");
  });

  it("a phone says nothing while the screen is telling the story", () => {
    const { container } = phone("reveal-wait");
    expect(container.textContent).not.toMatch(SECRETS);
  });

  it("the big screen shows no pick while the teams choose or face off", () => {
    for (const variant of ["question-short", "confront"]) {
      const { container } = tv(variant);
      expect(container.querySelector("[data-correct]")).toBeNull();
      expect(container.textContent).not.toMatch(/أعرفها|بهبد|جاوبوا|الصح /);
      cleanup();
    }
  });
});

describe("a reload in the middle lands on the current step", () => {
  it.each([
    ["count", "ryo-tv-count", /اقرأ خصمك/],
    ["question-short", "ryo-tv-question", /مين سجّل هدف الفوز/],
    ["question-image", "ryo-tv-question", /وين التُقطت/],
    ["question-audio", "ryo-tv-question", /مين صاحب هذا الصوت/],
    ["confront", "ryo-tv-confront", /مالك فيها/],
    ["confront-yes", "ryo-tv-confront", /قدها/],
    ["reveal-call", "ryo-tv-reveal", /كلمة/],
    ["reveal", "ryo-tv-ending", /./],
  ])("the big screen, %s", (variant, testId, heading) => {
    tv(variant);
    const step = screen.getByTestId(testId);
    expect(step.closest("[data-look-stage]")).not.toBeNull();
    expect(
      screen.getAllByRole("heading").some((h) => heading.test(h.textContent!)),
    ).toBe(true);
  });

  it("the big screen, the finished challenge", () => {
    open("screen=result");
    const recap = screen.getByTestId("ryo-result-recap");
    expect(recap).toHaveAttribute("data-look-stage");
    expect(within(recap).getByRole("heading", { level: 1 })).toHaveTextContent(
      /كفو يا/,
    );
    // The way on beats in gold.
    const next = within(recap).getByTestId(/^challenge-result-continue/);
    expect(next.style.getPropertyValue("--lit-ring")).not.toBe("");
  });

  it.each([
    ["choose", "ryo-phone-choose", /مين سجّل/],
    ["locked", "ryo-phone-act", /مثّل على/],
    ["read", "ryo-phone-read", /بيطلع صح؟/],
    ["confront", "ryo-phone-confront", /لا، ما بيطلع صح/],
    ["act-teammate", "ryo-phone-act", /عيونكم على الشاشة/],
    ["reveal-wait", "ryo-phone-reveal-wait", /لحظة الكشف/],
    ["after-right", "ryo-phone-after", /ما قروكم! نقطة لكم/],
  ])("the phone, %s", (variant, testId, heading) => {
    phone(variant);
    expect(
      within(screen.getByTestId(testId)).getByRole("heading", { level: 1 }),
    ).toHaveTextContent(heading);
  });
});

describe("the clips are named with the answer", () => {
  it("a line for each, the right one marked", () => {
    tv("reveal-covers");
    const lines = within(screen.getByTestId("ryo-tv-notes")).getAllByRole(
      "listitem",
    );
    expect(lines).toHaveLength(4);
    expect(
      lines.filter((line) => line.dataset.answer === "true"),
    ).toEqual([lines[2]]);
    expect(lines[2]).toHaveTextContent("عبدالمجيد عبدالله");
  });

  it("not before the answer, and never where there are none", () => {
    tv("reveal-covers-call");
    expect(screen.getByTestId("ryo-tv-notes")).toHaveClass("invisible");
    cleanup();
    tv("reveal");
    expect(screen.queryByTestId("ryo-tv-notes")).toBeNull();
  });
});

describe("the room sees whose point it is", () => {
  it("the big screen names the reading team beside its point", () => {
    tv("reveal");
    const earned = screen.getByTestId("ryo-tv-earned");
    expect(within(earned).getAllByTestId(/^ryo-tv-earned-/)).toHaveLength(1);
    const reader = within(earned).getByTestId("ryo-tv-earned-reader");
    expect(reader).toHaveTextContent(/يا صقور الرياض،\s*قريتوهم! نقطة لكم/);
    expect(within(reader).getByTestId("point-chip")).toHaveAttribute(
      "data-delta",
      "1",
    );
  });

  it.each([
    ["after-fooled", "answerer", /ما قروكم! نقطة لكم/],
    ["after-right-read", "reader", /جوابهم صح وقريتوهم! نقطة لكم/],
    ["after-no-answer", "reader", /ما جاوبوا! نقطة لكم/],
    ["after-no-read", "answerer", /ما قروكم! نقطة لكم/],
  ])("%s has one winner: %s", (variant, side, text) => {
    tv(variant);
    const earned = screen.getByTestId("ryo-tv-earned");
    expect(within(earned).getAllByTestId(/^ryo-tv-earned-/)).toHaveLength(1);
    expect(
      within(earned).getByTestId(`ryo-tv-earned-${side}`),
    ).toHaveTextContent(text);
  });

  it("keeps it for the last beat", () => {
    tv("reveal-secret");
    expect(screen.queryByTestId("ryo-tv-earned-reader")).toBeNull();
  });

  it("the team that answered wrong reads who took the point", () => {
    phone("after-read-against");
    expect(screen.getByTestId("ryo-phone-after")).toHaveTextContent(
      /صقور الرياض أخذوا النقطة/,
    );
  });

  it("the result says who was read and who was not", () => {
    open("screen=result");
    expect(screen.getByTestId("ryo-result-read-2")).toHaveTextContent(
      /قروهم: لا/,
    );
    expect(screen.getByTestId("ryo-result-read-2")).toHaveAttribute(
      "data-right",
      "true",
    );
    // Nobody read: no claim either way, and the point says the rest.
    expect(screen.getByTestId("ryo-result-read-1")).not.toHaveTextContent(
      "قروهم",
    );
    expect(screen.getByTestId("ryo-result-points-1")).toHaveTextContent("+1");
    expect(screen.getByTestId("ryo-result-read-0")).toHaveTextContent(
      /ما قروهم: إيه/,
    );
  });
});

describe("the room's phone", () => {
  it("makes everyone smaller once a team is crowded", () => {
    open("screen=waiting&surface=phone&as=p-a2&room=full");
    expect(screen.getByTestId("join-wait")).toHaveAttribute(
      "data-crowded",
      "true",
    );
  });

  it("keeps its own ink when the connection drops during the dark count", () => {
    open("screen=waiting&surface=phone&as=p-a2&offline=1");
    expect(screen.getByTestId("match-disconnect-strip").className).toContain(
      look.light,
    );
  });
});

describe("long names", () => {
  it.each(["عبدالرحمن بن عبدالعزي", "Abdulrahman Alharbi1"])(
    "«%s» shrinks and wraps inside its pill, never past it",
    (name) => {
      render(
        <RyoTvConfrontation
          itemIndex={0}
          reader={{ name, slot: "1" }}
          answerer={{ name, slot: "2" }}
          read="trust"
          seconds={5}
          fraction={0.5}
          rayColor="#EFEAFC"
        />,
      );
      const pills = screen.getAllByTestId("ryo-name-pill");
      expect(pills).toHaveLength(2);
      for (const pill of pills) {
        expect(pill).toHaveAttribute("data-long", "true");
        expect(pill.className).toContain("max-w-full");
        expect(pill.className).toContain("[overflow-wrap:anywhere]");
        expect(pill.querySelector("bdi")).toHaveTextContent(name);
      }
    },
  );
});

function lobby(size: number) {
  const people = Array.from({ length: size }, (_, index) => ({
    id: `p${index}`,
    displayName: index === 0 ? "Abdulrahman Alharbi1" : `لاعب ${index}`,
    teamId: "a",
    role: "team-player",
    avatarKey: "robot",
    connected: true,
    ready: true,
    presence: "connected",
  }));
  const preflight = {
    positionKey: "0#slot_1",
    occurrenceIndex: 0,
    slotKey: "slot_1",
    worldId: "w",
    worldName: "ألعاب الفيديو",
    challengeKey: "bomb",
    challengeName: "القنبلة",
    requiresPhones: true,
    selectedScopes: [],
    join: { joinCode: "KX42QZ", joinPath: "/join/live-session/KX42QZ" },
    teams: [
      {
        teamId: "a",
        teamName: "أسود الشمال",
        connectedCount: size,
        minimum: 1,
        ready: true,
        participants: people.map((person) => ({
          participantId: person.id,
          displayName: person.displayName,
          connected: true,
        })),
      },
      {
        teamId: "b",
        teamName: "Falcons Of Riyadh 20",
        connectedCount: 0,
        minimum: 1,
        ready: false,
        participants: [],
      },
    ],
    allTeamsReady: false,
    readyToLaunch: false,
    blockingReasons: [],
  } as unknown as UnifiedPreflight;
  render(
    <LiveSessionContext.Provider
      value={
        {
          snapshot: {
            sessionId: "s",
            revision: 1,
            teams: [
              { id: "a", name: "أسود الشمال" },
              { id: "b", name: "Falcons Of Riyadh 20" },
            ],
            participants: people,
          },
        } as never
      }
    >
      <ChallengeLobby
        preflight={preflight}
        sessionId="s"
        launching={false}
        cancelling={false}
        onCancel={() => {}}
        onLaunch={() => {}}
      />
    </LiveSessionContext.Provider>,
  );
}

describe("the challenge lobby's teams", () => {
  it.each([1, 3, 6])("draws %i players, each whole and named", (size) => {
    lobby(size);
    const team = screen.getByTestId("challenge-lobby-team-a");
    const players = within(team).getAllByTestId("challenge-lobby-player");
    expect(players).toHaveLength(size);
    expect(players[0]).toHaveTextContent("Abdulrahman Alharbi1");
    for (const player of players) {
      const drawing = player.querySelector("svg")!;
      expect(drawing.getAttribute("viewBox")).toBe("-140 -306 280 310");
      expect(drawing.closest(".rounded-full")).toBeNull();
    }
    expect(screen.getByTestId("challenge-lobby-team-b")).toHaveTextContent("؟");
  });
});
