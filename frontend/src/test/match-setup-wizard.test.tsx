import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { PlayableScope, PlayableWorld } from "@/features/worlds/types";

/**
 * The pre-match setup journey, end to end in the browser environment.
 *
 * The load-bearing assertion is negative: while the host is choosing Worlds and
 * Scopes, *no* server call happens at all. The Match is created once, by the last
 * button, from one payload.
 */

const ANIME = "world-anime";
const FOOTBALL = "world-football";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  createSession: vi.fn(),
  markReady: vi.fn(),
  startSession: vi.fn(),
  createMatch: vi.fn(),
  cancelSession: vi.fn(),
  takeOverPlayers: vi.fn(),
  scopeAvailability: vi.fn(),
  scopeCheck: vi.fn(),
}));

/** Every server call the wizard could possibly make, counted in one place. */
const serverCalls = () =>
  mocks.createSession.mock.calls.length +
  mocks.markReady.mock.calls.length +
  mocks.startSession.mock.calls.length +
  mocks.createMatch.mock.calls.length +
  mocks.cancelSession.mock.calls.length;

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.push }),
  useParams: () => ({}),
  useSearchParams: () => new URLSearchParams(),
}));

vi.mock("@/features/live-game-session/api/live-session-api", () => ({
  createLiveSession: mocks.createSession,
  cancelLiveSession: mocks.cancelSession,
  takeOverPreviousPlayers: mocks.takeOverPlayers,
}));

vi.mock("@/features/match-setup/api/unified-match.api", () => ({
  createUnifiedMatch: mocks.createMatch,
  markLiveSessionReady: mocks.markReady,
  startLiveSession: mocks.startSession,
}));

// The setup reads about the host's own account (used-up Scopes, whether four
// Scopes can fill the board). Reads, not creation: they are not server calls in
// the sense the negative assertions above count.
vi.mock("@/features/match-setup/api/setup-content-check", () => ({
  useScopeAvailability: (worldIds: string[]) =>
    mocks.scopeAvailability(worldIds),
  useScopeCheck: (worldId: string, selectedScopeIds: string[]) =>
    mocks.scopeCheck(worldId, selectedScopeIds),
}));

vi.mock("@/components/auth/require-auth", () => ({
  RequireAuth: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

const world = (id: string, name: string): PlayableWorld => ({
  id,
  name,
  slug: id,
  description: `${name} description`,
  sortOrder: 0,
  scopeCount: 8,
  challengeConfigurationCount: 4,
});

const scope = (id: string, name: string, worldId: string): PlayableScope => ({
  id,
  worldId,
  name,
  slug: id,
  description: `${name} scope`,
  sortOrder: Number(id.split("-").pop() ?? 0),
  readyContentItemCount: 6,
  usableSlots: [
    {
      slotKey: "slot_1",
      challengeTypeSlug: "read-your-opponent",
      family: "ryo",
      displayName: "اقرأ خصمك",
      sortOrder: 0,
    },
    {
      slotKey: "slot_2",
      challengeTypeSlug: "closest",
      family: "closest",
      displayName: "مين أقرب",
      sortOrder: 1,
    },
    {
      slotKey: "slot_3",
      challengeTypeSlug: "rakkibha",
      family: "rakkibha",
      displayName: "معلومات مقسمة",
      sortOrder: 2,
    },
    {
      slotKey: "slot_4",
      challengeTypeSlug: "top-five",
      family: "top-five",
      displayName: "توب 5",
      sortOrder: 3,
    },
  ],
});

const scopesByWorld: Record<string, PlayableScope[]> = {
  [ANIME]: Array.from({ length: 8 }, (_, index) =>
    scope(`anime-scope-${index}`, `نطاق أنمي ${index}`, ANIME),
  ),
  [FOOTBALL]: Array.from({ length: 6 }, (_, index) =>
    scope(`football-scope-${index}`, `نطاق كرة ${index}`, FOOTBALL),
  ),
};

vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({
    data: [world(ANIME, "انمي"), world(FOOTBALL, "كرة القدم")],
    isLoading: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
  usePlayableWorld: (worldId?: string) => ({
    data: worldId
      ? [world(ANIME, "انمي"), world(FOOTBALL, "كرة القدم")].find(
          (entry) => entry.id === worldId,
        )
      : undefined,
    isLoading: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
  usePlayableScopes: (worldId?: string) => ({
    data: worldId ? (scopesByWorld[worldId] ?? []) : [],
    isLoading: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    refetch: vi.fn(),
  }),
}));

import { MatchSetupWizard } from "@/features/match-setup";
import { MATCH_SETUP_DRAFT_STORAGE_KEY } from "@/features/match-setup";

const boardSnapshot = (sessionId: string) => ({
  sessionId,
  revision: 0,
  status: "waiting",
  match: {
    id: "match-1",
    revision: 0,
    setupMode: "unified_preconfigured",
    status: "active",
    stage: { key: "board" },
    unified: {
      occurrences: [
        { occurrenceIndex: 0, worldId: ANIME },
        { occurrenceIndex: 1, worldId: FOOTBALL },
        { occurrenceIndex: 2, worldId: ANIME },
      ],
      board: { positions: Array.from({ length: 12 }), totalPositionCount: 12 },
    },
  },
});

beforeEach(() => {
  window.sessionStorage.clear();
  for (const mock of Object.values(mocks)) mock.mockReset();
  mocks.createSession.mockResolvedValue({
    reconnectToken: "reconnect-token",
    snapshot: { sessionId: "session-1", revision: 0, status: "waiting" },
  });
  mocks.markReady.mockResolvedValue({ sessionId: "session-1", revision: 1 });
  mocks.startSession.mockResolvedValue({ sessionId: "session-1", revision: 2 });
  mocks.createMatch.mockResolvedValue(boardSnapshot("session-1"));
  mocks.cancelSession.mockResolvedValue({ sessionId: "session-1", revision: 3 });
  mocks.takeOverPlayers.mockResolvedValue({ invitedPlayerCount: 0 });
  // Nothing used up, and any four Scopes can fill the board.
  mocks.scopeAvailability.mockReturnValue({ data: undefined });
  mocks.scopeCheck.mockReturnValue({ data: { ok: true }, isFetching: false });
});

/** Picks a World, then its first four offered Scopes, then continues. */
async function configureOccurrence(
  user: ReturnType<typeof userEvent.setup>,
  worldName: string,
  scopeNames: string[],
  { confirm = true }: { confirm?: boolean } = {},
) {
  await user.click(screen.getByRole("button", { name: worldName }));
  for (const name of scopeNames) {
    await user.click(screen.getByRole("button", { name }));
  }
  if (confirm) await user.click(screen.getByRole("button", { name: "متابعة" }));
}

const ANIME_FIRST_FOUR = [
  "نطاق أنمي 0",
  "نطاق أنمي 1",
  "نطاق أنمي 2",
  "نطاق أنمي 3",
];
const ANIME_SECOND_FOUR = [
  "نطاق أنمي 4",
  "نطاق أنمي 5",
  "نطاق أنمي 6",
  "نطاق أنمي 7",
];
const FOOTBALL_FOUR = [
  "نطاق كرة 0",
  "نطاق كرة 1",
  "نطاق كرة 2",
  "نطاق كرة 3",
];

/**
 * Anime, Football, Anime again from a different pool — every choice made, and
 * the last one left unconfirmed.
 *
 * Confirming the third occurrence is what creates the Match now, so a helper
 * that confirmed it would make every test create one. The tests that want a
 * Match press جهّز الغرفة themselves.
 */
async function configureWholeMatch(user: ReturnType<typeof userEvent.setup>) {
  await configureOccurrence(user, "انمي", ANIME_FIRST_FOUR);
  await configureOccurrence(user, "كرة القدم", FOOTBALL_FOUR);
  await configureOccurrence(user, "انمي", ANIME_SECOND_FOUR, { confirm: false });
}

describe("pre-match setup wizard", () => {
  it("begins on the first occurrence's World selection", () => {
    render(<MatchSetupWizard />);

    expect(
      screen.getByRole("heading", { name: "اختر العالم الأول" }),
    ).toBeTruthy();
    expect(screen.getByTestId("match-setup-wizard").dataset.step).toBe("world");
    // No sequential stage is ever rendered here.
    expect(screen.queryByText(/رمية الاختيار/)).toBeNull();
    expect(serverCalls()).toBe(0);
  });

  it("says once, on the first World only, that a big screen is better", async () => {
    const user = userEvent.setup();
    render(<MatchSetupWizard />);
    expect(screen.getByTestId("big-screen-note")).toHaveTextContent(
      "أكوان أحلى على شاشة كبيرة مشتركة أو لابتوب",
    );
    await configureOccurrence(user, "انمي", ANIME_FIRST_FOUR);
    expect(screen.queryByTestId("big-screen-note")).toBeNull();
  });

  it("opens directly on Scopes when a World comes from the home card", async () => {
    render(<MatchSetupWizard initialWorldId={ANIME} />);

    await waitFor(() =>
      expect(screen.getByTestId("match-setup-wizard").dataset.step).toBe(
        "scopes",
      ),
    );
    expect(
      screen.getByRole("heading", { name: "اختر 4 نطاقات لهذا العالم" }),
    ).toBeTruthy();
    // The orbit is the only view.
    expect(screen.getAllByTestId("scope-capsule")).toHaveLength(8);
    expect(screen.queryByRole("button", { name: "قائمة" })).toBeNull();
    expect(screen.getByTestId("scope-count")).toHaveTextContent("0/4");
    expect(serverCalls()).toBe(0);
  });

  it("opens the Scope step for the chosen World and enforces exactly four", async () => {
    const user = userEvent.setup();
    render(<MatchSetupWizard />);

    await user.click(screen.getByRole("button", { name: "انمي" }));
    expect(
      screen.getByRole("heading", { name: "اختر 4 نطاقات لهذا العالم" }),
    ).toBeTruthy();
    // No artwork per Scope: every capsule carries the same star disc.
    expect(screen.getAllByTestId("scope-capsule")).toHaveLength(8);
    expect(screen.getAllByTestId("scope-star-disc")).toHaveLength(8);
    expect(screen.queryByTestId("scope-card-media")).toBeNull();
    expect(screen.getByTestId("scope-count").textContent).toBe("0/4");
    // Three Scopes cannot continue.
    for (const name of ANIME_FIRST_FOUR.slice(0, 3)) {
      await user.click(screen.getByRole("button", { name }));
    }
    expect(screen.getByTestId("scope-count").textContent).toBe("3/4");
    expect(
      screen.getByRole("button", { name: "متابعة" }).hasAttribute("disabled"),
    ).toBe(true);

    await user.click(screen.getByRole("button", { name: ANIME_FIRST_FOUR[3] }));
    expect(screen.getByTestId("scope-count").textContent).toBe("4/4");
    expect(
      screen.getByRole("button", { name: "متابعة" }).hasAttribute("disabled"),
    ).toBe(false);
  });

  it("refuses a fifth Scope until one is released", async () => {
    const user = userEvent.setup();
    render(<MatchSetupWizard />);

    await user.click(screen.getByRole("button", { name: "انمي" }));
    for (const name of ANIME_FIRST_FOUR) {
      await user.click(screen.getByRole("button", { name }));
    }
    const fifth = screen.getByRole("button", { name: "نطاق أنمي 4" });
    expect(fifth.hasAttribute("disabled")).toBe(true);
    await user.click(fifth);
    expect(screen.getByTestId("scope-count").textContent).toBe("4/4");

    await user.click(screen.getByRole("button", { name: ANIME_FIRST_FOUR[0] }));
    expect(screen.getByTestId("scope-count").textContent).toBe("3/4");
    await user.click(screen.getByRole("button", { name: "نطاق أنمي 4" }));
    expect(screen.getByTestId("scope-count").textContent).toBe("4/4");
  });

  it("clears the Scopes when the occurrence's World is changed", async () => {
    const user = userEvent.setup();
    render(<MatchSetupWizard />);

    await user.click(screen.getByRole("button", { name: "انمي" }));
    for (const name of ANIME_FIRST_FOUR) {
      await user.click(screen.getByRole("button", { name }));
    }
    await user.click(screen.getByRole("button", { name: "تغيير العالم" }));
    await user.click(screen.getByRole("button", { name: "كرة القدم" }));

    expect(screen.getByTestId("scope-count").textContent).toBe("0/4");
    expect(screen.getByRole("button", { name: "نطاق كرة 0" })).toBeTruthy();
  });

  it("offers the room on the last occurrence instead of a team step", async () => {
    const user = userEvent.setup();
    render(<MatchSetupWizard />);

    await configureWholeMatch(user);

    // No step follows the third occurrence: the host sets up no teams at all,
    // because a Match is always الأزرق against الأحمر.
    expect(screen.getByTestId("match-setup-wizard").dataset.step).toBe("scopes");
    expect(screen.queryByRole("heading", { name: "جهزوا الفريقين" })).toBeNull();
    expect(screen.queryByText("آخر خطوة")).toBeNull();
    expect(screen.getByRole("button", { name: "جهّز الغرفة" })).toBeTruthy();
    expect(
      screen.getByText("كل شي جاهز — نفتح الغرفة ونستنى اللاعبين."),
    ).toBeTruthy();
    // Reaching the end creates nothing.
    expect(screen.queryByText(/رمز الانضمام|QR/)).toBeNull();
    expect(serverCalls()).toBe(0);
  });

  it("keeps the stored draft while the last occurrence is still unconfirmed", async () => {
    const user = userEvent.setup();
    render(<MatchSetupWizard />);
    await configureWholeMatch(user);
    await waitFor(() =>
      expect(window.sessionStorage.getItem(MATCH_SETUP_DRAFT_STORAGE_KEY)).not.toBeNull(),
    );
    const stored = JSON.parse(
      window.sessionStorage.getItem(MATCH_SETUP_DRAFT_STORAGE_KEY)!,
    );
    expect(stored.draft).not.toHaveProperty("teamNames");
    expect(stored.draft).not.toHaveProperty("teamColorIds");
    expect(serverCalls()).toBe(0);
  });

  it("creates nothing until جهّز الغرفة, then creates exactly one Match", async () => {
    const user = userEvent.setup();
    render(<MatchSetupWizard />);

    await configureWholeMatch(user);
    // Setup is finished and the server has still not been touched.
    expect(serverCalls()).toBe(0);

    await user.click(screen.getByRole("button", { name: "جهّز الغرفة" }));

    await waitFor(() => expect(mocks.createMatch).toHaveBeenCalledTimes(1));
    expect(mocks.createSession).toHaveBeenCalledTimes(1);
    expect(mocks.createSession).toHaveBeenCalledWith({
      // Not defaults a host is expected to overwrite: these are the teams. A
      // Match is الأزرق against الأحمر, and the colour is the name, so there is
      // nothing to remember and nothing to set up.
      teamColorIds: ["blue", "red"],
    });
    // The session stays in the lobby: the host begins it from the waiting room
    // once players are in. Readying or starting it here skipped the room.
    expect(mocks.markReady).not.toHaveBeenCalled();
    expect(mocks.startSession).not.toHaveBeenCalled();
    expect(mocks.createMatch).toHaveBeenCalledWith("session-1", {
      occurrences: [
        {
          occurrenceIndex: 0,
          worldId: ANIME,
          selectedScopeIds: [
            "anime-scope-0",
            "anime-scope-1",
            "anime-scope-2",
            "anime-scope-3",
          ],
        },
        {
          occurrenceIndex: 1,
          worldId: FOOTBALL,
          selectedScopeIds: [
            "football-scope-0",
            "football-scope-1",
            "football-scope-2",
            "football-scope-3",
          ],
        },
        {
          occurrenceIndex: 2,
          worldId: ANIME,
          selectedScopeIds: [
            "anime-scope-4",
            "anime-scope-5",
            "anime-scope-6",
            "anime-scope-7",
          ],
        },
      ],
    });
    // On to the Match route, which opens on the waiting room while the session
    // is waiting, with the draft cleared and the credential kept.
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-1"),
    );
    expect(
      window.sessionStorage.getItem(MATCH_SETUP_DRAFT_STORAGE_KEY),
    ).toBeNull();
    expect(
      window.sessionStorage.getItem("live-session-reconnect:session-1"),
    ).toBe("reconnect-token");
    expect(mocks.cancelSession).not.toHaveBeenCalled();
    // The phones of the host's previous game are invited across, once.
    expect(mocks.takeOverPlayers).toHaveBeenCalledTimes(1);
    expect(mocks.takeOverPlayers).toHaveBeenCalledWith("session-1");
  });

  it("does not duplicate creation on a double click", async () => {
    const user = userEvent.setup();
    let resolveMatch: (value: unknown) => void = () => {};
    mocks.createMatch.mockImplementation(
      () => new Promise((resolve) => (resolveMatch = resolve)),
    );
    render(<MatchSetupWizard />);

    await configureWholeMatch(user);
    const start = screen.getByRole("button", { name: "جهّز الغرفة" });
    await user.click(start);
    await user.click(start);
    await user.click(start);

    await waitFor(() => expect(mocks.createSession).toHaveBeenCalledTimes(1));
    expect(mocks.createMatch).toHaveBeenCalledTimes(1);
    resolveMatch(boardSnapshot("session-1"));
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-1"),
    );
    expect(mocks.push).toHaveBeenCalledTimes(1);
  });

  it("opens the new Match even when inviting the previous players fails", async () => {
    const user = userEvent.setup();
    mocks.takeOverPlayers.mockRejectedValue(new Error("offline"));
    render(<MatchSetupWizard />);

    await configureWholeMatch(user);
    await user.click(screen.getByRole("button", { name: "جهّز الغرفة" }));

    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/matches/session-1"),
    );
    expect(mocks.cancelSession).not.toHaveBeenCalled();
  });

  describe("failure handling", () => {
    const rejection = (code: string, message: string, status = 400) => ({
      isAxiosError: true,
      code: undefined,
      response: { status, data: { code, message } },
      message,
    });

    it("routes back to the occurrence the server rejected, keeping the rest", async () => {
      const user = userEvent.setup();
      mocks.createMatch.mockRejectedValue(
        rejection(
          "MATCH_WORLD_NOT_ACTIVE",
          'World occurrence 1 world "x" is not active',
        ),
      );
      render(<MatchSetupWizard />);

      await configureWholeMatch(user);
      await user.click(screen.getByRole("button", { name: "جهّز الغرفة" }));

      await waitFor(() =>
        expect(screen.getByTestId("match-setup-wizard").dataset.step).toBe(
          "scopes",
        ),
      );
      expect(screen.getByRole("alert").textContent).toContain("العالم الثاني");
      // The rejected occurrence is the one on screen, and its Scopes are intact.
      expect(screen.getByTestId("scope-count").textContent).toBe("4/4");
      // The orphan session was cleaned up and no Match was claimed.
      // Nothing moved the session after it was created, so the rollback cancels
      // against the revision it was created at.
      expect(mocks.cancelSession).toHaveBeenCalledWith("session-1", 0);
      expect(mocks.push).not.toHaveBeenCalled();
      // The draft is still recoverable.
      expect(
        window.sessionStorage.getItem(MATCH_SETUP_DRAFT_STORAGE_KEY),
      ).not.toBeNull();
    });

    it("keeps the draft after a network failure and never cancels what it did not create", async () => {
      const user = userEvent.setup();
      mocks.createSession.mockRejectedValue({
        isAxiosError: true,
        code: "ERR_NETWORK",
        message: "Network Error",
      });
      render(<MatchSetupWizard />);

      await configureWholeMatch(user);
      await user.click(screen.getByRole("button", { name: "جهّز الغرفة" }));

      await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
      expect(screen.getByRole("alert").textContent).toContain("انقطع الاتصال");
      expect(mocks.createMatch).not.toHaveBeenCalled();
      expect(mocks.cancelSession).not.toHaveBeenCalled();
      expect(mocks.push).not.toHaveBeenCalled();
      // Still on the last occurrence, with the whole configuration retained.
      expect(screen.getByTestId("match-setup-wizard").dataset.step).toBe("scopes");
      expect(
        window.sessionStorage.getItem(MATCH_SETUP_DRAFT_STORAGE_KEY),
      ).not.toBeNull();

      // And a retry succeeds without re-entering anything.
      mocks.createSession.mockResolvedValue({
        reconnectToken: "reconnect-token",
        snapshot: { sessionId: "session-2", revision: 0, status: "waiting" },
      });
      mocks.createMatch.mockResolvedValue(boardSnapshot("session-2"));
      await user.click(screen.getByRole("button", { name: "جهّز الغرفة" }));
      await waitFor(() =>
        expect(mocks.push).toHaveBeenCalledWith("/matches/session-2"),
      );
    });

    it("reports a Match-wide rejection without blaming an occurrence", async () => {
      const user = userEvent.setup();
      mocks.createMatch.mockRejectedValue(
        rejection(
          "MATCH_ALREADY_IN_PROGRESS",
          "This live session already has a match in progress",
        ),
      );
      render(<MatchSetupWizard />);

      await configureWholeMatch(user);
      await user.click(screen.getByRole("button", { name: "جهّز الغرفة" }));

      await waitFor(() => expect(screen.getByRole("alert")).toBeTruthy());
      expect(screen.getByTestId("match-setup-wizard").dataset.step).toBe("scopes");
      expect(screen.getByRole("alert").textContent).toContain("مباراة قائمة");
    });
  });

  describe("used-up Scopes and short boards (owner, 2026-12-15)", () => {
    const availability = (
      rows: Array<{
        worldId: string;
        spentScopeIds?: string[];
        openScopeCount: number;
      }>,
    ) => ({
      data: new Map(
        rows.map((row) => [
          row.worldId,
          { spentScopeIds: [], ...row },
        ]),
      ),
    });

    it("does not offer a Scope this account has used up", async () => {
      const user = userEvent.setup();
      mocks.scopeAvailability.mockReturnValue(
        availability([
          {
            worldId: ANIME,
            spentScopeIds: ["anime-scope-1"],
            openScopeCount: 7,
          },
        ]),
      );
      render(<MatchSetupWizard />);

      await user.click(screen.getByRole("button", { name: "انمي" }));
      expect(screen.getAllByTestId("scope-capsule")).toHaveLength(7);
      expect(screen.queryByRole("button", { name: "نطاق أنمي 1" })).toBeNull();
    });

    it("cannot pick a World with fewer than four unused Scopes left", async () => {
      const user = userEvent.setup();
      mocks.scopeAvailability.mockReturnValue(
        availability([
          { worldId: ANIME, openScopeCount: 8 },
          { worldId: FOOTBALL, openScopeCount: 3 },
        ]),
      );
      render(<MatchSetupWizard />);

      const football = screen.getByRole("button", { name: "كرة القدم" });
      expect(football).toBeDisabled();
      expect(screen.getByTestId("world-used-up")).toHaveTextContent(
        "ما بقى فيه 4 نطاقات جديدة لكم",
      );
      await user.click(football);
      expect(screen.getByTestId("match-setup-wizard").dataset.step).toBe(
        "world",
      );
      expect(screen.getByRole("button", { name: "انمي" })).not.toBeDisabled();
    });

    it("blocks Continue and names the Scope when four cannot fill the board", async () => {
      const user = userEvent.setup();
      mocks.scopeCheck.mockImplementation(
        (_worldId: string, ids: string[]) =>
          ids.length === 4
            ? {
                data: {
                  ok: false,
                  shortfall: {
                    scopeId: "anime-scope-2",
                    scopeName: "الخدع البصرية",
                    message:
                      "نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني",
                  },
                },
                isFetching: false,
              }
            : { data: undefined, isFetching: false },
      );
      render(<MatchSetupWizard />);

      await configureOccurrence(user, "انمي", ANIME_FIRST_FOUR, {
        confirm: false,
      });
      expect(mocks.scopeCheck).toHaveBeenLastCalledWith(
        ANIME,
        expect.arrayContaining(["anime-scope-0", "anime-scope-3"]),
      );
      expect(screen.getByTestId("scope-shortfall")).toHaveTextContent(
        "نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني",
      );
      expect(screen.getByTestId("scope-shortfall").textContent).not.toContain(
        "سكوب",
      );
      expect(screen.getByRole("button", { name: "متابعة" })).toBeDisabled();
    });

    it("holds Continue while the server is still checking", async () => {
      const user = userEvent.setup();
      mocks.scopeCheck.mockReturnValue({ data: undefined, isFetching: true });
      render(<MatchSetupWizard />);

      await configureOccurrence(user, "انمي", ANIME_FIRST_FOUR, {
        confirm: false,
      });
      expect(screen.getByRole("button", { name: "متابعة" })).toBeDisabled();
      expect(screen.getByText("نتأكد إن الأسئلة تكفي...")).toBeTruthy();
    });

    it("shows the server's own sentence when Match creation finds a short board", async () => {
      const user = userEvent.setup();
      mocks.createMatch.mockRejectedValue({
        isAxiosError: true,
        code: undefined,
        response: {
          status: 400,
          data: {
            code: "MATCH_SCOPE_CONTENT_SHORT",
            message: "World occurrence 1: moving-xo is short",
            details: {
              occurrenceIndex: 1,
              userMessage:
                "نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني",
            },
          },
        },
        message: "Bad Request",
      });
      render(<MatchSetupWizard />);

      await configureWholeMatch(user);
      await user.click(screen.getByRole("button", { name: "جهّز الغرفة" }));

      await waitFor(() =>
        expect(screen.getByRole("alert").textContent).toContain(
          "نطاق الخدع البصرية ما فيه أسئلة كافية، اختر نطاق ثاني",
        ),
      );
      expect(screen.getByRole("alert").textContent).toContain("العالم الثاني");
    });
  });

  it("recovers a refreshed draft from sessionStorage", async () => {
    const user = userEvent.setup();
    const first = render(<MatchSetupWizard />);
    await configureOccurrence(user, "انمي", ANIME_FIRST_FOUR);
    first.unmount();

    render(<MatchSetupWizard />);
    await waitFor(() =>
      expect(
        screen.getByRole("heading", { name: "اختر العالم الثاني" }),
      ).toBeTruthy(),
    );
    const progress = screen.getByTestId("setup-progress");
    expect(progress.textContent).toContain("العالم الأول");
    expect(progress.textContent).toContain("4/4");
    expect(serverCalls()).toBe(0);
  });
});
