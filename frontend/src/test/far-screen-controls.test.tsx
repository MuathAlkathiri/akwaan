import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/**
 * A far friend's copy of the TV, at every stage and in every state the bench
 * knows. `actions=1` hands it the host's own snapshot, actions included, so what
 * keeps a control off the copy there is the copy itself. The server's refusal is
 * tested apart (`live-session-viewer.gateway.spec.ts`).
 */
const nav = vi.hoisted(() => ({ query: "" }));
vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(nav.query),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn(), refresh: vi.fn() }),
  usePathname: () => "/dev/host-screens",
  useParams: () => ({}),
}));
import { HostScreensBench } from "@/app/dev/host-screens/bench";
import { BENCH_MECHANICS } from "@/app/dev/host-screens/fixtures";
import apiClient from "@/lib/api/client";

/**
 * What a copy may offer: looking closer, joining, its own sound, and hearing on
 * its own speaker again what the question already plays to everybody.
 */
const ITS_OWN =
  /^(far-sound|qr-enlarge-trigger|waiting-room-code(-phone)?|challenge-lobby-team-.*|.* نطاقات|marhala-audio-(play|restart)-button|voice-mimic-reference-(replay|toggle)-shared|first-note-(play|progress))$/;

const realNow = Date.now;
const requests: string[] = [];
beforeEach(() => {
  requests.length = 0;
  vi.stubGlobal(
    "matchMedia",
    (query: string) =>
      ({
        matches: query.includes("min-width"),
        media: query,
        addEventListener: () => {},
        removeEventListener: () => {},
      }) as unknown as MediaQueryList,
  );
  apiClient.defaults.adapter = async (config) => {
    requests.push(`${config.method} ${config.url}`);
    throw new Error("no server in this test");
  };
  vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue(undefined);
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockReturnValue(undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
});
afterEach(() => {
  cleanup();
  Date.now = realNow;
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function open(query: string) {
  nav.query = `${query}&surface=copy`;
  render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <HostScreensBench />
    </QueryClientProvider>,
  );
}

const pressable = () =>
  [
    ...document.querySelectorAll<HTMLElement>(
      "button, input, [role=slider], [contenteditable=true]",
    ),
  ].filter((element) => !(element as HTMLButtonElement).disabled);

const nameOf = (element: HTMLElement) =>
  element.dataset.testid ??
  element.getAttribute("aria-label") ??
  element.textContent ??
  "";

const mechanics = Object.entries(BENCH_MECHANICS);
const states = [
  "screen=waiting",
  "screen=waiting&room=full",
  "screen=waiting&captain=none",
  "screen=board&variant=first",
  "screen=board&variant=played",
  "screen=board&picker=p-a1",
  "screen=complete",
  ...mechanics.flatMap(([key, mechanic]) => [
    `screen=preflight&mechanic=${key}`,
    `screen=preflight&mechanic=${key}&lobby=wait-both`,
    ...Object.keys(mechanic.challenge).map(
      (variant) => `screen=challenge&mechanic=${key}&variant=${variant}`,
    ),
    `screen=result&mechanic=${key}`,
    ...Object.keys(mechanic.resultVariants ?? {}).map(
      (variant) => `screen=result&mechanic=${key}&variant=${variant}`,
    ),
  ]),
];

describe("a far friend's copy of the TV", () => {
  it.each(states)("offers nothing that acts on the Match: %s", (query) => {
    open(`${query}&actions=1`);
    expect(screen.getByTestId("match-shell")).toBeInTheDocument();
    const found = pressable();
    expect(found.map(nameOf).filter((name) => !ITS_OWN.test(name))).toEqual([]);
    // And pressing what is there asks the server to change nothing.
    for (const element of found) fireEvent.click(element);
    expect(requests.filter((request) => !request.startsWith("get"))).toEqual(
      [],
    );
    // Nor does it read with an account it does not have.
    expect(
      requests.filter((request) =>
        /join-access|viewer-link|availab/.test(request),
      ),
    ).toEqual([]);
  });

  it("shows the room's own code and QRs", () => {
    open("screen=waiting");
    expect(screen.getByTestId("waiting-room-qr")).toHaveAttribute(
      "data-join-code",
      "AKW4N7Q",
    );
    expect(screen.queryByTestId("waiting-room-split")).toBeNull();
    expect(screen.queryByTestId("room-second-screen")).toBeNull();
  });

  it("keeps the late player's QR on the board", () => {
    open("screen=board");
    expect(screen.getByTestId("board-late-join")).toBeInTheDocument();
    expect(screen.queryByTestId("far-friend")).toBeNull();
  });

  it("says whose turn it is on the board, as the TV does", () => {
    open("screen=board&variant=first");
    expect(screen.getByTestId("selecting-team-board")).toHaveTextContent(
      "اختاروا تحديكم",
    );
    cleanup();
    open("screen=board&variant=first&picker=p-a1");
    expect(screen.getByText(/اختيار التحدي الجاي عند/)).toBeInTheDocument();
  });

  it("asks for the sound once, with its own button", () => {
    open("screen=challenge&mechanic=bomb&variant=play");
    expect(document.querySelector("[data-silent=true]")).toBeInTheDocument();
    expect(screen.queryByTestId("reveal-audio-locked")).toBeNull();
  });

  it("stands on the TV's own page before a challenge", () => {
    open("screen=preflight&mechanic=bomb");
    expect(screen.getByTestId("challenge-lobby")).toBeInTheDocument();
    expect(screen.queryByTestId("preflight-start")).toBeNull();
    expect(screen.queryByTestId("preflight-back-to-board")).toBeNull();
  });
});
