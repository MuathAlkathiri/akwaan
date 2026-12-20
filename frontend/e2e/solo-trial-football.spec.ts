import { expect, test, type Page } from "@playwright/test";
import { football1 } from "../src/features/solo-trial/packs/football-1";
import {
  dealTop5,
  topFive,
  type Top5Action,
  type Top5Card,
} from "../src/features/solo-trial/top5-rules";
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

/** Ways to play «أفضل 5»; `null` lets the time run out. */
const TOP5_PLAYS: Record<
  string,
  (card: Top5Card, turn: number) => Top5Action | null
> = {
  win: (card) =>
    top5.kind === "top5" && topFive(top5.cards).includes(card)
      ? "keep"
      : "give",
  late: () => null,
  // Full after three cards and the two that were slipped.
  fill: () => "keep",
  give: () => "give",
  // Three real names to the opponent, by hand.
  slip: (_card, turn) => (turn === 0 ? "keep" : "give"),
};

async function playTop5(page: Page, play: string) {
  if (top5.kind !== "top5") return;
  const { cards } = top5;
  const shown = page.getByTestId("top5-current-card");
  const status = page.getByRole("status");
  const choices: (Top5Action | null)[] = [];
  const shot = (at: number, what: string) =>
    look(page, `${play}-3${at}-top5-${what}`);
  for (;;) {
    const at = dealTop5(cards, choices).length;
    if (at === cards.length) break;
    const card = cards[at]!;
    await expect(page.getByTestId("top5-keep")).toBeVisible(SLOW);
    await expect(shown).toHaveText(card.name);
    await shot(at, "decide");
    const choice = TOP5_PLAYS[play]!(card, choices.length);
    if (choice) await tap(page, page.getByTestId(`top5-${choice}`));
    choices.push(choice);
    await expect(status).toBeVisible(SLOW);
    await shot(at, "mine");
    for (const [index, next] of dealTop5(cards, choices).entries()) {
      if (index <= at) continue;
      await expect(shown).toHaveText(next.name, SLOW);
      if (!next.auto) await expect(status).not.toContainText("يفكر", SLOW);
      await expect(status).toContainText(
        next.auto ? "امتلأت" : /دسّها عليك|احتفظ فيها/,
      );
      await shot(index, next.auto ? "auto" : "theirs");
    }
  }
  await expect(page.getByTestId("trial-top5-reveal")).toBeVisible(SLOW);
  await expect(page.getByTestId("trial-taunt")).toHaveCount(0);
  await page.waitForTimeout(1_800);
  await look(page, `${play}-40-top5-turning`);
  await expect(page.getByText(/قراراتك الصح/)).toBeVisible(SLOW);
  await expect(page.getByTestId("trial-taunt")).toHaveCount(
    ["slip", "give"].includes(play) ? 1 : 0,
  );
  await look(page, `${play}-41-top5-reveal`);
  await tap(page, "التالي");
}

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
