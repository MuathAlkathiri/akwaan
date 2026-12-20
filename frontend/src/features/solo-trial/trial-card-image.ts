import {
  CROWN,
  GOLD,
  HEIGHT,
  MONSTER,
  NAVY,
  PANEL,
  PURPLE,
  ROBOT,
  SLATE,
  WIDTH,
  drawRays,
  fitFont,
  loadImage,
  playFamily,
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

/** The card's own panel height, under the two podiums. */
const PANEL_HEIGHT = 410;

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

  const family = playFamily();
  try {
    await document.fonts?.load(`700 40px ${family}`, "أكوان 0123");
  } catch {
    // Drawn in whatever face the browser has.
  }
  const [logo, robot, monster, crown] = await Promise.all([
    loadImage("/brand/logo-header.svg"),
    loadImage(svgUrl(artDocument(ROBOT, "0 0 120 130"))),
    loadImage(svgUrl(artDocument(MONSTER, "0 0 120 130"))),
    loadImage(svgUrl(artDocument(CROWN, "0 0 92 66"))),
  ]);

  const panelTop = HEIGHT - PANEL_HEIGHT;
  drawRays(ctx, panelTop);
  ctx.direction = "rtl";
  ctx.textBaseline = "middle";
  ctx.textAlign = "center";

  // The logo on its white tile.
  roundedRect(ctx, 410, 36, 260, 132, 36);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  if (logo) ctx.drawImage(logo, 448, 46, 184, 112);

  const headline =
    result.winner === "player"
      ? `غلبت ${opponentName}!`
      : result.winner === "opponent"
        ? `${opponentName} غلبني!`
        : `تعادلت مع ${opponentName}!`;
  ctx.fillStyle = "#FFFFFF";
  fitFont(ctx, headline, 700, 84, family, 980);
  ctx.fillText(headline, WIDTH / 2, 236);

  // The two podiums: the player on the right, as everywhere in the trial.
  const sides = [
    { side: "player", name: "أنا", art: robot, left: 540 },
    { side: "opponent", name: opponentName, art: monster, left: 160 },
  ] as const;
  for (const { side, name, art, left } of sides) {
    const width = 380;
    const won = result.winner === side;
    const level = result.winner === null;
    const barHeight = level ? 300 : won ? 330 : 270;
    const top = panelTop - barHeight;
    const artWidth = level ? 200 : won ? 222 : 184;
    const artHeight = (artWidth * 130) / 120;
    const artTop = top + 8 - artHeight;
    if (art) {
      ctx.drawImage(
        art,
        left + (width - artWidth) / 2,
        artTop,
        artWidth,
        artHeight,
      );
    }
    if (won && crown) {
      const crownWidth = artWidth * 0.54;
      ctx.save();
      ctx.translate(left + width / 2, artTop - artHeight * 0.02);
      ctx.rotate((-6 * Math.PI) / 180);
      ctx.drawImage(
        crown,
        -crownWidth / 2,
        -crownWidth * 0.52,
        crownWidth,
        (crownWidth * 66) / 92,
      );
      ctx.restore();
    }
    roundedRect(ctx, left, top, width, barHeight + 10, [44, 44, 0, 0]);
    ctx.fillStyle = won || level ? GOLD : "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    ctx.fillStyle = NAVY;
    ctx.font = `700 176px ${family}`;
    ctx.fillText(String(result.wins[side]), left + width / 2, top + 108);
    fitFont(ctx, name, 700, 44, family, width - 60, 26);
    ctx.fillText(name, left + width / 2, top + 226);
  }

  // The panel: the number friends compare, what the opponent has to say about
  // it, and where to answer him.
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, panelTop, WIDTH, PANEL_HEIGHT);
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, panelTop, WIDTH, 7);

  const score = String(result.score);
  const outOf = `من ${result.max}`;
  ctx.font = `700 150px ${family}`;
  const scoreWidth = ctx.measureText(score).width;
  ctx.font = `700 64px ${family}`;
  const outOfWidth = ctx.measureText(outOf).width;
  const start = (WIDTH + scoreWidth + 28 + outOfWidth) / 2;
  const scoreY = panelTop + 98;
  ctx.textAlign = "right";
  ctx.fillStyle = NAVY;
  ctx.font = `700 150px ${family}`;
  ctx.fillText(score, start, scoreY);
  ctx.fillStyle = SLATE;
  ctx.font = `700 64px ${family}`;
  ctx.fillText(outOf, start - scoreWidth - 28, scoreY + 30);

  ctx.textAlign = "center";
  ctx.fillStyle = NAVY;
  const taunt = `«${resultTaunt(result)}»`;
  const faceWidth = 78;
  fitFont(ctx, taunt, 700, 44, family, 800, 30);
  const bubbleWidth = ctx.measureText(taunt).width + 64;
  const bubbleRight = (WIDTH + bubbleWidth - faceWidth - 18) / 2;
  roundedRect(ctx, bubbleRight - bubbleWidth, panelTop + 178, bubbleWidth, 84, 30);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.stroke();
  ctx.fillStyle = NAVY;
  ctx.fillText(taunt, bubbleRight - bubbleWidth / 2, panelTop + 221);
  if (monster)
    ctx.drawImage(
      monster,
      bubbleRight + 18,
      panelTop + 178,
      faceWidth,
      (faceWidth * 130) / 120,
    );
  ctx.font = `700 56px ${family}`;
  ctx.fillText("تقدر عليه؟", WIDTH / 2, panelTop + 312);
  ctx.direction = "ltr";
  ctx.fillStyle = PURPLE;
  ctx.font = `700 48px ${family}`;
  ctx.fillText(siteLabel, WIDTH / 2, panelTop + 372);

  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}
