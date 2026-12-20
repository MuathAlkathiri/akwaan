import { expect, type Page } from "@playwright/test";
import type { Top5Card, TrialPack } from "../src/features/solo-trial/pack";
import {
  dealTop5,
  topFive,
  type Top5Action,
} from "../src/features/solo-trial/top5-rules";
import { look, tap } from "./solo-trial-helpers";

export type Play = "win" | "late";
const SLOW = { timeout: 25_000 };

/**
 * Plays a football-shaped pack (مين أقرب, اقرأ خصمك, أفضل 5) screen by screen,
 * looking at each one.
 */
export function trialPlayer(pack: TrialPack, prefix = "") {
  const [closest, ryo, top5] = pack.challenges;
  if (
    closest?.kind !== "closest" ||
    ryo?.kind !== "ryo" ||
    top5?.kind !== "top5"
  )
    throw new Error(`${pack.id} is not shaped like the football trial`);

  async function playClosest(page: Page, play: Play) {
    if (closest.kind !== "closest") return;
    for (const [index, round] of closest.rounds.entries()) {
      const name = `${play}-1${index}-${round.form}`;
      const pointer = page.getByRole("slider");
      if (round.form === "colour") {
        const { picture: shown } = round.item;
        const picture = shown
          ? page.getByAltText(shown.alt)
          : page.getByTestId("trial-drawing");
        await expect(picture).toBeVisible();
        await look(page, `${prefix}${name}-look`);
        await expect(pointer).toBeVisible(SLOW);
        if (shown) await expect(picture).toHaveCSS("filter", "grayscale(1)");
      }
      await expect(pointer).toBeVisible();
      await look(page, `${prefix}${name}-choose`);
      if (play === "win") {
        const answer =
          round.form === "colour" ? round.item.hue : round.item.answer;
        await pointer.fill(String(answer));
        await look(page, `${prefix}${name}-chosen`);
        await tap(page, round.form === "colour" ? "ثبّتها" : "ثبّت الرقم");
      }
      const next = page.getByRole("button", { name: "التالي" });
      await expect(next).toBeVisible(SLOW);
      await look(page, `${prefix}${name}-reveal`);
      await tap(page, next);
    }
  }

  async function playRyo(page: Page, play: Play) {
    if (ryo.kind !== "ryo") return;
    for (const [index, turn] of ryo.turns.entries()) {
      const { question } = turn;
      if (index === 1) {
        await expect(page.getByText("جاوب على السؤال.")).toBeVisible();
        await look(page, `${prefix}${play}-21-ryo-brief`);
        await tap(page, "يلا");
      }
      await expect(page.getByRole("heading").first()).toBeVisible();
      await look(page, `${prefix}${play}-2${index}-ryo`);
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
      await look(page, `${prefix}${play}-2${index}-ryo-reveal`);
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
      look(page, `${prefix}${play}-3${at}-top5-${what}`);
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
    await look(page, `${prefix}${play}-40-top5-turning`);
    await expect(page.getByText(/قراراتك الصح/)).toBeVisible(SLOW);
    await expect(page.getByTestId("trial-taunt")).toHaveCount(
      ["slip", "give"].includes(play) ? 1 : 0,
    );
    await look(page, `${prefix}${play}-41-top5-reveal`);
    await tap(page, "التالي");
  }

  return { playClosest, playRyo, playTop5 };
}
