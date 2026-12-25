import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MatchSetupFailure } from "@/features/match-setup/api/create-configured-match";

/** «العب الحين»: the tap shows what was drawn; the host's yes creates it. */
const mocks = vi.hoisted(() => ({
  auth: { isAuthenticated: true, isAdmin: false, isLoading: false, user: null },
  account: {} as Record<string, unknown>,
  availability: [] as unknown[],
  scopeCheck: vi.fn(),
  get: vi.fn(),
  post: vi.fn(),
  push: vi.fn(),
  createMatch: vi.fn(),
  toastError: vi.fn(),
  worlds: vi.fn(),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => mocks.auth,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push }),
}));
vi.mock("sonner", () => ({
  toast: { error: mocks.toastError, success: vi.fn() },
}));
vi.mock("@/lib/api/client", () => ({
  default: { get: mocks.get, post: mocks.post },
}));
vi.mock("@/features/live-game-session/api/live-session-api", () => ({
  createLiveSession: vi.fn(),
  cancelLiveSession: vi.fn(),
  takeOverPreviousPlayers: async () => undefined,
}));
vi.mock("@/features/match-setup/api/create-configured-match", async (load) => ({
  ...(await load<
    typeof import("@/features/match-setup/api/create-configured-match")
  >()),
  createConfiguredMatch: mocks.createMatch,
}));
vi.mock("@/features/worlds/api/player-catalog.api", () => ({
  fetchPlayableWorlds: mocks.worlds,
  fetchPlayableWorld: vi.fn(),
  fetchPlayableScopes: async (worldId: string) =>
    [1, 2, 3, 4, 5].map((index) => ({
      id: `${worldId}-s${index}`,
      worldId,
      name: `${worldId} نطاق ${index}`,
      slug: `s${index}`,
      sortOrder: index,
      readyContentItemCount: 3,
      usableSlots: [
        {
          slotKey: "slot_1",
          challengeTypeSlug: "xo",
          family: "xo",
          displayName: "XO",
          sortOrder: 0,
        },
      ],
    })),
}));

import { WorldsHome } from "@/features/worlds/components/worlds-home";

const renderHome = () =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <WorldsHome />
    </QueryClientProvider>,
  );

const playNow = () => screen.getByTestId("hero-play-now");
const layer = () => screen.getByTestId("play-now-layer");
const noLayer = () =>
  expect(screen.queryByTestId("play-now-layer")).not.toBeInTheDocument();
const gatherPlayers = () => screen.findByTestId("play-now-start");
/** The Worlds on the cards, in the order they are dealt. */
const dealt = async () =>
  (await screen.findAllByTestId("play-now-world")).map(
    (card) => within(card).getByRole("heading").textContent,
  );
const CONTENT_SHORT = (body: { selectedScopeIds: string[] }) => ({
  ok: false,
  shortfall: { scopeId: body.selectedScopeIds[0] },
});
let scrolledTo: string[] = [];
const refuse = (code: string, message = "raw") =>
  mocks.createMatch.mockRejectedValue(
    new MatchSetupFailure({ code, message, retryable: true }, true),
  );

beforeEach(() => {
  vi.clearAllMocks();
  window.sessionStorage.clear();
  mocks.auth = {
    isAuthenticated: true,
    isAdmin: false,
    isLoading: false,
    user: null,
  };
  mocks.account = {
    balance: 0,
    campaign: { open: true },
    weekly: { limit: 0, used: 0, remaining: 0 },
    firstMatchFree: false,
    giftCodesRedeemed: [],
  };
  mocks.availability = [];
  mocks.worlds.mockImplementation(async () =>
    ["w1", "w2", "w3", "w4"].map((id, index) => ({
      id,
      name: id,
      slug: id,
      sortOrder: index,
      scopeCount: 5,
      challengeConfigurationCount: 4,
      availability: "available",
    })),
  );
  scrolledTo = [];
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value(this: HTMLElement) {
      scrolledTo.push(this.id);
    },
  });
  mocks.scopeCheck.mockReturnValue({ ok: true });
  mocks.get.mockImplementation(async (url: string) => {
    if (url === "/match-setup/scope-availability")
      return { data: mocks.availability };
    if (url === "/tokens/me") return { data: mocks.account };
    if (url === "/payments/packs")
      return { data: { packs: [], selling: false } };
    return { data: [] };
  });
  mocks.post.mockImplementation(async (url: string, body: unknown) => {
    if (url === "/match-setup/scope-check")
      return { data: await mocks.scopeCheck(body) };
    throw new Error(`unexpected ${url}`);
  });
  mocks.createMatch.mockResolvedValue({
    sessionId: "session-9",
    reconnectToken: "token",
    snapshot: {},
  });
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("«العب الحين»", () => {
  it("opens the layer on the tap, before anything is drawn", async () => {
    let answer = (_: unknown) => {};
    mocks.scopeCheck.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    renderHome();
    fireEvent.click(playNow());
    expect(layer()).toHaveAttribute("data-stage", "picking");
    expect(screen.getAllByTestId("play-now-card-back")).toHaveLength(3);
    // The page behind is out of reach, and the button carries no loading state.
    expect(playNow().closest("[inert]")).not.toBeNull();
    expect(playNow()).toHaveTextContent(/^العب الحين$/);

    await waitFor(() => expect(mocks.scopeCheck).toHaveBeenCalled());
    expect(layer()).toHaveAttribute("data-stage", "picking");
    await act(async () => answer({ ok: true }));
    expect(
      await screen.findByRole("dialog", { name: "هذي عوالمكم الليلة" }),
    ).toHaveAttribute("data-stage", "cards");
    expect(mocks.createMatch).not.toHaveBeenCalled();
  });

  it("deals the drawn Worlds and Scopes in play order, and creates exactly those once", async () => {
    mocks.availability = [
      { worldId: "w1", spentScopeIds: ["w1-s1", "w1-s2"], openScopeCount: 3 },
      { worldId: "w2", spentScopeIds: ["w2-s3"], openScopeCount: 4 },
    ];
    renderHome();
    fireEvent.click(playNow());
    const worlds = await dealt();
    const cards = screen.getAllByTestId("play-now-world");
    expect([...worlds].sort()).toEqual(["w2", "w3", "w4"]);
    await waitFor(() =>
      expect(within(cards[0]).getAllByRole("listitem")).toHaveLength(4),
    );
    const start = await gatherPlayers();
    fireEvent.click(start);
    fireEvent.click(start);
    expect(start).toBeDisabled();
    expect(start).toHaveTextContent("نجهّز الغرفة…");
    // On its way: neither way out of the layer is offered.
    fireEvent.keyDown(layer(), { key: "Escape" });
    expect(screen.getByTestId("play-now-close")).toBeDisabled();

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-9"),
    );
    // Still busy while the page is on its way out.
    expect(screen.getByTestId("play-now-start")).toBeDisabled();
    expect(mocks.createMatch).toHaveBeenCalledTimes(1);
    const [{ occurrences }] = mocks.createMatch.mock.calls[0] as [
      { occurrences: { worldId: string; selectedScopeIds: string[] }[] },
    ];
    expect(occurrences.map((entry) => entry.worldId)).toEqual(worlds);
    occurrences.forEach((entry, index) => {
      expect(cards[index]).toHaveTextContent(String(index + 1));
      expect(
        within(cards[index])
          .getAllByRole("listitem")
          .map((item) => item.textContent),
      ).toEqual(
        entry.selectedScopeIds.map((id) => id.replace("-s", " نطاق ")),
      );
    });
    expect(
      occurrences.flatMap((entry) => entry.selectedScopeIds),
    ).not.toContain("w2-s3");
  });

  it("«غيّر» puts the set in the setup below and creates nothing", async () => {
    renderHome();
    fireEvent.click(playNow());
    const worlds = await dealt();
    fireEvent.click(screen.getByTestId("play-now-customise"));
    noLayer();
    const bar = screen.getByTestId("world-selection-sidebar");
    expect(bar).toHaveTextContent("3/3");
    // The Worlds are there to swap; their Scopes are changed in the room.
    expect(
      within(bar)
        .getAllByRole("button", { name: /^شيل/ })
        .map((button) => button.getAttribute("aria-label")),
    ).toEqual(worlds.map((world) => `شيل ${world}`));
    expect(screen.getByTestId("worlds-home-start")).toBeEnabled();
    expect(scrolledTo).toEqual(["worlds"]);
    expect(document.getElementById("worlds-title")).toHaveFocus();
    expect(mocks.createMatch).not.toHaveBeenCalled();
  });

  it.each([
    ["×", () => fireEvent.click(screen.getByTestId("play-now-close"))],
    ["Escape", () => fireEvent.keyDown(layer(), { key: "Escape" })],
  ])("%s closes it, creates nothing, and gives the page back", async (_, leave) => {
    renderHome();
    fireEvent.click(playNow());
    await dealt();
    leave();
    noLayer();
    expect(playNow().closest("[inert]")).toBeNull();
    expect(playNow()).toHaveFocus();
    expect(screen.getByTestId("world-selection-sidebar")).toHaveTextContent(
      "0/3",
    );
    expect(mocks.createMatch).not.toHaveBeenCalled();
  });

  it("stays closed when the draw answers after it was closed", async () => {
    let answer = (_: unknown) => {};
    mocks.scopeCheck.mockReturnValue(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    renderHome();
    fireEvent.click(playNow());
    await waitFor(() => expect(mocks.scopeCheck).toHaveBeenCalled());
    fireEvent.keyDown(layer(), { key: "Escape" });
    await act(async () => answer({ ok: true }));
    noLayer();
  });

  it("keeps Tab inside the layer", async () => {
    renderHome();
    fireEvent.click(playNow());
    await dealt();
    const close = screen.getByTestId("play-now-close");
    const last = screen.getByTestId("play-now-customise");
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(close).toHaveFocus();
    fireEvent.keyDown(close, { key: "Tab", shiftKey: true });
    expect(last).toHaveFocus();
  });

  it("says so in the layer and leads to the Worlds when nothing can be drawn", async () => {
    mocks.scopeCheck.mockImplementation(CONTENT_SHORT);
    renderHome();
    fireEvent.click(playNow());
    const choose = await screen.findByTestId("play-now-choose");
    expect(layer()).toHaveTextContent(
      "ما لقينا عوالم جاهزة لكم الحين، اختاروا بأنفسكم",
    );
    expect(mocks.toastError).not.toHaveBeenCalled();
    expect(scrolledTo).toEqual([]);
    fireEvent.click(choose);
    noLayer();
    expect(scrolledTo).toEqual(["worlds"]);
    expect(mocks.createMatch).not.toHaveBeenCalled();
  });

  it("offers the code field, not a raw error, when there is no Match left", async () => {
    refuse("MATCH_TOKEN_REQUIRED");
    renderHome();
    fireEvent.click(playNow());
    fireEvent.click(await gatherPlayers());
    const dialog = await screen.findByTestId("out-of-matches");
    noLayer();
    expect(dialog).toHaveTextContent("خلصت مبارياتك");
    expect(dialog).toHaveTextContent("إذا عندك كود حطه هنا.");
    expect(dialog).not.toHaveTextContent("BETA");
    expect(screen.getByTestId("gift-code-form")).toBeInTheDocument();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("says the same to an account that already used a code", async () => {
    mocks.account = { ...mocks.account, giftCodesRedeemed: ["BETA"] };
    refuse("MATCH_TOKEN_REQUIRED");
    renderHome();
    fireEvent.click(playNow());
    fireEvent.click(await gatherPlayers());
    const dialog = await screen.findByTestId("out-of-matches");
    expect(dialog).toHaveTextContent("إذا عندك كود حطه هنا.");
    expect(dialog).toHaveTextContent("تبي أكثر؟ كلمنا");
  });

  it("draws again once when a Scope runs short at creation, then gives up", async () => {
    refuse("MATCH_SCOPE_CONTENT_SHORT");
    renderHome();
    fireEvent.click(playNow());
    fireEvent.click(await gatherPlayers());
    expect(
      await screen.findByText(
        "بدّلنا لكم العوالم، الأولى ما عاد فيها أسئلة تكفي.",
      ),
    ).toBeInTheDocument();
    // The new set is shown, never started behind the host's back.
    expect(mocks.createMatch).toHaveBeenCalledTimes(1);

    fireEvent.click(await gatherPlayers());
    expect(await screen.findByTestId("play-now-choose")).toBeInTheDocument();
    expect(mocks.createMatch).toHaveBeenCalledTimes(2);
  });

  it("reports any other refusal in the layer, keeps the cards, and can be retried", async () => {
    refuse("NETWORK_ERROR", "انقطع الاتصال");
    renderHome();
    fireEvent.click(playNow());
    const worlds = await dealt();
    fireEvent.click(await gatherPlayers());
    expect(await screen.findByTestId("play-now-error")).toHaveTextContent(
      "انقطع الاتصال",
    );
    expect(await dealt()).toEqual(worlds);
    expect(mocks.toastError).not.toHaveBeenCalled();

    mocks.createMatch.mockResolvedValue({
      sessionId: "session-9",
      reconnectToken: "token",
      snapshot: {},
    });
    fireEvent.click(await gatherPlayers());
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-9"),
    );
  });

  it("says when the Worlds cannot be read, and reads them again", async () => {
    const worlds = mocks.worlds.getMockImplementation()!;
    mocks.worlds.mockRejectedValue(new Error("offline"));
    renderHome();
    fireEvent.click(playNow());
    const retry = await screen.findByTestId("play-now-retry");
    expect(layer()).toHaveTextContent("تعذر تحميل العوالم");
    mocks.worlds.mockImplementation(worlds);
    fireEvent.click(retry);
    expect(await dealt()).toHaveLength(3);
  });

  it("sends a guest to sign in, then opens once on the way back", async () => {
    mocks.auth = { ...mocks.auth, isAuthenticated: false };
    const guest = renderHome();
    fireEvent.click(playNow());
    noLayer();
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/login"));
    expect(window.sessionStorage.getItem("akwaan:post-auth-destination")).toBe(
      "/",
    );
    expect(mocks.get).not.toHaveBeenCalledWith(
      "/match-setup/scope-availability",
      expect.anything(),
    );
    guest.unmount();

    mocks.auth = { ...mocks.auth, isAuthenticated: true };
    const player = renderHome();
    expect(await dealt()).toHaveLength(3);
    expect(mocks.createMatch).not.toHaveBeenCalled();
    player.unmount();

    renderHome();
    await act(async () => undefined);
    noLayer();
  });

  it("forgets the tap when the guest comes back without signing in", async () => {
    mocks.auth = { ...mocks.auth, isAuthenticated: false };
    const guest = renderHome();
    fireEvent.click(playNow());
    await waitFor(() => expect(mocks.push).toHaveBeenCalledWith("/login"));
    guest.unmount();
    renderHome().unmount();

    mocks.auth = { ...mocks.auth, isAuthenticated: true };
    renderHome();
    await act(async () => undefined);
    noLayer();
  });

  it.each([
    ["shuffles where motion is welcome", true],
    ["holds the cards still under reduced motion", false],
  ])("%s", async (_, motion) => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query.includes("no-preference") ? motion : !motion,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    mocks.scopeCheck.mockReturnValue(new Promise(() => undefined));
    renderHome();
    fireEvent.click(playNow());
    expect(screen.getByTestId("play-now-cards")).toHaveAttribute(
      "data-motion",
      motion ? "animated" : "reduced",
    );
    expect(document.querySelectorAll(".akwaan-card-shuffle")).toHaveLength(
      motion ? 3 : 0,
    );
  });

  it("links to choosing the Worlds by hand", () => {
    renderHome();
    expect(
      screen.getByRole("link", { name: "أو اختر عوالمك بنفسك" }),
    ).toHaveAttribute("href", "#worlds");
  });
});
