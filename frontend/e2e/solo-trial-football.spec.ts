import { expect, test, type Page } from "@playwright/test";
import { football1 } from "../src/features/solo-trial/packs/football-1";
import { look, tap } from "./solo-trial-helpers";
import { trialPlayer } from "./solo-trial-play";

/**
 * The football trial from the choice on `/try` to its result, on every phone
 * size it has to fit: once knowing everything, once never touching a question.
 *
 * `TRIAL_SHOTS=<folder>` also saves a picture of every screen.
 */

const SLOW = { timeout: 25_000 };
const { playClosest, playRyo, playTop5 } = trialPlayer(football1);

const PHONES = [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 430, height: 932 },
];

for (const viewport of PHONES) {
  for (const play of ["win", "late"] as const) {
    test(`football, ${play}, at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      test.setTimeout(600_000);
      await page.setViewportSize(viewport);
      await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
      await page.goto("/try");
      await look(page, `${play}-00-choose`);
      await tap(page, "كرة القدم");
      await expect(page.getByText("التحدي 1 من 3")).toBeVisible();
      await look(page, `${play}-01-brief`);
      await tap(page, "يلا");
      await playClosest(page, play);

      await expect(page.getByText("التحدي 2 من 3")).toBeVisible();
      await page.goto("/try/football-1");
      await expect(page.getByRole("button", { name: "كمّل" })).toBeVisible();
      await look(page, `${play}-02-resume`);
      await tap(page, "كمّل");
      await look(page, `${play}-03-brief`);
      await tap(page, "يلا");
      await playRyo(page, play);

      await expect(page.getByText("التحدي 3 من 3")).toBeVisible();
      await look(page, `${play}-04-brief`);
      await tap(page, "يلا");
      await playTop5(page, play);

      await expect(page.getByTestId("trial-score-total")).toContainText(
        play === "win" ? "110" : "0",
      );
      await look(page, `${play}-50-result`);
      if (play === "win") {
        await tap(page, "احفظ الصورة");
        await look(page, `${play}-51-card`);
      }
    });
  }
}

// Every other way a game can end: two challenges are already played, and the
// last one is played in each of the ways that go differently.
for (const [name, before, play, words, phones] of [
  ["lost-3", ["opponent", "opponent"], "give", "كنت ألعب بيد وحدة", [1]],
  ["lost-1", ["player", "opponent"], "slip", "قربت!", [0, 1, 2]],
  ["draw", ["player", null], "fill", "تعادل؟", [0, 1, 2]],
  ["won-1", ["player", "opponent"], "win", "حظ.", [1]],
] as const)
  for (const viewport of phones.map((at) => PHONES[at]!)) {
  test(`football, ${name}, after an earlier result, at ${viewport.width}`, async ({
    page,
  }) => {
    test.setTimeout(300_000);
    await page.setViewportSize(viewport);
    await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
    const save = {
      progress: before.map((winner) => ({ winner, points: 20, max: 40 })),
      first: {
        wins: { player: 1, opponent: 2 },
        winner: "opponent",
        score: 54,
        max: 110,
      },
    };
    await page.addInitScript(
      ([key, value]) => window.localStorage.setItem(key!, value!),
      [
        `akwaan:trial:${football1.id}:v${football1.version}`,
        JSON.stringify(save),
      ],
    );
    await page.goto("/try/football-1");
    await tap(page, "كمّل");
    await tap(page, "يلا");
    await playTop5(page, play);
    await expect(page.getByTestId("trial-taunt")).toContainText(words);
    await expect(page.getByText(/تنشر أول نتيجة لك: 54/)).toBeVisible();
    await look(page, `end-${name}`);
    const download = page.waitForEvent("download");
    await tap(page, "احفظ الصورة");
    const picture = await download;
    if (process.env.TRIAL_SHOTS)
      await picture.saveAs(`${process.env.TRIAL_SHOTS}/card-${name}.png`);
  });
}
