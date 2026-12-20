import { expect, test, type Page } from "@playwright/test";
import { football1 } from "../src/features/solo-trial/packs/football-1";
import { topFive } from "../src/features/solo-trial/top5-rules";
import { look, tap } from "./solo-trial-helpers";

/**
 * The football trial from the choice on `/try` to its result, on every phone
 * size it has to fit: once knowing everything, once never touching a question.
 *
 * `TRIAL_SHOTS=<folder>` also saves a picture of every screen.
 */

const [closest, ryo, top5] = football1.challenges;
if (closest.kind !== "closest" || ryo.kind !== "ryo" || top5.kind !== "top5")
  throw new Error("football-1 changed its challenges; so must this spec");

type Play = "win" | "late";
const SLOW = { timeout: 25_000 };

async function playClosest(page: Page, play: Play) {
  if (closest.kind !== "closest") return;
  for (const [index, round] of closest.rounds.entries()) {
    const name = `${play}-1${index}-${round.form}`;
    const pointer = page.getByRole("slider");
    if (round.form === "colour") {
      const picture = page.getByAltText(round.item.picture!.alt);
      await expect(picture).toBeVisible();
      await look(page, `${name}-look`);
      await expect(pointer).toBeVisible(SLOW);
      await expect(picture).toHaveCSS("filter", "grayscale(1)");
    }
    await expect(pointer).toBeVisible();
    await look(page, `${name}-choose`);
    if (play === "win") {
      const answer =
        round.form === "colour" ? round.item.hue : round.item.answer;
      await pointer.fill(String(answer));
      await look(page, `${name}-chosen`);
      await tap(page, round.form === "colour" ? "ثبّتها" : "ثبّت الرقم");
    }
    const next = page.getByRole("button", { name: "التالي" });
    await expect(next).toBeVisible(SLOW);
    await look(page, `${name}-reveal`);
    await tap(page, next);
  }
}

async function playRyo(page: Page, play: Play) {
  if (ryo.kind !== "ryo") return;
  for (const [index, turn] of ryo.turns.entries()) {
    const { question } = turn;
    if (index === 1) {
      await expect(page.getByText("جاوب على السؤال.")).toBeVisible();
      await look(page, `${play}-21-ryo-brief`);
      await tap(page, "يلا");
    }
    await expect(page.getByRole("heading").first()).toBeVisible();
    await look(page, `${play}-2${index}-ryo`);
    if (play === "win") {
      if (turn.by === "player") {
        const right = question.options.find(
          ({ id }) => id === question.correctOptionId,
        )!;
        await tap(page, right.label);
      } else {
        const truth = turn.opponentOptionId === question.correctOptionId;
        await tap(page, truth ? /متأكد منه/ : /شاك فيه/);
      }
    }
    await expect(page.getByTestId("trial-why")).toBeVisible(SLOW);
    await look(page, `${play}-2${index}-ryo-reveal`);
    await tap(page, "التالي");
  }
}

async function playTop5(page: Page, play: Play) {
  if (top5.kind !== "top5") return;
  const five = topFive(top5.cards);
  for (let at = 0; at < top5.cards.length; at += 2) {
    const card = top5.cards[at]!;
    await expect(page.getByTestId("top5-current-card")).toHaveText(card.name, {
      timeout: 15_000,
    });
    await expect(page.getByTestId("top5-keep")).toBeVisible(SLOW);
    if (at < 2 || at === 8) await look(page, `${play}-3${at}-top5-decide`);
    if (play === "win")
      await tap(
        page,
        page.getByTestId(five.includes(card) ? "top5-keep" : "top5-give"),
      );
    const status = page.getByRole("status");
    await expect(status).toBeVisible(SLOW);
    await look(page, `${play}-3${at}-top5-mine`);
    await expect(status).toContainText("يفكر");
    if (at === 0) await look(page, `${play}-30-top5-thinking`);
    await expect(status).toContainText(/دسّها عليك|احتفظ فيها/);
    await look(page, `${play}-3${at + 1}-top5-theirs`);
  }
  await expect(page.getByTestId("trial-top5-reveal")).toBeVisible();
  await page.waitForTimeout(1_800);
  await look(page, `${play}-40-top5-turning`);
  await expect(page.getByText(/قراراتك الصح/)).toBeVisible(SLOW);
  await look(page, `${play}-41-top5-reveal`);
  await tap(page, "التالي");
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 360, height: 640 },
  { width: 430, height: 932 },
]) {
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

// Every other way a game can end, on the shortest phone: two challenges are
// already played, and the last one is won by keeping or lost by giving away.
for (const [name, before, last, words] of [
  ["lost-3", ["opponent", "opponent"], "give", "كنت ألعب بيد وحدة"],
  ["lost-1", ["player", "opponent"], "give", "قربت!"],
  ["draw", ["player", null], "give", "تعادل؟"],
  ["won-1", ["player", "opponent"], "keep", "حظ."],
] as const) {
  test(`football, ${name}, after an earlier result`, async ({ page }) => {
    test.setTimeout(300_000);
    await page.setViewportSize({ width: 360, height: 640 });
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
    if (top5.kind !== "top5") return;
    for (let at = 0; at < top5.cards.length; at += 2) {
      await expect(page.getByTestId("top5-current-card")).toHaveText(
        top5.cards[at]!.name,
        { timeout: 15_000 },
      );
      await tap(page, page.getByTestId(`top5-${last}`));
    }
    await expect(page.getByText(/قراراتك الصح/)).toBeVisible(SLOW);
    await tap(page, "التالي");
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
