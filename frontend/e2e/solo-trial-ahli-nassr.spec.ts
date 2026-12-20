import { expect, test } from "@playwright/test";
import { ahliNassr1 } from "../src/features/solo-trial/packs/ahli-nassr-1";
import { isSuperCupDay } from "../src/features/solo-trial/packs/super-cup-2026";
import { look, tap } from "./solo-trial-helpers";
import { trialPlayer } from "./solo-trial-play";

/**
 * The Super Cup trial through its own address, which works on any day: once
 * knowing everything, once never touching a question.
 */
const SLOW = { timeout: 25_000 };
const { playClosest, playRyo, playTop5 } = trialPlayer(ahliNassr1, "an-");

for (const play of ["win", "late"] as const)
  test(`ahli and nassr, ${play}, at 390x844`, async ({ page }) => {
    test.setTimeout(600_000);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
    await page.goto("/try/ahli-nassr-1");
    await look(page, `an-${play}-00-intro`);
    await tap(page, "ابدأ");
    await look(page, `an-${play}-01-brief`);
    await tap(page, "يلا");
    await playClosest(page, play);
    await expect(page.getByText("التحدي 2 من 3")).toBeVisible(SLOW);
    await look(page, `an-${play}-03-brief`);
    await tap(page, "يلا");
    await playRyo(page, play);
    await expect(page.getByText("التحدي 3 من 3")).toBeVisible(SLOW);
    await look(page, `an-${play}-04-brief`);
    await tap(page, "يلا");
    await playTop5(page, play);
    await expect(page.getByTestId("trial-score-total")).toContainText(
      play === "win" ? "110" : "0",
    );
    await expect(page.getByText("بالأهلي أو النصر")).toBeVisible();
    await look(page, `an-${play}-50-result`);
  });

test("/try shows the card the server's clock says", async ({ page }) => {
  test.skip(isSuperCupDay(new Date()), "the final is on: the card is swapped");
  await page.goto("/try");
  const card = (name: string) => page.getByRole("button", { name, exact: true });
  await expect(card("كرة القدم")).toBeVisible();
  await expect(card("الأهلي والنصر")).toHaveCount(0);
});
