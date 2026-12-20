import { expect, test } from "@playwright/test";
import { look } from "./solo-trial-helpers";

/** `/try` itself: the two World cards, and one tap into each trial. */
const TRIALS = [
  ["الألعاب", "تذكّر اللون"],
  ["كرة القدم", "مين أقرب"],
] as const;

const PHONES = [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 430, height: 932 },
];

for (const viewport of PHONES)
  test(`the choice of trial, at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const [world, first] of TRIALS) {
      await page.goto("/try");
      const card = page.getByRole("button", { name: world, exact: true });
      await expect
        .poll(() =>
          card
            .locator("img")
            .evaluate((img: HTMLImageElement) => img.naturalWidth),
        )
        .toBe(480);
      await look(page, "start");
      await card.click();
      await expect(page.getByRole("heading")).toHaveText(first);
      await look(page, `start-${world === "الألعاب" ? "games" : "football"}`);
    }
  });

for (const viewport of PHONES)
  test(`the way home, at ${viewport.width}x${viewport.height}`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    for (const [path, name] of [
      ["/try", "home-start"],
      ["/try/games-1", "home-games"],
      ["/try/football-1", "home-football"],
    ] as const) {
      await page.goto(path);
      const home = page.getByRole("link", {
        name: "الصفحة الرئيسية",
        exact: true,
      });
      const logo = page.getByRole("link", { name: "أكوان، الصفحة الرئيسية" });
      await look(page, name);
      const button = (await home.boundingBox())!;
      const mark = (await logo.boundingBox())!;
      expect(button.height).toBeGreaterThanOrEqual(44);
      expect(mark.height).toBeGreaterThanOrEqual(44);
      // Centred, with air between the two.
      expect(
        Math.abs(mark.x + mark.width / 2 - viewport.width / 2),
      ).toBeLessThan(1);
      expect(button.x - (mark.x + mark.width)).toBeGreaterThanOrEqual(8);
      for (const link of [home, logo]) {
        await page.goto(path);
        // Past the moment a new screen ignores taps.
        await page.waitForTimeout(700);
        await link.click();
        await page.waitForURL((url) => url.pathname === "/");
      }
    }
  });

test("the cards keep their size and work without the pictures", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  const card = page.getByRole("button", { name: "كرة القدم", exact: true });
  await page.goto("/try");
  const before = await card.boundingBox();
  await page.route("**/try/worlds/**", (route) => route.abort());
  await page.goto("/try");
  await look(page, "start-no-pictures");
  expect(await card.boundingBox()).toEqual(before);
  await card.click();
  await expect(page.getByRole("heading")).toHaveText("مين أقرب");
});
