import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MatchSetupFailure } from "@/features/match-setup/api/create-configured-match";

/** «العب الحين»: one tap from the hero to the waiting room. */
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
  fetchPlayableWorlds: async () =>
    ["w1", "w2", "w3", "w4"].map((id, index) => ({
      id,
      name: id,
      slug: id,
      sortOrder: index,
      scopeCount: 5,
      challengeConfigurationCount: 4,
      availability: "available",
    })),
  fetchPlayableWorld: vi.fn(),
  fetchPlayableScopes: async (worldId: string) =>
    [1, 2, 3, 4, 5].map((index) => ({
      id: `${worldId}-s${index}`,
      worldId,
      name: `نطاق ${index}`,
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
      return { data: mocks.scopeCheck(body) };
    throw new Error(`unexpected ${url}`);
  });
  mocks.createMatch.mockResolvedValue({
    sessionId: "session-9",
    reconnectToken: "token",
    snapshot: {},
  });
});

describe("«العب الحين»", () => {
  it("goes straight to the room, with no used-up Scope, however often it is pressed", async () => {
    mocks.availability = [
      { worldId: "w1", spentScopeIds: ["w1-s1", "w1-s2"], openScopeCount: 3 },
      { worldId: "w2", spentScopeIds: ["w2-s3"], openScopeCount: 4 },
    ];
    renderHome();
    fireEvent.click(playNow());
    fireEvent.click(playNow());
    expect(playNow()).toBeDisabled();
    expect(playNow()).toHaveTextContent("نجهّز لكم…");

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-9"),
    );
    // Still busy while the page is on its way out.
    expect(playNow()).toBeDisabled();
    expect(mocks.createMatch).toHaveBeenCalledTimes(1);
    const [{ occurrences }] = mocks.createMatch.mock.calls[0];
    const worlds = occurrences.map(
      (entry: { worldId: string }) => entry.worldId,
    );
    expect(worlds.sort()).toEqual(["w2", "w3", "w4"]);
    expect(
      occurrences.flatMap(
        (entry: { selectedScopeIds: string[] }) => entry.selectedScopeIds,
      ),
    ).not.toContain("w2-s3");
  });

  it("says so and leads to the Worlds when nothing can be drawn", async () => {
    mocks.scopeCheck.mockImplementation(
      (body: { selectedScopeIds: string[] }) => ({
        ok: false,
        shortfall: { scopeId: body.selectedScopeIds[0] },
      }),
    );
    const scrolledTo: string[] = [];
    Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
      configurable: true,
      value(this: HTMLElement) {
        scrolledTo.push(this.id);
      },
    });
    renderHome();
    fireEvent.click(playNow());
    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith(
        "ما لقينا عوالم جاهزة لكم الحين، اختاروا بأنفسكم",
      ),
    );
    expect(scrolledTo).toEqual(["worlds"]);
    expect(mocks.createMatch).not.toHaveBeenCalled();
    await waitFor(() => expect(playNow()).toBeEnabled());
  });

  it("offers the code, not a raw error, when there is no Match left", async () => {
    refuse("MATCH_TOKEN_REQUIRED");
    renderHome();
    fireEvent.click(playNow());
    const dialog = await screen.findByTestId("out-of-matches");
    expect(dialog).toHaveTextContent("خلصت مبارياتك");
    expect(dialog).toHaveTextContent(
      "حط كود BETA وتاخذ مباراتين زيادة لفترة محدودة",
    );
    expect(screen.getByTestId("gift-code-form")).toBeInTheDocument();
    expect(mocks.toastError).not.toHaveBeenCalled();
  });

  it("does not offer a code that is already used", async () => {
    mocks.account = { ...mocks.account, giftCodesRedeemed: ["BETA"] };
    refuse("MATCH_TOKEN_REQUIRED");
    renderHome();
    fireEvent.click(playNow());
    const dialog = await screen.findByTestId("out-of-matches");
    expect(dialog).not.toHaveTextContent("BETA");
    expect(dialog).toHaveTextContent("تبي أكثر؟ كلمنا");
  });

  it("reports any other refusal and can be pressed again", async () => {
    refuse("NETWORK_ERROR", "انقطع الاتصال");
    renderHome();
    fireEvent.click(playNow());
    await waitFor(() =>
      expect(mocks.toastError).toHaveBeenCalledWith("انقطع الاتصال"),
    );
    await waitFor(() => expect(playNow()).toBeEnabled());
  });

  it("sends a guest to sign in, then starts once on the way back", async () => {
    mocks.auth = { ...mocks.auth, isAuthenticated: false };
    const guest = renderHome();
    fireEvent.click(playNow());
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
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-9"),
    );
    player.unmount();

    renderHome();
    await act(async () => undefined);
    expect(playNow()).toBeEnabled();
    expect(mocks.createMatch).toHaveBeenCalledTimes(1);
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
    expect(playNow()).toBeEnabled();
    expect(mocks.createMatch).not.toHaveBeenCalled();
  });

  it("links to choosing the Worlds by hand", () => {
    renderHome();
    expect(
      screen.getByRole("link", { name: "أو اختر عوالمك بنفسك" }),
    ).toHaveAttribute("href", "#worlds");
  });
});
