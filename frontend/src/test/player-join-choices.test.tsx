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
import JoinLiveSessionRoute from "@/app/join/live-session/[joinCode]/page";
import { buildJoinInvite } from "@/lib/share";
import { resetMicPermission } from "@/features/live-game-session/mic-permission";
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

/** Whose seat the room opened on, once the player is in. */
const seat = vi.hoisted(() => ({ shown: vi.fn() }));
vi.mock(
  "@/features/live-game-session/components/player-lobby",
  async (load) => {
    const real =
      await load<
        typeof import("@/features/live-game-session/components/player-lobby")
      >();
    return {
      ...real,
      PlayerLobby: (props: { participantId: string }) => {
        seat.shown(props.participantId);
        return <real.PlayerLobby {...props} />;
      },
    };
  },
);

const address = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", async (load) => ({
  ...(await load<typeof import("next/navigation")>()),
  useParams: () => ({ joinCode: "YQ6WBTN" }),
  useSearchParams: () => new URLSearchParams(address.query),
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

function mount(teamMark?: string) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <PlayerJoinPage
        joinCode="YQ6WBTN"
        {...(teamMark === undefined ? {} : { teamMark })}
      />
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

  describe("and the microphone", () => {
    const getUserMedia = vi.fn();
    const w = window as unknown as Record<string, unknown>;
    beforeEach(() => {
      resetMicPermission();
      w.webkitSpeechRecognition = class {};
      vi.spyOn(navigator, "vendor", "get").mockReturnValue("Google Inc.");
      Object.defineProperty(navigator, "mediaDevices", {
        configurable: true,
        value: { getUserMedia },
      });
      api.joinLiveSession.mockResolvedValue(JOINED);
    });
    afterEach(() => {
      delete w.webkitSpeechRecognition;
      vi.restoreAllMocks();
    });

    it("asks on the join tap, and joins while the question is still open", async () => {
      getUserMedia.mockReturnValue(new Promise(() => undefined));
      mount();
      const user = await toTeams();
      expect(getUserMedia).not.toHaveBeenCalled();
      await user.click(team("team-red"));
      expect(getUserMedia).toHaveBeenCalledTimes(1);
      await waitFor(() => expect(api.joinLiveSession).toHaveBeenCalledTimes(1));
    });

    it("joins just the same when it is refused", async () => {
      getUserMedia.mockRejectedValue({ name: "NotAllowedError" });
      mount();
      const user = await toTeams();
      await user.click(team("team-red"));
      expect(getUserMedia).toHaveBeenCalled();
      await waitFor(() => expect(api.joinLiveSession).toHaveBeenCalledTimes(1));
    });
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
    api.resolveJoinCode.mockRejectedValue({
      response: { status: 404, data: { code: "JOIN_ACCESS_UNAVAILABLE" } },
    });
    mount();
    expect(await screen.findByRole("heading", { name: "الكود ما ضبط" })).toBeInTheDocument();
    expect(screen.getByText("يمكن انتهى، أو فيه حرف غلط")).toBeInTheDocument();
    const code = screen.getByLabelText("كود الغرفة");
    expect(code).toHaveAttribute("maxLength", "7");
    // Letters and digits in one face, as the big screen draws the code.
    expect(code.className).toContain("font-question");
    expect(code.className).not.toContain("look-number-font");
    expect(screen.getByRole("button", { name: "ادخل" })).toBeInTheDocument();
  });

  describe("after scanning a team's own code", () => {
    const BLUE = "team-b";
    const refuse = (code: string) =>
      api.joinLiveSession.mockRejectedValue({ response: { data: { code } } });
    const linked = () => screen.findByTestId("join-linked-team");
    const enter = async (name = "ريم") => {
      await userEvent.type(await screen.findByLabelText("اسمك"), name);
      await userEvent.click(screen.getByTestId("join-next"));
    };

    it("says the team and joins it, with no team question", async () => {
      api.joinLiveSession.mockResolvedValue(JOINED);
      mount(BLUE);
      expect(await linked()).toHaveTextContent("بتدخل مع الأزرق");
      expect(screen.getByTestId("join-next")).toHaveTextContent("ادخل");
      await enter();
      await waitFor(() =>
        expect(api.joinLiveSession.mock.calls[0][1]).toMatchObject({
          displayName: "ريم",
          requestedTeamId: "team-blue",
        }),
      );
      expect(screen.queryByTestId("join-team")).toBeNull();
    });

    it("reads the team from the very link the QR draws", async () => {
      const id = "3f2a91bc-0c57-4c9e-8a53-0f6f6f0a1b2c";
      api.resolveJoinCode.mockResolvedValue(
        room({
          teams: [
            { id: "b70d44e1-93aa-4f0e-b1f7-5a0f3f8f9e10", name: "الأزرق", playerCount: 0 },
            { id, name: "الأحمر", playerCount: 0 },
          ],
        }),
      );
      address.query = new URL(buildJoinInvite("YQ6WBTN", id).url).search;
      render(
        <QueryClientProvider client={new QueryClient()}>
          <JoinLiveSessionRoute />
        </QueryClientProvider>,
      );
      expect(await linked()).toHaveTextContent("بتدخل مع الأحمر");
    });

    it("still asks for the name first", async () => {
      mount(BLUE);
      await linked();
      await userEvent.click(screen.getByTestId("join-next"));
      expect(screen.getByText("اسمك أول، عشان يعرفونك")).toBeInTheDocument();
      expect(api.joinLiveSession).not.toHaveBeenCalled();
    });

    it("does not join from the keyboard, which hides the team", async () => {
      mount(BLUE);
      await linked();
      const input = screen.getByLabelText("اسمك");
      await userEvent.type(input, "ريم{Enter}");
      expect(input).not.toHaveFocus();
      expect(api.joinLiveSession).not.toHaveBeenCalled();
    });

    it("goes back for a taken character and still joins the same team", async () => {
      refuse("AVATAR_TAKEN");
      mount(BLUE);
      await linked();
      await enter();
      expect(await screen.findByTestId("join-character-taken")).toBeInTheDocument();
      expect(await linked()).toHaveTextContent("بتدخل مع الأزرق");
      refuse("SOMETHING_ELSE");
      await userEvent.click(screen.getByTestId("join-next"));
      // Only the newest reason is on the screen.
      expect(await screen.findByTestId("join-notice")).toBeInTheDocument();
      expect(screen.queryByTestId("join-character-taken")).toBeNull();
      expect(api.joinLiveSession.mock.calls[1][1]).toMatchObject({
        requestedTeamId: "team-blue",
      });
      await userEvent.type(screen.getByLabelText("اسمك"), "ا");
      expect(screen.queryByTestId("join-notice")).toBeNull();
    });

    it("keeps the team the player tapped when the character is refused", async () => {
      api.resolveJoinCode.mockResolvedValue(counts(6, 2));
      mount(BLUE);
      await toTeams();
      refuse("AVATAR_TAKEN");
      await userEvent.click(team("team-red"));
      expect(await linked()).toHaveTextContent("بتدخل مع الأحمر");
    });

    it("says the room is full, not the team, once both are", async () => {
      refuse("TEAM_FULL");
      mount(BLUE);
      await linked();
      api.resolveJoinCode.mockResolvedValue(counts(6, 6));
      await enter();
      await screen.findByTestId("join-team");
      await waitFor(() =>
        expect(screen.getByTestId("join-notice")).toHaveTextContent(
          "الغرفة مليانة: 12 لاعب بالكثير",
        ),
      );
    });

    it("lets the player change it to the other team", async () => {
      api.joinLiveSession.mockResolvedValue(JOINED);
      mount(BLUE);
      await linked();
      await userEvent.click(screen.getByRole("button", { name: "غيّر الفريق" }));
      expect(await linked()).toHaveTextContent("بتدخل مع الأحمر");
      await enter();
      await waitFor(() =>
        expect(api.joinLiveSession.mock.calls[0][1]).toMatchObject({
          requestedTeamId: "team-red",
        }),
      );
    });

    it("offers no change to a team that is full", async () => {
      api.resolveJoinCode.mockResolvedValue(counts(2, 6));
      mount(BLUE);
      await linked();
      expect(screen.queryByRole("button", { name: "غيّر الفريق" })).toBeNull();
    });

    it.each([
      ["no team", undefined],
      ["an unknown team", "nobody"],
    ])("asks for the team when the link has %s", async (_name, mark) => {
      mount(mark);
      await toTeams();
      expect(team("team-blue")).toBeEnabled();
      expect(team("team-red")).toBeEnabled();
      expect(screen.queryByTestId("join-notice")).toBeNull();
    });

    it("says the team is full and offers the other", async () => {
      api.resolveJoinCode.mockResolvedValue(counts(6, 2));
      mount(BLUE);
      expect(await screen.findByTestId("join-notice")).toHaveTextContent(
        "الأزرق مليان، تقدر تدخل مع الأحمر",
      );
      expect(screen.queryByTestId("join-linked-team")).toBeNull();
      await toTeams();
      expect(team("team-blue")).toBeDisabled();
      expect(team("team-red")).toBeEnabled();
    });

    it("keeps the full room's own message", async () => {
      api.resolveJoinCode.mockResolvedValue(counts(6, 6));
      mount(BLUE);
      expect(await screen.findByTestId("join-notice")).toHaveTextContent(
        "الغرفة مليانة: 12 لاعب بالكثير",
      );
      expect(screen.queryByTestId("join-linked-team")).toBeNull();
      expect(screen.getByTestId("join-next")).toBeDisabled();
    });

    it("goes on to the teams when the last place went meanwhile", async () => {
      refuse("TEAM_FULL");
      mount(BLUE);
      await linked();
      await enter();
      expect(await screen.findByTestId("join-team")).toBeInTheDocument();
      expect(screen.getByTestId("join-notice")).toHaveTextContent(
        "هالفريق مليان، اختر الثاني",
      );
    });

    it("shows any other refusal where the player stands", async () => {
      refuse("SOMETHING_ELSE");
      mount(BLUE);
      await linked();
      await enter();
      expect(await screen.findByTestId("join-notice")).toHaveTextContent(
        "ما قدرنا ندخلك. جرّب مرة ثانية",
      );
      expect(screen.getByTestId("join-name")).toBeInTheDocument();
    });

    it("returns a seated player to their place, whatever team the link names", async () => {
      participantCredentialStorage.set("YQ6WBTN", {
        ...JOINED,
        credentialExpiresAt: "2999-01-01T00:00:00.000Z",
      } as never);
      api.reconnectLiveParticipant.mockResolvedValue(JOINED);
      mount("team-r");
      await waitFor(() =>
        expect(api.reconnectLiveParticipant.mock.calls[0]?.[0]).toBe("c"),
      );
      await waitFor(() => expect(seat.shown).toHaveBeenCalledWith("p1"));
      expect(screen.queryByTestId("join-name")).toBeNull();
      expect(api.joinLiveSession).not.toHaveBeenCalled();
    });

    const seated = () =>
      participantCredentialStorage.set("YQ6WBTN", {
        ...JOINED,
        credentialExpiresAt: "2999-01-01T00:00:00.000Z",
      } as never);

    // A crowd, or a server starting again: the seat is still this player's.
    it.each([
      ["a busy server", { response: { status: 429 } }],
      ["a server starting again", { response: { status: 502 } }],
      ["no connection", new Error("Network Error")],
    ])("asks again for the seat after %s", async (_what, failure) => {
      seated();
      api.reconnectLiveParticipant
        .mockRejectedValueOnce(failure)
        .mockResolvedValue({
          ...JOINED,
          credentialExpiresAt: "2999-01-01T00:00:00.000Z",
        });
      mount(BLUE);
      await waitFor(() => expect(seat.shown).toHaveBeenCalledWith("p1"), {
        timeout: 4_000,
      });
      expect(participantCredentialStorage.get("YQ6WBTN")).toBeTruthy();
    });

    it("forgets the seat once the server says it is not this player's", async () => {
      seated();
      api.reconnectLiveParticipant.mockRejectedValue({
        response: { status: 403, data: { code: "SESSION_FORBIDDEN" } },
      });
      mount(BLUE);
      expect(await screen.findByLabelText("اسمك")).toBeInTheDocument();
      expect(api.reconnectLiveParticipant).toHaveBeenCalledTimes(1);
      expect(participantCredentialStorage.get("YQ6WBTN")).toBeUndefined();
    });

    it("leaves the placing to the host in a room that works that way", async () => {
      api.resolveJoinCode.mockResolvedValue(
        room({ assignmentPolicy: "host-assigned" }),
      );
      api.joinLiveSession.mockResolvedValue(JOINED);
      mount(BLUE);
      await screen.findByLabelText("اسمك");
      expect(screen.queryByTestId("join-linked-team")).toBeNull();
      await enter();
      await waitFor(() =>
        expect(
          api.joinLiveSession.mock.calls[0][1].requestedTeamId,
        ).toBeUndefined(),
      );
    });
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
