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
 * What a player does with their phone after scanning (batch 3).
 *
 * Two short screens: your name and character (JoinName), then your side
 * (JoinTeam), where a tap on a side is the join. A character somebody took
 * first sends the player back with one already swapped in (JoinTaken); a code
 * that opens nothing gets a box to type it again (JoinCode).
 */
const room = (over: Record<string, unknown> = {}) => ({
  available: true as const,
  mode: { key: "core-timed-turns", version: 1 },
  status: "waiting" as const,
  assignmentPolicy: "explicit" as const,
  teams: [
    { id: "team-blue", name: "الأزرق", colorId: "blue", playerCount: 3, avatarKeys: ["moon", "sun", "ufo"] },
    { id: "team-red", name: "الأحمر", colorId: "red", playerCount: 1, avatarKeys: ["planet"] },
  ],
  takenAvatarKeys: ["moon", "sun", "ufo", "planet"] as string[],
  teamCapacity: 6,
  maximumParticipantCount: 12,
  playerCount: 4,
  expiresAt: "2026-01-01T01:00:00.000Z",
  ...over,
});

const counts = (blue: number, red: number) =>
  room({
    teams: [
      { id: "team-blue", name: "الأزرق", playerCount: blue },
      { id: "team-red", name: "الأحمر", playerCount: red },
    ],
    takenAvatarKeys: [],
    playerCount: blue + red,
  });

const JOINED = {
  credential: "c",
  credentialExpiresAt: "2026-01-01T01:00:00.000Z",
  participantId: "p1",
  sessionId: "s1",
  // The lobby mounts on success and reads the roster, so the snapshot carries
  // one the way the server always does.
  snapshot: { participants: [], teams: [] },
};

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

const checked = (name: string) =>
  screen.getByRole("radio", { name }).getAttribute("aria-checked");
const team = (id: string) =>
  document.querySelector<HTMLButtonElement>(`[data-team-option="${id}"]`)!;
const smaller = () =>
  document
    .querySelector("[data-smaller-team]")
    ?.closest("[data-team-option]")
    ?.getAttribute("data-team-option");

/** Types a name and goes on to the sides. */
async function toTeams(name = "سارة") {
  const user = userEvent.setup();
  await user.type(await screen.findByLabelText("اسمك"), name);
  await user.click(screen.getByRole("button", { name: "التالي" }));
  await screen.findByTestId("join-team");
  return user;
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

  it("picks a free character for the player before they touch anything", async () => {
    mount();
    // The first four are worn, so the pick is the first free one.
    await waitFor(() => expect(checked("رائد")).toBe("true"));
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
    // Visible but faded: seeing that someone is already the astronaut is part
    // of the room, and removing tiles would move the grid under a thumb.
    expect(screen.getByRole("radio", { name: "رائد" })).toBeDisabled();
    expect(screen.getByRole("radio", { name: "فضائي" })).toBeDisabled();
    expect(checked("روبوت")).toBe("true");
  });

  it("leaves the name empty, with the reference's own hint", async () => {
    mount();
    const input = await screen.findByLabelText("اسمك");
    expect(input).toHaveValue("");
    expect(input).toHaveAttribute("placeholder", "اسمك هنا");
    expect(screen.getByRole("heading", { name: "وش اسمك؟" })).toBeInTheDocument();
  });

  it("asks for a name before the sides, in gold, not red", async () => {
    mount();
    await screen.findByLabelText("اسمك");
    await userEvent.click(screen.getByRole("button", { name: "التالي" }));
    expect(screen.getByText("اسمك أول، عشان يعرفونك")).toBeInTheDocument();
    expect(screen.queryByTestId("join-team")).toBeNull();
  });

  it("asks «سارة، مع مين؟» and draws who is on each side", async () => {
    mount();
    await toTeams();
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "سارة، مع مين؟",
    );
    expect(team("team-blue").querySelectorAll("[data-character]")).toHaveLength(3);
    expect(team("team-red").querySelectorAll("[data-character]")).toHaveLength(1);
  });

  it("marks the smaller side «ناقصهم لاعب»", async () => {
    mount();
    await toTeams();
    expect(smaller()).toBe("team-red");
    expect(team("team-red")).toHaveTextContent("ناقصهم لاعب");
  });

  it("marks neither side when the teams are even", async () => {
    api.resolveJoinCode.mockResolvedValue(counts(2, 2));
    mount();
    await toTeams();
    expect(document.querySelectorAll("[data-smaller-team]")).toHaveLength(0);
  });

  it("joins with the name, the side and the character on one tap", async () => {
    api.joinLiveSession.mockResolvedValue(JOINED);
    mount();
    await screen.findByLabelText("اسمك");
    await userEvent.click(screen.getByRole("radio", { name: "مذنّب" }));
    const user = await toTeams("ريم");
    await user.click(team("team-red"));
    await waitFor(() => expect(api.joinLiveSession).toHaveBeenCalledTimes(1));
    expect(api.joinLiveSession.mock.calls[0][1]).toMatchObject({
      displayName: "ريم",
      requestedTeamId: "team-red",
      avatarKey: "comet",
    });
  });

  it("goes back for the name or character, keeping what was typed", async () => {
    mount();
    const user = await toTeams("ريم");
    await user.click(screen.getByRole("button", { name: "بغير اسمي أو شخصيتي" }));
    expect(await screen.findByLabelText("اسمك")).toHaveValue("ريم");
  });

  it("sends a player whose character was taken back, with another (JoinTaken)", async () => {
    api.joinLiveSession.mockRejectedValue({
      response: { data: { code: "AVATAR_TAKEN" } },
    });
    mount();
    const user = await toTeams();
    // Two people scanning in the same second is the normal case in a living
    // room: whoever lands second is told, and holds a free one already.
    api.resolveJoinCode.mockResolvedValue(
      room({ takenAvatarKeys: ["moon", "sun", "ufo", "planet", "astronaut"] }),
    );
    await user.click(team("team-red"));
    await waitFor(() =>
      expect(screen.getByTestId("join-character-taken")).toHaveTextContent(
        "سبقك أحد عليها، اخترنا لك غيرها",
      ),
    );
    await waitFor(() => expect(checked("فضائي")).toBe("true"));
    expect(screen.getByLabelText("اسمك")).toHaveValue("سارة");
  });

  it("says a side filled up while the player was choosing", async () => {
    api.joinLiveSession.mockRejectedValue({
      response: { data: { code: "TEAM_FULL" } },
    });
    mount();
    const user = await toTeams();
    await user.click(team("team-red"));
    expect(await screen.findByTestId("join-notice")).toHaveTextContent(
      "هالفريق مليان، اختر الثاني",
    );
  });

  it("will not take a tap on a side of six", async () => {
    api.resolveJoinCode.mockResolvedValue(counts(6, 2));
    mount();
    await toTeams();
    expect(team("team-blue")).toBeDisabled();
    expect(team("team-blue")).toHaveTextContent("الفريق مليان");
    expect(team("team-red")).toBeEnabled();
  });

  it("says a room of twelve is full before anyone types", async () => {
    api.resolveJoinCode.mockResolvedValue(counts(6, 6));
    mount();
    expect(await screen.findByTestId("join-notice")).toHaveTextContent(
      "الغرفة مليانة: 12 لاعب بالكثير",
    );
    expect(screen.getByRole("button", { name: "التالي" })).toBeDisabled();
  });

  it("joins in one step when the host places the players", async () => {
    api.resolveJoinCode.mockResolvedValue(
      room({ assignmentPolicy: "host-assigned" }),
    );
    api.joinLiveSession.mockResolvedValue(JOINED);
    mount();
    await userEvent.type(await screen.findByLabelText("اسمك"), "ريم");
    await userEvent.click(screen.getByRole("button", { name: "ادخل" }));
    await waitFor(() =>
      expect(api.joinLiveSession.mock.calls[0][1]).toMatchObject({
        displayName: "ريم",
        requestedTeamId: undefined,
      }),
    );
  });

  it("offers the code again when it opens nothing (JoinCode)", async () => {
    api.resolveJoinCode.mockRejectedValue({ response: { status: 404 } });
    mount();
    expect(await screen.findByRole("heading", { name: "الكود ما ضبط" })).toBeInTheDocument();
    expect(screen.getByText("يمكن انتهى، أو فيه حرف غلط")).toBeInTheDocument();
    expect(screen.getByLabelText("كود الغرفة")).toHaveAttribute("maxLength", "7");
    expect(screen.getByRole("button", { name: "ادخل" })).toBeInTheDocument();
  });

  describe("while the player is choosing", () => {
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

    it("moves the nudge as others join", async () => {
      api.resolveJoinCode.mockResolvedValue(counts(0, 1));
      mount();
      fireEvent.change(await screen.findByLabelText("اسمك"), {
        target: { value: "ريم" },
      });
      fireEvent.click(screen.getByRole("button", { name: "التالي" }));
      await screen.findByTestId("join-team");
      expect(smaller()).toBe("team-blue");
      api.resolveJoinCode.mockResolvedValue(counts(2, 1));
      await pass(2_100);
      expect(smaller()).toBe("team-red");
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
      api.joinLiveSession.mockResolvedValue(JOINED);
      mount();
      fireEvent.change(await screen.findByLabelText("اسمك"), {
        target: { value: "ريم" },
      });
      fireEvent.click(screen.getByRole("button", { name: "التالي" }));
      fireEvent.click(await waitFor(() => team("team-red")));
      await waitFor(() => expect(screen.queryByTestId("join-team")).toBeNull());
      const before = api.resolveJoinCode.mock.calls.length;
      await pass(10_000);
      expect(api.resolveJoinCode).toHaveBeenCalledTimes(before);
    });

    it("keeps what was typed when one read fails", async () => {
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
    });

    it("apologises for a lost character only if the player had tapped it", async () => {
      api.resolveJoinCode.mockResolvedValue(room({ takenAvatarKeys: [] }));
      mount();
      await waitFor(() => expect(checked("رائد")).toBe("true"));
      api.resolveJoinCode.mockResolvedValue(
        room({ takenAvatarKeys: ["astronaut"] }),
      );
      await pass(2_100);
      expect(checked("فضائي")).toBe("true");
      expect(screen.queryByTestId("join-character-taken")).toBeNull();

      fireEvent.click(screen.getByRole("radio", { name: "مذنّب" }));
      api.resolveJoinCode.mockResolvedValue(
        room({ takenAvatarKeys: ["astronaut", "comet"] }),
      );
      await pass(2_100);
      expect(screen.getByTestId("join-character-taken")).toBeInTheDocument();
    });
  });
});
