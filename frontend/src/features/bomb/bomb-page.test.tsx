import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { BombPage } from "./bomb-page";

type Reply = unknown | [number, unknown] | "down";
const QUESTION = {
  prompt: "وش الحيوان في شعار فيراري؟",
  options: [
    { id: "a", text: "حصان" },
    { id: "b", text: "ثور" },
  ],
  imageUrl: null as string | null,
};
const me = (x = {}) => ({
  region: null,
  regionFixed: false,
  openTurn: null,
  news: [],
  ...x,
});
const verdict = (outcome: string) => ({
  outcome,
  correctOptionId: "a",
  count: 14,
  regionPlace: null,
});
const thrown = (x = {}) => ({
  throwId: "t1",
  to: "friend",
  state: "waiting",
  target: null,
  hops: [],
  bomb: { count: 14, blewUp: false },
  canName: false,
  ...x,
});

let replies: Record<string, Reply>;
let calls: { path: string; body: unknown; phone: string | null }[];
const asked = (path: string) => calls.filter((call) => call.path === path);

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  window.history.replaceState(null, "", "/bomb");
  calls = [];
  replies = {
    "/bomb/board": {
      enabled: true,
      blewUpToday: 0,
      longestToday: 0,
      last: null,
      regions: [],
      yesterdayWinner: null,
    },
    "/bomb/me": me(),
    "/bomb/offers": {
      offerId: "o1",
      count: 13,
      from: { kind: "maqmaq", name: null, region: null },
      linkState: "none",
    },
    "/bomb/turns": { turnId: "u1", count: 13, question: QUESTION },
    "/bomb/turns/u1/start": { seconds: 7 },
    "/bomb/turns/u1/answer": verdict("survived"),
    "/bomb/turns/u1/throw": { throwId: "t1", link: "tok" },
    "/bomb/throws/t1": thrown(),
    "/api/bomb-region": { region: "qassim" },
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      const path = new URL(url, "http://localhost").pathname;
      calls.push({
        path,
        body: init?.body ? JSON.parse(String(init.body)) : undefined,
        phone: new Headers(init?.headers).get("x-bomb-phone"),
      });
      const reply = replies[path];
      if (reply === "down") throw new TypeError("no network");
      const [status, body] = Array.isArray(reply) ? reply : [200, reply ?? {}];
      return new Response(JSON.stringify(body), { status });
    }),
  );
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const press = (name: string) =>
  fireEvent.click(screen.getByRole("button", { name }));
const at = (state: string) =>
  waitFor(
    () =>
      expect(document.querySelector(`[data-bomb-at="${state}"]`)).toBeTruthy(),
    { timeout: 4000 },
  );
const catchIt = async () => {
  render(<BombPage />);
  await screen.findByText(/مقمق رمى/);
  press("امسكها");
  await screen.findByRole("button", { name: "حصان" });
};

describe("«قنبلة أكوان»", () => {
  it("shows no line about numbers it does not have", async () => {
    render(<BombPage />);
    await screen.findByText(/مقمق رمى/);
    expect(screen.queryByText(/انفجرت اليوم/)).toBeNull();
    expect(screen.queryByText(/أطول قنبلة/)).toBeNull();
    expect(screen.queryByText(/آخر مرة/)).toBeNull();
  });

  it("shows one line: who it passed, or else who it last went off on", async () => {
    const last = {
      name: "سعد",
      thrower: { kind: "maqmaq", name: null, region: null },
    };
    replies["/bomb/board"] = {
      ...(replies["/bomb/board"] as object),
      last,
    };
    const { unmount } = render(<BombPage />);
    await screen.findByText(/مقمق رمى/);
    expect(document.body.textContent).toContain("مرّت على 13 شخص وصارت عندك");
    expect(document.body.textContent).not.toContain("آخر مرة انفجرت");
    unmount();
    replies["/bomb/offers"] = {
      ...(replies["/bomb/offers"] as object),
      count: 0,
    };
    render(<BombPage />);
    await screen.findByText("سعد");
    expect(document.body.textContent).toContain("آخر مرة انفجرت عند سعد");
  });

  it("names the strongest region on its button, and hides a fixed region", async () => {
    replies["/bomb/me"] = me({ region: "western", regionFixed: true });
    replies["/bomb/board"] = {
      ...(replies["/bomb/board"] as object),
      regions: [
        { key: "eastern", place: 1, rate: 80, turns: 9, blewUp: 2, needed: 0 },
      ],
    };
    render(<BombPage />);
    await screen.findByRole("button", { name: "أقوى منطقة اليوم الشرقية" });
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: /منطقتك/ })).toBeNull(),
    );
  });

  it("sends the guessed region, and keeps one id for the phone", async () => {
    render(<BombPage />);
    await screen.findByRole("button", { name: "منطقتك القصيم" });
    await screen.findByText(/مقمق رمى/);
    press("امسكها");
    await screen.findByRole("button", { name: "حصان" });
    expect(asked("/bomb/turns")[0]!.body).toEqual({
      offerId: "o1",
      region: "qassim",
    });
    const phones = calls
      .filter((call) => call.path.startsWith("/bomb"))
      .map((call) => call.phone);
    expect(new Set(phones).size).toBe(1);
  });

  it("does not start the clock before the picture is here", async () => {
    let loaded: (() => void) | undefined;
    vi.stubGlobal(
      "Image",
      class {
        onload?: () => void;
        set src(_: string) {
          loaded = () => this.onload?.();
        }
      },
    );
    replies["/bomb/turns"] = {
      turnId: "u1",
      count: 13,
      question: { ...QUESTION, imageUrl: "/uploads/a.jpg" },
    };
    render(<BombPage />);
    await screen.findByText(/مقمق رمى/);
    press("امسكها");
    await at("turn");
    expect(asked("/bomb/turns/u1/start")).toHaveLength(0);
    expect(screen.queryByText(QUESTION.prompt)).toBeNull();
    act(() => loaded!());
    await screen.findByText(QUESTION.prompt);
    expect(asked("/bomb/turns/u1/start")).toHaveLength(1);
  });

  describe("when the picture will not load", () => {
    const other = { ...QUESTION, prompt: "سؤال ثاني" };
    beforeEach(() => {
      vi.stubGlobal(
        "Image",
        class {
          onerror?: () => void;
          set src(_: string) {
            queueMicrotask(() => this.onerror?.());
          }
        },
      );
      replies["/bomb/turns"] = {
        turnId: "u1",
        count: 13,
        question: { ...QUESTION, imageUrl: "/uploads/a.jpg" },
      };
    });

    it("swaps the question once, before the clock", async () => {
      replies["/bomb/turns/u1/swap"] = {
        turnId: "u1",
        count: 13,
        question: other,
      };
      render(<BombPage />);
      await screen.findByText(/مقمق رمى/);
      press("امسكها");
      await screen.findByText(other.prompt);
      const order = calls.map((call) => call.path);
      expect(asked("/bomb/turns/u1/swap")).toHaveLength(1);
      expect(order.indexOf("/bomb/turns/u1/swap")).toBeLessThan(
        order.indexOf("/bomb/turns/u1/start"),
      );
    });

    it("shows the question the server holds when the swap's reply is lost", async () => {
      replies["/bomb/turns/u1/swap"] = "down";
      render(<BombPage />);
      await screen.findByText(/مقمق رمى/);
      replies["/bomb/me"] = me({
        openTurn: {
          turnId: "u1",
          stage: "caught",
          count: 13,
          question: other,
          secondsLeft: null,
        },
      });
      press("امسكها");
      await screen.findByText(other.prompt);
      expect(screen.queryByText(QUESTION.prompt)).toBeNull();
    });
  });

  it("answers once, then throws on a friend with a private link", async () => {
    await catchIt();
    press("حصان");
    press("ثور");
    await at("throw");
    expect(asked("/bomb/turns/u1/answer").map((call) => call.body)).toEqual([
      { optionId: "a" },
    ]);
    press("ارمها على خويك");
    fireEvent.change(screen.getByLabelText("اسمك"), {
      target: { value: "<b>فهد" },
    });
    press("ارمها");
    await at("follow");
    expect(asked("/bomb/turns/u1/throw")[0]!.body).toEqual({
      to: "friend",
      name: "bفهد",
    });
    const whatsApp = screen.getByRole("link", { name: "أرسلها بالواتساب" });
    expect(decodeURIComponent(whatsApp.getAttribute("href")!)).toContain(
      "/bomb?from=tok",
    );
  });

  describe("«تخطي»", () => {
    const turn = (skipsLeft: number, prompt = QUESTION.prompt) => ({
      turnId: "u1",
      count: 13,
      skipsLeft,
      question: { ...QUESTION, prompt },
    });
    const skip = (left: number) =>
      screen.getByRole("button", { name: `تخطي ${left}` });
    /** A tap in the question's first moment is the last one's second half. */
    const look = () => new Promise((done) => setTimeout(done, 450));
    beforeEach(() => {
      replies["/bomb/turns"] = turn(2);
      replies["/bomb/turns/u1/skip"] = turn(1, "سؤال ثاني");
    });

    it("asks another question, twice, and then has none left", async () => {
      await catchIt();
      fireEvent.click(skip(2));
      expect(asked("/bomb/turns/u1/skip")).toHaveLength(0);
      await look();
      fireEvent.click(skip(2));
      expect(screen.queryByText(QUESTION.prompt)).toBeNull();
      await screen.findByText("سؤال ثاني");
      replies["/bomb/turns/u1/skip"] = turn(0, "سؤال ثالث");
      await look();
      fireEvent.click(skip(1));
      await screen.findByText("سؤال ثالث");
      expect(screen.queryByRole("button", { name: /تخطي/ })).toBeNull();
      expect(asked("/bomb/turns/u1/skip").map((call) => call.body)).toEqual([
        { skipsLeft: 2 },
        { skipsLeft: 1 },
      ]);
      press("حصان");
      await at("throw");
      expect(asked("/bomb/turns/u1/start").map((call) => call.body)).toEqual([
        { skipsLeft: 2 },
        { skipsLeft: 1 },
        { skipsLeft: 0 },
      ]);
      expect(asked("/bomb/turns/u1/answer").map((call) => call.body)).toEqual([
        { optionId: "a", skipsLeft: 0 },
      ]);
    });

    it("is nothing once an answer was chosen", async () => {
      await catchIt();
      await look();
      press("حصان");
      fireEvent.click(skip(2));
      await at("throw");
      expect(asked("/bomb/turns/u1/skip")).toHaveLength(0);
    });

    it("goes off when the server says the time was over", async () => {
      replies["/bomb/turns/u1/skip"] = [409, { code: "BOMB_TURN_OVER" }];
      replies["/bomb/turns/u1/answer"] = verdict("blew-up");
      await catchIt();
      await look();
      fireEvent.click(skip(2));
      await at("blew-up");
    });

    it("is not there when the server says nothing of it", async () => {
      replies["/bomb/turns"] = { turnId: "u1", count: 13, question: QUESTION };
      await catchIt();
      expect(screen.queryByRole("button", { name: /تخطي/ })).toBeNull();
    });

    it("shows the number that is left after a reload", async () => {
      replies["/bomb/me"] = me({
        openTurn: { ...turn(1), stage: "answering", secondsLeft: 4 },
      });
      render(<BombPage />);
      await screen.findByText(QUESTION.prompt);
      expect(skip(1)).toBeVisible();
    });
  });

  describe("a picture with something taken off it", () => {
    const ASKED = "https://media.test/asked.webp";
    const WHOLE = "https://media.test/whole.webp";
    const NEXT = "https://media.test/next.webp";
    const hidden = { ...QUESTION, imageUrl: ASKED, partial: true };
    let loaded: string[];
    let lost: string[];
    const picture = () =>
      document.querySelector("img[data-piece]")?.getAttribute("src");
    const look = () => new Promise((done) => setTimeout(done, 450));
    beforeEach(() => {
      loaded = [];
      lost = [];
      vi.stubGlobal(
        "Image",
        class {
          onload?: () => void;
          onerror?: () => void;
          set src(url: string) {
            loaded.push(url);
            queueMicrotask(() =>
              lost.includes(url) ? this.onerror?.() : this.onload?.(),
            );
          }
        },
      );
      replies["/bomb/turns"] = {
        turnId: "u1",
        count: 13,
        skipsLeft: 2,
        question: hidden,
      };
    });

    it.each(["survived", "blew-up"])(
      "is whole in the same place once it %s, and not before",
      async (outcome) => {
        replies["/bomb/turns/u1/answer"] = {
          ...verdict(outcome),
          revealUrl: WHOLE,
        };
        await catchIt();
        const box = document.querySelector("img[data-piece]");
        expect(picture()).toBe(ASKED);
        expect(loaded).toEqual([ASKED]);
        press("حصان");
        await waitFor(() => expect(picture()).toBe(WHOLE));
        expect(document.querySelector("img[data-piece]")).toBe(box);
        await at(outcome === "survived" ? "throw" : "blew-up");
      },
    );

    it("stays as it was asked when the whole one is lost", async () => {
      lost = [WHOLE];
      replies["/bomb/turns/u1/answer"] = {
        ...verdict("survived"),
        revealUrl: WHOLE,
      };
      await catchIt();
      press("حصان");
      await waitFor(() => expect(loaded).toContain(WHOLE));
      expect(picture()).toBe(ASKED);
      await at("throw");
    });

    it("is whole for a moment after a skip, which takes no other press", async () => {
      replies["/bomb/turns/u1/skip"] = {
        turnId: "u1",
        count: 13,
        skipsLeft: 1,
        question: { ...QUESTION, prompt: "سؤال ثاني", imageUrl: NEXT },
        skippedRevealUrl: WHOLE,
      };
      await catchIt();
      await look();
      const skip = screen.getByRole("button", { name: "تخطي 2" });
      fireEvent.click(skip);
      fireEvent.click(skip);
      press("حصان");
      await waitFor(() => expect(picture()).toBe(WHOLE));
      expect(screen.getByText(QUESTION.prompt)).toBeVisible();
      await screen.findByText("سؤال ثاني");
      expect(picture()).toBe(NEXT);
      expect(asked("/bomb/turns/u1/skip")).toHaveLength(1);
      expect(asked("/bomb/turns/u1/answer")).toHaveLength(0);
    });
  });

  it("goes off when seven seconds pass with no answer", async () => {
    replies["/bomb/turns/u1/start"] = { seconds: 0.2 };
    replies["/bomb/turns/u1/answer"] = verdict("blew-up");
    await catchIt();
    await at("blew-up");
    expect(asked("/bomb/turns/u1/answer")[0]!.body).toEqual({ optionId: null });
    expect(screen.getByRole("link", { name: "العب ضد خويك" })).toHaveAttribute(
      "href",
      "/mini",
    );
  });

  it("gives another bomb after it went off, as the second button", async () => {
    replies["/bomb/turns/u1/answer"] = { ...verdict("blew-up"), count: 0 };
    await catchIt();
    press("ثور");
    await at("blew-up");
    expect(document.body).not.toHaveTextContent(/انقفلت|بكرة|نجا/);
    const mini = screen.getByRole("link", { name: "العب ضد خويك" });
    const again = screen.getByRole("button", { name: "امسك قنبلة ثانية" });
    expect(
      mini.compareDocumentPosition(again) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(again);
    await at("arrived");
    await waitFor(() => expect(asked("/bomb/offers")).toHaveLength(2));
    press("امسكها");
    await screen.findByText(QUESTION.prompt);
  });

  it.each([
    [true, "الكل يشوف الحين: انفجرت عند سعد"],
    [false, "وصل اسمك، بس انفجرت بعدها عند واحد ثاني"],
  ])(
    "tells a name is on the board only when it is: %s",
    async (shown, line) => {
      replies["/bomb/turns/u1/answer"] = verdict("blew-up");
      replies["/bomb/turns/u1/name"] = { name: "سعد", shown };
      await catchIt();
      press("ثور");
      await at("blew-up");
      fireEvent.change(screen.getByLabelText("اسمك"), {
        target: { value: "سعد" },
      });
      press("اعترف");
      await screen.findByText(line);
    },
  );

  describe("«شارك نتيجتك»", () => {
    const POST = "2004857312345678901";
    const reply = (code: string) =>
      `https://x.com/intent/tweet?in_reply_to=${POST}&url=${encodeURIComponent(`https://playakwaan.com/bomb/r/${code}`)}`;
    const withPost = (x = {}) => {
      replies["/bomb/board"] = {
        ...(replies["/bomb/board"] as object),
        postId: POST,
        ...x,
      };
    };
    const shareLink = () => screen.findByRole("link", { name: "شارك نتيجتك" });
    const ending = (x = {}) =>
      thrown({
        state: "blew-up",
        target: { name: "سعد", region: null },
        bomb: { count: 15, blewUp: true },
        ...x,
      });
    const openNews = async (news: object) => {
      replies["/bomb/me"] = me({ news: [news] });
      render(<BombPage />);
      fireEvent.click(
        await screen.findByRole("button", { name: /رميتك فجّرت/ }),
      );
    };

    it("is a link to a reply, with the result's address and no words", async () => {
      withPost();
      replies["/bomb/turns/u1/answer"] = { ...verdict("blew-up"), count: 4 };
      await catchIt();
      press("ثور");
      await at("blew-up");
      const link = await shareLink();
      expect(link).toHaveAttribute("href", reply("b-4"));
      expect(link).toHaveAttribute("target", "_blank");
      fireEvent.click(link);
      expect(asked("/bomb/counts").at(-1)!.body).toEqual({ event: "share" });
    });

    it("carries the player's region once it is ranked", async () => {
      replies["/bomb/me"] = me({ region: "western", regionFixed: true });
      withPost({
        regions: [
          {
            key: "western",
            place: 1,
            rate: 80,
            turns: 9,
            blewUp: 2,
            needed: 0,
          },
        ],
      });
      replies["/bomb/turns/u1/answer"] = { ...verdict("blew-up"), count: 0 };
      await catchIt();
      press("ثور");
      await at("blew-up");
      expect(await shareLink()).toHaveAttribute("href", reply("b-0-western-1"));
    });

    it.each([null, undefined, "", "12&text=x"])(
      "is the phone's own share without a post: %j",
      async (postId) => {
        withPost({ postId });
        replies["/bomb/turns/u1/answer"] = verdict("blew-up");
        await catchIt();
        press("ثور");
        await at("blew-up");
        expect(
          screen.getByRole("button", { name: "شارك نتيجتك" }),
        ).toBeInTheDocument();
        expect(screen.queryByRole("link", { name: "شارك نتيجتك" })).toBeNull();
      },
    );

    it("is there when a throw went off on a friend", async () => {
      withPost();
      await openNews(ending());
      expect(await shareLink()).toHaveAttribute("href", reply("f"));
    });

    it("is not there when it went off on a stranger", async () => {
      withPost();
      await openNews(ending({ to: "stranger" }));
      await at("news");
      expect(screen.queryByText("شارك نتيجتك")).toBeNull();
    });
  });

  it("names the one who confessed after the thrower was told", async () => {
    const over = thrown({
      state: "blew-up",
      target: { name: null, region: null },
      bomb: { count: 15, blewUp: true },
      canName: true,
    });
    replies["/bomb/me"] = me({ news: [over] });
    render(<BombPage />);
    fireEvent.click(await screen.findByRole("button", { name: /رميتك فجّرت/ }));
    replies["/bomb/throws/t1"] = {
      ...over,
      target: { name: "سعد", region: null },
      canName: false,
    };
    replies["/bomb/throws/t1/name"] = { name: "فهد", shown: true };
    fireEvent.change(screen.getByLabelText("اسمك"), {
      target: { value: "فهد" },
    });
    press("أنا رميتها");
    await screen.findByText("الكل يشوف الحين: انفجرت عند سعد، ورماها عليه فهد");
  });

  it("picks a turn up where it was after a reload", async () => {
    replies["/bomb/me"] = me({
      openTurn: {
        turnId: "u1",
        stage: "answering",
        count: 13,
        question: QUESTION,
        secondsLeft: 4,
      },
    });
    render(<BombPage />);
    await screen.findByText(QUESTION.prompt);
    expect(asked("/bomb/turns/u1/start")).toHaveLength(0);
    expect(asked("/bomb/offers")).toHaveLength(0);
  });

  it("takes another bomb when the one it was shown has gone", async () => {
    render(<BombPage />);
    await screen.findByText(/مقمق رمى/);
    const turn = replies["/bomb/turns"];
    replies["/bomb/turns"] = [410, { code: "BOMB_OFFER_GONE" }];
    const real = fetch;
    vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
      const answer = real(url, init);
      // The first bomb is gone; the next one is there to take.
      if (url.endsWith("/bomb/turns")) replies["/bomb/turns"] = turn;
      return answer;
    });
    press("امسكها");
    await screen.findByText(QUESTION.prompt);
    expect(asked("/bomb/offers")).toHaveLength(2);
    expect(asked("/bomb/turns")).toHaveLength(2);
  });

  it("asks for a friend's bomb by its link, and says why it is another", async () => {
    window.history.replaceState(null, "", "/bomb?from=tok");
    replies["/bomb/offers"] = {
      ...(replies["/bomb/offers"] as object),
      linkState: "used",
    };
    render(<BombPage />);
    await screen.findByText(/مسكها أحد قبلك/);
    expect(asked("/bomb/offers")[0]!.body).toEqual({ link: "tok" });
    expect(asked("/bomb/counts")[0]!.body).toEqual({ event: "link-open" });
  });

  it.each([
    ["off", [503, { code: "BOMB_OFF" }]],
    ["down", "down"],
    ["down", [500, { message: "x" }]],
  ])("is never blank: %s", async (state, reply) => {
    replies["/bomb/offers"] = reply;
    render(<BombPage />);
    await at(state);
    expect(screen.getByRole("link", { name: "العب ضد خويك" })).toBeVisible();
  });

  it("stops asking about a throw while the page is hidden", async () => {
    sessionStorage.setItem(
      "akwaan.bomb.throw",
      JSON.stringify({ throwId: "t1", link: null, name: "", count: 14 }),
    );
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(false);
    render(<BombPage />);
    await at("follow");
    const count = () => asked("/bomb/throws/t1").length;
    expect(count()).toBe(1);
    vi.useFakeTimers();
    hidden.mockReturnValue(true);
    fireEvent(document, new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(120_000);
    expect(count()).toBe(1);
    hidden.mockReturnValue(false);
    fireEvent(document, new Event("visibilitychange"));
    await vi.advanceTimersByTimeAsync(400);
    expect(count()).toBe(2);
    // Slower each time: far fewer than one every few seconds.
    await vi.advanceTimersByTimeAsync(120_000);
    expect(count()).toBeLessThan(12);
  });
});
