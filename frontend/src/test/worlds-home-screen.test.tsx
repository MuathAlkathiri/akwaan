import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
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

vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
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

/** A side World comes to the middle on the first press and opens on the next. */
function openWorld(name: string) {
  centreWorld(name);
  fireEvent.click(planet(name));
}

function chooseFourScopes() {
  for (let index = 1; index <= 4; index += 1) {
    fireEvent.click(screen.getByRole("button", { name: `نطاق ${index}` }));
  }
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

  it("opens a World over the home page, which stays behind out of reach", () => {
    renderHome();
    openWorld("كرة القدم");

    const overlay = screen.getByRole("dialog");
    expect(overlay).toBe(screen.getByTestId("scope-focus-mode"));
    expect(overlay).toHaveAttribute("aria-modal", "true");
    expect(
      screen.getByRole("heading", { name: "اختر نطاقات كرة القدم" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "كرة القدم" })).toBeInTheDocument();
    expect(
      screen.getByText("حدد النطاقات اللي تبغون تدخل في المباراة."),
    ).toBeInTheDocument();
    // The orbit is the only view.
    expect(screen.getByTestId("scope-orbit")).toBeInTheDocument();
    expect(screen.getAllByTestId("scope-capsule")[0]).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(screen.queryByRole("button", { name: "قائمة" })).toBeNull();
    // The home is still drawn behind, hidden from assistive tech and inert.
    expect(screen.getByTestId("world-selection-sidebar")).toBeInTheDocument();
    expect(
      screen.getByTestId("world-selection-sidebar").closest("[inert]"),
    ).not.toBeNull();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("goes back on a press anywhere that is not a Scope or a control", () => {
    renderHome();
    openWorld("كرة القدم");
    fireEvent.click(screen.getByRole("button", { name: "نطاق 1" }));
    // A Scope is a pick, not a way out.
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    // The tray and the World in the middle are not background either.
    fireEvent.click(screen.getByTestId("scope-orbit-tray"));
    fireEvent.click(screen.getByTestId("scope-orbit-world"));
    expect(screen.getByRole("dialog")).toBeInTheDocument();

    fireEvent.click(screen.getByTestId("scope-orbit"));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    // Nothing unconfirmed was kept.
    expect(screen.getByRole("button", { name: "كرة القدم" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("goes back on Escape", () => {
    renderHome();
    openWorld("كرة القدم");
    fireEvent.keyDown(screen.getByRole("dialog"), { key: "Escape" });
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("builds a guest selection locally and updates the selected Worlds rail", () => {
    renderHome();
    openWorld("كرة القدم");
    const confirm = screen.getAllByRole("button", {
      name: /تأكيد النطاقات/,
    })[0];
    expect(confirm).toBeDisabled();
    chooseFourScopes();
    expect(confirm).not.toBeDisabled();
    expect(screen.getByRole("button", { name: "نطاق 5" })).toBeDisabled();
    fireEvent.click(confirm);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.queryByTestId("scope-focus-mode")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "كرة القدم" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      within(screen.getByRole("button", { name: "كرة القدم" })).getByText("1"),
    ).toBeInTheDocument();
    // The picks ride the World's pill in the selection bar, as one quiet
    // line in pick order, and nowhere under the globe.
    const bar = screen.getByTestId("world-selection-sidebar");
    expect(within(bar).getByTestId("selected-scope-names")).toHaveTextContent(
      "نطاق 1 · نطاق 2 · نطاق 3 · نطاق 4",
    );
    expect(within(bar).getAllByTestId("selected-scope-names")).toHaveLength(1);
    // One quiet line that ends in «…» rather than growing the bar; the full
    // list stays in its title.
    const picks = within(bar).getByTestId("selected-scope-names");
    expect(picks).toHaveClass("truncate");
    expect(picks).toHaveAttribute("title", "نطاق 1 · نطاق 2 · نطاق 3 · نطاق 4");
    expect(screen.queryByTestId("world-scope-chips")).toBeNull();
    expect(mocks.push).not.toHaveBeenCalled();
  });

  it("discards unconfirmed Scope changes when returning to Worlds", () => {
    renderHome();
    openWorld("كرة القدم");
    fireEvent.click(screen.getByRole("button", { name: "نطاق 1" }));
    fireEvent.click(screen.getByRole("button", { name: "نطاق 2" }));
    fireEvent.click(screen.getAllByRole("button", { name: "رجوع للعوالم" })[0]);

    expect(screen.getByRole("button", { name: "كرة القدم" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    expect(
      within(screen.getByTestId("world-selection-sidebar")).queryByRole(
        "button",
        { name: "تعديل كرة القدم" },
      ),
    ).toBeNull();
    openWorld("كرة القدم");
    expect(screen.getByTestId("scope-count")).toHaveTextContent(
      "0 من 4 مختارة",
    );
  });

  it("hydrates confirmed Scopes when editing without reordering the World", () => {
    renderHome();
    openWorld("كرة القدم");
    chooseFourScopes();
    fireEvent.click(
      screen.getAllByRole("button", { name: /تأكيد النطاقات/ })[0],
    );

    openWorld("كرة القدم");
    expect(screen.getByTestId("scope-count")).toHaveTextContent(
      "4 من 4 مختارة",
    );
    expect(screen.getByRole("button", { name: "نطاق 1" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    fireEvent.click(screen.getByRole("button", { name: "نطاق 1" }));
    fireEvent.click(screen.getByRole("button", { name: "نطاق 5" }));
    fireEvent.click(
      screen.getAllByRole("button", { name: /تأكيد النطاقات/ })[0],
    );

    expect(screen.getByRole("button", { name: "كرة القدم" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(
      within(screen.getByRole("button", { name: "كرة القدم" })).getByText("1"),
    ).toBeInTheDocument();
    expect(screen.getByText(/نطاق 5/)).toBeInTheDocument();
  });

  it("keeps the exactly-three World limit after confirmed Scope selections", () => {
    renderHome();
    for (const worldName of ["كرة القدم", "أنمي", "ألعاب الفيديو"]) {
      openWorld(worldName);
      chooseFourScopes();
      fireEvent.click(
        screen.getAllByRole("button", { name: /تأكيد النطاقات/ })[0],
      );
    }

    expect(
      within(screen.getByTestId("world-selection-sidebar")).getByText("3/3"),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "تاريخ" })).toBeDisabled();
    expect(
      screen.getByRole("button", { name: "كرة القدم" }),
    ).not.toBeDisabled();
  });

  const pick = (name: string) => {
    openWorld(name);
    chooseFourScopes();
    fireEvent.click(
      screen.getAllByRole("button", { name: /تأكيد النطاقات/ })[0],
    );
  };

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

  it("opens a World from the keyboard right after a swipe", () => {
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
    expect(screen.getByRole("dialog")).toBeInTheDocument();
  });

  it("takes a World back out from the middle of the wheel", () => {
    renderHome();
    openWorld("أنمي");
    chooseFourScopes();
    fireEvent.click(
      screen.getAllByRole("button", { name: /تأكيد النطاقات/ })[0],
    );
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

  it("communicates every ordered selection step and enables the start only at 3/3", () => {
    renderHome();
    // This page builds the whole plan, so its one action creates the Match and
    // opens its room — there is no second page to continue to.
    const start = screen.getByTestId("worlds-home-start");

    expect(
      within(screen.getByTestId("world-selection-sidebar")).getByText("0/3"),
    ).toBeInTheDocument();
    expect(start).toBeDisabled();

    for (const [index, worldName] of [
      "كرة القدم",
      "أنمي",
      "ألعاب الفيديو",
    ].entries()) {
      openWorld(worldName);
      chooseFourScopes();
      fireEvent.click(
        screen.getAllByRole("button", { name: /تأكيد النطاقات/ })[0],
      );

      const sidebar = screen.getByTestId("world-selection-sidebar");
      expect(within(sidebar).getByText(`${index + 1}/3`)).toBeInTheDocument();
      expect(
        within(sidebar).getByRole("button", { name: `تعديل ${worldName}` }),
      ).toBeInTheDocument();
      expect(
        within(screen.getByRole("button", { name: worldName })).getByText(
          String(index + 1),
        ),
      ).toBeInTheDocument();
    }

    expect(screen.getByTestId("worlds-home-start")).not.toBeDisabled();
  });

  it("creates the Match from here and opens its room", async () => {
    renderHome();
    for (const worldName of ["كرة القدم", "أنمي", "ألعاب الفيديو"]) {
      openWorld(worldName);
      chooseFourScopes();
      fireEvent.click(
        screen.getAllByRole("button", { name: /تأكيد النطاقات/ })[0],
      );
    }

    fireEvent.click(screen.getByTestId("worlds-home-start"));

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
