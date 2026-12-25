import { createElement } from "react";
import { TeamCharacter } from "@/components/look/look-character";
import {
  CHARACTER_RATIO,
  CROWN,
  GLOW,
  GOLD,
  HEIGHT,
  LOOK,
  WIDTH,
  characterImage,
  drawGround,
  drawHeadline,
  fitFont,
  fitted,
  loadImage,
  lookFamily,
  playFamily,
  putText,
  roundedRect,
  svgUrl,
} from "@/features/live-game-session/match/result-card-image";
import { artDocument } from "@/features/live-game-session/match/match-end-titles";
import type { TrialResult } from "./rules";
import { resultTaunt } from "./taunts";

/**
 * What a player sends out after the trial: one line, and a picture in the Match
 * card's style. Neither holds a question, an answer or anything of a game's.
 */

export function trialShareText(
  result: TrialResult,
  opponentName: string,
): string {
  const { player, opponent } = result.wins;
  if (result.winner === "player")
    return `غلبت ${opponentName} ${player}-${opponent} ويقول إنه حظ. وريني حظك أنت.`;
  if (result.winner === "opponent")
    return `${opponentName} غلبني ${opponent}-${player} ويقول محد من أصحابي يقدر عليه. وروه.`;
  return `تعادلت مع ${opponentName} ويقول كان يسخّن. مين يكسره؟`;
}

/** The 4:5 (1080×1350) picture, or `null` where the browser cannot draw one. */
export async function renderTrialCardPng({
  result,
  opponentName,
  siteLabel,
}: {
  result: TrialResult;
  opponentName: string;
  siteLabel: string;
}): Promise<Blob | null> {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const body = playFamily();
  const titles = lookFamily("--font-lalezar");
  const numbers = lookFamily("--font-changa");
  try {
    await Promise.all([
      document.fonts?.load(`700 40px ${body}`, "أكوان 0123"),
      document.fonts?.load(`400 40px ${titles}`, "أكوان"),
      document.fonts?.load(`800 40px ${numbers}`, "0123"),
    ]);
  } catch {
    // Drawn in whatever face the browser has.
  }
  // The player on the right, as everywhere in the trial.
  const sides = [
    { side: "player", slot: "1", name: "أنا", cx: 768 },
    { side: "opponent", slot: "2", name: opponentName, cx: 312 },
  ] as const;
  const { winner } = result;
  const [logo, crown, figures] = await Promise.all([
    loadImage("/brand/logo-header.svg"),
    loadImage(
      svgUrl(artDocument(CROWN.split(GOLD).join(LOOK.gold), "0 0 92 66")),
    ),
    Promise.all(
      sides.map(({ side, slot }) =>
        characterImage(
          createElement(TeamCharacter, {
            slot,
            pose: !winner ? "stand" : side === winner ? "cheer" : "sad",
          }),
          slot,
        ),
      ),
    ),
  ]);

  drawGround(ctx, GLOW[!winner ? "tie" : winner === "player" ? "1" : "2"]);
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";
  if (logo) ctx.drawImage(logo, 452, 34, 176, 107);
  drawHeadline(
    ctx,
    winner === "player"
      ? `غلبت ${opponentName}!`
      : winner === "opponent"
        ? `${opponentName} غلبني!`
        : `تعادلت مع ${opponentName}!`,
    212,
    titles,
  );

  // The two characters over the challenges each of them took.
  const floor = 684;
  sides.forEach(({ side, slot, name, cx }, index) => {
    const won = side === winner;
    const height = !winner ? 330 : won ? 344 : 280;
    const width = height * CHARACTER_RATIO;
    ctx.beginPath();
    ctx.ellipse(cx, floor, width * 0.32, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fill();
    const figure = figures[index];
    if (figure)
      ctx.drawImage(figure, cx - width / 2, floor - height, width, height);
    if (crown && won) {
      // On the head itself: over the robot's one antenna, between the alien's.
      const lift = slot === "1" ? 6 : 34;
      ctx.drawImage(crown, cx - 62, floor - height - lift, 124, 89);
    }
    ctx.textAlign = "center";
    fitted(ctx, String(result.wins[side]), cx, 756, {
      size: 124,
      weight: 800,
      family: numbers,
      maxWidth: 380,
      fill: won ? LOOK.gold : LOOK.cream,
    });
    fitted(ctx, name, cx, 842, {
      size: 48,
      family: titles,
      maxWidth: 380,
      fill: LOOK.cream,
      min: 26,
    });
  });

  // The number friends compare, on its own cream card, with what the opponent
  // has to say about it.
  const top = 892;
  roundedRect(ctx, 48, top, 984, 290, 44);
  ctx.fillStyle = LOOK.cream;
  ctx.fill();
  const score = String(result.score);
  const outOf = ` من ${result.max}`;
  ctx.font = `800 146px ${numbers}`;
  const scoreWidth = ctx.measureText(score).width;
  ctx.font = `400 62px ${titles}`;
  const start = (WIDTH + scoreWidth + ctx.measureText(outOf).width) / 2;
  ctx.textAlign = "right";
  ctx.fillStyle = LOOK.ink;
  putText(ctx, "fillText", outOf, start - scoreWidth, top + 104);
  ctx.font = `800 146px ${numbers}`;
  putText(ctx, "fillText", score, start, top + 92);

  const taunt = `«${resultTaunt(result)}»`;
  fitFont(ctx, taunt, 700, 44, body, 860, 28);
  const bubbleWidth = Math.min(860, ctx.measureText(taunt).width) + 64;
  roundedRect(ctx, (WIDTH - bubbleWidth) / 2, top + 182, bubbleWidth, 80, 30);
  ctx.fillStyle = "#E4DDF7";
  ctx.fill();
  ctx.textAlign = "center";
  ctx.fillStyle = LOOK.ink;
  putText(ctx, "fillText", taunt, WIDTH / 2, top + 222, 860);

  // «تقدر عليه؟ playakwaan.com/try»
  const footY = 1262;
  ctx.font = `400 52px ${titles}`;
  const lead = "تقدر عليه؟ ";
  const leadWidth = ctx.measureText(lead).width;
  const siteWidth = ctx.measureText(siteLabel).width;
  const right = (WIDTH + leadWidth + siteWidth) / 2;
  ctx.textAlign = "right";
  ctx.fillStyle = LOOK.cream;
  putText(ctx, "fillText", lead, right, footY);
  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.fillStyle = LOOK.gold;
  putText(ctx, "fillText", siteLabel, right - leadWidth - siteWidth, footY);

  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}
