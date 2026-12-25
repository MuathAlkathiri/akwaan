import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { isAdmin: false, isAuthenticated: true, user: { email: "a@b.com" } },
  account: undefined as unknown,
  catalogue: undefined as unknown,
  push: vi.fn(),
  redeem: {
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isError: false,
    isSuccess: false,
  } as Record<string, unknown>,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: state.push }),
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => state.auth,
}));
vi.mock("../api/token-balance", () => ({
  useTokenAccount: () => ({ data: state.account }),
  useRedeemGiftCode: () => state.redeem,
}));
vi.mock("@/features/payments/api/shop", () => ({
  useShopCatalogue: () => ({ data: state.catalogue }),
}));

import { LaunchAllowance } from "./launch-allowance";
import { LaunchBadge } from "./launch-badge";
import { spokenMatches } from "../spoken-matches";
import { moreMatchesMailto } from "../contact";

const weekly = (remaining: number, renewsAt?: string) => ({
  balance: 0,
  campaign: { open: true },
  weekly: { limit: 3, used: 3 - remaining, remaining, renewsAt },
});

const LAUNCH = {
  packs: [],
  selling: false,
  freeUntil: "2027-01-01T21:00:00.000Z",
};

describe("the launch month on the home page", () => {
  beforeEach(() => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: true,
      user: { email: "a@b.com" },
    };
    state.account = undefined;
    state.catalogue = undefined;
  });

  it("tells a player how many they have left this week", () => {
    state.account = weekly(3, "2026-12-09T21:00:00.000Z");
    render(<LaunchAllowance />);
    const strip = screen.getByTestId("launch-allowance");
    expect(strip).toHaveTextContent("باقي لك 3 مباريات هالأسبوع");
    expect(strip).not.toHaveTextContent("إطلاق تجريبي");
    expect(screen.queryByTestId("launch-allowance-contact")).toBeNull();
  });

  it("says when they come back, and offers a way to ask for more", () => {
    state.account = weekly(0, "2026-12-09T21:00:00.000Z");
    render(<LaunchAllowance />);
    expect(screen.getByTestId("launch-allowance")).toHaveTextContent(
      "خلصت مبارياتكتتجدد يوم الخميس",
    );
    const contact = screen.getByTestId("launch-allowance-contact");
    expect(contact).toHaveTextContent("تبي أكثر؟ كلمنا");
    // The account's own email is already in the message.
    expect(decodeURIComponent(contact.getAttribute("href")!)).toContain(
      "إيميل حسابي: a@b.com",
    );
  });

  it("promises no Thursday in the last week", () => {
    state.account = weekly(0);
    render(<LaunchAllowance />);
    expect(screen.getByTestId("launch-allowance")).not.toHaveTextContent(
      "الخميس",
    );
  });

  it("mentions a balance the player can still use", () => {
    state.account = { ...weekly(0, "2026-12-09T21:00:00.000Z"), balance: 2 };
    render(<LaunchAllowance />);
    expect(screen.getByTestId("launch-allowance")).toHaveTextContent(
      "ومباراتين في رصيدك",
    );
  });

  it("tells a visitor the week's number, as the server has it", () => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: false,
      user: null as never,
    };
    state.catalogue = { ...LAUNCH, weeklyFreeMatches: 2 };
    render(<LaunchAllowance />);
    expect(screen.getByTestId("launch-allowance")).toHaveTextContent(
      "أول شهر ببلاشمباراتين كل أسبوع لكل حساب",
    );
  });

  it("says nothing to a visitor until the catalogue answers (the server render)", () => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: false,
      user: null as never,
    };
    state.catalogue = undefined;
    const { container } = render(<LaunchAllowance />);
    expect(container).toBeEmptyDOMElement();
  });

  it("promises a visitor nothing once the campaign is over", () => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: false,
      user: null as never,
    };
    state.catalogue = { packs: [], selling: true };
    const { container } = render(<LaunchAllowance />);
    expect(container).toBeEmptyDOMElement();
  });

  it("disappears once the campaign is over, and for an admin", () => {
    state.account = { balance: 4, campaign: { open: false } };
    const view = render(<LaunchAllowance />);
    expect(screen.queryByTestId("launch-allowance")).toBeNull();
    view.unmount();

    state.auth = { isAdmin: true, isAuthenticated: true, user: { email: "x" } };
    state.account = weekly(3);
    render(<LaunchAllowance />);
    expect(screen.queryByTestId("launch-allowance")).toBeNull();
  });
});

describe("the free first Match on the home page", () => {
  const CODE = "عندك كود؟";
  const player = (over: object) => ({
    balance: 0,
    campaign: { open: true },
    weekly: {
      limit: 0,
      used: 0,
      remaining: 0,
      renewsAt: "2026-12-23T21:00:00.000Z",
    },
    firstMatchFree: false,
    giftCodesRedeemed: [],
    ...over,
  });
  const strip = () => screen.getByTestId("launch-allowance");

  beforeEach(() => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: true,
      user: { email: "a@b.com" },
    };
    state.account = undefined;
    state.catalogue = { ...LAUNCH, weeklyFreeMatches: 0 };
    window.sessionStorage.clear();
    window.history.replaceState(null, "", "/");
  });

  it.each([
    ["a new account", { firstMatchFree: true }, "عندك مباراة مجانية"],
    ["a balance", { balance: 4 }, "باقي لك 4 مباريات"],
    ["nothing left", {}, "خلصت مبارياتك"],
    [
      "a free Match and a balance",
      { firstMatchFree: true, balance: 2 },
      "عندك مباراة مجانيةومباراتين في رصيدك",
    ],
  ])(
    "gives %s the same code entry, whether or not a code was used before",
    (_, over, says) => {
      for (const giftCodesRedeemed of [[], ["BETA"]]) {
        state.account = player({ ...over, giftCodesRedeemed });
        const view = render(<LaunchAllowance />);
        expect(strip()).toHaveTextContent(says);
        expect(strip()).not.toHaveTextContent("الخميس");
        fireEvent.click(screen.getByRole("button", { name: CODE }));
        expect(screen.getByRole("textbox", { name: "الكود" })).toHaveFocus();
        // Nothing here names a code or says what one gives.
        expect(document.body).not.toHaveTextContent(/BETA|زيادة|لفترة محدودة/);
        view.unmount();
      }
    },
  );

  it("offers a word with us only when nothing is left", () => {
    state.account = player({ balance: 1 });
    const view = render(<LaunchAllowance />);
    expect(screen.queryByTestId("launch-allowance-contact")).toBeNull();
    state.account = player({});
    view.rerender(<LaunchAllowance />);
    expect(screen.getByTestId("launch-allowance-contact")).toHaveTextContent(
      "تبي أكثر؟ كلمنا",
    );
  });
});

describe("typing a code on the ticket itself", () => {
  const KEPT = "akwaan:pending-gift-code";
  const idle = () => ({
    mutate: vi.fn(),
    reset: vi.fn(() => Object.assign(state.redeem, idleFlags)),
    ...idleFlags,
  });
  const idleFlags = {
    isPending: false,
    isError: false,
    isSuccess: false,
    data: undefined,
    error: undefined,
  };
  const account = (balance: number) => ({
    balance,
    campaign: { open: true },
    weekly: { limit: 0, used: 0, remaining: 0 },
    firstMatchFree: false,
  });
  const opener = () => screen.getByTestId("launch-allowance-code");
  const input = () => screen.getByTestId("launch-code-input");
  const type = (value: string) =>
    fireEvent.change(input(), { target: { value } });
  const send = () =>
    fireEvent.click(screen.getByRole("button", { name: "فعّل" }));

  beforeEach(() => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: true,
      user: { email: "a@b.com" },
    };
    state.account = account(0);
    state.catalogue = { ...LAUNCH, weeklyFreeMatches: 0 };
    state.redeem = idle();
    state.push.mockClear();
    window.sessionStorage.clear();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  const signOut = () => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: false,
      user: null as never,
    };
  };

  it("opens over the ticket and closes back to its button, by X or Escape", () => {
    render(<LaunchAllowance />);
    for (const close of [
      () => fireEvent.click(screen.getByRole("button", { name: "إغلاق" })),
      () => fireEvent.keyDown(input(), { key: "Escape" }),
    ]) {
      fireEvent.click(opener());
      expect(input()).toHaveFocus();
      expect(input()).toHaveValue("");
      // What the ticket said keeps its room, so the height does not change.
      expect(screen.getByTestId("launch-ticket-resting")).toHaveClass(
        "invisible",
      );
      type("ABC");
      close();
      expect(screen.queryByTestId("launch-code-input")).toBeNull();
      expect(opener()).toHaveFocus();
    }
  });

  it("sends the code once, trimmed, and nothing when there is nothing typed", () => {
    const view = render(<LaunchAllowance />);
    fireEvent.click(opener());
    expect(screen.getByRole("button", { name: "فعّل" })).toBeDisabled();
    type("  PRIZE ");
    send();
    expect(state.redeem.mutate).toHaveBeenCalledWith(
      "PRIZE",
      expect.anything(),
    );
    state.redeem.isPending = true;
    view.rerender(<LaunchAllowance />);
    expect(screen.getByRole("button", { name: "لحظة…" })).toBeDisabled();
    fireEvent.submit(screen.getByTestId("launch-code-form"));
    expect(state.redeem.mutate).toHaveBeenCalledTimes(1);
  });

  it("says what was added, then rests on the new balance", () => {
    vi.useFakeTimers();
    const view = render(<LaunchAllowance />);
    const status = screen.getByRole("status");
    expect(status).toBeEmptyDOMElement();
    fireEvent.click(opener());
    type("PRIZE");
    Object.assign(state.redeem, { isSuccess: true, data: { tokens: 2 } });
    state.account = account(2);
    view.rerender(<LaunchAllowance />);
    expect(screen.getByRole("status")).toBe(status);
    expect(status).toHaveTextContent("انضافت مباراتين لرصيدك");
    expect(screen.queryByTestId("launch-code-input")).toBeNull();
    act(() => void vi.advanceTimersByTime(3_900));
    expect(status).toHaveTextContent("انضافت");
    act(() => void vi.advanceTimersByTime(200));
    view.rerender(<LaunchAllowance />);
    expect(status).toBeEmptyDOMElement();
    expect(screen.getByTestId("launch-ticket-resting")).not.toHaveClass(
      "invisible",
    );
    expect(screen.getByTestId("launch-allowance")).toHaveTextContent(
      "باقي لك مباراتين",
    );
    expect(opener()).toHaveFocus();
  });

  it("shows the server's sentence, keeps the code, and clears on editing", () => {
    const view = render(<LaunchAllowance />);
    fireEvent.click(opener());
    type("OLD");
    Object.assign(state.redeem, {
      isError: true,
      error: {
        isAxiosError: true,
        response: { data: { message: "الكود خلص" } },
      },
    });
    view.rerender(<LaunchAllowance />);
    expect(screen.getByRole("alert")).toHaveTextContent("الكود خلص");
    expect(input()).toHaveValue("OLD");
    expect(input()).toHaveAccessibleDescription("الكود خلص");
    expect(input()).toBeInvalid();
    type("OLD2");
    expect(screen.queryByRole("alert")).toBeNull();
    expect(input()).toHaveValue("OLD2");
  });

  it("keeps a guest's code in the tab, not the address, and signs them in", () => {
    signOut();
    render(<LaunchAllowance />);
    fireEvent.click(opener());
    type(" PRIZE ");
    send();
    expect(state.redeem.mutate).not.toHaveBeenCalled();
    expect(state.push).toHaveBeenCalledWith("/login");
    expect(window.sessionStorage.getItem(KEPT)).toBe("PRIZE");
    expect(window.sessionStorage.getItem("akwaan:post-auth-destination")).toBe(
      "/",
    );
  });

  it("hands the code back once signed in, and leaves the sending to them", () => {
    window.sessionStorage.setItem(KEPT, "PRIZE");
    signOut();
    const view = render(<LaunchAllowance />);
    expect(screen.queryByTestId("launch-code-input")).toBeNull();
    expect(window.sessionStorage.getItem(KEPT)).toBe("PRIZE");
    state.auth = { ...state.auth, isAuthenticated: true };
    view.rerender(<LaunchAllowance />);
    expect(input()).toHaveValue("PRIZE");
    expect(input()).toHaveFocus();
    expect(state.redeem.mutate).not.toHaveBeenCalled();
    expect(window.sessionStorage.getItem(KEPT)).toBeNull();
  });

  it("still leads to signing in where the browser refuses storage", () => {
    const refuse = () => {
      throw new Error("denied");
    };
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(refuse);
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(refuse);
    signOut();
    const view = render(<LaunchAllowance />);
    fireEvent.click(opener());
    type("PRIZE");
    send();
    expect(state.push).toHaveBeenCalledWith("/login");
    view.unmount();
    state.auth = { ...state.auth, isAuthenticated: true };
    render(<LaunchAllowance />);
    expect(opener()).toBeInTheDocument();
  });
});

describe("«إطلاق تجريبي» beside the logo", () => {
  it("shows while the launch runs, and not before the server says so", () => {
    state.catalogue = undefined;
    const view = render(<LaunchBadge />);
    expect(screen.queryByTestId("launch-badge")).toBeNull();
    state.catalogue = LAUNCH;
    view.rerender(<LaunchBadge />);
    expect(screen.getByTestId("launch-badge")).toHaveTextContent(
      "إطلاق تجريبي",
    );
    state.catalogue = { packs: [], selling: true };
    view.rerender(<LaunchBadge />);
    expect(screen.queryByTestId("launch-badge")).toBeNull();
  });

  it("lies flat on the dark header, as the ticket under it does", () => {
    state.catalogue = LAUNCH;
    render(
      <>
        <LaunchBadge />
        <LaunchAllowance />
      </>,
    );
    for (const id of ["launch-badge", "launch-ticket"]) {
      const { className } = screen.getByTestId(id);
      expect(className).toMatch(/bg-\[var\(--look-surface/);
      expect(className).not.toMatch(/shadow|rotate|(^| )border/);
    }
  });
});

describe("counting Matches out loud", () => {
  it("uses the spoken forms, with Western digits", () => {
    expect(spokenMatches(1)).toBe("مباراة وحدة");
    expect(spokenMatches(2)).toBe("مباراتين");
    expect(spokenMatches(3)).toBe("3 مباريات");
    expect(spokenMatches(12)).toBe("12 مباراة");
  });
});

describe("the «كلمنا» link", () => {
  it("opens a ready-written email to support", () => {
    const link = moreMatchesMailto("a@b.com");
    expect(link.startsWith("mailto:support@playakwaan.com?")).toBe(true);
    expect(decodeURIComponent(link)).toContain("أبغى مباريات زيادة في أكوان");
  });
});

describe("the closed beta on the home page", () => {
  beforeEach(() => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: true,
      user: { email: "a@b.com" },
    };
    state.account = undefined;
    state.catalogue = undefined;
  });

  it("tells a visitor play is by invitation, not that it is free", () => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: false,
      user: undefined,
    } as never;
    state.catalogue = { packs: [], selling: false, inviteOnly: true };
    render(<LaunchAllowance />);
    const strip = screen.getByTestId("launch-allowance");
    expect(strip).toHaveTextContent("التجربة الحالية بالدعوة");
    expect(strip).not.toHaveTextContent("3 مباريات");
  });

  it("shows a player the balance their code gave them", () => {
    state.account = { balance: 2, campaign: { open: true, inviteOnly: true } };
    render(<LaunchAllowance />);
    expect(screen.getByTestId("launch-allowance")).toHaveTextContent(
      "عندك مباراتين في رصيدك",
    );
  });

  it("asks a player with no code to enter one, or to ask for one", () => {
    state.account = { balance: 0, campaign: { open: true, inviteOnly: true } };
    render(<LaunchAllowance />);
    expect(screen.getByTestId("launch-allowance")).toHaveTextContent(
      "حط كود الدعوة",
    );
    expect(screen.getByTestId("launch-allowance-contact")).toHaveTextContent(
      "تبي كود؟ كلمنا",
    );
    fireEvent.click(screen.getByTestId("launch-allowance-code"));
    expect(screen.getByTestId("launch-code-input")).toBeInTheDocument();
  });
});
