import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { AxiosError, type AxiosResponse } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LiveSessionContext } from "@/features/live-game-session/hooks/live-session-context";
import type { LiveSessionSnapshot } from "@/features/live-game-session/model";

/**
 * «عوالمكم ونطاقاتها» in the waiting room: the Scopes were drawn when the World
 * was picked, and this is where the host changes them (owner, 2026-12-25).
 */
const mocks = vi.hoisted(() => ({
  get: vi.fn(),
  post: vi.fn(),
  availability: [] as unknown[],
  counts: {} as Record<string, number>,
}));

vi.mock("@/lib/api/client", () => ({
  default: { get: mocks.get, post: mocks.post },
}));
vi.mock("@/features/worlds/api/player-catalog.api", () => ({
  fetchPlayableWorld: vi.fn(),
  fetchPlayableWorlds: async () =>
    ["w1", "w2", "w3"].map((id, index) => ({
      id,
      name: `عالم ${id}`,
      slug: id,
      sortOrder: index,
      scopeCount: 6,
      challengeConfigurationCount: 4,
      availability: "available",
    })),
  fetchPlayableScopes: async (worldId: string) =>
    Array.from({ length: mocks.counts[worldId] ?? 6 }, (_, index) => ({
      id: `${worldId}-s${index + 1}`,
      worldId,
      name: `نطاق ${index + 1}`,
      slug: `s${index + 1}`,
      sortOrder: index,
      readyContentItemCount: 3,
      usableSlots: [
        {
          slotKey: "slot_1",
          challengeTypeSlug: "bomb",
          family: "shared",
          displayName: "القنبلة",
          sortOrder: 0,
        },
      ],
    })),
}));

import { RoomScopes } from "@/features/live-game-session/components/room-scopes";

const CHANGE = "match:change-scopes";
const SCOPES_URL = "/live-game-sessions/s1/match/unified/occurrences/scopes";
const adoptSnapshot = vi.fn();
const resync = vi.fn();

const snapshot = (actions: string[]) =>
  ({
    sessionId: "s1",
    revision: 7,
    status: "waiting",
    match: {
      id: "m1",
      revision: 3,
      availableActions: actions,
      unified: {
        occurrences: ["w1", "w2", "w3"].map((worldId, occurrenceIndex) => ({
          occurrenceIndex,
          worldId,
          worldName: `عالم ${worldId}`,
          selectedScopeIds: [1, 2, 3, 4].map((n) => `${worldId}-s${n}`),
          selectedScopes: [1, 2, 3, 4].map((n) => ({
            scopeId: `${worldId}-s${n}`,
            name: `نطاق ${n}`,
          })),
        })),
      },
    },
  }) as unknown as LiveSessionSnapshot;

function mount(actions = [CHANGE], value = snapshot(actions)) {
  return render(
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
            adoptSnapshot,
            resync,
          } as unknown as React.ContextType<typeof LiveSessionContext>
        }
      >
        <RoomScopes />
      </LiveSessionContext.Provider>
    </QueryClientProvider>,
  );
}

const refusal = (status: number, data: unknown) =>
  new AxiosError("refused", "ERR", undefined, undefined, {
    status,
    data,
  } as AxiosResponse);

const change = (world = "w1") =>
  screen.findByRole("button", { name: `غيّر نطاقات عالم ${world}` });
const orbit = () => screen.getByTestId("scope-focus-mode");
const press = (name: string) =>
  fireEvent.click(within(orbit()).getByRole("button", { name }));
const confirm = () => press("تأكيد النطاقات");
/** Opens the first World and swaps its fourth Scope for the fifth. */
async function swap() {
  fireEvent.click(await change());
  await within(orbit()).findByRole("button", { name: "نطاق 5" });
  press("نطاق 4");
  press("نطاق 5");
}
const sent = () =>
  mocks.post.mock.calls.map(
    ([, body]) => body as { commandId: string; selectedScopeIds: string[] },
  );

beforeEach(() => {
  vi.clearAllMocks();
  mocks.availability = [];
  mocks.counts = {};
  mocks.get.mockImplementation(async () => ({ data: mocks.availability }));
  mocks.post.mockResolvedValue({ data: { sessionId: "s1", revision: 8 } });
});

describe("the Worlds in the waiting room", () => {
  it("names each World and its four Scopes", async () => {
    mount();
    const cards = screen.getAllByTestId("room-world");
    expect(cards).toHaveLength(3);
    expect(cards[1]).toHaveTextContent("عالم w2");
    expect(cards[1]).toHaveTextContent("نطاق 1، نطاق 2، نطاق 3، نطاق 4");
    expect(await change("w3")).toBeInTheDocument();
  });

  it("says a World with exactly four is all in, and offers no change", async () => {
    mocks.counts = { w2: 4 };
    mount();
    await change("w1");
    const card = screen.getAllByTestId("room-world")[1];
    await waitFor(() => expect(card).toHaveTextContent("كلها داخلة"));
    expect(within(card).queryByRole("button")).toBeNull();
  });

  it("offers no change when every other Scope is used up", async () => {
    mocks.availability = [
      {
        worldId: "w2",
        spentScopeIds: ["w2-s5", "w2-s6"],
        openScopeCount: 4,
      },
    ];
    mount();
    await change("w1");
    const card = screen.getAllByTestId("room-world")[1];
    await waitFor(() => expect(within(card).queryByRole("button")).toBeNull());
    expect(card).not.toHaveTextContent("كلها داخلة");
  });

  it("has no change button unless the server allows it", async () => {
    // A replay, a phone, a room that has begun, or a server without it.
    mount([]);
    await act(async () => undefined);
    expect(screen.getAllByTestId("room-world")).toHaveLength(3);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws nothing before there is a Match", () => {
    const { container } = mount([], {
      sessionId: "s1",
      status: "waiting",
    } as unknown as LiveSessionSnapshot);
    expect(container).toBeEmptyDOMElement();
  });

  it("opens the orbit on the current four, and saves the new four", async () => {
    mount();
    fireEvent.click(await change());
    for (const n of [1, 2, 3, 4])
      expect(
        await within(orbit()).findByRole("button", { name: `نطاق ${n}` }),
      ).toHaveAttribute("aria-pressed", "true");
    press("نطاق 4");
    press("نطاق 5");
    confirm();

    await waitFor(() =>
      expect(screen.queryByTestId("scope-focus-mode")).toBeNull(),
    );
    expect(mocks.post).toHaveBeenCalledTimes(1);
    expect(mocks.post).toHaveBeenCalledWith(SCOPES_URL, {
      commandId: expect.any(String),
      expectedMatchRevision: 3,
      occurrenceIndex: 0,
      selectedScopeIds: ["w1-s1", "w1-s2", "w1-s3", "w1-s5"],
    });
    expect(adoptSnapshot).toHaveBeenCalledWith({
      sessionId: "s1",
      revision: 8,
    });
  });

  it("hides a used-up Scope, but never one of the current four", async () => {
    mocks.availability = [
      {
        worldId: "w1",
        spentScopeIds: ["w1-s1", "w1-s6"],
        openScopeCount: 4,
      },
    ];
    mount();
    fireEvent.click(await change());
    await within(orbit()).findByRole("button", { name: "نطاق 5" });
    expect(
      within(orbit()).getByRole("button", { name: "نطاق 1" }),
    ).toBeInTheDocument();
    expect(
      within(orbit()).queryByRole("button", { name: "نطاق 6" }),
    ).toBeNull();
  });

  it.each([
    ["the back button", () => press("رجوع للغرفة")],
    ["Escape", () => fireEvent.keyDown(orbit(), { key: "Escape" })],
    [
      "a press on the background",
      () => fireEvent.click(screen.getByTestId("scope-orbit")),
    ],
  ])("%s changes nothing and gives the room back", async (_, leave) => {
    const { container } = mount();
    const button = await change();
    button.focus();
    await swap();
    expect(container).toHaveAttribute("inert");
    // Neither the tray nor the World in the middle is background.
    fireEvent.click(screen.getByTestId("scope-orbit-tray"));
    fireEvent.click(screen.getByTestId("scope-orbit-world"));
    leave();
    await waitFor(() =>
      expect(screen.queryByTestId("scope-focus-mode")).toBeNull(),
    );
    expect(container).not.toHaveAttribute("inert");
    expect(button).toHaveFocus();
    expect(mocks.post).not.toHaveBeenCalled();
    // Opened again, it starts from the four the room really has.
    fireEvent.click(button);
    expect(
      await within(orbit()).findByRole("button", { name: "نطاق 4" }),
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("sends nothing when the four are the same", async () => {
    mount();
    fireEvent.click(await change());
    await within(orbit()).findByRole("button", { name: "نطاق 5" });
    confirm();
    await waitFor(() =>
      expect(screen.queryByTestId("scope-focus-mode")).toBeNull(),
    );
    expect(mocks.post).not.toHaveBeenCalled();
  });

  it("cannot be confirmed with fewer than four", async () => {
    mount();
    fireEvent.click(await change());
    await within(orbit()).findByRole("button", { name: "نطاق 5" });
    press("نطاق 4");
    expect(
      within(orbit()).getByRole("button", { name: "تأكيد النطاقات" }),
    ).toBeDisabled();
  });

  it("shows the server's own sentence when a Scope is short, and stays open", async () => {
    mocks.post.mockRejectedValueOnce(
      refusal(400, {
        code: "MATCH_SCOPE_CONTENT_SHORT",
        message: "raw",
        details: { userMessage: "نطاق 5 ما فيه أسئلة كافية، اختر نطاق ثاني" },
      }),
    );
    mount();
    await swap();
    confirm();
    expect(await within(orbit()).findByRole("alert")).toHaveTextContent(
      "نطاق 5 ما فيه أسئلة كافية، اختر نطاق ثاني",
    );
    expect(adoptSnapshot).not.toHaveBeenCalled();
    // The old sentence leaves with the choice it was about.
    press("نطاق 5");
    expect(within(orbit()).queryByRole("alert")).toBeNull();
  });

  it.each([
    ["MATCH_SCOPES_LOCKED", "بدأت المباراة"],
    ["MATCH_REPLAY_SCOPES_FIXED", "نفس الأسئلة"],
    ["MATCH_STALE_REVISION", "تغيّرت المباراة"],
  ])("says %s in plain words and reads the room again", async (code, words) => {
    mocks.post.mockRejectedValueOnce(refusal(409, { code, message: "raw" }));
    mount();
    await swap();
    confirm();
    expect(await within(orbit()).findByRole("alert")).toHaveTextContent(words);
    expect(resync).toHaveBeenCalled();
  });

  it("sends the same choice again under the same command", async () => {
    mocks.post.mockRejectedValueOnce(new AxiosError("offline", "ERR_NETWORK"));
    mount();
    await swap();
    confirm();
    await within(orbit()).findByRole("alert");
    confirm();
    await waitFor(() => expect(sent()).toHaveLength(2));
    expect(sent()[1].commandId).toBe(sent()[0].commandId);
  });

  it("gives a different choice its own command", async () => {
    mocks.post.mockRejectedValueOnce(new AxiosError("offline", "ERR_NETWORK"));
    mount();
    await swap();
    confirm();
    await within(orbit()).findByRole("alert");
    press("نطاق 5");
    press("نطاق 6");
    confirm();
    await waitFor(() => expect(sent()).toHaveLength(2));
    expect(sent()[1].commandId).not.toBe(sent()[0].commandId);
  });

  it("sends a double press once, and cannot be left while it saves", async () => {
    let answer = (_: unknown) => {};
    mocks.post.mockReturnValueOnce(
      new Promise((resolve) => {
        answer = resolve;
      }),
    );
    mount();
    await swap();
    const button = within(orbit()).getByRole("button", {
      name: "تأكيد النطاقات",
    });
    fireEvent.click(button);
    fireEvent.click(button);
    fireEvent.keyDown(orbit(), { key: "Escape" });
    expect(orbit()).toBeInTheDocument();
    expect(mocks.post).toHaveBeenCalledTimes(1);
    await act(async () => answer({ data: { sessionId: "s1", revision: 8 } }));
    await waitFor(() =>
      expect(screen.queryByTestId("scope-focus-mode")).toBeNull(),
    );
  });
});
