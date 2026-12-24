import { readFileSync } from "node:fs";
import path from "node:path";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TravelCallGameplayPanel } from "@/features/live-game-session/components/travel-call-gameplay-panel";
import {
  forgetTravelCallMaps,
  TravelCallMap,
} from "@/features/live-game-session/components/travel-call-map";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import {
  mapProjection,
  type LatLng,
  type TravelCallMapFile,
} from "@/features/live-game-session/match/travel-call-map.geometry";
import {
  travelCallPinLabel,
  travelCallScoreLine,
} from "@/features/live-game-session/match/travel-call.presentation";
import type { GameplayRuntimeSnapshot } from "@/features/live-game-session/model";

/**
 * «رسالة من المسافر» when what is asked is a whole country, and the one thing
 * every screen is told of a place before the result: which of the two it is.
 */
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push: vi.fn() }),
  usePathname: () => "/join/live-session/ABC123",
}));

const A = "team-alpha";
const B = "team-beta";
const NOW = "2026-12-24T18:00:00.000Z";
const AMMAN = { lat: 31.95, lng: 35.93 };
/** In Iraq, 140 km from Jordan. */
const RAMADI = { lat: 33.42, lng: 40.6 };
const mapFile = JSON.parse(
  readFileSync(
    path.resolve(
      __dirname,
      "../../public/maps/travel-call/arab-countries.json",
    ),
    "utf8",
  ),
) as TravelCallMapFile;

type State = Record<string, unknown>;
const state = (over: State = {}): State => ({
  phase: "playing",
  form: "traveller",
  answer: "country",
  roundIndex: 1,
  roundCount: 3,
  mapKey: "arab-countries",
  teamIdsJson: JSON.stringify([A, B]),
  visibleFrom: null,
  endsAt: new Date(Date.parse(NOW) + 31_000).toISOString(),
  clueIndex: 0,
  clueCount: 3,
  cluesJson: "[]",
  rolesJson: JSON.stringify({
    [A]: { travellerId: "p-2", holderId: "p-1" },
    [B]: { travellerId: "p-3", holderId: "p-4" },
  }),
  teamStatusJson: JSON.stringify({
    [A]: { locked: false },
    [B]: { locked: false },
  }),
  ...over,
});
const own = (over: State = {}) =>
  state({
    actorTeamId: A,
    isMapHolder: false,
    ownPinJson: "null",
    messagesJson: "[]",
    ...over,
  });
const BRIEFING = { phase: "briefing", endsAt: null };
const ASTRONAUT = {
  form: "character",
  cluesJson: JSON.stringify(["بلد صغير"]),
  rolesJson: JSON.stringify({
    [A]: { travellerId: null, holderId: "p-1" },
    [B]: { travellerId: null, holderId: "p-4" },
  }),
};
const WRITES = {
  isTraveller: true,
  travellerJson: JSON.stringify({
    media: { type: "image", url: "https://cdn.test/petra.webp" },
    forbidden: ["الأردن", "عمّان", "البتراء"],
    messagesLeft: 5,
    blocked: null,
  }),
};
const team = (teamId: string, pin: LatLng | null, km: number | null) => ({
  teamId,
  travellerId: teamId === A ? "p-2" : "p-3",
  holderId: teamId === A ? "p-1" : "p-4",
  pin,
  km,
  basePoints: km === 0 ? 3 : 2,
  penalty: 0,
  points: km === 0 ? 3 : 2,
  lockedAtClue: null,
  messages: [],
  lastBlocked: null,
});
const revealed = (over: State = {}) =>
  state({
    phase: "revealed",
    endsAt: null,
    revealJson: JSON.stringify({
      roundIndex: 1,
      form: "traveller",
      answer: "country",
      placeName: "الأردن",
      country: "الأردن",
      countryIso3: "JOR",
      sight: "البتراء",
      mapKey: "arab-countries",
      teams: [team(A, AMMAN, 0), team(B, RAMADI, 139.7)],
      resolvedAt: NOW,
      media: { type: "image", url: "https://cdn.test/petra.webp" },
    }),
    ...over,
  });

const show = async (
  modeState: State,
  phoneOf?: string,
  availableActions: string[] = [],
) => {
  const panel = (
    <TravelCallGameplayPanel
      runtime={
        {
          runtimeId: "runtime-1",
          sessionId: "session-1",
          mode: { key: "travel-call", version: 1 },
          status: "round-active",
          revision: 4,
          availableActions,
          activeRound: { id: "round-1", sequence: 1, status: "active" },
          navigator: { teamId: B, participantId: "p-3", isCaptain: false },
          scope: { name: "الدول العربية" },
          modeState,
        } as unknown as GameplayRuntimeSnapshot
      }
      actor={phoneOf ? "participant" : "shared-screen"}
    />
  );
  const name = (id: string, displayName: string, teamId: string) => ({
    id,
    displayName,
    teamId,
    role: "player",
  });
  render(
    <LiveSessionContext.Provider
      value={
        {
          snapshot: {
            sessionId: "session-1",
            revision: 4,
            serverTimestamp: NOW,
            teams: [
              { id: A, name: "الأزرق", active: true },
              { id: B, name: "الأحمر", active: true },
            ],
            participants: [
              name("p-1", "خالد", A),
              name("p-2", "سارة", A),
              name("p-3", "فهد", B),
              name("p-4", "نورة", B),
            ],
            availableActions: [],
          },
          connection: "connected",
          gameplayCommand: vi.fn(),
          resync: vi.fn(),
        } as never
      }
    >
      {phoneOf ? (
        <MobileGameplayShell participantId={phoneOf}>
          {panel}
        </MobileGameplayShell>
      ) : (
        panel
      )}
    </LiveSessionContext.Provider>,
  );
  await act(async () => undefined);
};

beforeEach(() => {
  forgetTravelCallMaps();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: true, json: async () => mapFile })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
});

const PIN = ["mode:place-travel-call-pin", "mode:lock-travel-call-pin"];
type Case = [
  screen: string,
  state: State,
  phoneOf: string | undefined,
  who: string,
  actions?: string[],
];
const SCREENS: Case[] = [
  ["the TV as the photos load", state(BRIEFING), undefined, "المسافر"],
  ["the TV as they write", state(), undefined, "المسافر"],
  ["the TV beside رائد", state(ASTRONAUT), undefined, "رائد"],
  [
    "a traveller’s phone before the clock",
    own({ ...BRIEFING, ...WRITES }),
    "p-2",
    "المسافر",
  ],
  ["a traveller’s phone", own(WRITES), "p-2", "المسافر"],
  ["the phones that wait for the photo", own(BRIEFING), "p-1", "المسافر"],
  ["the map holder’s phone", own({ isMapHolder: true }), "p-1", "سارة", PIN],
  ["a teammate’s phone", own(), "p-9", "سارة"],
  [
    "a phone that has seen the photo",
    own({ hasSeenPhoto: true }),
    "p-2",
    "المسافر",
  ],
  [
    "a phone of a team that has locked",
    own({ teamStatusJson: JSON.stringify({ [A]: { locked: true } }) }),
    "p-1",
    "سارة",
  ],
  [
    "a phone that reads رائد",
    own({ ...ASTRONAUT, isMapHolder: true }),
    "p-1",
    "رائد",
    PIN,
  ],
];

describe("every screen of a round says which of the two is asked", () => {
  it.each(SCREENS)("%s", async (_, modeState, phoneOf, who, actions) => {
    await show(modeState, phoneOf, actions);
    expect(screen.getByText(`${who} في أي دولة؟`)).toBeInTheDocument();
  });

  it.each(SCREENS)(
    "%s, for a landmark",
    async (_, modeState, phoneOf, who, actions) => {
      await show({ ...modeState, answer: "landmark" }, phoneOf, actions);
      expect(screen.getByText(`وين ${who} بالضبط؟`)).toBeInTheDocument();
      expect(screen.queryByText(/دولة/)).toBeNull();
    },
  );

  it.each([
    ["a player writes", {}, "كل مسافر يكتب لفريقه، وأي مكان داخل الدولة صح"],
    [
      "رائد writes",
      ASTRONAUT,
      "أي مكان داخل الدولة صح، واللي يثبّت بدري ياخذ أكثر",
    ],
  ])(
    "says that all of the country is right when %s",
    async (_, form, subtitle) => {
      await show(state(form));
      expect(screen.getByTestId("play-subtitle")).toHaveTextContent(subtitle);
      cleanup();
      await show(own({ ...form, isMapHolder: true }), "p-1", PIN);
      expect(
        screen.getAllByText("اسحب إصبعك، وأي مكان داخل الدولة صح").length,
      ).toBeGreaterThan(0);
    },
  );
});

describe("the result of a country", () => {
  it("names it, lights it and captions its photo on the room's screen", async () => {
    await show(revealed());
    expect(screen.getByTestId("play-title")).toHaveTextContent("الأردن");
    expect(screen.getByTestId("travel-call-country")).toHaveAttribute(
      "d",
      mapFile.countries.JOR!.outline,
    );
    expect(screen.queryByTestId("travel-call-answer")).toBeNull();
    const photo = screen.getByRole("figure");
    expect(within(photo).getByRole("img")).toHaveAttribute(
      "src",
      "https://cdn.test/petra.webp",
    );
    expect(photo).toHaveTextContent("في الصورة: البتراء");
    expect(screen.getByTestId("travel-call-pin-1")).toHaveTextContent(
      "داخل البلد",
    );
    expect(screen.getByTestId("travel-call-pin-2")).toHaveTextContent("140 كم");
    expect(screen.getByTestId("travel-call-story-1")).toHaveTextContent(
      "داخل البلد",
    );
    expect(screen.getByTestId("travel-call-story-2")).toHaveTextContent(
      "بعيدين 140 كم عن حدوده",
    );
  });

  it("says the same to a phone", async () => {
    await show(revealed({ actorTeamId: B }), "p-4");
    expect(screen.getByRole("heading", { name: "الأردن" })).toBeInTheDocument();
    expect(screen.getByText("في الصورة: البتراء")).toBeInTheDocument();
    expect(screen.getByText("بعيدين 140 كم عن حدوده")).toBeInTheDocument();
    expect(screen.getByTestId("travel-call-country")).toBeInTheDocument();
  });

  it.each([
    [0, 3, 0, "داخل البلد", "داخل البلد"],
    [139.7, 2, 0, "بعيدين 140 كم عن حدوده", "140 كم"],
    [2737, 0, 0, "بعيدين 2,737 كم عن حدوده", "2,737 كم"],
    // Beside the border is not on it: nobody reads «0 كم».
    [0.2, 2, 0, "بعيدين 1 كم عن حدوده", "1 كم"],
    [0, 3, 1, "داخل البلد ولهم 3 نقاط، وراحت وحدة بكلمة ممنوعة", "داخل البلد"],
    [
      139.7,
      2,
      2,
      "بعيدين 140 كم عن حدوده ولهم نقطتين، وراحت كلها بكلمات ممنوعة",
      "140 كم",
    ],
  ])(
    "%d km, %d points, %d lost: «%s»",
    (km, basePoints, penalty, line, label) => {
      const points = basePoints - penalty;
      expect(
        travelCallScoreLine(
          { ...team(A, AMMAN, km), basePoints, penalty, points },
          "لهم",
          "country",
        ),
      ).toBe(line);
      expect(travelCallPinLabel(km, "country")).toBe(label);
    },
  );
});

describe("the map that shows a whole country", () => {
  const project = mapProjection(mapFile);
  /** Draws a result, and says where a point of the map file landed on it. */
  const draw = async (
    country: string,
    pins: LatLng[],
    [width, height]: [number, number],
    photo?: { src: string; alt: string; caption: string },
  ) => {
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockReturnValue(
      new DOMRect(0, 0, width, height),
    );
    render(
      <TravelCallMap
        mapKey="arab-countries"
        view="result"
        answer={{ country }}
        pins={pins.map((at, index) => ({
          slot: index ? ("2" as const) : ("1" as const),
          at,
          large: true,
          label: index ? "431 كم" : "داخل البلد",
        }))}
        {...(photo ? { photo } : {})}
      />,
    );
    const lit = await screen.findByTestId("travel-call-country");
    const [x, y, across] = lit
      .closest("svg")!
      .getAttribute("viewBox")!
      .split(" ")
      .map(Number) as [number, number, number, number];
    const scale = width / across;
    return ([px, py]: [number, number]) =>
      [(px - x) * scale, (py - y) * scale] as [number, number];
  };
  /** The result's map as measured on a 360 px phone and on a laptop. */
  const PHONE: [number, number] = [330, 340];
  const TV: [number, number] = [694, 446];

  const RABAT = { lat: 34, lng: -6.8 };
  const MUSCAT = { lat: 23.6, lng: 58.4 };
  const BAHRAIN = { lat: 26.1, lng: 50.5 };
  const PLACED: [string, LatLng[]][] = [
    ["JOR", [AMMAN, RAMADI]],
    ["DZA", [AMMAN]],
    ["BHR", [BAHRAIN, AMMAN]],
    ["MRT", [RABAT, MUSCAT]],
    ["SOM", []],
  ];
  /** The country's two far corners, then the tips of the pins. */
  const seen = (
    at: (point: [number, number]) => [number, number],
    country: string,
    pins: LatLng[],
  ) => {
    const [x, y, width, height] = mapFile.countries[country]!.box;
    return [
      at([x, y]),
      at([x + width, y + height]),
      ...pins.map(({ lat, lng }) => at(project([lng, lat])!)),
    ] as [number, number][];
  };

  it.each(PLACED)(
    "holds all of %s and every pin on a phone, with room around them",
    async (country, pins) => {
      const at = await draw(country, pins, PHONE);
      for (const [x, y] of seen(at, country, pins)) {
        expect(x).toBeGreaterThanOrEqual(PHONE[0] * 0.03);
        expect(x).toBeLessThanOrEqual(PHONE[0] * 0.97);
        expect(y).toBeGreaterThanOrEqual(PHONE[1] * 0.03);
        expect(y).toBeLessThanOrEqual(PHONE[1] * 0.97);
      }
    },
  );

  it.each(PLACED)(
    "lays the photo on the room's screen over neither %s nor a pin",
    async (country, pins) => {
      const at = await draw(country, pins, TV, {
        src: "https://cdn.test/petra.webp",
        alt: "البتراء",
        caption: "في الصورة: البتراء",
      });
      const { side, end } = screen.getByRole("figure").dataset;
      const [near, far, ...tips] = seen(at, country, pins);
      const under = ([left, top]: number[], [right, bottom]: number[]) =>
        (side === "left" ? left! < 298 : right! > TV[0] - 298) &&
        (end === "top" ? top! < 232 : bottom! > TV[1] - 232);
      expect(under(near!, far!)).toBe(false);
      for (const tip of tips) expect(under(tip, tip)).toBe(false);
    },
  );

  it("keeps a pin's words on the map when two stand together at its edge", async () => {
    const photo = { src: "https://cdn.test/a.webp", alt: "a", caption: "a" };
    await draw("BHR", [BAHRAIN, { lat: 29.3, lng: 47.8 }], TV, photo);
    const words = (slot: string) =>
      screen.getByTestId(`travel-call-pin-${slot}`).querySelector("[data-at]")!;
    expect(words("1")).toHaveAttribute("data-at", "over");
    expect(words("2")).toHaveAttribute("data-at", "left");
  });

  it("rings a country too small to see, and no other", async () => {
    await draw("BHR", [AMMAN], PHONE);
    expect(screen.getByTestId("travel-call-ring")).toBeInTheDocument();
    cleanup();
    await draw("DZA", [AMMAN], PHONE);
    expect(screen.queryByTestId("travel-call-ring")).toBeNull();
  });

  it("lights it on the whole map too, for the Admin", async () => {
    render(
      <TravelCallMap
        mapKey="arab-countries"
        view="tv"
        pins={[]}
        answer={{ country: "BHR" }}
      />,
    );
    expect(await screen.findByTestId("travel-call-country")).toHaveAttribute(
      "d",
      mapFile.countries.BHR!.outline,
    );
    expect(screen.getByTestId("travel-call-ring")).toBeInTheDocument();
  });
});
