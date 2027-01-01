import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import PictureCreditsPage from "@/app/picture-credits/page";
import { PICTURE_CREDITS } from "@/app/picture-credits/credits";

vi.mock("next/navigation", () => ({ usePathname: () => "/picture-credits" }));

describe("the picture credits", () => {
  it("names the author, the licence and the source of each picture", () => {
    render(<PictureCreditsPage />);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(
      "مصادر الصور",
    );
    expect(screen.getByRole("heading", { name: "القرد بانش" })).toBeVisible();
    expect(screen.getByText("Daiei Onoguchi")).toBeVisible();
    expect(screen.getByRole("link", { name: "CC BY-SA 4.0" })).toHaveAttribute(
      "href",
      "https://creativecommons.org/licenses/by-sa/4.0/",
    );
    expect(screen.getByRole("link", { name: "المصدر" })).toHaveAttribute(
      "href",
      "https://commons.wikimedia.org/wiki/File:Punch_the_Monkey_Ichikawa_City_Zoo_2026_3.png",
    );
  });

  it("has a full entry for every picture", () => {
    for (const credit of PICTURE_CREDITS) {
      expect(credit.name && credit.author && credit.licence.name).toBeTruthy();
      for (const url of [credit.licence.url, credit.sourceUrl])
        expect(new URL(url).protocol).toBe("https:");
    }
  });
});
