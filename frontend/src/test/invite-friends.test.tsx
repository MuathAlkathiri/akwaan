import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { toast } from "sonner";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { InviteFriendsProvider } from "@/features/live-game-session/components/invite-friends";
import { PlayerJoinPage } from "@/features/live-game-session/components/player-join-page";
import { WaitingRoom } from "@/features/live-game-session/components/waiting-room";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { ParticipantMatchView } from "@/features/live-game-session/match/views";
import { participantCredentialStorage } from "@/features/live-game-session/storage/participant-credential-storage";
import { buildJoinInvite, buildWhatsAppUrl } from "@/lib/share";

/** «ادعُ أصحابك»: a joined player sends the join link from their own phone. */
const api = vi.hoisted(() => ({
  getJoinAccess: vi.fn(),
  resolveJoinCode: vi.fn(),
  reconnectLiveParticipant: vi.fn(),
}));
vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  ...api,
}));
// The page's own session, without its socket: the snapshot it joined with.
vi.mock(
  "@/features/live-game-session/components/live-session-provider",
  () => ({
    LiveSessionProvider: ({
      initialSnapshot,
      children,
    }: {
      initialSnapshot: unknown;
      children: React.ReactNode;
    }) => (
      <LiveSessionContext.Provider
        value={
          { snapshot: initialSnapshot, connection: "connected" } as never
        }
      >
        {children}
      </LiveSessionContext.Provider>
    ),
  }),
);
vi.mock("sonner", () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

const CODE = "YQ6WBTN";
const LINK = `${window.location.origin}/join/live-session/${CODE}`;

const snapshot = (
  over: { status?: string; stage?: string; match?: object } = {},
) =>
  ({
    sessionId: "s1",
    revision: 1,
    status: over.status ?? "waiting",
    availableActions: [],
    teams: [
      { id: "blue", name: "الأزرق", active: true },
      { id: "red", name: "الأحمر", active: true },
    ],
    participants: [
      { id: "p1", displayName: "ريم", role: "team-player", teamId: "blue" },
    ],
    match: {
      id: "m1",
      revision: 1,
      status: "active",
      stage: { key: over.stage ?? "board" },
      unified: { occurrences: [], board: { positions: [] } },
      scoring: { matchTotals: [], worldSubtotals: [] },
      challengeHistory: [],
      availableActions: [],
      ...over.match,
    },
  }) as never;

const phone = (value: never, joinCode: string | undefined = CODE) => (
  <LiveSessionContext.Provider
    value={{ snapshot: value, connection: "connected" } as never}
  >
    <InviteFriendsProvider {...(joinCode ? { joinCode } : {})}>
      <ParticipantMatchView participantId="p1" />
    </InviteFriendsProvider>
  </LiveSessionContext.Provider>
);

const setNavigator = (key: "share" | "clipboard", value: unknown) =>
  Object.defineProperty(navigator, key, { configurable: true, value });

const button = () => screen.queryByRole("button", { name: "ادعُ أصحابك" });

describe("«ادعُ أصحابك» on the player's phone", () => {
  const writeText = vi.fn(async (_: string) => undefined);
  beforeEach(() => {
    vi.clearAllMocks();
    setNavigator("clipboard", { writeText });
  });
  afterEach(() => {
    setNavigator("share", undefined);
    participantCredentialStorage.remove(CODE);
  });

  it("shares the join link with the room's own invite text", async () => {
    const share = vi.fn(async () => undefined);
    setNavigator("share", share);
    render(phone(snapshot()));
    fireEvent.click(button()!);
    await waitFor(() => expect(share).toHaveBeenCalled());
    expect(share).toHaveBeenCalledWith(buildJoinInvite(CODE));
    expect(buildJoinInvite(CODE)).toMatchObject({
      url: LINK,
      text: `يلا ادخلوا غرفة أكوان — المنافسة بتبدأ الحين! (كود الغرفة: ${CODE})`,
    });
    expect(toast.success).not.toHaveBeenCalled();
  });

  it("copies it when the phone has no share sheet", async () => {
    render(phone(snapshot()));
    fireEvent.click(button()!);
    await waitFor(() =>
      expect(toast.success).toHaveBeenCalledWith("نسخنا رابط الدعوة"),
    );
    expect(writeText).toHaveBeenCalledWith(
      `${buildJoinInvite(CODE).text}\n${LINK}`,
    );
  });

  it("says nothing when the player closes the share sheet", async () => {
    const share = vi.fn(async () => {
      throw new DOMException("closed", "AbortError");
    });
    setNavigator("share", share);
    render(phone(snapshot()));
    fireEvent.click(button()!);
    await waitFor(() => expect(share).toHaveBeenCalled());
    await Promise.resolve();
    expect(toast.success).not.toHaveBeenCalled();
    expect(toast.error).not.toHaveBeenCalled();
  });

  it("says so when it can neither share nor copy", async () => {
    setNavigator("clipboard", undefined);
    render(phone(snapshot()));
    fireEvent.click(button()!);
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
  });

  it("stays on the first board, and is gone for good once a challenge starts", () => {
    const view = render(phone(snapshot()));
    expect(button()).toBeInTheDocument();
    view.rerender(phone(snapshot({ status: "active" })));
    expect(button()).toBeInTheDocument();
    view.rerender(
      phone(
        snapshot({
          status: "active",
          stage: "challenge",
          match: { currentChallenge: { occurrenceIndex: 0, slotKey: "slot_1" } },
        }),
      ),
    );
    expect(button()).not.toBeInTheDocument();
    // The host stopped it: the server remembers nothing, this phone does.
    view.rerender(phone(snapshot({ status: "active" })));
    expect(button()).not.toBeInTheDocument();
  });

  it("is hidden for a phone that opens after the first challenge", () => {
    render(
      phone(
        snapshot({ status: "active", match: { challengeHistory: [{ id: "r1" }] } }),
      ),
    );
    expect(button()).not.toBeInTheDocument();
  });

  it("is hidden without a join code", () => {
    render(
      <LiveSessionContext.Provider
        value={{ snapshot: snapshot(), connection: "connected" } as never}
      >
        <InviteFriendsProvider>
          <ParticipantMatchView participantId="p1" />
        </InviteFriendsProvider>
      </LiveSessionContext.Provider>,
    );
    expect(screen.getByTestId("participant-waiting")).toBeInTheDocument();
    expect(button()).not.toBeInTheDocument();
  });

  const openPage = (followed?: true) => {
    const credential = {
      credential: "c1",
      credentialExpiresAt: "2999-01-01T00:00:00.000Z",
      participantId: "p1",
      sessionId: "s1",
      snapshot: snapshot(),
    };
    api.resolveJoinCode.mockResolvedValue({ teams: [], mode: { key: "x" } });
    api.reconnectLiveParticipant.mockResolvedValue(credential);
    participantCredentialStorage.set(CODE, {
      ...credential,
      ...(followed ? { followed } : {}),
    });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <PlayerJoinPage joinCode={CODE.toLowerCase()} />
      </QueryClientProvider>,
    );
  };

  it("is there on the page a player joined from", async () => {
    const share = vi.fn(async () => undefined);
    setNavigator("share", share);
    openPage();
    await screen.findByTestId("participant-waiting");
    fireEvent.click(button()!);
    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(buildJoinInvite(CODE)),
    );
  });

  // The code in the URL opens the game before this one.
  it("is hidden on a phone that followed the host into a new game", async () => {
    openPage(true);
    await screen.findByTestId("participant-waiting");
    expect(button()).not.toBeInTheDocument();
  });
});

describe("the waiting room's invite", () => {
  it("is the same invite the phone sends", async () => {
    api.getJoinAccess.mockResolvedValue({ joinCode: CODE, enabled: true });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <LiveSessionContext.Provider
          value={{ snapshot: snapshot(), connection: "connected" } as never}
        >
          <WaitingRoom />
        </LiveSessionContext.Provider>
      </QueryClientProvider>,
    );
    const { text, url } = buildJoinInvite(CODE);
    expect(
      await screen.findByTestId("waiting-room-whatsapp-invite"),
    ).toHaveAttribute("href", buildWhatsAppUrl(`${text}\n${url}`));
  });
});
