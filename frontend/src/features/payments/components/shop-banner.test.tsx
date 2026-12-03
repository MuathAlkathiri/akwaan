import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { ShopBanner } from "./shop-banner";

describe("ShopBanner before sales open", () => {
  it("speaks of the invitation in the closed beta, not of free weekly Matches", () => {
    render(<ShopBanner state="free" inviteOnly />);
    expect(screen.getByText("التجربة الحالية بالدعوة")).toBeInTheDocument();
    expect(screen.queryByText(/ببلاش كل أسبوع/)).not.toBeInTheDocument();
  });

  it("keeps the launch-month copy when the beta switch is off", () => {
    render(<ShopBanner state="free" />);
    expect(screen.getByText("الشهر الأول علينا")).toBeInTheDocument();
  });
});
