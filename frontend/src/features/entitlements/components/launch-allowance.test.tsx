import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  auth: { isAdmin: false, isAuthenticated: true, user: { email: "a@b.com" } },
  account: undefined as unknown,
  catalogue: undefined as unknown,
}));

vi.mock("@/components/auth/auth-provider", () => ({
  useAuth: () => state.auth,
}));
vi.mock("../api/token-balance", () => ({
  useTokenAccount: () => ({ data: state.account }),
  useRedeemGiftCode: () => ({
    mutate: vi.fn(),
    reset: vi.fn(),
    isPending: false,
    isError: false,
    isSuccess: false,
  }),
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
  const CODE = "عندك كود؟ حطه هنا";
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

  it("offers a visitor the Match and the code field, through signing in", () => {
    state.auth = {
      isAdmin: false,
      isAuthenticated: false,
      user: null as never,
    };
    render(<LaunchAllowance />);
    expect(strip()).toHaveTextContent("عندك مباراة مجانية");
    const code = screen.getByRole("link", { name: CODE });
    expect(code).toHaveAttribute("href", "/login");
    code.addEventListener("click", (event) => event.preventDefault());
    fireEvent.click(code);
    expect(window.sessionStorage.getItem("akwaan:post-auth-destination")).toBe(
      "/?code=1",
    );
  });

  it("opens the code field by itself for a guest back from signing in, once", () => {
    window.history.replaceState(null, "", "/?code=1&from=x");
    state.account = player({ firstMatchFree: true });
    render(<LaunchAllowance />);
    expect(screen.getByTestId("gift-code-form")).toBeInTheDocument();
    expect(window.location.search).toBe("?from=x");
  });

  it("opens nothing for a guest who has not signed in yet", () => {
    window.history.replaceState(null, "", "/?code=1");
    state.auth = {
      isAdmin: false,
      isAuthenticated: false,
      user: null as never,
    };
    render(<LaunchAllowance />);
    expect(screen.queryByTestId("gift-code-form")).toBeNull();
    expect(window.location.search).toBe("?code=1");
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
        const dialog = screen.getByRole("dialog", { name: "حط كودك هنا" });
        expect(dialog).toContainElement(screen.getByTestId("gift-code-form"));
        // Neither place names a code or says what one gives.
        expect(document.body).not.toHaveTextContent(/BETA|زيادة|لفترة محدودة/);
        view.unmount();
      }
    },
  );

  it("keeps the form that redeemed a code open over the new balance", () => {
    state.account = player({});
    const view = render(<LaunchAllowance />);
    fireEvent.click(screen.getByTestId("launch-allowance-code"));
    state.account = player({ balance: 2, giftCodesRedeemed: ["PRIZE"] });
    view.rerender(<LaunchAllowance />);
    expect(strip()).toHaveTextContent("باقي لك مباراتين");
    expect(screen.getByTestId("gift-code-form")).toBeInTheDocument();
  });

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
    expect(screen.getByTestId("gift-code-form")).toBeInTheDocument();
  });
});
