import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { WaitingRoom } from "@/features/live-game-session/components/waiting-room";
import { CaptainControlContext } from "@/features/live-game-session/match/components/captain-control";
import { ChallengeLobby } from "@/features/live-game-session/match/components/challenge-lobby";
import { ChallengePreflight } from "@/features/live-game-session/match/components/challenge-preflight";
import { JoinWait } from "@/features/live-game-session/match/components/lobby-phone";
import { ParticipantWaiting } from "@/features/live-game-session/match/components/participant-waiting";
import { UnifiedPreflightStage } from "@/features/live-game-session/match/components/unified-preflight-stage";
import { MatchStageRouter } from "@/features/live-game-session/match/match-stage-router";
import { personNameOf } from "@/features/live-game-session/match/person-phrases";
import type { UnifiedPreflight } from "@/features/live-game-session/match/types";

/** The captain is said, and chosen, in plain sight: room, preflight, phone. */

const api = vi.hoisted(() => ({
  getJoinAccess: vi.fn(),
  createJoinAccess: vi.fn(),
  setTeamCaptain: vi.fn(),
}));
vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  ...api,
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: [] }),
}));

const NAMES = ["محمد", "سارة", "فهد", "ريم", "سعد", "نورة"];
const side = (teamId: string, size: number) =>
  NAMES.slice(0, size).map((name, index) => ({
    id: `${teamId}-${index}`,
    displayName: `${name} ${teamId}`,
    teamId,
    avatarKey: "robot",
    role: "team-player",
    ready: true,
    connected: true,
    presence: "connected",
  }));

const PREFLIGHT = {
  positionKey: "0#slot_1",
  occurrenceIndex: 0,
  slotKey: "slot_1",
  worldId: "w",
  worldName: "ألعاب الفيديو",
  challengeTypeId: "t",
  challengeKey: "read-your-opponent",
  challengeName: "اقرأ خصمك",
  requiresPhones: true,
  selectedScopes: [],
  teams: ["a", "b"].map((teamId) => ({
    teamId,
    teamName: `فريق ${teamId}`,
    connectedCount: 2,
    minimum: 1,
    ready: true,
    participants: [],
  })),
  allTeamsReady: true,
  readyToLaunch: true,
  blockingReasons: [],
  preparedAt: "2026-12-17T00:00:00.000Z",
} as unknown as UnifiedPreflight;

const session = (captainA?: string, sizeA = 2, sizeB = 2) => ({
  sessionId: "s1",
  revision: 7,
  status: "waiting",
  availableActions: ["begin"],
  teams: [
    { id: "a", name: "فريق a", active: true, captainParticipantId: captainA },
    { id: "b", name: "فريق b", active: true },
  ],
  participants: [...side("a", sizeA), ...side("b", sizeB)],
});
const inPreflight = (captainA?: string) => ({
  ...session(captainA),
  status: "active",
  match: { stage: { key: "preflight" }, unified: { preflight: PREFLIGHT } },
});

const resync = vi.fn();
function show(node: React.ReactNode, snapshot: unknown, allowed = true) {
  const tree = (value: unknown) => (
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <LiveSessionContext.Provider
        value={
          {
            snapshot: value,
            connection: "connected",
            command: vi.fn(),
            resync,
          } as never
        }
      >
        <CaptainControlContext.Provider value={allowed}>
          {node}
        </CaptainControlContext.Provider>
      </LiveSessionContext.Provider>
    </QueryClientProvider>
  );
  const view = render(tree(snapshot));
  return { update: (next: unknown) => view.rerender(tree(next)) };
}

const LOBBY_PROPS = {
  preflight: PREFLIGHT,
  sessionId: "s1",
  launching: false,
  cancelling: false,
  onCancel: () => {},
  onLaunch: () => {},
};
const list = () => screen.getByRole("dialog", { name: "مين القائد؟" });

beforeEach(() => {
  vi.clearAllMocks();
  api.getJoinAccess.mockResolvedValue({
    joinCode: "YQ6WBTN",
    enabled: true,
    assignmentPolicy: "explicit",
    createdAt: "2026-01-01T00:00:00.000Z",
    expiresAt: "2099-01-01T02:00:00.000Z",
  });
  api.setTeamCaptain.mockResolvedValue(undefined);
});

describe.each([
  ["the waiting room", <WaitingRoom key="r" />, session],
  [
    "the challenge lobby",
    <ChallengeLobby key="l" {...LOBBY_PROPS} />,
    inPreflight,
  ],
  [
    "the old preflight",
    <ChallengePreflight key="p" {...LOBBY_PROPS} />,
    inPreflight,
  ],
])("the captain's button in %s", (_, node, snapshotOf) => {
  it("names the captain, and asks for one where there is none", () => {
    show(node, snapshotOf("a-0"));
    expect(screen.getByTestId("captain-button-a")).toHaveTextContent(
      "القائد: محمد a",
    );
    expect(screen.getByTestId("captain-button-b")).toHaveTextContent(
      "اختاروا القائد",
    );
  });

  it("lists that team's players only, and makes the tapped one captain", async () => {
    show(node, snapshotOf("a-0"));
    fireEvent.click(screen.getByTestId("captain-button-a"));
    expect(
      within(list())
        .getAllByRole("button")
        .map((item) => item.textContent),
    ).toEqual(["محمد a", "سارة a", "بدون قائد، بالتناوب"]);
    expect(
      within(list()).getByRole("button", { name: "محمد a" }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(list()).getByRole("button", { name: "سارة a" }));
    await waitFor(() =>
      expect(api.setTeamCaptain).toHaveBeenCalledWith("s1", "a", "a-1", 7),
    );
    expect(screen.queryByRole("dialog", { name: "مين القائد؟" })).toBeNull();
  });

  it("clears the captain with «بدون قائد، بالتناوب»", async () => {
    show(node, snapshotOf("a-0"));
    fireEvent.click(screen.getByTestId("captain-button-a"));
    fireEvent.click(
      within(list()).getByRole("button", { name: "بدون قائد، بالتناوب" }),
    );
    await waitFor(() =>
      expect(api.setTeamCaptain).toHaveBeenCalledWith("s1", "a", null, 7),
    );
  });

  it("closes on Escape and on a tap elsewhere, changing nothing", () => {
    show(node, snapshotOf("a-0"));
    const button = screen.getByTestId("captain-button-a");
    fireEvent.click(button);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(button).toHaveFocus();
    fireEvent.click(button);
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.setTeamCaptain).not.toHaveBeenCalled();
  });
});

describe("the waiting room's header", () => {
  it("no longer counts the players, but still says a team is full", () => {
    show(<WaitingRoom />, session(undefined, 6, 2));
    expect(screen.queryByText("لاعبين اثنين")).toBeNull();
    const full = screen.getAllByText("الفريق مليان");
    expect(full).toHaveLength(1);
    expect(screen.getByTestId("waiting-room-side-a")).toContainElement(full[0]);
  });

  it("offers no captain to a team without players", () => {
    show(<WaitingRoom />, session(undefined, 1, 0));
    expect(screen.queryByTestId("captain-button-b")).toBeNull();
  });
});

describe("before a challenge", () => {
  it("crowns the captain's character only", () => {
    show(<ChallengeLobby {...LOBBY_PROPS} />, inPreflight("a-1"));
    const crown = screen.getByRole("img", { name: "القائد" });
    expect(
      crown.closest("[data-testid=challenge-lobby-player]"),
    ).toHaveTextContent("سارة a");
  });

  it("still opens the team's details", () => {
    show(<ChallengeLobby {...LOBBY_PROPS} />, inPreflight("a-1"));
    fireEvent.click(screen.getByRole("button", { name: "تفاصيل فريق a" }));
    expect(screen.getByTestId("preflight-team-panel")).toBeInTheDocument();
  });

  it.each([ChallengeLobby, ChallengePreflight])(
    "says who the captain is without a button where it may not be changed",
    (Screen) => {
      show(<Screen {...LOBBY_PROPS} />, inPreflight("a-0"), false);
      expect(screen.getByTestId("captain-name-a")).toHaveTextContent(
        "القائد: محمد a",
      );
      expect(screen.queryByTestId("captain-button-a")).toBeNull();
      expect(screen.queryByText("اختاروا القائد")).toBeNull();
    },
  );
});

describe("the captain's own phone while waiting", () => {
  const BADGE = "شارة القائد معك";
  it("wears the crown in the room until the captain changes", () => {
    const { update } = show(<JoinWait participantId="a-0" />, session("a-0"));
    expect(screen.getByText(BADGE)).toBeInTheDocument();
    expect(screen.getByRole("img", { name: "القائد" })).toBeInTheDocument();
    update(session("a-1"));
    expect(screen.queryByText(BADGE)).toBeNull();
    expect(screen.queryByRole("img", { name: "القائد" })).toBeNull();
  });

  it("says nothing on the other phones", () => {
    show(<JoinWait participantId="b-0" />, session("a-0"));
    expect(screen.queryByText(BADGE)).toBeNull();
  });

  it.each([
    [
      "before a challenge",
      (id: string) => (
        <UnifiedPreflightStage actor="participant" participantId={id} />
      ),
    ],
    [
      "between challenges",
      (id: string) => <ParticipantWaiting participantId={id} teamId="a" />,
    ],
  ])("says it %s too", (_, node) => {
    const { update } = show(node("a-0"), inPreflight("a-0"));
    expect(screen.getByText(BADGE)).toBeInTheDocument();
    update(inPreflight());
    expect(screen.queryByText(BADGE)).toBeNull();
  });
});

it.each(["board", "challenge_result"])(
  "tells the captain's phone on the match's own %s page",
  (key) => {
    const snapshot = {
      ...session("a-0"),
      status: "active",
      match: { stage: { key }, scoring: { matchTotals: [] }, unified: {} },
    };
    show(
      <MatchStageRouter actor="participant" participantId="a-0" />,
      snapshot,
    );
    expect(screen.getByText("شارة القائد معك")).toBeInTheDocument();
  },
);

it("calls a captain without a name «قائد», as everywhere", () => {
  expect(personNameOf({ displayName: undefined, teamName: "النسور" })).toBe(
    "قائد النسور",
  );
});
