import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/privacy" }));

import PrivacyPage from "@/app/privacy/page";

describe("privacy page, on players' voices", () => {
  it("says who hears a take, how long it is held, and the one case it is kept", () => {
    const { container } = render(<PrivacyPage />);
    const text = container.textContent ?? "";
    expect(screen.getAllByText("التسجيلات الصوتية").length).toBeGreaterThan(0);
    expect(text).toContain("مزود خدمة ذكاء اصطناعي");
    expect(text).toContain("5 دقائق");
    expect(text).toContain("جلسات يديرها فريق أكوان بنفسه، وبعلم المشاركين فيها");
    // Nobody is asked, and nothing of a player's is shared for advertising.
    expect(text).not.toMatch(/بموافقة|18 سنة|باستثناء/);
    expect(text).toContain("ولا نشاركها لأغراض إعلانية.");
  });
});
