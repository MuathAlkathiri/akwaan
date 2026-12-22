import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import manifest from "@/app/manifest";

const path = vi.hoisted(() => ({ current: "/" }));
vi.mock("next/navigation", () => ({ usePathname: () => path.current }));

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1";
const ANDROID =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36";
const DESKTOP_FIREFOX =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:127.0) Gecko/20100101 Firefox/127.0";

function device(userAgent: string, standalone = false) {
  vi.spyOn(navigator, "userAgent", "get").mockReturnValue(userAgent);
  window.matchMedia = ((query: string) => ({
    matches: standalone && query === "(display-mode: standalone)",
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia;
}

/** A fresh store each time: it remembers the browser's event for the page. */
async function load() {
  vi.resetModules();
  const { InstallAppEntry } = await import(
    "@/components/install/install-app-entry"
  );
  const home = await import("@/components/install/standalone-home");
  return { InstallAppEntry, ...home };
}

function browserOffersInstall() {
  const prompt = vi.fn(async () => undefined);
  const event = Object.assign(
    new Event("beforeinstallprompt", { cancelable: true }),
    { prompt },
  );
  act(() => {
    window.dispatchEvent(event);
  });
  return { event, prompt };
}

const entry = () => screen.queryByTestId("install-app");

beforeEach(() => {
  path.current = "/";
});

describe("the web manifest", () => {
  it("installs the whole site as a standalone Arabic window", () => {
    const value = manifest();
    expect(value).toMatchObject({
      id: "/",
      start_url: "/",
      scope: "/",
      short_name: "أكوان",
      lang: "ar",
      dir: "rtl",
      display: "standalone",
    });
    expect(value).not.toHaveProperty("orientation");
    expect(value.icons?.map((icon) => [icon.sizes, icon.purpose])).toEqual([
      ["192x192", undefined],
      ["512x512", undefined],
      ["512x512", "maskable"],
    ]);
  });
});

describe("«أضف أكوان لشاشتك»", () => {
  it("opens the browser's own prompt on Android, once it offers one", async () => {
    device(ANDROID);
    const { InstallAppEntry } = await load();
    render(<InstallAppEntry />);
    expect(entry()).toBeNull();

    const { event, prompt } = browserOffersInstall();
    expect(event.defaultPrevented).toBe(true);
    expect(prompt).not.toHaveBeenCalled();
    fireEvent.click(entry()!);
    expect(prompt).toHaveBeenCalledOnce();
    expect(screen.queryByTestId("install-steps")).toBeNull();
    // The held event is spent.
    expect(entry()).toBeNull();
  });

  it("shows the share-menu steps on iPhone, and only when asked", async () => {
    device(IPHONE);
    const { InstallAppEntry } = await load();
    render(<InstallAppEntry />);
    expect(screen.queryByTestId("install-steps")).toBeNull();
    fireEvent.click(entry()!);
    expect(screen.getByTestId("install-steps")).toHaveTextContent(
      "إضافة إلى الشاشة الرئيسية",
    );
    fireEvent.click(screen.getByRole("button", { name: "تمام" }));
    expect(screen.queryByTestId("install-steps")).toBeNull();
  });

  it.each([
    ["already installed", IPHONE, true],
    ["a browser with neither path", DESKTOP_FIREFOX, false],
    ["a browser inside another app", `${IPHONE} Snapchat/13.0`, false],
  ])("stays away: %s", async (_name, userAgent, standalone) => {
    device(userAgent, standalone);
    const { InstallAppEntry } = await load();
    render(<InstallAppEntry />);
    expect(entry()).toBeNull();
  });

  it("goes away once the app is installed", async () => {
    device(ANDROID);
    const { InstallAppEntry } = await load();
    render(<InstallAppEntry />);
    browserOffersInstall();
    act(() => {
      window.dispatchEvent(new Event("appinstalled"));
    });
    expect(entry()).toBeNull();
  });

  it.each([
    "/join/live-session/ABC123",
    "/matches/64f000000000000000000000",
    "/live-sessions/abc/screen",
    "/try",
    "/try/football",
    "/admin",
    "/admin/content",
  ])("never appears on %s", async (route) => {
    device(IPHONE);
    path.current = route;
    const { InstallAppEntry } = await load();
    render(<InstallAppEntry />);
    expect(entry()).toBeNull();
  });

  it.each(["/", "/matches", "/matches/new", "/shop"])(
    "appears on %s",
    async (route) => {
      device(IPHONE);
      path.current = route;
      const { InstallAppEntry } = await load();
      render(<InstallAppEntry />);
      expect(entry()).not.toBeNull();
    },
  );
});

describe("the way home in the installed window", () => {
  it("is there when standalone", async () => {
    device(IPHONE, true);
    const { StandaloneHomeLink } = await load();
    render(<StandaloneHomeLink />);
    expect(screen.getByTestId("standalone-home")).toHaveAttribute("href", "/");
  });

  it("is absent in a browser tab, where a guest's screen stays as it was", async () => {
    device(IPHONE);
    const { StandaloneHomeLink, StandaloneHomeLogo } = await load();
    render(
      <>
        <StandaloneHomeLink />
        <StandaloneHomeLogo>
          <span>logo</span>
        </StandaloneHomeLogo>
      </>,
    );
    expect(screen.queryByTestId("standalone-home")).toBeNull();
    expect(screen.getByText("logo")).toBeInTheDocument();
  });
});
