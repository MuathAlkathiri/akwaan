import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopBanner } from "./shop-banner";

describe("ShopBanner before sales open", () => {
  it("speaks of the invitation in the closed beta, not of free weekly Matches", () => {
    render(<ShopBanner state="free" inviteOnly />);
    expect(screen.getByText("التجربة الحالية بالدعوة")).toBeInTheDocument();
    expect(screen.queryByText(/ببلاش كل أسبوع/)).not.toBeInTheDocument();
  });

  it("says the week's number as the server has it", () => {
    render(<ShopBanner state="free" weeklyFreeMatches={2} />);
    expect(screen.getByText("الشهر الأول علينا")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent(
      "مباراتين ببلاش كل أسبوع",
    );
  });

  it.each([0, undefined])(
    "promises only the first Match when the weekly number is %s",
    (weeklyFreeMatches) => {
      render(
        <ShopBanner
          state="free"
          freeUntil="31 ديسمبر"
          weeklyFreeMatches={weeklyFreeMatches}
        />,
      );
      const banner = screen.getByRole("status");
      expect(banner).toHaveTextContent("أول مباراة علينا");
      expect(banner).not.toHaveTextContent(/أسبوع|الخميس|الشهر|ديسمبر/);
    },
  );
});
