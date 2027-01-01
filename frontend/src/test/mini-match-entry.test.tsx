import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { participantCredentialStorage } from "@/features/live-game-session/storage/participant-credential-storage";

/** «ضد خويك», from the World to the room: one World, no account. */
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  push: vi.fn(),
}));
vi.mock("@/lib/api/client", () => ({
  default: { get: mocks.get, post: mocks.post },
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: mocks.push, replace: mocks.push }),
}));
vi.mock("@/features/worlds/api/player-catalog.api", () => ({
  fetchPlayableWorld: vi.fn(),
  fetchPlayableWorlds: async () =>
    [
      ["test", "عالم كرة القدم"],
      ["anime", "عالم الأنمي"],
      ["food", "عالم الأكل"],
    ].map(([slug, name], sortOrder) => ({
      id: `id-${slug}`,
      name,
      slug,
      sortOrder,
      scopeCount: 5,
      challengeConfigurationCount: 4,
      availability: "available",
    })),
  fetchPlayableScopes: async (worldId: string) =>
    [1, 2, 3, 4, 5].map((n) => ({
      id: `${worldId}-s${n}`,
      worldId,
      name: `نطاق ${n}`,
      slug: `s${n}`,
      sortOrder: n,
      readyContentItemCount: 3,
      usableSlots: [
        {
          slotKey: "slot_4",
          challengeTypeSlug: "top-5",
          family: "world",
          displayName: "أفضل 5",
          sortOrder: 0,
        },
      ],
    })),
}));

import { dropMic } from "@/features/live-game-session/voice/call-mic";
import { MiniMatchStart } from "@/features/mini-match/mini-match-start";

const opened = {
  sessionId: "s1",
  participantId: "p1",
  credential: "secret",
  credentialExpiresAt: "2099-01-01T00:00:00.000Z",
  snapshot: { sessionId: "s1" },
  joinCode: "ABC1234",
};
let enabled = true;
let voice = false;
const drawn = ["s2", "s3", "s4", "s5"];
const refusal = async (code: string, details?: { userMessage: string }) => {
  const { AxiosError } = await import("axios");
  return new AxiosError("refused", "ERR", undefined, undefined, {
    status: 400,
    data: { code, details },
  } as never);
};
/** The rooms asked for; the draws go to another address. */
const rooms = () =>
  mocks.post.mock.calls.filter(([url]) => url === "/mini-match");
const draws = () =>
  mocks.post.mock.calls.filter(([url]) => url === "/mini-match/scopes");
/** Each request for a room answered in turn, then a room. */
const answerRooms = (...refusals: unknown[]) =>
  mocks.post.mockImplementation(async (url: string) => {
    if (url === "/mini-match/scopes")
      return { data: { selectedScopeIds: drawn } };
    const refused = refusals.shift();
    if (refused) throw refused;
    return { data: opened };
  });
async function enter() {
  fireEvent.change(await screen.findByLabelText("اسمك"), {
    target: { value: "نورة" },
  });
  fireEvent.click(screen.getByRole("button", { name: "ادخل" }));
}

function mount() {
  return render(
    <QueryClientProvider
      client={
        new QueryClient({ defaultOptions: { queries: { retry: false } } })
      }
    >
      <MiniMatchStart />
    </QueryClientProvider>,
  );
}
const turnTo = async (slug: string) => {
  const planet = await waitFor(() => {
    const found = document.querySelector<HTMLElement>(
      `[data-world-id="id-${slug}"]`,
    );
    if (!found) throw new Error("no wheel yet");
    return found;
  });
  if (!planet.hasAttribute("aria-current")) fireEvent.click(planet);
};
async function toName() {
  await turnTo("test");
  fireEvent.click(screen.getByTestId("world-pick"));
  const start = screen.getByTestId("worlds-home-start");
  await waitFor(() => expect(start).toBeEnabled());
  fireEvent.click(start);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  enabled = true;
  voice = false;
  mocks.get.mockImplementation(async () => ({
    data: {
      enabled,
      worldSlugs: enabled ? ["test"] : [],
      ...(voice ? { voice } : {}),
    },
  }));
  answerRooms();
});

describe("the microphone of the call", () => {
  it.each([
    ["is asked for by the tap that opens the room", true, 1],
    ["is not asked for while there is no call", false, 0],
  ])("%s", async (_, on, asked) => {
    voice = on;
    const getUserMedia = vi.fn(() => new Promise(() => {}));
    vi.stubGlobal("navigator", {
      userAgent: navigator.userAgent,
      mediaDevices: { getUserMedia },
    });
    mount();
    await toName();
    await screen.findByLabelText("اسمك");
    expect(getUserMedia).not.toHaveBeenCalled();
    await enter();
    await waitFor(() => expect(rooms()).toHaveLength(1));
    expect(getUserMedia).toHaveBeenCalledTimes(asked);
    dropMic();
    vi.unstubAllGlobals();
  });
});

describe("choosing the World of a mini match", () => {
  it("asks for one World, and says so", async () => {
    mount();
    await turnTo("test");
    expect(document.body).not.toHaveTextContent("3 عوالم");
    expect(document.body).not.toHaveTextContent("بنفس ترتيبك");
    expect(screen.getByTestId("worlds-home-start")).toHaveTextContent(
      "باقي عالم",
    );
    fireEvent.click(screen.getByTestId("world-pick"));
    await waitFor(() =>
      expect(screen.getByTestId("worlds-home-start")).toHaveTextContent(
        "العب ضد خويك",
      ),
    );
  });

  it("shows the other Worlds as «قريب», and none of them can be picked", async () => {
    mount();
    await turnTo("anime");
    const pick = screen.getByTestId("world-pick");
    expect(pick).toHaveTextContent("قريب");
    expect(pick).toBeDisabled();
    await turnTo("test");
    expect(screen.getByTestId("world-pick")).toBeEnabled();
  });

  // Under a crowd the first request may fail: that is not "no such page".
  it("offers another try when the server does not answer", async () => {
    const answer = mocks.get.getMockImplementation()!;
    mocks.get.mockRejectedValue(new Error("Network Error"));
    mount();
    fireEvent.click(
      await screen.findByRole(
        "button",
        { name: "جرّب مرة ثانية" },
        { timeout: 10_000 },
      ),
    );
    expect(screen.queryByTestId("state-404")).toBeNull();
    mocks.get.mockImplementation(answer);
    expect(
      await screen.findByTestId("world-pick", {}, { timeout: 10_000 }),
    ).toBeInTheDocument();
  }, 25_000);

  it("offers nothing while the game is switched off", async () => {
    enabled = false;
    mount();
    expect(await screen.findByTestId("state-404")).toBeInTheDocument();
    expect(screen.queryByTestId("world-pick")).toBeNull();
  });
});

describe("the four Scopes", () => {
  it("says the place is crowded when the server is limiting", async () => {
    const refused = await refusal("JOIN_RATE_EXCEEDED");
    mocks.post.mockRejectedValue(refused);
    mount();
    await turnTo("test");
    fireEvent.click(screen.getByTestId("world-pick"));
    expect(await screen.findByText(/فيه زحمة الحين/)).toBeInTheDocument();
  });

  it("are the server's draw for this phone, and the room opens with them", async () => {
    mount();
    await toName();
    await enter();
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(draws()).toHaveLength(1);
    expect(draws()[0]![1].worldId).toBe("id-test");
    expect(draws()[0]![1].phoneId).toBe(rooms()[0]![1].phoneId);
    expect(rooms()[0]![1].selectedScopeIds).toEqual(drawn);
  });

  it("are said to be missing before a name is asked for", async () => {
    const refused = await refusal("MINI_MATCH_NO_SCOPES");
    const scrolled: Element[] = [];
    Object.defineProperty(HTMLParagraphElement.prototype, "scrollIntoView", {
      configurable: true,
      value(this: Element) {
        scrolled.push(this);
      },
    });
    mocks.post.mockRejectedValue(refused);
    mount();
    await turnTo("test");
    fireEvent.click(screen.getByTestId("world-pick"));
    expect(
      await screen.findByText(/ما فيه أسئلة تكفي لعبة كاملة/),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText("اسمك")).toBeNull();
    expect(rooms()).toHaveLength(0);
    // On a phone it is written under the fold, so the page goes to it.
    expect(scrolled).toContain(
      screen.getByTestId("worlds-home-start-error"),
    );
  });

  it("are drawn again when they fell short before the room opened", async () => {
    answerRooms(await refusal("MATCH_SCOPE_CONTENT_SHORT"));
    mount();
    await toName();
    await enter();
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    expect(draws()).toHaveLength(2);
    expect(rooms()).toHaveLength(2);
  });
});

describe("opening the room", () => {
  it("takes a name, opens the room and walks into it as its first player", async () => {
    mount();
    await toName();
    fireEvent.change(await screen.findByLabelText("اسمك"), {
      target: { value: "نورة" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ادخل" }));
    await waitFor(() =>
      expect(mocks.push).toHaveBeenCalledWith("/join/live-session/ABC1234"),
    );
    const [, body] = rooms()[0]!;
    expect(body).toMatchObject({ worldId: "id-test", displayName: "نورة" });
    expect(new Set(body.selectedScopeIds).size).toBe(4);
    expect(participantCredentialStorage.get("ABC1234")?.credential).toBe(
      "secret",
    );
  });

  it("keeps one id for this phone", async () => {
    const first = mount();
    await toName();
    fireEvent.change(await screen.findByLabelText("اسمك"), {
      target: { value: "نورة" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ادخل" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    first.unmount();
    mocks.push.mockClear();
    mount();
    await toName();
    fireEvent.change(await screen.findByLabelText("اسمك"), {
      target: { value: "نورة" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ادخل" }));
    await waitFor(() => expect(mocks.push).toHaveBeenCalled());
    const ids = rooms().map(([, body]) => body.phoneId);
    expect(ids[0]).toMatch(/^[0-9a-f-]{36}$/);
    expect(ids[1]).toBe(ids[0]);
  });

  it("shows one step, not two, and will not go on without a name", async () => {
    mount();
    await toName();
    await screen.findByLabelText("اسمك");
    expect(screen.queryByLabelText("الخطوة 1 من 2")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "ادخل" }));
    expect(screen.getByText("اسمك أول، عشان يعرفونك")).toBeInTheDocument();
    expect(rooms()).toHaveLength(0);
  });

  it("says when this World was already played today", async () => {
    answerRooms(await refusal("MINI_MATCH_DAY_USED"));
    mount();
    await toName();
    fireEvent.change(await screen.findByLabelText("اسمك"), {
      target: { value: "نورة" },
    });
    fireEvent.click(screen.getByRole("button", { name: "ادخل" }));
    expect(await screen.findByTestId("join-notice")).toHaveTextContent(
      "لعبت هالعالم اليوم",
    );
    expect(mocks.push).not.toHaveBeenCalled();
  });
});
