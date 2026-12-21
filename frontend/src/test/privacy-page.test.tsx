import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/navigation", () => ({ usePathname: () => "/privacy" }));

import PrivacyPage from "@/app/privacy/page";

describe("privacy page, on players' voices", () => {
  it("says who hears a take, how long it is held, and that keeping it needs a yes", () => {
    const { container } = render(<PrivacyPage />);
    const text = container.textContent ?? "";
    expect(screen.getAllByText("التسجيلات الصوتية").length).toBeGreaterThan(0);
    expect(text).toContain("مزود خدمة ذكاء اصطناعي");
    expect(text).toContain("5 دقائق");
    expect(text).toContain("بموافقة صريحة");
    expect(text).toContain("18 سنة");
    // The old flat promise is no longer true of a voice its player shared.
    expect(text).not.toContain("ولا نشاركها لأغراض إعلانية.");
    expect(text).toContain("باستثناء التسجيل الصوتي الذي يوافق صاحبه صراحةً على نشره");
  });
});
