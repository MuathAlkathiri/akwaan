import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AdminMatch, AdminPurchase, MatchStop } from "@/features/activity/api";
import { stopLine } from "@/features/activity/match-stop";
import {
  accountContact,
  accountLabel,
  matchFilterFrom,
  matchStatus,
  paidTotal,
  scoreLine,
  stageLabel,
} from "@/features/activity/model";

const account = (patch: Partial<AdminPurchase["account"]> = {}) => ({
  accountId: "u1",
  fullName: "معاذ",
  email: "player@example.com",
  phone: null,
  isAdmin: false,
  ...patch,
});

const purchase = (patch: Partial<AdminPurchase> = {}): AdminPurchase => ({
  providerPaymentId: "pay_1",
  provider: "moyasar",
  packId: "pack-3",
  amountHalalas: 2000,
  listPriceHalalas: 2500,
  discountCode: "RAMADAN",
  createdAt: "2026-12-04T08:00:00Z",
  fulfilledAt: "2026-12-04T08:01:00Z",
  state: "paid",
  account: account(),
  ...patch,
});

const match = (patch: Partial<AdminMatch> = {}): AdminMatch => ({
  matchId: "m1",
  liveSessionId: "s1",
  status: "active",
  stage: "challenge",
  stageEnteredAt: "2026-12-04T05:00:00Z",
  createdAt: "2026-12-04T04:00:00Z",
  startedAt: "2026-12-04T04:01:00Z",
  completedAt: null,
  worldIds: ["w1", "gone"],
  teams: [
    { id: "a", name: "الصقور", score: 2 },
    { id: "b", name: "النمور", score: 1 },
  ],
  challengesPlayed: 3,
  stuck: true,
  idleMinutes: 190,
  account: account(),
  ...patch,
});

const stop = (patch: Partial<MatchStop> = {}): MatchStop => ({
  place: "between",
  challenge: { slug: "bomb", name: "Bomb" },
  challengesPlayed: 7,
  phonesJoined: 4,
  pausedAfterSeconds: null,
  earlierPauses: 0,
  minutesPlayed: 28,
  refusal: null,
  ...patch,
});

const state = vi.hoisted(() => ({
  purchases: [] as unknown[],
  matches: [] as unknown[],
  calls: [] as Array<{ kind: string; filter: string; includeAdmins: boolean }>,
}));

const page = (items: unknown[]) => ({
  isPending: false,
  isError: false,
  hasNextPage: true,
  isFetchingNextPage: false,
  fetchNextPage: vi.fn(),
  refetch: vi.fn(),
  data: { pages: [{ items, nextBefore: "x" }] },
});

vi.mock("@/features/activity/api", () => ({
  usePurchases: (filter: string, includeAdmins: boolean) => {
    state.calls.push({ kind: "purchases", filter, includeAdmins });
    return page(state.purchases);
  },
  useAdminMatches: (filter: string, includeAdmins: boolean) => {
    state.calls.push({ kind: "matches", filter, includeAdmins });
    return page(state.matches);
  },
}));
vi.mock("@/features/payments/api/shop", () => ({
  useShopCatalogue: () => ({ data: { packs: [{ id: "pack-3", tokens: 3, label: "3 مباريات", priceHalalas: 2500 }] } }),
}));
vi.mock("@/features/world-management/hooks/use-world-content", () => ({
  useWorlds: () => ({ data: [{ id: "w1", name: "كرة القدم" }] }),
}));

import { MatchesList } from "@/features/activity/matches-list";
import { SalesScreen } from "@/features/activity/sales-screen";

describe("activity model", () => {
  it("names an account by name, then email, then phone", () => {
    expect(accountLabel(account())).toBe("معاذ");
    expect(accountLabel(account({ fullName: " " }))).toBe("player@example.com");
    expect(accountLabel(account({ fullName: null, email: null, phone: "0500000000" }))).toBe("0500000000");
    expect(accountLabel(null)).toBe("بدون حساب");
    expect(accountContact(account())).toBe("player@example.com");
    expect(accountContact(account({ fullName: null }))).toBeNull();
  });

  it("says a stalled Match is stuck, and every stage in words", () => {
    expect(matchStatus(match()).label).toBe("! علّقت");
    expect(matchStatus(match({ stuck: false, status: "completed" })).label).toBe("خلصت");
    expect(matchStatus(match({ stuck: false, status: "weird" })).label).toBe("حالة غير معروفة");
    expect(stageLabel("challenge")).toBe("في تحدي");
    expect(stageLabel("nonsense")).toBe("مرحلة غير معروفة");
    expect(scoreLine(match())).toBe("الصقور: 2 · النمور: 1");
    expect(scoreLine(match({ teams: [] }))).toBe("—");
  });

  it.each<[Partial<MatchStop>, string]>([
    [{ place: "room", challenge: null, phonesJoined: 0 }, "وقفوا في الغرفة · ما دخل ولا جوال"],
    [{ place: "room", challenge: null, phonesJoined: 1 }, "وقفوا في الغرفة · دخل جوال واحد"],
    [{ place: "room", challenge: null, phonesJoined: 2 }, "وقفوا في الغرفة · دخل جوالين"],
    [{ place: "room", challenge: null, phonesJoined: 4 }, "وقفوا في الغرفة · دخل 4 جوالات"],
    [{ place: "room", challenge: null, phonesJoined: null }, "وقفوا في الغرفة"],
    [{ place: "nothing_finished", challenge: null }, "وقفوا قبل ما يخلّصون أي تحدي"],
    [{ place: "preparing" }, "وقفوا وهم يجهّزون القنبلة"],
    [
      { place: "paused", challenge: { slug: "qassa-athar", name: null }, pausedAfterSeconds: 31 },
      "وقفوا عند خمّن المخفي · وقّفوه بعد 31 ثانية",
    ],
    [{ place: "paused", pausedAfterSeconds: 200 }, "وقفوا عند القنبلة · وقّفوه بعد 3 دقايق"],
    [{ place: "paused" }, "وقفوا عند القنبلة · وقّفوه"],
    [{ place: "challenge" }, "وقفوا داخل القنبلة"],
    [{ place: "challenge", earlierPauses: 2 }, "وقفوا داخل القنبلة · سبق ووقّفوه مرتين"],
    [{ place: "challenge", challenge: null }, "وقفوا داخل تحدي"],
    [{}, "وقفوا بعد 7 تحديات · آخرها القنبلة · 28 دقيقة"],
    [{ challengesPlayed: 1, minutesPlayed: 2 }, "وقفوا بعد تحدي واحد · القنبلة · دقيقتين"],
    [
      { challengesPlayed: 11, minutesPlayed: null, challenge: { slug: null, name: null } },
      "وقفوا بعد 11 تحدي",
    ],
    [{ challenge: { slug: "new-one", name: "تحدي جديد" } }, "وقفوا بعد 7 تحديات · آخرها تحدي جديد · 28 دقيقة"],
    [
      { refusal: { code: "X", at: "2026-12-04T05:00:00Z" } },
      "وقفوا بعد 7 تحديات · آخرها القنبلة · 28 دقيقة · آخر شي طلع لهم خطأ",
    ],
  ])("says where a Match stopped: %o", (patch, line) => {
    expect(stopLine(stop(patch))).toBe(line);
  });

  it("adds up only the paid rows", () => {
    expect(
      paidTotal([purchase(), purchase({ state: "unfinished", amountHalalas: 9999 }), purchase({ amountHalalas: 500 })]),
    ).toEqual({ count: 2, halalas: 2500 });
  });

  it("reads a link's filter and ignores one it does not know", () => {
    expect(matchFilterFrom("stuck")).toBe("stuck");
    expect(matchFilterFrom("nonsense")).toBe("all");
    expect(matchFilterFrom(undefined)).toBe("all");
  });
});

describe("SalesScreen", () => {
  beforeEach(() => {
    state.calls = [];
    state.purchases = [
      purchase(),
      purchase({
        providerPaymentId: "pay_2",
        state: "unfinished",
        fulfilledAt: null,
        discountCode: null,
        listPriceHalalas: null,
        account: account({ fullName: "مدير", isAdmin: true }),
      }),
    ];
  });

  it("shows who bought which pack, for how much and with which code", () => {
    render(<SalesScreen />);
    const list = screen.getByTestId("sales-list");
    expect(within(list).getAllByText("3 مباريات")).toHaveLength(2);
    expect(within(list).getAllByText("20 ر.س").length).toBeGreaterThan(0);
    expect(within(list).getByText("25 ر.س")).toBeTruthy();
    expect(within(list).getByText("RAMADAN")).toBeTruthy();
    expect(within(list).getAllByText("ما اكتمل")).toHaveLength(2); // the filter and the chip
    expect(within(list).getByText("أدمن")).toBeTruthy();
    expect(screen.getByTestId("sales-total").textContent).toContain("1 طلب مدفوع");
  });

  it("asks the server again when the filter or the admin toggle changes", () => {
    render(<SalesScreen />);
    fireEvent.click(screen.getByRole("button", { name: "مدفوع" }));
    fireEvent.click(screen.getByTestId("include-admins"));
    expect(state.calls.at(-1)).toEqual({ kind: "purchases", filter: "paid", includeAdmins: true });
  });
});

describe("MatchesList", () => {
  beforeEach(() => {
    state.calls = [];
    state.matches = [match(), match({ matchId: "m2", stuck: false, status: "completed", account: null, worldIds: [] })];
  });

  it("starts on the filter a link asked for", () => {
    render(<MatchesList initialFilter="stuck" />);
    expect(state.calls[0]).toEqual({ kind: "matches", filter: "stuck", includeAdmins: false });
    expect(screen.getByRole("button", { name: "علّقت" }).getAttribute("aria-pressed")).toBe("true");
  });

  it("shows owner, Worlds by name, score and how long it has stood still", () => {
    render(<MatchesList />);
    const list = screen.getByTestId("matches-list");
    expect(within(list).getByText("كرة القدم، عالم محذوف")).toBeTruthy();
    expect(within(list).getAllByText("الصقور: 2 · النمور: 1")).toHaveLength(2);
    expect(within(list).getByText("من 3 ساعات")).toBeTruthy();
    expect(within(list).getByText("! علّقت")).toBeTruthy();
    expect(within(list).getByText("بدون حساب")).toBeTruthy();
  });

  const LINE = "وقفوا بعد 7 تحديات · آخرها القنبلة · 28 دقيقة";

  it("says where a Match stopped once, by its owner's email", () => {
    state.matches = [match({ stopped: stop() })];
    render(<MatchesList />);
    const owner = screen.getByText("player@example.com").closest("td")!;
    expect(within(owner).getByText(LINE)).toBeTruthy();
    expect(screen.getAllByTestId("match-stop")).toHaveLength(1);
    expect(screen.queryByText("في تحدي")).toBeNull();
    expect(screen.getByText("من 3 ساعات")).toBeTruthy();
  });

  it("says it in «وين واقفة» on one account's list, a cancelled Match included", () => {
    state.matches = [match({ status: "cancelled", stuck: false, idleMinutes: null, stopped: stop() })];
    render(<MatchesList accountId="u1" />);
    expect(screen.queryByText("صاحب المباراة")).toBeNull();
    expect(screen.getByText(LINE)).toBeTruthy();
  });

  it("keeps the stage for a Match being played, with no stop line", () => {
    state.matches = [match({ stuck: false, idleMinutes: 3, stopped: null })];
    render(<MatchesList />);
    expect(screen.getByText("في تحدي")).toBeTruthy();
    expect(screen.queryByTestId("match-stop")).toBeNull();
  });

  it("keeps the refusal's code and time in the technical details", () => {
    state.matches = [
      match({ stopped: stop({ refusal: { code: "PHONE_NOT_READY", at: "2026-12-04T05:00:00Z" } }) }),
    ];
    render(<MatchesList />);
    expect(screen.getByText("PHONE_NOT_READY").closest("details")).toBeTruthy();
  });
});

describe("account links", () => {
  it("names each row's account as a link to its profile", () => {
    state.calls = [];
    state.purchases = [purchase()];
    render(<SalesScreen />);
    const link = screen.getByRole("link", { name: "معاذ" });
    expect(link.getAttribute("href")).toBe("/admin/accounts/u1");
  });

  it("keeps «المستخدمين» lit on a profile", async () => {
    const { isAdminNavigationActive } = await import("@/config/admin-navigation");
    expect(isAdminNavigationActive("/admin/accounts/u1", "/admin/subscriptions")).toBe(true);
    expect(isAdminNavigationActive("/admin/accounts/u1", "/admin/sales")).toBe(false);
  });
});
