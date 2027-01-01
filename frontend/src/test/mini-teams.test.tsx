import { act, fireEvent, render, screen } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { combo } from "@/app/dev/host-screens/fixtures/combo";
import { firstNote } from "@/app/dev/host-screens/fixtures/first-note";
import { laqatha } from "@/app/dev/host-screens/fixtures/laqatha";
import { laTahriqha } from "@/app/dev/host-screens/fixtures/la-tahriqha";
import { marhala } from "@/app/dev/host-screens/fixtures/marhala";
import { movingXo } from "@/app/dev/host-screens/fixtures/moving-xo";
import { qassaAthar } from "@/app/dev/host-screens/fixtures/qassa-athar";
import type { MechanicBenchFixture } from "@/app/dev/host-screens/fixtures/types";
import { ComboGameplayPanel } from "@/features/live-game-session/components/combo-gameplay-panel";
import { FirstNoteGameplayPanel } from "@/features/live-game-session/components/first-note-gameplay-panel";
import { InviteCodeContext } from "@/features/live-game-session/components/invite-friends";
import { LaqathaGameplayPanel } from "@/features/live-game-session/components/laqatha-gameplay-panel";
import { LaTahriqhaGameplayPanel } from "@/features/live-game-session/components/la-tahriqha-gameplay-panel";
import { MarhalaPhonePanel } from "@/features/live-game-session/components/marhala-phone-panel";
import { MovingXoPhonePanel } from "@/features/live-game-session/components/moving-xo-phone-panel";
import { QassaAtharGameplayPanel } from "@/features/live-game-session/components/qassa-athar-gameplay-panel";
import { PlayerJoinPage } from "@/features/live-game-session/components/player-join-page";
import { LiveSessionClockContext } from "@/features/live-game-session/hooks/live-session-clock-context";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { ParticipantMatchView } from "@/features/live-game-session/match/views";
import type {
  GameplayRuntimeSnapshot,
  LiveSessionSnapshot,
} from "@/features/live-game-session/model";
import { dropMic } from "@/features/live-game-session/voice/call-mic";
import { miniSnapshot } from "./mini-match-fixture";

/**
 * «أكوان المصغّر» with three players or more: two teams, still no TV. نورة and
 * فهد opened the room as in a game of two; the rest joined them by the same
 * link. With two players everything stays as `mini-match-*` tests say.
 */
const api = vi.hoisted(() => ({
  resolveJoinCode: vi.fn(),
  getJoinAccess: vi.fn(),
  joinLiveSession: vi.fn(),
}));
const mic = vi.hoisted(() => ({ askForMic: vi.fn() }));
vi.mock("@/features/live-game-session/mic-permission", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/mic-permission")
  >()),
  ...mic,
}));
vi.mock("@/features/live-game-session/api/live-session-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/api/live-session-api")
  >()),
  ...api,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("@/features/worlds/hooks/use-player-catalog", () => ({
  usePlayableWorlds: () => ({ data: undefined }),
  usePlayableScopes: () => ({ data: undefined }),
}));

const THREE = [["t1", "سارة"]] as const;
const EIGHT = [
  ["t1", "سارة"],
  ["t2", "معاذ"],
  ["t1", "عبدالرحمن"],
  ["t2", "ريم"],
  ["t1", "خالد"],
  ["t2", "لمى"],
] as const;

const view = (who: string, snapshot: LiveSessionSnapshot) =>
  render(
    <QueryClientProvider client={new QueryClient()}>
      <LiveSessionContext.Provider
        value={
          {
            snapshot,
            connection: "connected",
            snapshotReceivedAtMs: Date.now(),
            command: vi.fn(),
            chooseOwnTeam: vi.fn(),
            resync: vi.fn(),
            miniMatch: {
              begin: vi.fn(),
              changeScopes: vi.fn(),
              finish: vi.fn(),
              end: vi.fn(),
            },
          } as never
        }
      >
        <LiveSessionClockContext.Provider value={Date.now()}>
          <InviteCodeContext.Provider value="ABC1234">
            <ParticipantMatchView participantId={who} />
          </InviteCodeContext.Provider>
        </LiveSessionClockContext.Provider>
      </LiveSessionContext.Provider>
    </QueryClientProvider>,
  );

beforeEach(() => {
  vi.clearAllMocks();
});

describe("the room of two teams", () => {
  it("names the sides and keeps the link until eight are in", () => {
    const first = view("p1", miniSnapshot({ status: "waiting", mates: THREE }));
    expect(screen.getByTestId("waiting-room-side-t1")).toHaveTextContent(
      "الأزرق",
    );
    expect(screen.getByTestId("waiting-room-side-t2")).toHaveTextContent(
      "الوردي",
    );
    expect(screen.getByTestId("invite-friends")).toBeInTheDocument();
    first.unmount();
    view("p1", miniSnapshot({ status: "waiting", mates: EIGHT }));
    expect(screen.queryByTestId("invite-friends")).toBeNull();
    expect(screen.getAllByText("الفريق مليان")).toHaveLength(2);
    expect(screen.getByTestId("waiting-room-start")).toBeEnabled();
  });

  it("lets one of three change side, and nobody in a full room", () => {
    const first = view("p3", miniSnapshot({ status: "waiting", mates: THREE }));
    expect(screen.getByTestId("join-wait-switch")).toBeInTheDocument();
    expect(screen.getByTestId("mobile-shell-team")).toHaveTextContent(
      "أنت مع الأزرق",
    );
    first.unmount();
    view("p3", miniSnapshot({ status: "waiting", mates: EIGHT }));
    expect(screen.queryByTestId("join-wait-switch")).toBeNull();
  });
});

describe("somebody leaves", () => {
  const without = (...ids: string[]) => {
    const snapshot = miniSnapshot({
      mates: [...THREE, ["t2", "معاذ"]],
      match: {
        unified: {
          picker: { participantId: "p1", teamId: "t1", isCaptain: true },
        },
      },
    });
    for (const one of snapshot.participants) {
      if (!ids.includes(one.id)) continue;
      Object.assign(one, {
        connected: false,
        presence: "temporarily-disconnected",
        lastSeenAt: new Date(Date.now() - 125_000).toISOString(),
      });
    }
    return snapshot;
  };

  it("goes on while the side still has a player", () => {
    view("p1", without("p2"));
    expect(screen.queryByTestId("mini-away")).toBeNull();
  });

  it("waits for the team, and offers the way out, when all of it is gone", () => {
    view("p1", without("p2", "p4"));
    expect(screen.getByTestId("mini-away")).toHaveTextContent("ننتظر الوردي");
    expect(screen.getByTestId("mini-away-end")).toBeInTheDocument();
  });
});

describe("joining by the link", () => {
  const room = (blue: string[], pink: string[]) => ({
    available: true,
    mode: { key: "core-timed-turns", version: 1 },
    status: "waiting",
    assignmentPolicy: "explicit",
    teams: [
      { id: "t1", name: "الأزرق", playerCount: blue.length, playerNames: blue },
      { id: "t2", name: "الوردي", playerCount: pink.length, playerNames: pink },
    ],
    takenAvatarKeys: [],
    teamCapacity: 4,
    maximumParticipantCount: 8,
    playerCount: blue.length + pink.length,
    expiresAt: "2030-01-01T01:00:00.000Z",
  });
  const open = () =>
    render(
      <QueryClientProvider
        client={
          new QueryClient({ defaultOptions: { queries: { retry: false } } })
        }
      >
        <PlayerJoinPage joinCode="YQ6WBTN" />
      </QueryClientProvider>,
    );

  it("says who is in each team, and a full one cannot be picked", async () => {
    api.resolveJoinCode.mockResolvedValue(
      room(["نورة", "سارة", "خالد", "لمى"], ["فهد"]),
    );
    open();
    fireEvent.change(await screen.findByLabelText("اسمك"), {
      target: { value: "ريم" },
    });
    fireEvent.click(screen.getByTestId("join-next"));
    await screen.findByTestId("join-team");
    const side = (id: string) =>
      document.querySelector<HTMLButtonElement>(`[data-team-option="${id}"]`)!;
    expect(side("t1")).toHaveTextContent("نورة، سارة، خالد، لمى");
    expect(side("t1")).toHaveTextContent("الفريق مليان");
    expect(side("t1")).toBeDisabled();
    expect(side("t2")).toHaveTextContent("فهد");
    expect(side("t2")).toBeEnabled();
  });

  it.each([
    ["does not ask for the microphone: answers are typed", true, 0, 0],
    ["asks for it in a Match with a TV, as before", false, 1, 0],
    ["asks for the call's, and never to recognise speech", true, 0, 1],
  ])("%s", async (_, phones, asked, calls) => {
    const getUserMedia = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("navigator", {
      userAgent: navigator.userAgent,
      vendor: "",
      mediaDevices: { getUserMedia },
    });
    const full = room(["نورة"], ["فهد"]);
    api.resolveJoinCode.mockResolvedValue({
      ...full,
      ...(calls ? { voice: true } : {}),
      teams: full.teams.map(({ playerNames, ...team }) =>
        phones ? { ...team, playerNames } : team,
      ),
    });
    api.joinLiveSession.mockReturnValue(new Promise(() => {}));
    open();
    fireEvent.change(await screen.findByLabelText("اسمك"), {
      target: { value: "ريم" },
    });
    fireEvent.click(screen.getByTestId("join-next"));
    await screen.findByTestId("join-team");
    fireEvent.click(document.querySelector('[data-team-option="t2"]')!);
    const confirm = screen.queryByTestId("join-submit");
    if (confirm) fireEvent.click(confirm);
    await vi.waitFor(() => expect(api.joinLiveSession).toHaveBeenCalled());
    expect(mic.askForMic).toHaveBeenCalledTimes(asked);
    expect(getUserMedia).toHaveBeenCalledTimes(calls);
    dropMic();
    vi.unstubAllGlobals();
  });

  it("says eight is full", async () => {
    const four = ["1", "2", "3", "4"];
    api.resolveJoinCode.mockResolvedValue(room(four, four));
    open();
    expect(await screen.findByTestId("join-notice")).toHaveTextContent(
      "الغرفة مليانة: 8 لاعبين بالكثير",
    );
  });

  it("says the game has begun", async () => {
    api.resolveJoinCode.mockRejectedValue({
      response: { status: 409, data: { code: "SESSION_STARTED" } },
    });
    open();
    expect(await screen.findByRole("heading", { name: "المباراة بدأت" })).toBeInTheDocument();
  });
});

type Panel = (props: { runtime: GameplayRuntimeSnapshot }) => React.ReactNode;
const draw = (
  Panel: Panel,
  fixture: MechanicBenchFixture,
  variant: string,
  over: (state: Record<string, unknown>) => Record<string, unknown> = (s) => s,
) => {
  const phone = fixture.phone?.[variant];
  if (!phone) throw new Error(`no ${variant}`);
  const { participantId, runtime } = JSON.parse(
    JSON.stringify(phone)
      .replace(/team-a/g, "t1")
      .replace(/team-b/g, "t2")
      .replace(/p-a1/g, "p1")
      .replace(/p-b1/g, "p2")
      .replace(/p-a\d/g, "p3")
      .replace(/p-b\d/g, "p4"),
  ) as typeof phone;
  const snapshot = miniSnapshot({ mates: [...THREE, ["t2", "معاذ"]] });
  const tree = (change: typeof over) => (
    <LiveSessionContext.Provider
      value={
        {
          snapshot,
          snapshotReceivedAtMs: Date.now(),
          connection: "connected",
          gameplayCommand: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      <MobileGameplayShell participantId={participantId} turnAlert={false}>
        <Panel
          runtime={
            {
              runtimeId: "r1",
              sessionId: "s1",
              mode: { key: fixture.modeKey, version: 1, stateSchemaVersion: 1 },
              revision: 4,
              availableActions: [],
              completedRounds: [],
              transitions: [],
              serverTimestamp: new Date().toISOString(),
              ...runtime,
              modeState: change(
                (runtime as { modeState: Record<string, unknown> }).modeState,
              ),
            } as unknown as GameplayRuntimeSnapshot
          }
        />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>
  );
  const shown = render(tree(over));
  return { ...shown, next: (change: typeof over) => shown.rerender(tree(change)) };
};

const LaqathaPanel: Panel = (props) => (
  <LaqathaGameplayPanel {...props} actor="participant" />
);
const FirstNotePanel: Panel = (props) => (
  <FirstNoteGameplayPanel {...props} actor="participant" />
);

/** A screen the room does not have, or one player spoken to as the whole side. */
const NOT_FOR_TEAMS = /الشاشة|عيونكم|الدور عليك!|رصيدك |جوابك غلط|وقتك واقف/;

describe.each([
  ["الكومبو", ComboGameplayPanel, combo],
  ["لا تحرقها", LaTahriqhaGameplayPanel, laTahriqha],
  ["إكس أو", MovingXoPhonePanel, movingXo],
  ["المرحلة", MarhalaPhonePanel, marhala],
  ["خمّن المخفي", QassaAtharGameplayPanel, qassaAthar],
  ["القطها", LaqathaPanel, laqatha],
  ["من أول نغمة", FirstNotePanel, firstNote],
] as [string, Panel, MechanicBenchFixture][])(
  "%s with teams and no TV",
  (_name, Panel, fixture) => {
    it.each(Object.keys(fixture.phone ?? {}))(
      "has words for a team on every phone: %s",
      (variant) => {
        vi.useFakeTimers({
          toFake: ["Date"],
          now: Date.parse("2026-12-15T18:00:00.000Z"),
        });
        try {
          const { container } = draw(Panel, fixture, variant);
          expect(container.textContent).not.toMatch(NOT_FOR_TEAMS);
          expect(container.textContent?.trim()).not.toBe("");
        } finally {
          vi.useRealTimers();
        }
      },
    );
  },
);

describe("من أول نغمة for the one who answers' team", () => {
  it("plays on a teammate's phone once the press is made, never before", async () => {
    vi.useFakeTimers({
      toFake: ["Date"],
      now: Date.parse("2026-12-15T18:00:00.000Z"),
    });
    vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    const mate = (sequence: number) => (state: Record<string, unknown>) => ({
      ...state,
      canPlayClip: false,
      isAssignedActor: false,
      clipPlaySequence: sequence,
    });
    const first = draw(FirstNotePanel, firstNote, "answer", mate(0));
    await act(async () => undefined);
    expect(play).not.toHaveBeenCalled();
    first.next(mate(1));
    await act(async () => undefined);
    expect(play).toHaveBeenCalledTimes(1);
    vi.restoreAllMocks();
    vi.useRealTimers();
  });
});
