import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { BombGameplayPanel } from "@/features/live-game-session/components/bomb-gameplay-panel";
import {
  FarCopy,
  FarPhoneProvider,
} from "@/features/live-game-session/far/far-phone";
import {
  forgetFarSeatForTests,
  rememberFarSeat,
} from "@/features/live-game-session/far/far-seat";
import { copyStandsUp } from "@/features/live-game-session/far/far-view";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import { MobileGameplayShell } from "@/features/live-game-session/match/components/mobile-gameplay-shell";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";
import nextConfig from "../../next.config";
import { miniSnapshot } from "./mini-match-fixture";

/**
 * A TV match on the phone of a player who is not in the room, with everything on
 * it; and the same moment on a phone in the room, which must not change.
 */
vi.mock("@/features/live-game-session/hooks/use-bomb-voice-input", () => ({
  useBombVoiceInput: () => ({
    state: "idle",
    listening: false,
    stalled: false,
    transcript: "",
    muted: false,
    start: vi.fn(),
    stop: vi.fn(),
    toggleMute: vi.fn(),
    micStatus: () => undefined,
  }),
}));
const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: vi.fn(), push }),
  usePathname: () => "/join/live-session/ABC1234",
}));

const TOKEN = `view_${"c".repeat(32)}`;
const QUESTION = "مين هذا اللاعب؟";
const bomb = (type: string, modeState: object = {}) => ({
  runtimeId: "r1",
  sessionId: "s1",
  mode: { key: "bomb", version: 1, stateSchemaVersion: 1 },
  status: "round-active",
  revision: 4,
  activeTeamId: "t2",
  availableActions: [],
  completedRounds: [],
  transitions: [],
  serverTimestamp: new Date().toISOString(),
  prompt: QUESTION,
  currentItem: {
    id: "i1",
    index: 1,
    totalItems: 10,
    media: { type, url: "https://media.test/a.webp", altText: "ميسي" },
  },
  modeState,
  activeRound: {
    id: "round",
    sequence: 1,
    status: "active",
    activeTeamId: "t2",
    activeParticipantId: "p2",
    modeState: { phase: "presenting", itemIndex: 1, itemCount: 10 },
  },
});
const room = (gameplay: object, over: object = {}) =>
  miniSnapshot({ screens: "tv", stage: "challenge", gameplay, ...over });

const page = (snapshot: LiveSessionSnapshot) => (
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
    <FarPhoneProvider participantId="p1">
      <MobileGameplayShell participantId="p1">
        <FarCopy />
        <BombGameplayPanel runtime={snapshot.gameplay as never} />
      </MobileGameplayShell>
    </FarPhoneProvider>
  </LiveSessionContext.Provider>
);
const seat = (way: "phone" | "screen", sessionId = "s1") =>
  rememberFarSeat({ sessionId, token: TOKEN, way, joinCode: "ABC1234" });

beforeEach(() => {
  forgetFarSeatForTests();
  push.mockClear();
});

describe("a far player's phone", () => {
  it("shows the question itself, in the team's words, and never its description", () => {
    seat("phone");
    render(page(room(bomb("image"))));
    expect(screen.getByTestId("far-copy")).toHaveAttribute(
      "data-shown",
      "away",
    );
    const wait = screen.getByTestId("bomb-phone-wait");
    expect(wait).toHaveTextContent(QUESTION);
    expect(wait).toHaveTextContent("لو جاوبوا صح تجيكم، تجهزوا");
    expect(document.body.innerHTML).not.toContain("ميسي");
  });

  it("keeps the one copy, over the controls, for a clip to watch", () => {
    seat("phone");
    const { rerender } = render(page(room(bomb("image"))));
    const copy = screen.getByTitle("شاشة المباراة في أكوان");
    expect(copy).toHaveAttribute("src", `/far/${TOKEN}/screen`);
    rerender(page(room(bomb("video"))));
    expect(screen.getByTestId("far-copy")).toHaveAttribute(
      "data-shown",
      "small",
    );
    expect(screen.getByTitle("شاشة المباراة في أكوان")).toBe(copy);
  });

  it("enlarges the copy and comes back", () => {
    seat("phone");
    render(page(room(bomb("video"))));
    fireEvent.click(screen.getByTestId("far-copy-enlarge"));
    expect(screen.getByTestId("far-copy")).toHaveAttribute(
      "data-shown",
      "large",
    );
    fireEvent.click(screen.getByTestId("far-copy-back"));
    expect(screen.getByTestId("far-copy")).toHaveAttribute(
      "data-shown",
      "small",
    );
  });

  it("goes to a second screen and back to the phone", () => {
    seat("phone");
    render(page(room(bomb("video"))));
    fireEvent.click(screen.getByTestId("far-phone-menu"));
    fireEvent.click(screen.getByTestId("far-phone-second-screen"));
    expect(push).toHaveBeenCalledWith(`/far/${TOKEN}?way=screen`);
    expect(screen.queryByTestId("far-copy")).toBeNull();
    fireEvent.click(screen.getByTestId("far-phone-menu"));
    fireEvent.click(screen.getByTestId("far-phone-here"));
    expect(screen.getByTestId("far-copy")).toBeInTheDocument();
  });

  it("believes only its own copy about why there is none", () => {
    seat("phone");
    render(page(room(bomb("video"))));
    const copy = screen.getByTitle<HTMLIFrameElement>("شاشة المباراة في أكوان");
    const says = (origin: string, source: Window | null) =>
      act(() => {
        window.dispatchEvent(
          new MessageEvent("message", {
            origin,
            source,
            data: { from: "akwaan:copy", problem: "off" },
          }),
        );
      });
    says("https://elsewhere.test", copy.contentWindow);
    says(window.location.origin, window);
    expect(screen.queryByRole("alert")).toBeNull();
    says(window.location.origin, copy.contentWindow);
    expect(screen.getByRole("alert")).toHaveTextContent("الرابط ما عاد يشتغل");
  });
});

describe("a question with a sound", () => {
  it("has the whole phone, and says when the copy may not sound yet", () => {
    seat("phone");
    render(page(room(bomb("audio"))));
    expect(screen.getByTestId("far-copy")).toHaveAttribute(
      "data-shown",
      "away",
    );
    expect(screen.getByTestId("bomb-phone-wait")).toHaveTextContent(QUESTION);
    expect(screen.getByText("شغّل الصوت")).toBeInTheDocument();
  });
});

describe("every other phone", () => {
  it.each([
    ["in the room", () => {}],
    ["that came by another match's link", () => seat("phone", "older")],
  ])("%s stays as it was", (_, before) => {
    before();
    render(page(room(bomb("image"))));
    expect(screen.queryByTestId("far-copy")).toBeNull();
    expect(screen.queryByTestId("far-phone-menu")).toBeNull();
    expect(screen.getByTestId("bomb-phone-wait")).not.toHaveTextContent(
      QUESTION,
    );
  });

  it("has no copy in a match without a TV", () => {
    seat("phone");
    render(page(room(bomb("image"), { screens: "phones" })));
    expect(screen.queryByTestId("far-copy")).toBeNull();
  });
});

describe("when the copy stands over the controls", () => {
  const now = Date.now();
  const beat = (mediaType: string) => ({
    beatJson: JSON.stringify({
      until: new Date(now + 1000).toISOString(),
      mediaType,
    }),
  });
  it("waits for the closed question's moment before it follows the next", () => {
    const at = { serverNowMs: now };
    expect(copyStandsUp(room(bomb("video", beat("image"))), at)).toBe(false);
    expect(copyStandsUp(room(bomb("image", beat("video"))), at)).toBe(true);
    const after = { serverNowMs: now + 2000 };
    expect(copyStandsUp(room(bomb("video", beat("image"))), after)).toBe(true);
  });

  it.each(["ekshifni", "laqatha", "travel-call", "new-one"])(
    "has the copy in %s, which has no full phone screen",
    (key) => {
      const runtime = { ...bomb("image"), mode: { key, version: 1 } };
      expect(copyStandsUp(room(runtime))).toBe(true);
    },
  );

  it("gives رسالة من المسافر the whole phone to describe and to pin", () => {
    const at = (state: object) =>
      copyStandsUp(
        room({
          ...bomb("image", state),
          mode: { key: "travel-call", version: 1 },
        }),
      );
    const travellerJson = JSON.stringify({ forbidden: [] });
    expect(at({ phase: "briefing", isTraveller: true, travellerJson })).toBe(
      false,
    );
    expect(at({ phase: "playing", isTraveller: true, travellerJson })).toBe(
      false,
    );
    expect(at({ phase: "playing" })).toBe(false);
    expect(at({ phase: "playing", hasSeenPhoto: true })).toBe(true);
    expect(at({ phase: "briefing" })).toBe(true);
    expect(at({ phase: "revealed" })).toBe(true);
  });

  it("gives the whole phone to search, to guess and to answer the clues", () => {
    const at = (key: string, state: object) =>
      copyStandsUp(
        room({ ...bomb("image", state), mode: { key, version: 1 } }),
      );
    const modifiedImageJson = JSON.stringify({ width: 4, height: 3 });
    expect(at("odd-piece", { phase: "open", modifiedImageJson })).toBe(false);
    expect(at("odd-piece", { phase: "answering", modifiedImageJson })).toBe(
      false,
    );
    expect(at("odd-piece", { phase: "preparing", modifiedImageJson })).toBe(
      true,
    );
    expect(at("odd-piece", { phase: "revealed", modifiedImageJson })).toBe(
      true,
    );

    const guess = { phase: "awaiting_guess", actorTeamId: "t1" };
    expect(at("qassa-athar", { ...guess, activeTeamId: "t1" })).toBe(false);
    expect(at("qassa-athar", { ...guess, activeTeamId: "t2" })).toBe(true);

    const clues = { phase: "collecting", actorTeamId: "t1" };
    expect(at("one-clue", clues)).toBe(false);
    expect(at("one-clue", { ...clues, ownAnswerLocked: true })).toBe(true);
    expect(at("one-clue", { ...clues, eliminatedTeamIdsJson: '["t1"]' })).toBe(
      true,
    );
    expect(at("one-clue", { ...clues, phase: "revealed" })).toBe(true);
  });

  it("gives a first-note player the whole phone to bid, then the TV back", () => {
    const at = (state: object) =>
      copyStandsUp(
        room({
          ...bomb("image", state),
          mode: { key: "first-note", version: 1 },
          availableActions: ["mode:submit-first-note-bid"],
        }),
      );
    expect(at({ phase: "auction", canBid: true })).toBe(false);
    expect(at({ phase: "auction", canBid: false })).toBe(true);
    expect(at({ phase: "resolved" })).toBe(true);
  });

  it("gives both sides of a combo the question, and the TV its results", () => {
    const at = (state: object) =>
      copyStandsUp(
        room({
          ...bomb("image", state),
          mode: { key: "combo", version: 1 },
        }),
      );
    const questionPrompt = JSON.stringify({ ar: QUESTION });
    expect(at({ phase: "question", questionPrompt })).toBe(false);
    expect(at({ phase: "question" })).toBe(true);
    expect(at({ phase: "run-complete", questionPrompt })).toBe(true);
  });

  it("follows اكشفني's picture only while it is this one and still a question", () => {
    const at = (state: object, imageIndex = 1) =>
      copyStandsUp(
        room({
          ...bomb("image", state),
          mode: { key: "ekshifni", version: 1 },
        }),
        {
          board: {
            runtimeId: "r1",
            imageIndex,
            url: "/uploads/a.webp",
            shapes: {},
          },
        },
      );
    expect(at({ phase: "playing", currentImageIndex: 1 })).toBe(false);
    expect(at({ phase: "playing", currentImageIndex: 1 }, 0)).toBe(true);
    expect(at({ phase: "resolved", currentImageIndex: 1 })).toBe(true);
  });

  it("leaves the waiting room to the phone", () => {
    expect(copyStandsUp(room(bomb("audio"), { status: "waiting" }))).toBe(
      false,
    );
  });
});

describe("what may stand in another page", () => {
  it("is only the copy, and only in this site's own page", async () => {
    const rules = (await nextConfig.headers!()) as {
      source: string;
      headers: { key: string; value: string }[];
    }[];
    const framing = (source: string) =>
      rules
        .find((rule) => rule.source === source)
        ?.headers.find((h) => h.key === "X-Frame-Options")?.value;
    expect(framing("/far/:token/screen")).toBe("SAMEORIGIN");
    const open = rules.filter((rule) =>
      rule.headers.some((h) => h.value === "SAMEORIGIN"),
    );
    expect(open).toHaveLength(1);
  });
});
