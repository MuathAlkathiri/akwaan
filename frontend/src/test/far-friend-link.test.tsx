import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FarFriendButton } from "@/features/live-game-session/far/far-friend-button";
import { FarPage } from "@/features/live-game-session/far/far-page";
import { forgetFarSeatForTests } from "@/features/live-game-session/far/far-seat";
import {
  installPageSound,
  setPageMuted,
} from "@/features/live-game-session/far/page-sound";
import apiClient, { watchOnlyClient } from "@/lib/api/client";
import { authStorage } from "@/features/auth/storage/auth-storage";

const push = vi.hoisted(() => vi.fn());
const replace = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push, replace }),
}));
const api = vi.hoisted(() => ({
  getViewerLink: vi.fn(),
  openViewerLink: vi.fn(),
  turnOffViewerLink: vi.fn(),
  resolveViewerLink: vi.fn(),
}));
vi.mock("@/features/live-game-session/far/viewer-link-api", async (load) => ({
  ...(await load<
    typeof import("@/features/live-game-session/far/viewer-link-api")
  >()),
  ...api,
}));

const TOKEN = `view_${"b".repeat(32)}`;
const URL_OF_LINK = `${window.location.origin}/far/${TOKEN}`;
const copied = vi.fn();
let inHand = false;
const show = (ui: React.ReactElement) =>
  render(
    <QueryClientProvider client={new QueryClient()}>{ui}</QueryClientProvider>,
  );

beforeEach(() => {
  vi.clearAllMocks();
  forgetFarSeatForTests();
  inHand = false;
  api.getViewerLink.mockResolvedValue(null);
  api.openViewerLink.mockResolvedValue({ token: TOKEN });
  api.turnOffViewerLink.mockResolvedValue(undefined);
  api.resolveViewerLink.mockResolvedValue({
    sessionId: "s1",
    joinCode: "YQ6WBTN",
  });
  vi.stubGlobal("matchMedia", (query: string) => ({
    matches: query.includes("max-width") && inHand,
    addEventListener: () => {},
    removeEventListener: () => {},
  }));
  Object.defineProperty(navigator, "clipboard", {
    configurable: true,
    value: { writeText: copied.mockResolvedValue(undefined) },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
});

describe("«معنا واحد بعيد»", () => {
  it("makes the link on the first press, not before", async () => {
    show(<FarFriendButton sessionId="s1" />);
    await act(async () => {});
    expect(api.openViewerLink).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId("far-friend"));
    await waitFor(() =>
      expect(screen.getByTestId("far-friend-copy")).toBeEnabled(),
    );
    fireEvent.click(screen.getByTestId("far-friend-copy"));
    await waitFor(() => expect(copied).toHaveBeenCalledWith(URL_OF_LINK));
  });

  it("turns the link off", async () => {
    show(<FarFriendButton sessionId="s1" />);
    fireEvent.click(screen.getByTestId("far-friend"));
    await waitFor(() =>
      expect(screen.getByTestId("far-friend-off")).toBeEnabled(),
    );
    fireEvent.click(screen.getByTestId("far-friend-off"));
    await waitFor(() =>
      expect(screen.queryByTestId("far-friend-dialog")).toBeNull(),
    );
    expect(api.turnOffViewerLink).toHaveBeenCalledWith("s1");
  });
});

describe("the link's own page", () => {
  it("everything on the phone: joins like anybody, and remembers the way", async () => {
    show(<FarPage token={TOKEN} />);
    expect(await screen.findByTestId("far-second-screen")).toBeEnabled();
    fireEvent.click(screen.getByTestId("far-on-phone"));
    expect(push).toHaveBeenCalledWith("/join/live-session/YQ6WBTN");
    expect(JSON.parse(localStorage.getItem("akwaan:far-seat")!)).toMatchObject({
      sessionId: "s1",
      token: TOKEN,
      way: "phone",
    });
  });

  it("on a screen: the phone joins from the QR, then the copy opens", async () => {
    show(<FarPage token={TOKEN} />);
    fireEvent.click(await screen.findByTestId("far-second-screen"));
    expect(screen.getByTestId("far-this-device")).toHaveTextContent("YQ6WBTN");
    fireEvent.click(screen.getByTestId("far-open-screen"));
    expect(push).toHaveBeenCalledWith(`/far/${TOKEN}/screen`);
  });

  it("knows the phone that read the second screen's barcode as the far one", async () => {
    show(<FarPage token={TOKEN} plays />);
    await waitFor(() =>
      expect(replace).toHaveBeenCalledWith("/join/live-session/YQ6WBTN"),
    );
    expect(JSON.parse(localStorage.getItem("akwaan:far-seat")!)).toMatchObject({
      sessionId: "s1",
      token: TOKEN,
      way: "screen",
    });
  });

  it("on a phone: how to open it on the other device, and the way in", async () => {
    inHand = true;
    show(<FarPage token={TOKEN} />);
    fireEvent.click(await screen.findByTestId("far-second-screen"));
    expect(screen.getByTestId("far-other-device")).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: "ادخل اللعب بهالجوال" }),
    ).toHaveAttribute("href", "/join/live-session/YQ6WBTN");
  });

  it("says a dead link is dead", async () => {
    api.resolveViewerLink.mockRejectedValue({ response: { status: 404 } });
    show(<FarPage token={TOKEN} />);
    expect(
      await screen.findByRole("heading", { name: "الرابط ما عاد يشتغل" }),
    ).toBeInTheDocument();
  });
});

describe("the page's API client while it only watches", () => {
  it("reads a match as the link, writes nothing, and gives both back", async () => {
    authStorage.setToken("host");
    const seen: string[] = [];
    apiClient.defaults.adapter = async (config) => {
      seen.push(`${config.url} ${config.headers.Authorization}`);
      return { data: null, status: 200, statusText: "", headers: {}, config };
    };
    const back = watchOnlyClient(TOKEN);
    await apiClient.get("/live-game-sessions/s1/x");
    await expect(apiClient.post("/live-game-sessions/s1/x")).rejects.toThrow();
    await expect(apiClient.delete("/worlds/1")).rejects.toThrow();
    back();
    await apiClient.post("/live-game-sessions/s1/x");
    expect(seen).toEqual([
      `/live-game-sessions/s1/x Bearer ${TOKEN}`,
      "/live-game-sessions/s1/x Bearer host",
    ]);
    authStorage.clear();
  });
});

describe("the copy's mute", () => {
  it("silences what is playing and what starts later, then gives it back", () => {
    const play = vi
      .spyOn(HTMLMediaElement.prototype, "play")
      .mockResolvedValue(undefined);
    const uninstall = installPageSound();
    // Neither is ever put in the page, as the bomb's and the RYO clip's are not.
    const now = new Audio();
    const later = new Audio();
    const silentByItself = new Audio();
    silentByItself.muted = true;
    void now.play();
    void silentByItself.play();
    setPageMuted(true);
    void later.play();
    expect([now.muted, later.muted]).toEqual([true, true]);
    setPageMuted(false);
    expect([now.muted, later.muted, silentByItself.muted]).toEqual([
      false,
      false,
      true,
    ]);
    uninstall();
    expect(HTMLMediaElement.prototype.play).toBe(play);
  });
});
