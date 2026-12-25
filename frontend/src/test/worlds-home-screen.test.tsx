import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import type { PlayableScope, PlayableWorld } from "@/features/worlds/types";

/**
 * The public World surfaces.
 *
 * The home page builds the whole plan: three Worlds and the four Scopes of each,
 * and then creates the Match and opens its room. It used to hand a finished plan
 * to a second page to be confirmed again, which is a review step with nothing
 * left to review.
 */

const mocks = vi.hoisted(() => ({
  worlds: { data: [] as PlayableWorld[], isLoading: false, isError: false },
  scopes: [] as PlayableScope[],
  isAuthenticated: true,
  push: vi.fn(),
  trackEvent: vi.fn(),
  createConfiguredMatch: vi.fn(),
  /** What the server answers about the account's own Scopes. */
  availability: [] as unknown[],
  scopeCheck: vi.fn(),
  fetchScopes: vi.fn(),
  /** Questions left per World for this account; unknown unless a test says. */
  remaining: undefined as Map<string, number> | undefined,
}));

vi.mock("@/lib/analytics", () => ({ trackEvent: mocks.trackEvent }));

vi.mock("@/features/worlds/api/world-remaining", () => ({
  useWorldRemaining: () => ({ data: mocks.remaining }),
}));

vi.mock("@/features/match-setup/api/create-configured-match", async (load) => ({
  ...(await load<
    typeof import("@/features/match-setup/api/create-configured-match")
  >()),
  createConfiguredMatch: mocks.createConfiguredMatch,
}));

vi.mock("@/lib/api/client", () => ({
  default: {
    get: async (url: string) => ({
      data: url === "/match-setup/scope-availability" ? mocks.availability : [],
    }),
    post: async (_url: string, body: unknown) => ({
      data: await mocks.scopeCheck(body),
    }),
  },
}));

vi.mock("@/features/worlds/api/player-catalog.api", () => ({
  fetchPlayableScopes: mocks.fetchScopes,
}));

vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  playerCatalogKeys: { scopes: (id: string) => ["scopes", id] },
  usePlayableWorlds: () => ({
    ...mocks.worlds,
    isSuccess: !mocks.worlds.isLoading && !mocks.worlds.isError,
    refetch: vi.fn(),
    isFetching: false,
  }),
  usePlayableScopes: (worldId?: string) => ({
    data: mocks.scopes.filter((scope) => scope.worldId === worldId),
    isLoading: false,
    isError: false,
    isSuccess: true,
    refetch: vi.fn(),
    isFetching: false,
  }),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.push }),
  useParams: () => ({}),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => ({
    user: { fullName: "معاذ" },
    isAuthenticated: mocks.isAuthenticated,
    isAdmin: false,
    isLoading: false,
  }),
}));

import { WorldsHome } from "@/features/worlds";
import { MatchSetupFailure } from "@/features/match-setup/api/create-configured-match";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";

/**
 * The page reads the player's remaining questions per World, so it needs a
 * query client the way every other screen in the app does. Retries are off:
 * a test should fail on the first wrong answer, not after three.
 *
 * Nothing else about these tests changed — this supplies a provider the real
 * application already wraps the page in.
 */
function renderHome() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  return render(
    <QueryClientProvider client={client}>
      <WorldsHome />
    </QueryClientProvider>,
  );
}

function world(
  slug: string,
  name: string,
  sortOrder: number,
  availability: PlayableWorld["availability"] = "available",
): PlayableWorld {
  return {
    id: `id-${slug}`,
    name,
    slug,
    sortOrder,
    scopeCount: 4,
    challengeConfigurationCount: 4,
    availability,
  };
}

const football = world("football", "كرة القدم", 1);

const scope = (index: number, worldId = football.id): PlayableScope => ({
  id: `scope-${index}`,
  worldId,
  name: `نطاق ${index}`,
  slug: `scope-${index}`,
  sortOrder: index,
  readyContentItemCount: 3,
  usableSlots: [
    {
      slotKey: "slot_1",
      challengeTypeSlug: "read-your-opponent",
      family: "ryo",
      displayName: "اقرأ خصمك",
      sortOrder: 0,
    },
  ],
});

/** Each World's own challenge, as its Scopes' board slots carry it. */
const SIGNATURES: Record<string, [slug: string, displayName: string]> = {
  football: ["top-5", "أفضل 5"],
  anime: ["combo", "الكومبو"],
  "video-games": ["marhala", "المرحلة"],
  history: ["first-note", "من أول نغمة"],
};

const signatureSlot = (challengeTypeSlug: string, displayName: string) => ({
  slotKey: "slot_2",
  challengeTypeSlug,
  family: "signature",
  displayName,
  sortOrder: 1,
});

beforeEach(() => {
  window.sessionStorage.clear();
  mocks.push.mockClear();
  mocks.createConfiguredMatch.mockReset();
  mocks.createConfiguredMatch.mockResolvedValue({
    sessionId: "session-9",
    reconnectToken: "token",
    snapshot: { sessionId: "session-9", status: "waiting" },
  });
  mocks.isAuthenticated = true;
  mocks.remaining = undefined;
  mocks.availability = [];
  mocks.scopeCheck.mockReset();
  mocks.scopeCheck.mockResolvedValue({ ok: true });
  mocks.fetchScopes.mockReset();
  mocks.fetchScopes.mockImplementation(async (worldId: string) =>
    mocks.scopes.filter((entry) => entry.worldId === worldId),
  );
  mocks.worlds = {
    data: [
      football,
      world("anime", "أنمي", 2),
      world("video-games", "ألعاب الفيديو", 3),
      world("history", "تاريخ", 4),
      world("movies", "الأفلام", 5, "upcoming"),
      world("series", "المسلسلات", 6, "upcoming"),
    ],
    isLoading: false,
    isError: false,
  };
  mocks.push.mockReset();
  mocks.scopes = mocks.worlds.data.flatMap((entry, worldIndex) =>
    Array.from({ length: entry.id === football.id ? 5 : 4 }, (_, index) => {
      const base = scope(index + 1, entry.id);
      const signature = SIGNATURES[entry.slug];
      return {
        ...base,
        id: `scope-${worldIndex + 1}-${index + 1}`,
        usableSlots: signature
          ? [...base.usableSlots, signatureSlot(...signature)]
          : base.usableSlots,
      };
    }),
  );
});

const planet = (name: string) => screen.getByRole("button", { name });

/** The World in the middle of the wheel is the one the panel describes. */
function centreWorld(name: string) {
  if (planet(name).getAttribute("aria-current") !== "true")
    fireEvent.click(planet(name));
}

/** A side World comes to the middle on the first press and is picked on the next. */
function pick(name: string) {
  centreWorld(name);
  fireEvent.click(planet(name));
}

const sidebar = () => screen.getByTestId("world-selection-sidebar");
const start = () => screen.getByTestId("worlds-home-start");
const pickThree = () =>
  ["كرة القدم", "أنمي", "ألعاب الفيديو"].forEach(pick);

/** Presses the way into the Match and answers what it was created from. */
async function createdFrom() {
  await waitFor(() => expect(start()).toBeEnabled());
  fireEvent.click(start());
  await waitFor(() => expect(mocks.createConfiguredMatch).toHaveBeenCalled());
  const [draft] = mocks.createConfiguredMatch.mock.lastCall as [
    { occurrences: { worldId: string; selectedScopeIds: string[] }[] },
  ];
  return draft.occurrences;
}

describe("home is a dashboard of Worlds", () => {
  it("leads with the approved product explanation and real World controls", () => {
    renderHome();

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "كل جولة لعبة ثانية",
    );
    // Each active World is a circular portal button keyed by its name.
    expect(
      screen.getByRole("button", { name: "كرة القدم" }),
    ).toBeInTheDocument();
    // The ordered selection surface and the action that finishes the plan.
    expect(screen.getByTestId("world-selection-sidebar")).toBeInTheDocument();
    expect(screen.getByTestId("worlds-home-start")).toBeInTheDocument();
    // A World's signature label still renders (anime → الكومبو).
    expect(screen.getAllByText("الكومبو").length).toBeGreaterThan(0);
  });

  it("gives every World its own challenge, read from its Scopes", () => {
    renderHome();
    // The label comes from the signature slot, not from the World's name, so
    // «تاريخ» (no name alias anywhere) still shows the challenge its Scopes carry.
    for (const [name, label] of [
      ["كرة القدم", "أفضل 5"],
      ["أنمي", "الكومبو"],
      ["ألعاب الفيديو", "المرحلة"],
      ["تاريخ", "من أول نغمة"],
    ] as const) {
      centreWorld(name);
      expect(screen.getByTestId("world-name")).toHaveTextContent(name);
      expect(screen.getByTestId("world-signature")).toHaveTextContent(label);
    }
    // One line, never wrapped: a long name shrinks to fit.
    expect(screen.getByTestId("world-name")).toHaveClass("whitespace-nowrap");
  });

  it("celebrates a World whose questions are all played and nudges to another", () => {
    mocks.remaining = new Map([
      [football.id, 0],
      ["id-anime", 12],
    ]);
    renderHome();

    centreWorld("كرة القدم");
    // «ختمته! (كأس) عالم جديد بانتظارك»: an achievement, not an empty count.
    const badge = screen.getByTestId("world-finished");
    expect(badge).toHaveTextContent("ختمته!");
    expect(within(badge).getByLabelText("كأس")).toBeTruthy();
    expect(screen.getByTestId("world-finished-nudge")).toHaveTextContent(
      "عالم جديد بانتظارك",
    );
    expect(screen.queryByTestId("world-remaining")).toBeNull();

    centreWorld("أنمي");
    expect(screen.getByTestId("world-remaining")).toHaveTextContent("12 سؤال");
    expect(screen.queryByTestId("world-finished")).toBeNull();
    expect(screen.getByTestId("world-signature")).toHaveTextContent("الكومبو");
  });

  it("names no challenge for a World whose Scopes carry no signature", () => {
    mocks.scopes = mocks.scopes.map((entry) => ({
      ...entry,
      usableSlots: entry.usableSlots.filter((slot) => slot.family !== "signature"),
    }));
    renderHome();
    centreWorld("تاريخ");
    expect(screen.queryByTestId("world-signature")).toBeNull();
  });

  // Owner, 2026-12-25: «اللعبه تختار له ٤ سكوبات عشوائية بمجرد انه يحط العالم».
  describe("picking a World", () => {
    it("puts it in its place at once, and opens nothing", () => {
      mocks.scopeCheck.mockReturnValue(new Promise(() => undefined));
      renderHome();
      pick("كرة القدم");

      expect(within(sidebar()).getByText("1/3")).toBeInTheDocument();
      expect(planet("كرة القدم")).toHaveAttribute("aria-pressed", "true");
      expect(within(planet("كرة القدم")).getByText("1")).toBeInTheDocument();
      expect(screen.queryByRole("dialog")).toBeNull();
      expect(sidebar().closest("[inert]")).toBeNull();
    });

    it("gives each World four different Scopes of its own", async () => {
      renderHome();
      pickThree();
      const occurrences = await createdFrom();

      expect(occurrences.map((entry) => entry.worldId)).toEqual([
        "id-football",
        "id-anime",
        "id-video-games",
      ]);
      for (const entry of occurrences) {
        expect(new Set(entry.selectedScopeIds).size).toBe(4);
        const own = mocks.scopes
          .filter((scope) => scope.worldId === entry.worldId)
          .map((scope) => scope.id);
        expect(own).toEqual(expect.arrayContaining(entry.selectedScopeIds));
      }
    });

    it("never draws a Scope this account has used up", async () => {
      mocks.availability = [
        {
          worldId: "id-football",
          spentScopeIds: ["scope-1-2"],
          openScopeCount: 4,
        },
      ];
      renderHome();
      pickThree();
      const [football] = await createdFrom();
      expect([...football.selectedScopeIds].sort()).toEqual([
        "scope-1-1",
        "scope-1-3",
        "scope-1-4",
        "scope-1-5",
      ]);
    });

    it("draws again without a Scope the server finds short", async () => {
      mocks.scopeCheck.mockImplementation(
        async (body: { selectedScopeIds: string[] }) =>
          body.selectedScopeIds.includes("scope-1-1")
            ? { ok: false, shortfall: { scopeId: "scope-1-1" } }
            : { ok: true },
      );
      renderHome();
      pickThree();
      const [football] = await createdFrom();
      expect(football.selectedScopeIds).not.toContain("scope-1-1");
      expect(football.selectedScopeIds).toHaveLength(4);
    });

    it("gives the place back and says so when four are not left", async () => {
      mocks.availability = [
        { worldId: "id-football", spentScopeIds: [], openScopeCount: 3 },
      ];
      renderHome();
      pick("كرة القدم");
      expect(
        await screen.findByTestId("worlds-home-start-error"),
      ).toHaveTextContent("كرة القدم ما بقى فيه 4 نطاقات جديدة لكم");
      expect(within(sidebar()).getByText("0/3")).toBeInTheDocument();
    });

    it("gives the place back when the Scopes cannot be read, and can be tried again", async () => {
      mocks.fetchScopes.mockRejectedValueOnce(new Error("offline"));
      renderHome();
      pick("كرة القدم");
      expect(
        await screen.findByTestId("worlds-home-start-error"),
      ).toHaveTextContent("تأكد من اتصالك");
      expect(within(sidebar()).getByText("0/3")).toBeInTheDocument();
      pick("كرة القدم");
      await waitFor(() => expect(mocks.scopeCheck).toHaveBeenCalled());
      expect(within(sidebar()).getByText("1/3")).toBeInTheDocument();
    });

    it("leaves a World out that was removed while its Scopes were drawn", async () => {
      let answer = (_: unknown) => {};
      mocks.scopeCheck.mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );
      renderHome();
      pick("كرة القدم");
      await waitFor(() => expect(mocks.scopeCheck).toHaveBeenCalled());
      centreWorld("كرة القدم");
      fireEvent.click(screen.getByTestId("world-pick"));
      await act(async () => answer({ ok: true }));
      expect(within(sidebar()).getByText("0/3")).toBeInTheDocument();
    });

    it("does not open the room before every World has its four", async () => {
      let answer = (_: unknown) => {};
      mocks.scopeCheck.mockReturnValueOnce(
        new Promise((resolve) => {
          answer = resolve;
        }),
      );
      renderHome();
      pickThree();
      expect(within(sidebar()).getByText("3/3")).toBeInTheDocument();
      expect(start()).toBeDisabled();
      await waitFor(() => expect(mocks.scopeCheck).toHaveBeenCalledTimes(3));
      expect(start()).toBeDisabled();
      await act(async () => answer({ ok: true }));
      await waitFor(() => expect(start()).toBeEnabled());
    });

    it("counts a double press once", () => {
      renderHome();
      centreWorld("كرة القدم");
      const button = screen.getByTestId("world-pick");
      fireEvent.click(button, { detail: 1 });
      fireEvent.click(button, { detail: 2 });
      expect(within(sidebar()).getByText("1/3")).toBeInTheDocument();
    });

    it("draws other Scopes when the server refuses the ones it had", async () => {
      renderHome();
      pickThree();
      mocks.createConfiguredMatch.mockRejectedValueOnce(
        new MatchSetupFailure(
          {
            code: "MATCH_SCOPE_CONTENT_SHORT",
            message: "نطاق ١ ما فيه أسئلة كافية، اختر نطاق ثاني",
            occurrenceIndex: 1,
            retryable: true,
          },
          true,
        ),
      );
      await createdFrom();
      // No Scope can be swapped here, so the host is not told to swap one.
      await waitFor(() =>
        expect(screen.getByTestId("worlds-home-start-error")).toHaveTextContent(
          "بدّلنا نطاقات أنمي",
        ),
      );
      await waitFor(() =>
        expect(mocks.scopeCheck).toHaveBeenCalledTimes(4),
      );
      expect(mocks.scopeCheck.mock.lastCall?.[0]).toMatchObject({
        worldId: "id-anime",
      });
      expect(await createdFrom()).toHaveLength(3);
      expect(mocks.createConfiguredMatch).toHaveBeenCalledTimes(2);
    });
  });

  it("keeps the exactly-three World limit", () => {
    renderHome();
    pickThree();
    expect(within(sidebar()).getByText("3/3")).toBeInTheDocument();
    expect(planet("تاريخ")).toBeDisabled();
    expect(planet("كرة القدم")).not.toBeDisabled();
  });

  it("keeps the count in sight once a World is picked", () => {
    renderHome();
    const bar = screen.getByTestId("world-selection-sidebar");
    expect(bar).toHaveAttribute("data-pinned", "false");
    pick("أنمي");
    expect(bar).toHaveAttribute("data-pinned", "true");
  });

  it("follows the player over «اختره» only once all three are in", () => {
    renderHome();
    const bar = screen.getByTestId("world-selection-sidebar");
    pick("كرة القدم");
    pick("أنمي");
    expect(bar).toHaveAttribute("data-ready", "false");
    pick("ألعاب الفيديو");
    expect(bar).toHaveAttribute("data-ready", "true");
  });

  it("finds a World picked earlier in its place, with the wheel at rest", () => {
    const { unmount } = renderHome();
    pick("أنمي");
    unmount();
    renderHome();
    expect(screen.getByText("1/3")).toBeInTheDocument();
    expect(planet("أنمي")).toHaveAttribute("aria-current", "true");
  });

  it("stays on the third pick, since no other can follow it", () => {
    renderHome();
    ["كرة القدم", "أنمي", "ألعاب الفيديو"].forEach(pick);
    expect(planet("ألعاب الفيديو")).toHaveAttribute("aria-current", "true");
    expect(screen.getByTestId("world-pick")).toBeEnabled();
  });

  it("names the World on the pick button", () => {
    renderHome();
    centreWorld("أنمي");
    expect(screen.getByTestId("world-pick")).toHaveAccessibleName(
      "اختره: عالم أنمي",
    );
  });

  it("picks a World from the keyboard right after a swipe", () => {
    renderHome();
    const wheel = screen.getByTestId("world-wheel");
    // jsdom's PointerEvent carries no position, so a MouseEvent stands in.
    for (const [type, clientX] of [
      ["pointerdown", 100],
      ["pointerup", 200],
    ] as const)
      fireEvent(wheel, new MouseEvent(type, { bubbles: true, clientX }));
    const middle = within(wheel)
      .getAllByRole("button")
      .find((button) => button.getAttribute("aria-current") === "true")!;
    fireEvent.keyDown(middle, { key: "Enter" });
    fireEvent.click(middle);
    expect(middle).toHaveAttribute("aria-pressed", "true");
  });

  it("takes a World back out from the middle of the wheel", () => {
    renderHome();
    pick("أنمي");
    // The wheel has moved on to the next World to pick.
    expect(planet("أنمي")).not.toHaveAttribute("aria-current");
    centreWorld("أنمي");
    const remove = screen.getByRole("button", { name: "إزالة أنمي" });
    expect(remove).toHaveTextContent("شيله");
    fireEvent.click(remove);
    expect(planet("أنمي")).toHaveAttribute("aria-pressed", "false");
    expect(
      within(screen.getByTestId("world-selection-sidebar")).getByText("0/3"),
    ).toBeInTheDocument();
  });

  it("communicates every ordered selection step and enables the start only at 3/3", async () => {
    renderHome();
    // This page builds the whole plan, so its one action creates the Match and
    // opens its room — there is no second page to continue to.
    expect(within(sidebar()).getByText("0/3")).toBeInTheDocument();
    expect(start()).toBeDisabled();
    for (const [index, name] of [
      "كرة القدم",
      "أنمي",
      "ألعاب الفيديو",
    ].entries()) {
      pick(name);
      expect(within(sidebar()).getByText(`${index + 1}/3`)).toBeInTheDocument();
      expect(
        within(planet(name)).getByText(String(index + 1)),
      ).toBeInTheDocument();
    }
    await waitFor(() => expect(start()).toBeEnabled());
  });

  it("creates the Match from here and opens its room", async () => {
    renderHome();
    pickThree();
    await createdFrom();
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-9"),
    );
    // The plan was already complete here, so nothing is handed to a second page.
    expect(mocks.push).not.toHaveBeenCalledWith("/matches/new");
  });

  it("keeps every coming-soon World muted and outside the interactive controls", () => {
    // The names come from the catalog now, not from a list in this file.
    renderHome();

    const upcoming = screen.getByTestId("upcoming-worlds");
    for (const label of ["الأفلام", "المسلسلات"]) {
      expect(within(upcoming).getByText(label)).toBeInTheDocument();
      expect(
        screen.queryByRole("button", { name: label }),
      ).not.toBeInTheDocument();
    }
    expect(within(upcoming).queryAllByRole("button")).toHaveLength(0);
  });

  it("does not infer an active Match from local browser state", () => {
    renderHome();
    expect(
      screen.queryByRole("region", { name: "أكمل من حيث توقفت" }),
    ).toBeNull();
  });
});

describe("the hero's solo trial link", () => {
  const trialLink = () => {
    renderHome();
    mocks.trackEvent.mockClear();
    return screen.getByTestId("hero-solo-trial");
  };
  const auxClick = (link: HTMLElement, button: number) =>
    fireEvent(link, new MouseEvent("auxclick", { bubbles: true, button }));

  it("offers a game against مقمق at plain /try", () => {
    const link = trialLink();
    expect(link).toHaveAttribute("href", "/try");
    expect(link).toHaveTextContent("العب ضد مقمق");
    expect(link).toHaveAttribute("title", "تجربة لحالك، بدون تسجيل");
  });

  it.each([
    ["a normal press", {}],
    ["a ctrl click", { ctrlKey: true }],
    ["a cmd click", { metaKey: true }],
  ])("counts %s once", (_name, init) => {
    fireEvent.click(trialLink(), init);
    expect(mocks.trackEvent.mock.calls).toEqual([["demo_cta_click"]]);
  });

  it("counts a middle click once", () => {
    auxClick(trialLink(), 1);
    expect(mocks.trackEvent.mock.calls).toEqual([["demo_cta_click"]]);
  });

  it("does not count a right click", () => {
    const link = trialLink();
    auxClick(link, 2);
    fireEvent.contextMenu(link);
    expect(mocks.trackEvent).not.toHaveBeenCalled();
  });
});
