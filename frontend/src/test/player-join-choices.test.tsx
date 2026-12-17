import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { PlayerJoinPage } from "@/features/live-game-session/components/player-join-page";
import { participantCredentialStorage } from "@/features/live-game-session/storage/participant-credential-storage";

const api = vi.hoisted(() => ({
  resolveJoinCode: vi.fn(),
  joinLiveSession: vi.fn(),
  reconnectLiveParticipant: vi.fn(),
}));

vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  ...api,
}));

/**
 * What a player does with their phone after scanning.
 *
 * Three decisions, in the order the room needs them: who you are, which
 * character, which side. The character grid and the team nudge are what replace
 * the old team-setup step, so these hold the behaviour that makes that
 * replacement work.
 */
const room = (over: Record<string, unknown> = {}) => ({
  available: true as const,
  mode: { key: "core-timed-turns", version: 1 },
  status: "waiting" as const,
  assignmentPolicy: "explicit" as const,
  teams: [
    { id: "team-blue", name: "الأزرق", colorId: "blue", playerCount: 3 },
    { id: "team-red", name: "الأحمر", colorId: "red", playerCount: 1 },
  ],
  takenAvatarKeys: [] as string[],
  expiresAt: "2026-01-01T01:00:00.000Z",
  ...over,
});

function mount() {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PlayerJoinPage joinCode="YQ6WBTN" />
    </QueryClientProvider>,
  );
  return { client };
}

describe("the player's phone", () => {
  beforeEach(() => {
    participantCredentialStorage.remove("YQ6WBTN");
    api.resolveJoinCode.mockResolvedValue(room());
    api.joinLiveSession.mockReset();
  });
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("picks a character for the player before they touch anything", async () => {
    mount();
    // The common path is a name and a colour: the character is already chosen,
    // so nobody has to care about it.
    await waitFor(() =>
      expect(
        screen
          .getByRole("radio", { name: "رائد" })
          .getAttribute("aria-checked"),
      ).toBe("true"),
    );
  });

  it("shows all twelve, and the taken ones cannot be chosen", async () => {
    api.resolveJoinCode.mockResolvedValue(
      room({ takenAvatarKeys: ["astronaut", "alien"] }),
    );
    mount();
    await waitFor(() =>
      expect(document.querySelectorAll("[data-character-option]")).toHaveLength(
        12,
      ),
    );
    // Visible but disabled: seeing that someone is already the astronaut is
    // part of the room, and removing tiles would move the grid under a thumb.
    expect(screen.getByRole("radio", { name: "رائد" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "فضائي" })).toBeDisabled();
    // The pick skips what is gone.
    expect(
      screen.getByRole("radio", { name: "روبوت" }).getAttribute("aria-checked"),
    ).toBe("true");
  });

  const selectedTeam = () =>
    document
      .querySelector('[data-team-option][data-selected="true"]')
      ?.getAttribute("data-team-option");

  it("leaves the name field empty, with no example in it", async () => {
    mount();
    expect(await screen.findByLabelText("اسمك")).not.toHaveAttribute(
      "placeholder",
    );
  });

  it("marks the smaller side and picks it for the player", async () => {
    mount();
    await waitFor(() => expect(selectedTeam()).toBe("team-red"));
    const marked = document.querySelectorAll("[data-smaller-team]");
    expect(marked).toHaveLength(1);
    expect(
      marked[0].closest("[data-team-option]")?.getAttribute("data-team-option"),
    ).toBe("team-red");
    // In the name's own column, not a row sibling that squeezes the name.
    expect(marked[0].parentElement?.textContent).toContain("الأحمر");
    expect(marked[0].parentElement?.querySelector("button")).toBeNull();
  });

  const counts = (blue: number, red: number) =>
    room({
      teams: [
        { id: "team-blue", name: "الأزرق", playerCount: blue },
        { id: "team-red", name: "الأحمر", playerCount: red },
      ],
    });

  it("marks neither side when the teams are even, and picks the first", async () => {
    api.resolveJoinCode.mockResolvedValue(counts(2, 2));
    mount();
    await waitFor(() => expect(selectedTeam()).toBe("team-blue"));
    expect(document.querySelectorAll("[data-smaller-team]")).toHaveLength(0);
  });

  it("follows the counts until the player taps a side, then never again", async () => {
    api.resolveJoinCode.mockResolvedValue(counts(0, 1));
    const { client } = mount();
    const refresh = async (blue: number, red: number) => {
      api.resolveJoinCode.mockResolvedValue(counts(blue, red));
      await act(() => client.refetchQueries());
    };
    await waitFor(() => expect(selectedTeam()).toBe("team-blue"));
    await refresh(2, 1);
    await waitFor(() => expect(selectedTeam()).toBe("team-red"));
    // Tapping the side already picked is a choice as much as changing it.
    await userEvent.click(screen.getByText("الأحمر"));
    await refresh(2, 5);
    await waitFor(() => screen.getByText("5 لاعبين"));
    expect(selectedTeam()).toBe("team-red");
    await userEvent.click(screen.getByText("الأزرق"));
    await refresh(9, 1);
    await waitFor(() => screen.getByText("9 لاعبين"));
    expect(selectedTeam()).toBe("team-blue");
  });

  it("joins with a name and nothing else", async () => {
    api.joinLiveSession.mockRejectedValue(new Error("stop here"));
    mount();
    await userEvent.type(await screen.findByLabelText("اسمك"), "ريم");
    await userEvent.click(screen.getByRole("button", { name: "يلا ندخل" }));
    await waitFor(() =>
      expect(api.joinLiveSession).toHaveBeenCalledWith(
        "YQ6WBTN",
        expect.objectContaining({
          displayName: "ريم",
          requestedTeamId: "team-red",
        }),
      ),
    );
  });

  it("says how many are on each side, and says it plainly when nobody is", async () => {
    api.resolveJoinCode.mockResolvedValue(
      room({
        teams: [
          { id: "team-blue", name: "الأزرق", playerCount: 2 },
          { id: "team-red", name: "الأحمر", playerCount: 0 },
        ],
      }),
    );
    mount();
    await waitFor(() => screen.getByText("2 لاعبين"));
    expect(screen.getByText("ما فيه أحد")).toBeTruthy();
  });

  it("sends the name, the side and the character together", async () => {
    const user = userEvent.setup();
    api.joinLiveSession.mockResolvedValue({
      credential: "c",
      credentialExpiresAt: "2026-01-01T01:00:00.000Z",
      participantId: "p1",
      sessionId: "s1",
      // The lobby mounts on success and reads the roster, so the snapshot
      // carries one the way the server always does.
      snapshot: { participants: [], teams: [] },
    });
    mount();
    await waitFor(() => screen.getByLabelText("اسمك"));
    await user.type(screen.getByLabelText("اسمك"), "ريم");
    await user.click(screen.getByRole("radio", { name: "مذنّب" }));
    await user.click(screen.getByText("الأحمر"));
    await user.click(screen.getByRole("button", { name: /يلا ندخل/ }));

    await waitFor(() => expect(api.joinLiveSession).toHaveBeenCalledTimes(1));
    expect(api.joinLiveSession.mock.calls[0][1]).toMatchObject({
      displayName: "ريم",
      requestedTeamId: "team-red",
      avatarKey: "comet",
    });
  });

  it("recovers when someone took the character mid-tap", async () => {
    const user = userEvent.setup();
    api.joinLiveSession.mockRejectedValue({
      response: { data: { code: "AVATAR_TAKEN" } },
    });
    mount();
    await waitFor(() => screen.getByLabelText("اسمك"));
    await user.type(screen.getByLabelText("اسمك"), "ريم");
    await user.click(screen.getByText("الأحمر"));
    await user.click(screen.getByRole("button", { name: /يلا ندخل/ }));

    // Two people scanning in the same second is the normal case in a living
    // room: the one who lands second is told, and the room is re-read.
    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain("أحد سبقك"),
    );
    expect(api.resolveJoinCode.mock.calls.length).toBeGreaterThan(1);
  });

  it("fills the radio of the picked side", async () => {
    mount();
    await waitFor(() => expect(selectedTeam()).toBe("team-red"));
    const radio = (team: string) =>
      document.querySelector(`[data-team-option="${team}"] [role="radio"]`)!;
    expect(radio("team-red")).toHaveAttribute("data-state", "checked");
    expect(radio("team-blue")).toHaveAttribute("data-state", "unchecked");
    // The fill is keyed to the attribute Radix really sets. `data-checked:`
    // matches nothing it renders, and left the radio empty.
    expect(radio("team-red")).toHaveClass("data-[state=checked]:bg-primary");
    expect(radio("team-red").className).not.toContain("data-checked:");
    expect(
      radio("team-red").querySelector('[data-slot="radio-group-indicator"]'),
    ).toBeTruthy();

    await userEvent.click(screen.getByText("الأزرق"));
    expect(radio("team-blue")).toHaveAttribute("data-state", "checked");
    expect(radio("team-red")).toHaveAttribute("data-state", "unchecked");
  });

  describe("while the form is open", () => {
    let visibility: MockInstance<[], DocumentVisibilityState>;
    const setVisible = (visible: boolean) => {
      visibility.mockReturnValue(visible ? "visible" : "hidden");
      document.dispatchEvent(new Event("visibilitychange"));
    };
    const pass = (ms: number) =>
      act(async () => {
        await vi.advanceTimersByTimeAsync(ms);
      });

    beforeEach(() => {
      vi.useFakeTimers({ shouldAdvanceTime: true });
      visibility = vi
        .spyOn(document, "visibilityState", "get")
        .mockReturnValue("visible");
    });
    afterEach(() => {
      setVisible(true);
      visibility.mockRestore();
      vi.useRealTimers();
    });

    it("updates the counts, the nudge and the pre-pick as others join", async () => {
      api.resolveJoinCode.mockResolvedValue(counts(0, 1));
      mount();
      await waitFor(() => expect(selectedTeam()).toBe("team-blue"));

      api.resolveJoinCode.mockResolvedValue(counts(2, 1));
      await pass(2_100);
      expect(screen.getByText("2 لاعبين")).toBeTruthy();
      expect(selectedTeam()).toBe("team-red");
      expect(
        document
          .querySelector("[data-smaller-team]")
          ?.closest("[data-team-option]")
          ?.getAttribute("data-team-option"),
      ).toBe("team-red");

      // Their own tap outranks every later count.
      fireEvent.click(screen.getByText("الأزرق"));
      api.resolveJoinCode.mockResolvedValue(counts(7, 1));
      await pass(2_100);
      expect(screen.getByText("7 لاعبين")).toBeTruthy();
      expect(selectedTeam()).toBe("team-blue");
    });

    it("rests in a hidden tab and picks up again when it is back", async () => {
      mount();
      await waitFor(() => screen.getByLabelText("اسمك"));
      setVisible(false);
      const before = api.resolveJoinCode.mock.calls.length;
      await pass(10_000);
      expect(api.resolveJoinCode).toHaveBeenCalledTimes(before);
      setVisible(true);
      await pass(2_100);
      expect(api.resolveJoinCode.mock.calls.length).toBeGreaterThan(before);
    });

    it("stops once the player is in", async () => {
      api.joinLiveSession.mockResolvedValue({
        credential: "c",
        credentialExpiresAt: "2026-01-01T01:00:00.000Z",
        participantId: "p1",
        sessionId: "s1",
        snapshot: { participants: [], teams: [] },
      });
      mount();
      fireEvent.change(await screen.findByLabelText("اسمك"), {
        target: { value: "ريم" },
      });
      fireEvent.click(screen.getByRole("button", { name: "يلا ندخل" }));
      await waitFor(() => expect(screen.queryByLabelText("اسمك")).toBeNull());
      const before = api.resolveJoinCode.mock.calls.length;
      await pass(10_000);
      expect(api.resolveJoinCode).toHaveBeenCalledTimes(before);
    });

    it("keeps the form and what was typed when one read fails", async () => {
      mount();
      fireEvent.change(await screen.findByLabelText("اسمك"), {
        target: { value: "ريم" },
      });
      api.resolveJoinCode.mockRejectedValue(new Error("offline"));
      const before = api.resolveJoinCode.mock.calls.length;
      await pass(6_000);
      expect(screen.getByLabelText("اسمك")).toHaveValue("ريم");
      // One failed, and the next waits longer than two seconds.
      expect(api.resolveJoinCode).toHaveBeenCalledTimes(before + 1);
      api.resolveJoinCode.mockResolvedValue(counts(4, 1));
      await pass(10_000);
      expect(screen.getByText("4 لاعبين")).toBeTruthy();
    });

    it("apologises for a lost character only if the player had tapped it", async () => {
      const checked = (name: string) =>
        screen.getByRole("radio", { name }).getAttribute("aria-checked");
      mount();
      await waitFor(() => expect(checked("رائد")).toBe("true"));
      api.resolveJoinCode.mockResolvedValue(
        room({ takenAvatarKeys: ["astronaut"] }),
      );
      await pass(2_100);
      expect(checked("فضائي")).toBe("true");
      expect(screen.queryByRole("alert")).toBeNull();

      fireEvent.click(screen.getByRole("radio", { name: "مذنّب" }));
      api.resolveJoinCode.mockResolvedValue(
        room({ takenAvatarKeys: ["astronaut", "comet"] }),
      );
      await pass(2_100);
      expect(screen.getByRole("alert").textContent).toContain("أحد سبقك");
    });
  });
});
