import { readFileSync } from "node:fs";
import path from "node:path";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TravelCallGameplayPanel } from "@/features/live-game-session/components/travel-call-gameplay-panel";
import { forgetTravelCallMaps } from "@/features/live-game-session/components/travel-call-map";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import { PhoneResultContext } from "@/features/live-game-session/match/components/phone-result";
import { TravelCallResultRecap } from "@/features/live-game-session/match/components/travel-call-result-recap";
import { matchErrorIsHandledInPlace } from "@/features/live-game-session/match/errors/match-errors";
import { phoneCanAct } from "@/features/live-game-session/match/phone-turn";
import {
  travelCallBlockedLines,
  travelCallSoloLine,
} from "@/features/live-game-session/match/travel-call.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";
import { miniSnapshot } from "./mini-match-fixture";

/**
 * «رسالة من المسافر» one against one with no TV: نورة is `p1` on `t1`, فهد is
 * `p2` on `t2`, and every moment of the three rounds is on their phones.
 */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC1234",
}));

/** Lines that send a player to a screen they do not have, or to a team. */
const NO_TV = /الشاشة|عيونكم|شوفوا|فريق|لكم|ثبّتوا|حطّيتوا/;

const state = (over: Record<string, unknown> = {}) => ({
  phase: "playing",
  form: "describe",
  describes: true,
  answer: "landmark",
  roundIndex: 0,
  roundCount: 3,
  mapKey: "western-europe",
  teamIdsJson: JSON.stringify(["t1", "t2"]),
  endsAt: new Date(Date.now() + 30_000).toISOString(),
  clueIndex: 0,
  clueCount: 3,
  cluesJson: "[]",
  rolesJson: JSON.stringify({
    t1: { travellerId: "p1", holderId: "" },
    t2: { travellerId: "p2", holderId: "" },
  }),
  teamStatusJson: JSON.stringify({
    t1: { locked: false },
    t2: { locked: false },
  }),
  actorTeamId: "t1",
  isTraveller: true,
  isMapHolder: false,
  messagesJson: "[]",
  ownPinJson: "null",
  ...over,
});
const traveller = (over: Record<string, unknown> = {}) =>
  JSON.stringify({
    media: { type: "image", url: "https://media.test/tower.webp" },
    forbidden: ["برج إيفل", "باريس", "فرنسا"],
    messagesLeft: 5,
    blocked: null,
    ...over,
  });

const runtimeOf = (
  modeState: Record<string, unknown>,
  actions: string[] = [],
) =>
  ({
    runtimeId: "r1",
    sessionId: "s1",
    mode: { key: "travel-call", version: 1, stateSchemaVersion: 1 },
    status: "round-active",
    revision: 4,
    availableActions: actions,
    activeRound: { id: "round", sequence: 1, status: "active" },
    navigator: { teamId: "t1", participantId: "p1", isCaptain: false },
    completedRounds: [],
    transitions: [],
    serverTimestamp: new Date().toISOString(),
    modeState,
  }) as unknown as GameplayRuntimeSnapshot;

async function draw(modeState: Record<string, unknown>, actions?: string[]) {
  const send = vi.fn();
  render(
    <LiveSessionContext.Provider
      value={
        {
          snapshot: miniSnapshot(),
          snapshotReceivedAtMs: Date.now(),
          connection: "connected",
          gameplayCommand: send,
          resync: vi.fn(),
        } as never
      }
    >
      <MobileGameplayShell participantId="p1" turnAlert={false}>
        <TravelCallGameplayPanel runtime={runtimeOf(modeState, actions)} />
      </MobileGameplayShell>
    </LiveSessionContext.Provider>,
  );
  await act(async () => {});
  expect(document.body.textContent).not.toMatch(NO_TV);
  return send;
}

beforeEach(() => {
  forgetTravelCallMaps();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => ({
      ok: true,
      json: async () =>
        JSON.parse(
          readFileSync(path.join(process.cwd(), "public", url), "utf8"),
        ),
    })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("describing to رائد", () => {
  it("gives the player the photo, the forbidden words and a box to رائد", async () => {
    await draw(state({ travellerJson: traveller() }));
    expect(
      screen.getByRole("heading", { name: "وصّف المكان لرائد" }),
    ).toBeInTheDocument();
    expect(screen.getByPlaceholderText("اكتب لرائد")).toBeInTheDocument();
    expect(screen.getByText("باريس")).toBeInTheDocument();
    // Nothing written yet, so nothing to finish.
    expect(screen.queryByTestId("travel-call-finish")).toBeNull();
  });

  it("asks for the country when that is what رائد looks for", async () => {
    await draw(state({ answer: "country", travellerJson: traveller() }));
    expect(
      screen.getByRole("heading", { name: "وصّف الدولة لرائد" }),
    ).toBeInTheDocument();
  });

  it("sends «خلصت» once something is written", async () => {
    const send = await draw(
      state({
        messagesJson: JSON.stringify(["برج حديد طويل"]),
        travellerJson: traveller({ messagesLeft: 4 }),
      }),
    );
    const button = screen.getByTestId("travel-call-finish");
    fireEvent.click(button);
    expect(send.mock.calls.at(-1)?.[1]).toMatchObject({
      commandType: "finish-travel-call-description",
      payload: { roundIndex: 0 },
    });
    expect(button).toBeDisabled();
  });

  it("says why the name in disguise did not go, and that it cost nothing", async () => {
    await draw(
      state({
        travellerJson: traveller({
          blocked: { text: "ب ا ر ي س", word: null, costsPoint: false },
        }),
      }),
    );
    const alert = screen.getByRole("alert");
    expect(alert).toHaveTextContent("بدون اسم المكان ولا رموز");
    expect(alert).not.toHaveTextContent("نقطة");
  });

  it("waits on the other player by name once done", async () => {
    await draw(
      state({
        teamStatusJson: JSON.stringify({
          t1: { locked: true },
          t2: { locked: false },
        }),
        messagesJson: JSON.stringify(["برج حديد"]),
        travellerJson: traveller({ messagesLeft: 4 }),
      }),
    );
    expect(screen.getByText("الكتابة عند فهد")).toBeInTheDocument();
    expect(screen.queryByPlaceholderText("اكتب لرائد")).toBeNull();
  });

  it("shows رائد reading, with only the player's own words", async () => {
    await draw(
      state({
        phase: "reading",
        messagesJson: JSON.stringify(["برج حديد"]),
      }),
    );
    const reading = screen.getByTestId("travel-call-phone-reading");
    expect(reading).toHaveTextContent("رائد يقرأ الوصف");
    expect(reading).toHaveTextContent("برج حديد");
    // His own colour: the wait is on the game, not on the other player.
    expect(screen.getByTestId("question-sheet").className).toContain("host");
  });
});

describe("رائد describing instead", () => {
  it("says so on the first clue when he could not read", async () => {
    await draw(
      state({
        form: "character",
        turned: true,
        isTraveller: false,
        isMapHolder: true,
        cluesJson: JSON.stringify(["دليل صعب"]),
      }),
      ["mode:lock-travel-call-pin", "mode:place-travel-call-pin"],
    );
    expect(screen.getByTestId("travel-call-phone-play")).toHaveTextContent(
      "رائد ما قدر يقرأ الوصف",
    );
  });
});

describe("the reveal", () => {
  const side = (teamId: string, over: Record<string, unknown> = {}) => ({
    teamId,
    holderId: "",
    pin: { lat: 48.85, lng: 2.29 },
    km: 0.6,
    basePoints: 3,
    penalty: 0,
    points: 3,
    lockedAtClue: null,
    messages: ["برج حديد"],
    ...over,
  });
  const reveal = (teams: unknown[], over: Record<string, unknown> = {}) =>
    state({
      phase: "revealed",
      revealJson: JSON.stringify({
        roundIndex: 0,
        form: "describe",
        answer: "landmark",
        placeName: "برج إيفل",
        country: "فرنسا",
        mapKey: "western-europe",
        lat: 48.8584,
        lng: 2.2945,
        teams,
        resolvedAt: new Date().toISOString(),
        ...over,
      }),
    });

  it("puts each player's words, distance and points together", async () => {
    await draw(
      reveal([
        side("t2", {
          km: 412,
          points: 1,
          penalty: 1,
          basePoints: 2,
          messages: ["مكان حلو", "فيه ناس"],
        }),
        side("t1"),
      ]),
      ["mode:advance-travel-call"],
    );
    const mine = screen.getByTestId("travel-call-side-1");
    expect(mine).toHaveTextContent("نورة");
    expect(mine).toHaveTextContent("3 نقاط");
    expect(mine).toHaveTextContent("دبوس رائد يبعد 1 كم");
    expect(mine).toHaveTextContent("«برج حديد»");
    const theirs = screen.getByTestId("travel-call-side-2");
    expect(theirs).toHaveTextContent("«مكان حلو، فيه ناس»");
    expect(theirs).toHaveTextContent("وراحت نقطة بكلمات ممنوعة");
    // This phone's own player comes first.
    expect(
      mine.compareDocumentPosition(theirs) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(screen.getByTestId("travel-call-phone-next")).toHaveTextContent(
      "الجولة 2",
    );
  });

  it("shows a pin each when رائد put both in one place", async () => {
    await draw(reveal([side("t1"), side("t2")]));
    expect(
      document.querySelectorAll('[data-testid^="travel-call-pin"]').length,
    ).toBeGreaterThanOrEqual(2);
  });
});

describe("its lines", () => {
  const round = (over: Record<string, unknown> = {}) =>
    ({
      teamId: "t1",
      holderId: "",
      pin: null,
      km: null,
      points: 0,
      lockedAtClue: null,
      ...over,
    }) as Parameters<typeof travelCallSoloLine>[0];

  it.each([
    [round(), true, "بدون وصف"],
    [round({ messages: ["شي"] }), true, "رائد ما عرف المكان"],
    [round(), false, "بدون دبوس"],
    [round({ km: 74 }), false, "يبعد 74 كم"],
  ])("%#", (team, described, line) => {
    expect(travelCallSoloLine(team, "landmark", described)).toBe(line);
  });

  it("measures a country from its border", () => {
    expect(travelCallSoloLine(round({ km: 0 }), "country", true)).toBe(
      "دبوس رائد داخل البلد",
    );
    expect(travelCallSoloLine(round({ km: 140 }), "country", true)).toBe(
      "دبوس رائد يبعد 140 كم عن حدوده",
    );
  });

  it("speaks to one player about a lost point", () => {
    const blocked = { text: "باريس", word: "باريس", costsPoint: true };
    expect(travelCallBlockedLines(blocked, true)[0]).toContain(
      "راحت عليك نقطة",
    );
    expect(travelCallBlockedLines(blocked)[0]).toContain("راحت عليكم نقطة");
  });
});

describe("around it", () => {
  it("calls the phone to act while writing, not while رائد reads", () => {
    const actions = ["mode:send-travel-call-message"];
    const writing = state({ travellerJson: traveller() });
    expect(phoneCanAct(runtimeOf(writing, actions))).toBe(true);
    expect(
      phoneCanAct(runtimeOf({ ...writing, phase: "reading" }, actions)),
    ).toBe(false);
  });

  it("keeps an early «خلصت» off the room's banner", () => {
    expect(matchErrorIsHandledInPlace("TRAVEL_CALL_NOTHING_WRITTEN")).toBe(
      true,
    );
  });

  it("reads the challenge's result on the phone", () => {
    render(
      <PhoneResultContext.Provider value={{ teamId: "t1" }}>
        <TravelCallResultRecap
          snapshot={miniSnapshot()}
          result={
            {
              id: "c1",
              winnerTeamId: "t1",
              tie: false,
              details: {
                mechanicTotals: { t1: 5, t2: 2 },
                rounds: [
                  {
                    placeName: "برج إيفل",
                    teams: [
                      { teamId: "t1", points: 3 },
                      { teamId: "t2", points: 0 },
                    ],
                  },
                ],
              },
            } as never
          }
        />
      </PhoneResultContext.Provider>,
    );
    expect(screen.getByTestId("phone-result")).toHaveTextContent("التحدي لك!");
    expect(screen.getByTestId("travel-call-result-place-0")).toHaveTextContent(
      "برج إيفل",
    );
    expect(document.body.textContent).not.toMatch(NO_TV);
  });
});
