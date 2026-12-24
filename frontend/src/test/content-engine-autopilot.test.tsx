import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { QueryClient, QueryClientProvider, focusManager } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import * as api from "@/features/content-engine-review/api";
import {
  agoLabel,
  autopilotStatus,
  needsFamiliesByWorld,
  needsLook,
  questionsLabel,
} from "@/features/content-engine-review/autopilot";
import { AutopilotPanel } from "@/features/content-engine-review/autopilot-panel";
import { EMPTY_ENGINE_NAMES, buildEngineNames } from "@/features/content-engine-review/engine-names";

const NOW = new Date("2026-12-24T12:20:00Z");
const minutesAgo = (minutes: number) => new Date(NOW.getTime() - minutes * 60_000);

const options = {
  worlds: [
    { worldKey: "food", name: "الأكل", scopes: [{ scopeKey: "coffee", worldKey: "food", name: "القهوة" }] },
    { worldKey: "video-games", name: "ألعاب الفيديو", scopes: [{ scopeKey: "gta", worldKey: "video-games", name: "جي تي أي" }] },
    { worldKey: "cars", name: "السيارات", scopes: [] },
  ],
  scopes: [],
  mechanics: [
    { mechanicKey: "read-your-opponent", name: "اقرأ خصمك" },
    { mechanicKey: "closest", name: "مين أقرب" },
    { mechanicKey: "bomb", name: "القنبلة" },
    { mechanicKey: "marhala", name: "المرحلة" },
  ],
} as unknown as api.EngineAuthoringOptions;
const names = buildEngineNames(options);

const round = (over: Partial<api.AutopilotRound> = {}): api.AutopilotRound => ({
  startedAt: minutesAgo(20).toISOString(),
  finishedAt: minutesAgo(19).toISOString(),
  stop: null,
  batches: [],
  problem: null,
  ...over,
});
const unfinished = (minutes: number) => round({ startedAt: minutesAgo(minutes).toISOString(), finishedAt: null });
const ran = (...batches: Array<[worldKey: string, asked: number]>) =>
  round({ batches: batches.map(([worldKey, asked]) => ({ worldKey, asked })) });
const explained = (message: string): api.EngineExplanation => ({ code: "SOME_CODE", message, fix: null, raw: "SOME_CODE: text" });
const stopped = (stop: api.AutopilotStop, message?: string) =>
  round({ stop, problem: message ? explained(message) : null });

/** On, server key on, 1.40 SAR and 30 searches used, 12 waiting of 100, a round 20 minutes ago. */
const view = ({
  settings,
  searches = 30,
  ...over
}: Partial<Omit<api.AutopilotView, "settings">> & {
  settings?: Partial<api.AutopilotSettings>;
  searches?: number;
} = {}): api.AutopilotView => ({
  serverKey: true,
  settings: {
    enabled: true,
    dailyMoneySar: 5,
    dailySearches: 200,
    maxWaiting: 100,
    stockTarget: 30,
    mechanicKeys: ["read-your-opponent", "closest"],
    excludedWorldKeys: ["cars"],
    ...settings,
  },
  limits: { dailyMoneySar: [1, 50], dailySearches: [10, 2000], maxWaiting: [10, 500], stockTarget: [5, 200] },
  today: { spentMicros: 1_400_000, searches },
  waiting: 12,
  lastRound: ran(["food", 15]),
  holds: [],
  mechanicChoices: ["read-your-opponent", "closest", "bomb", "marhala"],
  ...over,
});

const COFFEE = { worldKey: "food", scopeKey: "coffee", mechanicKey: "closest" };
const hold = (over: Partial<api.AutopilotHold> = {}): api.AutopilotHold => ({
  ...COFFEE,
  familyKey: null,
  familyName: null,
  state: "stopped",
  reasonCode: "FAMILY_BANK_EXHAUSTED",
  detail: { produced: 2, asked: 15 },
  problem: explained("خلصت أسئلة بنك العائلة."),
  ...over,
});
const needs = (over: Partial<api.AutopilotHold>) =>
  hold({ state: "needs_families", detail: null, problem: explained("تعثّرت الدفعة لسبب تقني."), ...over });

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what the automatic generation is doing", () => {
  it.each<[api.AutopilotView, string]>([
    [view({ settings: { enabled: false } }), "مقفل"],
    [view({ serverKey: false }), "مقفل من إعدادات السيرفر"],
    [view({ serverKey: false, settings: { enabled: false } }), "مقفل من إعدادات السيرفر"],
    [view({ lastRound: null }), "بيبدأ خلال دقيقة"],
    [view({ lastRound: unfinished(2) }), "يشتغل الحين"],
    [view({ lastRound: unfinished(15) }), "الجولة الأخيرة انقطعت، ويجرّب الساعة الجاية"],
    [
      view({ lastRound: ran(["food", 15], ["video-games", 15]) }),
      "اشتغل قبل 20 دقيقة: 30 سؤال (الأكل، ألعاب الفيديو). صرف اليوم 1.40 من 5 ر.س",
    ],
    [
      view({ lastRound: ran(["food", 5], ["food", 5]) }),
      "اشتغل قبل 20 دقيقة: 10 أسئلة (الأكل). صرف اليوم 1.40 من 5 ر.س",
    ],
    [view({ lastRound: stopped("waiting_full"), waiting: 100 }), "واقف: عندك 100 سؤال تنتظرك"],
    [view({ lastRound: stopped("waiting_full"), waiting: 91 }), "واقف: عندك 91 سؤال تنتظرك"],
    [view({ lastRound: stopped("waiting_full"), waiting: 40 }), "بيكمل الساعة الجاية: باقي عندك 40 سؤال"],
    [
      view({ lastRound: stopped("waiting_full"), waiting: null }),
      "ما قدر يعد الأسئلة اللي تنتظرك، ويجرّب الساعة الجاية",
    ],
    [view({ lastRound: stopped("day_money") }), "واقف لين بكرة: وصل سقف الصرف اليومي (1.40 من 5 ر.س)"],
    [
      view({ lastRound: stopped("day_searches"), searches: 200 }),
      "واقف لين بكرة: وصل سقف البحث اليومي (200 من 200)",
    ],
    [view({ lastRound: stopped("busy") }), "يشتغل الحين: فيه دفعة ما خلصت"],
    [view({ lastRound: stopped("engine_refused", "رصيد البحث خلص.") }), "واقف: رصيد البحث خلص."],
    [view({ lastRound: stopped("inbox_unreadable") }), "ما قدر يعد الأسئلة اللي تنتظرك، ويجرّب الساعة الجاية"],
    [
      view({ lastRound: stopped("nothing_to_ask") }),
      "ما فيه شي يولّده الحين: كل الخانات مكتملة أو موقفة",
    ],
  ])("says %#", (state, line) => expect(autopilotStatus(state, names, NOW)).toBe(line));

  it("leaves the Worlds out until their names are known", () => {
    expect(autopilotStatus(view(), EMPTY_ENGINE_NAMES, NOW)).toBe(
      "اشتغل قبل 20 دقيقة: 15 سؤال. صرف اليوم 1.40 من 5 ر.س",
    );
  });

  it("counts time the way people say it", () => {
    expect([0, 1, 2, 5, 20, 60, 125, 300, 900, 1500].map((m) => agoLabel(minutesAgo(m), NOW))).toEqual([
      "قبل لحظات",
      "قبل دقيقة",
      "قبل دقيقتين",
      "قبل 5 دقايق",
      "قبل 20 دقيقة",
      "قبل ساعة",
      "قبل ساعتين",
      "قبل 5 ساعات",
      "قبل 15 ساعة",
      "قبل أكثر من يوم",
    ]);
  });

  it("counts questions the way people say it", () => {
    expect([1, 2, 3, 10, 11].map(questionsLabel)).toEqual(["سؤال واحد", "سؤالين", "3 أسئلة", "10 أسئلة", "11 سؤال"]);
  });

  it("splits what is held in two, the second by World", () => {
    const cell = hold();
    const family = hold({ familyKey: "x", familyName: "وين تعيش" });
    const games = needs({ worldKey: "video-games", scopeKey: "gta", reasonCode: "NO_FAMILIES" });
    const bomb = needs({ mechanicKey: "bomb", reasonCode: "ALL_FAMILIES_FULL" });
    const ryo = needs({ mechanicKey: "read-your-opponent", reasonCode: "ALL_FAMILIES_FULL" });
    const held = view({ holds: [cell, games, bomb, family, ryo] });
    expect(needsLook(held)).toEqual([cell, family]);
    expect(needsFamiliesByWorld(held, names)).toEqual([
      { worldKey: "food", name: "الأكل", holds: [bomb, ryo] },
      { worldKey: "video-games", name: "ألعاب الفيديو", holds: [games] },
    ]);
  });
});

const httpError = (status: number, data: object = {}) =>
  Object.assign(new Error(`Request failed with status code ${status}`), { response: { status, data } });

function renderPanel(state: api.AutopilotView | Error) {
  vi.spyOn(api, "getAuthoringOptions").mockResolvedValue(options);
  const read = vi.spyOn(api, "getAutopilot");
  if (state instanceof Error) read.mockRejectedValue(state);
  else read.mockResolvedValue(state);
  // As the app sets it, bar the second try.
  const client = new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } });
  return { read, ...render(<QueryClientProvider client={client}><AutopilotPanel /></QueryClientProvider>) };
}
const panel = () => screen.findByTestId("autopilot-panel");
const theSwitch = () => screen.findByRole("switch", { name: "التوليد التلقائي" });

describe("the panel", () => {
  it("switches on with one change, and shows the server's answer", async () => {
    const update = vi.spyOn(api, "updateAutopilot").mockResolvedValue(view({ lastRound: null }));
    renderPanel(view({ settings: { enabled: false } }));
    const toggle = await theSwitch();
    expect(toggle).toHaveAttribute("aria-checked", "false");
    expect(screen.getByText("مقفل")).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(await screen.findByText("بيبدأ خلال دقيقة")).toBeInTheDocument();
    expect(toggle).toHaveAttribute("aria-checked", "true");
    expect(update.mock.calls).toEqual([[{ enabled: true }]]);
  });

  it("says so when the switch did not save, and stays as it was", async () => {
    vi.spyOn(api, "updateAutopilot").mockRejectedValue(httpError(500, { message: "Internal server error" }));
    renderPanel(view());
    const toggle = await theSwitch();
    fireEvent.click(toggle);
    expect(await screen.findByRole("alert")).toHaveTextContent("ما انحفظ التغيير. جرّب مرة ثانية.");
    expect(toggle).toHaveAttribute("aria-checked", "true");
  });

  it("cannot be switched while the server key is off", async () => {
    renderPanel(view({ serverKey: false, settings: { enabled: false } }));
    expect(await theSwitch()).toBeDisabled();
    expect(screen.getByText("مقفل من إعدادات السيرفر")).toBeInTheDocument();
  });

  it("sends a number alone, once it is left", async () => {
    const update = vi
      .spyOn(api, "updateAutopilot")
      .mockResolvedValue(view({ settings: { dailySearches: 300 } }));
    renderPanel(view());
    const field = await screen.findByLabelText("السقف اليومي للبحث");
    fireEvent.blur(field);
    fireEvent.change(field, { target: { value: "300" } });
    expect(update).not.toHaveBeenCalled();
    fireEvent.blur(field);
    await waitFor(() => expect(update.mock.calls).toEqual([[{ dailySearches: 300 }]]));
    await waitFor(() => expect(screen.getByLabelText("السقف اليومي للبحث")).toHaveValue(300));
    for (const [label, value] of [
      ["السقف اليومي للموديل (ر.س)", 5],
      ["أقصى عدد ينتظر المراجعة", 100],
      ["هدف المخزون", 30],
    ] as const) {
      expect(screen.getByLabelText(label)).toHaveValue(value);
    }
  });

  it("shows why a number was refused, and puts the old one back", async () => {
    const refusal = "السقف اليومي للموديل لازم يكون بين 1 و50";
    vi.spyOn(api, "updateAutopilot").mockRejectedValue(
      httpError(400, { code: "AUTOPILOT_SETTINGS_INVALID", message: refusal }),
    );
    renderPanel(view());
    const field = await screen.findByLabelText("السقف اليومي للموديل (ر.س)");
    fireEvent.change(field, { target: { value: "51" } });
    fireEvent.blur(field);
    expect(await screen.findByText(refusal)).toBeInTheDocument();
    expect(screen.getByLabelText("السقف اليومي للموديل (ر.س)")).toHaveValue(5);
  });

  it("ticks what is included, and sends the Worlds that are left out", async () => {
    const update = vi
      .spyOn(api, "updateAutopilot")
      .mockResolvedValueOnce(view({ settings: { excludedWorldKeys: ["cars", "food"] } }))
      .mockResolvedValueOnce(view({ settings: { excludedWorldKeys: ["food"] } }));
    // A World that has left the engine: the server would refuse its key.
    renderPanel(view({ settings: { excludedWorldKeys: ["cars", "gone"] } }));
    const food = await screen.findByLabelText("الأكل");
    expect(food).toBeChecked();
    expect(screen.getByLabelText("السيارات")).not.toBeChecked();

    fireEvent.click(food);
    await waitFor(() => expect(screen.getByLabelText("الأكل")).not.toBeChecked());
    fireEvent.click(screen.getByLabelText("السيارات"));
    await waitFor(() => expect(screen.getByLabelText("السيارات")).toBeChecked());
    expect(update.mock.calls).toEqual([[{ excludedWorldKeys: ["food", "cars"] }], [{ excludedWorldKeys: ["food"] }]]);
  });

  it("sends the challenges it may ask for, and shows a refusal", async () => {
    const update = vi
      .spyOn(api, "updateAutopilot")
      .mockRejectedValue(httpError(400, { message: "اختر تحدي واحد على الأقل" }));
    renderPanel(view({ settings: { mechanicKeys: ["closest"] } }));
    const closest = await screen.findByLabelText("مين أقرب");
    expect(screen.getByLabelText("القنبلة")).not.toBeChecked();
    fireEvent.click(closest);
    expect(await screen.findByText("اختر تحدي واحد على الأقل")).toBeInTheDocument();
    expect(update.mock.calls).toEqual([[{ mechanicKeys: [] }]]);
    expect(closest).toBeChecked();
  });

  it("shows a stopped cell and a weak family, each with its reason and «رجّعها»", async () => {
    const family = hold({
      familyKey: "x",
      familyName: "وين تعيش",
      reasonCode: null,
      problem: null,
      detail: { approved: 3, decided: 12 },
    });
    // A batch that ran and fell short: the page has the words for that one.
    const short = hold({
      worldKey: "video-games",
      scopeKey: "gta",
      reasonCode: "missing_picture",
      problem: explained("تعثّرت الدفعة لسبب تقني."),
    });
    const resume = vi.spyOn(api, "resumeAutopilot").mockResolvedValue(view({ holds: [hold(), short] }));
    renderPanel(view({ holds: [hold(), short, family] }));

    expect(await screen.findByText("تحتاج نظرتك (3)")).toBeInTheDocument();
    const lines = screen.getAllByTestId("autopilot-hold");
    expect(lines.map((line) => line.textContent)).toEqual([
      "الأكل · القهوة · مين أقربطلع 2 من 15، مرتين ورا بعض: خلصت أسئلة بنك العائلة.رجّعها",
      "ألعاب الفيديو · جي تي أي · مين أقربطلع 2 من 15، مرتين ورا بعض: صور جي تي أي ناقصةرجّعها",
      "الأكل · القهوة · مين أقربوين تعيش: قبلت 3 من آخر 12رجّعها",
    ]);

    fireEvent.click(within(lines[2]).getByRole("button", { name: /رجّعها/ }));
    expect(await screen.findByText("تحتاج نظرتك (2)")).toBeInTheDocument();
    expect(resume.mock.calls).toEqual([[{ ...COFFEE, familyKey: "x" }]]);
  });

  it("says when something was already back", async () => {
    const sentence = "هذي رجعت من قبل، حدّث الصفحة";
    vi.spyOn(api, "resumeAutopilot").mockRejectedValue(httpError(404, { message: sentence }));
    renderPanel(view({ holds: [hold()] }));
    fireEvent.click(await screen.findByRole("button", { name: /رجّعها/ }));
    expect(await screen.findByText(sentence)).toBeInTheDocument();
  });

  it("folds «تحتاج عوائل» by World, each with a plain reason and «رجّعها»", async () => {
    const resume = vi.spyOn(api, "resumeAutopilot").mockResolvedValue(view());
    const { container } = renderPanel(
      view({
        holds: [
          needs({ reasonCode: "NO_FAMILIES" }),
          needs({ mechanicKey: "bomb", reasonCode: "ALL_FAMILIES_USED_UP" }),
          needs({ mechanicKey: "marhala", reasonCode: "ALL_FAMILIES_PAUSED" }),
          needs({ worldKey: "video-games", scopeKey: "gta", reasonCode: "ALL_FAMILIES_FULL" }),
        ],
      }),
    );
    expect(await screen.findByText("تحتاج عوائل (4)")).toBeVisible();
    expect(screen.queryByText(/تحتاج نظرتك/)).not.toBeInTheDocument();
    const first = screen.getByText("القهوة · مين أقرب: ما لها عوائل");
    expect(first).not.toBeVisible();
    expect(screen.getByText("القهوة · القنبلة: خلصت أسئلة عوائلها")).toBeInTheDocument();
    expect(screen.getByText("القهوة · المرحلة: عوائلها موقوفة")).toBeInTheDocument();
    const games = screen.getByRole("group", { name: "ألعاب الفيديو", hidden: true });
    expect(within(games).getByText("جي تي أي · مين أقرب: عوائلها امتلت")).toBeInTheDocument();
    expect(container.textContent).not.toMatch(/[A-Z_]{4,}/);

    fireEvent.click(within(games).getByRole("button", { name: /رجّعها/, hidden: true }));
    await waitFor(() => expect(screen.queryByText(/تحتاج عوائل/)).not.toBeInTheDocument());
    expect(resume.mock.calls).toEqual([[{ worldKey: "video-games", scopeKey: "gta", mechanicKey: "closest" }]]);
  });

  it("is not there on a server that does not know it yet", async () => {
    const { read, container } = renderPanel(httpError(404));
    await waitFor(() => expect(read).toHaveBeenCalled());
    await waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("says when its state could not be read", async () => {
    renderPanel(httpError(503));
    expect(await within(await panel()).findByRole("alert")).toHaveTextContent("ما قدرنا نقرأ حالة التوليد التلقائي");
    expect(screen.queryByRole("switch")).not.toBeInTheDocument();
  });

  it("reads again once a minute, and at once when the page is looked at again", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    try {
      const { read } = renderPanel(view());
      await theSwitch();
      expect(read).toHaveBeenCalledTimes(1);
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      expect(read).toHaveBeenCalledTimes(2);

      // Left open behind another tab: its «قبل 20 دقيقة» would be hours old.
      act(() => focusManager.setFocused(false));
      await act(() => vi.advanceTimersByTimeAsync(300_000));
      expect(read).toHaveBeenCalledTimes(2);
      act(() => focusManager.setFocused(true));
      await waitFor(() => expect(read).toHaveBeenCalledTimes(3));
    } finally {
      act(() => focusManager.setFocused(undefined));
      vi.useRealTimers();
    }
  });
});
