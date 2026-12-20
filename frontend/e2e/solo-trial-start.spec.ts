import { expect, test } from "@playwright/test";
import { look } from "./solo-trial-helpers";

/** `/try` itself: the two World cards, and one tap into each trial. */
const TRIALS = [
  ["الألعاب", "تذكّر اللون"],
  ["كرة القدم", "مين أقرب"],
] as const;

for (const viewport of [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 430, height: 932 },
])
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
