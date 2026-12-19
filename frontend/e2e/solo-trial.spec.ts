import { expect, test, type Locator, type Page } from "@playwright/test";
import type { TrialQuestion } from "../src/features/solo-trial/pack";
import { games1 } from "../src/features/solo-trial/packs/games-1";

/**
 * The solo trial played by hand, start to finish, on the two phone sizes it has
 * to fit. The backend is unreachable throughout: the trial never needs it.
 *
 * `TRIAL_SHOTS=<folder>` also saves a picture of every screen.
 */

const [colour, ryo, race] = games1.challenges;
if (colour.kind !== "colour" || ryo.kind !== "ryo" || race.kind !== "race")
  throw new Error("games-1 changed its challenges; so must this spec");

/**
 * Everything on screen is inside the screen, nothing covers anything else and
 * nothing needs scrolling.
 */
async function look(page: Page, name: string) {
  // Past the stamp's entrance.
  await page.waitForTimeout(700);
  const outside = await page.evaluate(() => {
    const { innerWidth: width, innerHeight: height } = window;
    const problems: string[] = [];
    for (const node of document.querySelectorAll<HTMLElement>(
      "[data-testid=app-main] *",
    )) {
      if (node.closest("svg, [aria-hidden=true], .sr-only, audio")) continue;
      const box = node.getBoundingClientRect();
      if (box.width < 2 || box.height < 2) continue;
      const leaf =
        node.matches("button, a, input, img") ||
        [...node.childNodes].some(
          (child) => child.nodeType === 3 && child.textContent?.trim(),
        );
      if (
        leaf &&
        (box.top < -1 ||
          box.left < -1 ||
          box.bottom > height + 1 ||
          box.right > width + 1)
      )
        problems.push(`outside: ${node.textContent?.slice(0, 40)}`);
      else if (leaf) {
        for (const y of [box.top + 3, box.bottom - 3]) {
          const top = document.elementFromPoint(box.left + box.width / 2, y);
          // Lines of one paragraph may share a pixel or two.
          const block = node.closest("h1, h2, p, button, li") ?? node;
          if (top && !top.contains(node) && !block.contains(top))
            problems.push(`covered: ${node.textContent?.slice(0, 40)}`);
        }
      }
      if (
        node.scrollHeight > node.clientHeight + 2 &&
        /auto|scroll/.test(getComputedStyle(node).overflowY)
      )
        problems.push(`scrolls: ${node.textContent?.slice(0, 40)}`);
    }
    if (document.documentElement.scrollHeight > height + 1)
      problems.push("the page scrolls");
    return problems;
  });
  if (process.env.TRIAL_SHOTS) {
    const { width } = page.viewportSize()!;
    await page.screenshot({
      path: `${process.env.TRIAL_SHOTS}/${width}-${name}.png`,
    });
  }
  expect.soft(outside, `${name} fits`).toEqual([]);
}

/** A tap by someone who has seen the screen: the trial drops a double tap. */
async function tap(page: Page, target: string | RegExp | Locator) {
  const button =
    typeof target === "string" || target instanceof RegExp
      ? page.getByRole("button", { name: target })
      : target;
  await expect(button).toBeVisible({ timeout: 30_000 });
  await page.waitForTimeout(400);
  await button.click();
}

const right = (question: TrialQuestion) =>
  question.options.find((entry) => entry.id === question.correctOptionId)!;

async function playColour(page: Page) {
  if (colour.kind !== "colour") return;
  for (const [index, item] of colour.items.entries()) {
    const picture = page.getByAltText(item.picture!.alt);
    await expect(picture).toBeVisible();
    await look(page, `1${index}-colour-look`);
    const pointer = page.getByRole("slider");
    await pointer.fill(String(item.hue), { timeout: 10_000 });
    await expect(picture).toHaveCSS("filter", "grayscale(1)");
    await look(page, `1${index}-colour-choose`);
    await tap(page, "ثبّتها");
    await expect(picture).toHaveCSS("filter", "none");
    await look(page, `1${index}-colour-reveal`);
    await tap(page, "التالي");
  }
}

async function playRyo(page: Page) {
  if (ryo.kind !== "ryo") return;
  for (const [index, turn] of ryo.turns.entries()) {
    if (index === 1) {
      await expect(page.getByText(/جوابه مخفي عنك/)).toBeVisible();
      await look(page, "21-ryo-brief-read");
      await tap(page, "يلا");
    }
    await expect(page.getByText(turn.question.prompt)).toBeVisible();
    await look(page, `2${index}-ryo-${turn.by}`);
    if (turn.by === "player") {
      await tap(page, right(turn.question).label);
    } else {
      const truth = turn.opponentOptionId === turn.question.correctOptionId;
      await tap(page, truth ? /متأكد منه/ : /شاك فيه/);
    }
    await look(page, `2${index}-ryo-reveal`);
    await tap(page, "التالي");
  }
}

async function playRace(page: Page) {
  if (race.kind !== "race") return;
  for (const [index, turn] of race.turns.entries()) {
    const begin = page.getByRole("button", { name: /^(اختر المستوى|دورك)$/ });
    await expect(begin).toBeVisible({ timeout: 30_000 });
    if (index === race.turns.length - 1) {
      await expect(page.getByText("آخر دور!")).toBeVisible();
      await look(page, "35-race-last-turn");
    }
    await tap(page, begin);
    if (index === 0) await look(page, "31-race-level");
    await tap(page, page.getByTestId("marhala-difficulty-hard"));

    const asked = turn.questions.hard;
    const option = page.getByTestId(/^marhala-option-/).first();
    // A clip waits for a tap; a file that will not load offers another try and
    // then gives way to its text alternate.
    await expect(async () => {
      for (const name of ["شغّل الصوت", "حاول مرة ثانية"]) {
        const button = page.getByRole("button", { name });
        if (await button.isVisible()) {
          if (index === 0) await look(page, "32-race-media");
          await button.click({ timeout: 1_000 });
        }
      }
      await expect(option).toBeEnabled({ timeout: 1_000 });
    }).toPass({ timeout: 40_000 });
    await look(page, `33-race-question-${index}`);
    const shown = (await page.getByText(asked.prompt).isVisible())
      ? asked
      : asked.alternate!;
    await tap(page, page.getByTestId(`marhala-option-${right(shown).id}`));
    if (index === 0) await look(page, "34-race-throw");
    await tap(page, "ارم النرد");
    if (index === 0) await look(page, "35-race-rolled");
  }
  const next = page.getByRole("button", { name: "شوف النتيجة" });
  await expect(next).toBeVisible({ timeout: 30_000 });
  await look(page, "36-race-end");
  await next.click();
}

test.describe("the solo trial", () => {
  test("a double tap never reaches the next screen", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
    await page.goto("/try");
    const start = page.getByRole("button", { name: "ابدأ" });
    await expect(start).toBeVisible();
    await page.waitForTimeout(1_000);
    await start.dblclick();
    await page.waitForTimeout(600);
    await expect(page.getByText("التحدي 1 من 3")).toBeVisible();
  });

  // The full run plays the hard questions; this one meets every picture.
  for (const height of [844, 640]) {
    test(`every picture question fits ${height} high`, async ({ page }) => {
      test.setTimeout(180_000);
      if (race.kind !== "race") return;
      await page.setViewportSize({ width: height > 700 ? 390 : 360, height });
      await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
      const done = { winner: "player", points: 25, max: 30 };
      for (const level of ["easy", "medium", "hard"] as const) {
        await page.goto("/try");
        await page.evaluate(
          ([key, value]) => window.localStorage.setItem(key!, value!),
          [
            `akwaan:trial:${games1.id}:v${games1.version}`,
            JSON.stringify({ progress: [done, done], first: null }),
          ],
        );
        await page.reload();
        await tap(page, "كمّل");
        await tap(page, "يلا");
        for (const [index, turn] of race.turns.entries()) {
          await tap(page, /^(اختر المستوى|دورك)$/);
          await tap(page, page.getByTestId(`marhala-difficulty-${level}`));
          const asked = turn.questions[level];
          const wrong = asked.options.find(
            (option) => option.id !== asked.correctOptionId,
          )!;
          const answer = page.getByTestId(`marhala-option-${wrong.id}`);
          await expect(answer).toBeEnabled({ timeout: 15_000 });
          if (asked.media?.type === "image") {
            await expect(page.getByAltText(asked.media.alt)).toBeVisible();
            await look(page, `50-media-${index}-${level}`);
          }
          await tap(page, answer);
          await tap(page, "التالي");
        }
      }
    });
  }

  // The pack's four questions meet every way a read and an answer can go.
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 360, height: 640 },
    { width: 1440, height: 900 },
  ]) {
    for (const play of ["right", "wrong", "late"] as const) {
      test(`every ${play} reading reveal fits ${viewport.width}x${viewport.height}`, async ({
        page,
      }) => {
        test.setTimeout(180_000);
        if (ryo.kind !== "ryo") return;
        await page.setViewportSize(viewport);
        await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
        const done = { winner: "player", points: 25, max: 30 };
        await page.goto("/try");
        await page.evaluate(
          ([key, value]) => window.localStorage.setItem(key!, value!),
          [
            `akwaan:trial:${games1.id}:v${games1.version}`,
            JSON.stringify({ progress: [done], first: null }),
          ],
        );
        await page.reload();
        await tap(page, "كمّل");
        await look(page, `70-${play}-brief`);
        await tap(page, "يلا");
        for (const [index, turn] of ryo.turns.entries()) {
          if (index === 1) await tap(page, "يلا");
          await expect(page.getByText(turn.question.prompt)).toBeVisible();
          if (play !== "late") {
            if (turn.by === "player") {
              const wrong = turn.question.options.find(
                ({ id }) => id !== turn.question.correctOptionId,
              )!;
              await tap(
                page,
                (play === "right" ? right(turn.question) : wrong).label,
              );
            } else {
              const truth =
                turn.opponentOptionId === turn.question.correctOptionId;
              await tap(
                page,
                truth === (play === "right") ? /متأكد منه/ : /شاك فيه/,
              );
            }
          }
          await expect(page.getByTestId("trial-why")).toBeVisible({
            timeout: 25_000,
          });
          await look(page, `7${index}-${play}`);
          await tap(page, "التالي");
        }
      });
    }
  }

  // The turns run out: once ahead, once behind. The second is a replay, whose
  // result screen has one line more.
  for (const viewport of [
    { width: 390, height: 844 },
    { width: 360, height: 640 },
    { width: 1440, height: 900 },
  ]) {
    for (const ahead of [true, false]) {
      test(`the stage ends ${ahead ? "ahead" : "behind"} at ${viewport.width}x${viewport.height}`, async ({
        page,
      }) => {
        test.setTimeout(120_000);
        if (race.kind !== "race") return;
        const name = ahead ? "ahead" : "behind";
        await page.setViewportSize(viewport);
        await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
        const won = { winner: "player", points: 25, max: 30 };
        const draw = { winner: null, points: 20, max: 30 };
        const lost = { winner: "opponent", points: 10, max: 40 };
        const first = {
          wins: { player: 2, opponent: 1 },
          winner: "player",
          score: 67,
          max: 100,
        };
        await page.goto("/try");
        await page.evaluate(
          ([key, value]) => window.localStorage.setItem(key!, value!),
          [
            `akwaan:trial:${games1.id}:v${games1.version}`,
            JSON.stringify({
              progress: [ahead ? won : draw, lost],
              first: ahead ? null : first,
            }),
          ],
        );
        await page.reload();
        await tap(page, "كمّل");
        await tap(page, "يلا");
        await look(page, `80-${name}-first-board`);
        for (const [index, turn] of race.turns.entries()) {
          const right = ahead && index < 2;
          await tap(page, /^(اختر المستوى|دورك)$/);
          const level = right ? "hard" : "easy";
          await tap(page, page.getByTestId(`marhala-difficulty-${level}`));
          const asked = turn.questions[level];
          const option = asked.options.find(
            ({ id }) => (id === asked.correctOptionId) === right,
          )!;
          const answer = page.getByTestId(`marhala-option-${option.id}`);
          await expect(answer).toBeEnabled({ timeout: 15_000 });
          await tap(page, answer);
          await tap(page, right ? "ارم النرد" : "التالي");
        }
        const done = page.getByRole("button", { name: "شوف النتيجة" });
        await expect(done).toBeVisible({ timeout: 30_000 });
        await expect(page.getByText("خلصت الأدوار الثلاثة!")).toBeVisible();
        await look(page, `81-${name}-end`);
        await done.click();
        await expect(page.getByTestId("trial-score-total")).toBeVisible();
        await look(page, `82-${name}-result`);
        await page.waitForTimeout(400);
        await page
          .getByRole("link", { name: "أكوان، الصفحة الرئيسية" })
          .click();
        await expect(page).toHaveURL(/:\d+\/$/);
      });
    }
  }

  test("a colour picture that will not load gives way to a drawing", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await page.setViewportSize({ width: 360, height: 640 });
    await page.route(/\/trial-counters|:3000\/|\/colour-/, (route) =>
      route.abort(),
    );
    await page.goto("/try");
    await tap(page, "ابدأ");
    await tap(page, "يلا");
    for (const [index, item] of colour.items.entries()) {
      const again = page.getByRole("button", { name: "حاول مرة ثانية" });
      await expect(again).toBeVisible();
      if (index === 0) await look(page, "60-colour-failed");
      await tap(page, again);
      const drawn = item.alternate!;
      await expect(page.getByTestId("trial-drawing")).toBeVisible();
      await page
        .getByRole("slider")
        .fill(String(drawn.hue), { timeout: 10_000 });
      await expect(page.getByText(drawn.prompt)).toBeVisible();
      await look(page, `6${index}-colour-drawn`);
      await tap(page, "ثبّتها");
      await expect(page.getByText("جبت 10 من 10")).toBeVisible();
      await tap(page, "التالي");
    }
    await expect(page.getByText("التحدي 2 من 3")).toBeVisible();
  });

  for (const viewport of [
    { width: 390, height: 844 },
    { width: 360, height: 640 },
  ]) {
    test(`a perfect run at ${viewport.width}x${viewport.height}`, async ({
      page,
    }) => {
      test.setTimeout(180_000);
      await page.setViewportSize(viewport);
      await page.route(/\/trial-counters|:3000\//, (route) => route.abort());
      await page.goto("/try?from=x");
      await expect(
        page.getByRole("heading", { name: "تقدر على مقمق؟" }),
      ).toBeVisible();
      await look(page, "00-intro");

      await tap(page, "ابدأ");
      await look(page, "01-brief-colour");
      await tap(page, "يلا");
      await playColour(page);

      await expect(page.getByText("التحدي 2 من 3")).toBeVisible();
      await page.reload();
      await expect(page.getByRole("button", { name: "كمّل" })).toBeVisible();
      await look(page, "02-intro-resume");
      await tap(page, "كمّل");
      await look(page, "03-brief-ryo");
      await tap(page, "يلا");
      await playRyo(page);

      await expect(page.getByText("التحدي 3 من 3")).toBeVisible();
      await look(page, "04-brief-race");
      await tap(page, "يلا");
      await look(page, "30-race-board");
      await playRace(page);

      await expect(page.getByRole("heading")).toHaveText("غلبت مقمق 3-0", {
        timeout: 30_000,
      });
      await expect(page.getByTestId("trial-score-total")).toContainText("100");
      await look(page, "40-result");
      await tap(page, "احفظ الصورة");
      await look(page, "42-result-saved");
      await tap(page, "رجوع");
      await page.waitForTimeout(400);
      await page.getByRole("link", { name: "العب أكوان مع أصحابك" }).click();
      await expect(page).toHaveURL(/:\d+\/$/);
    });
  }
});
