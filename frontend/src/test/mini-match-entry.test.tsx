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
      ["football", "عالم كرة القدم"],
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
  await turnTo("football");
  fireEvent.click(screen.getByTestId("world-pick"));
  const start = screen.getByTestId("worlds-home-start");
  await waitFor(() => expect(start).toBeEnabled());
  fireEvent.click(start);
}

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
  enabled = true;
  mocks.get.mockImplementation(async () => ({
    data: { enabled, worldSlugs: enabled ? ["football"] : [] },
  }));
  mocks.post.mockResolvedValue({ data: opened });
});

describe("choosing the World of a mini match", () => {
  it("asks for one World, and says so", async () => {
    mount();
    await turnTo("football");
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
    await turnTo("football");
    expect(screen.getByTestId("world-pick")).toBeEnabled();
  });

  it("offers nothing while the game is switched off", async () => {
    enabled = false;
    mount();
    expect(await screen.findByTestId("state-404")).toBeInTheDocument();
    expect(screen.queryByTestId("world-pick")).toBeNull();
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
    const [url, body] = mocks.post.mock.calls[0]!;
    expect(url).toBe("/mini-match");
    expect(body).toMatchObject({ worldId: "id-football", displayName: "نورة" });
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
    const ids = mocks.post.mock.calls.map(([, body]) => body.phoneId);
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
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("says when this World was already played today", async () => {
    const { AxiosError } = await import("axios");
    mocks.post.mockRejectedValue(
      new AxiosError("refused", "ERR", undefined, undefined, {
        status: 409,
        data: { code: "MINI_MATCH_DAY_USED" },
      } as never),
    );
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
