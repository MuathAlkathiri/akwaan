import type { SocialPlatformId } from "@/lib/social";
import { SOCIAL_MARKS } from "@/lib/social-marks";

export interface ResultCardTeam {
  name: string;
  score: number;
  isWinner: boolean;
}

export interface ResultCardInput {
  tie: boolean;
  winnerName?: string;
  teams: ResultCardTeam[];
  worlds: string[];
  siteLabel: string;
  socialHandle?: string;
  /** Drawn as marks beside the handle, which is the same on each of them. */
  socialPlatforms?: SocialPlatformId[];
}

const WIDTH = 1080;
const HEIGHT = 1350;

const COLORS = {
  bg: "#F6F2FB",
  navy: "#1B173B",
  purple: "#6F4AF2",
  gold: "#F2C14E",
  goldText: "#B8892F",
  slate: "#59537A",
  white: "#FFFFFF",
  mist: "#E7E1F4",
};

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStickerCard(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  shadowOffset = 10,
) {
  drawRoundedRect(ctx, x + shadowOffset, y + shadowOffset, w, h, r);
  ctx.fillStyle = COLORS.navy;
  ctx.fill();

  drawRoundedRect(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = COLORS.navy;
  ctx.stroke();
}

/** "site • [marks] handle", centred as one line. */
function drawFooterLine(
  ctx: CanvasRenderingContext2D,
  input: ResultCardInput,
  y: number,
) {
  if (!input.socialHandle) {
    ctx.fillText(input.siteLabel, WIDTH / 2, y, WIDTH - 300);
    return;
  }
  const markSize = 32;
  const markGap = 14;
  const lead = `${input.siteLabel}   •   `;
  const marks = (input.socialPlatforms ?? []).flatMap(
    (id) => SOCIAL_MARKS[id] ?? [],
  );
  const leadWidth = ctx.measureText(lead).width;
  const marksWidth = marks.length * (markSize + markGap);
  const handleWidth = ctx.measureText(input.socialHandle).width;

  ctx.save();
  ctx.textAlign = "left";
  let x = (WIDTH - (leadWidth + marksWidth + handleWidth)) / 2;
  ctx.fillText(lead, x, y);
  x += leadWidth;
  ctx.strokeStyle = ctx.fillStyle;
  ctx.lineWidth = 2;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  for (const mark of marks) {
    ctx.save();
    ctx.translate(x, y - markSize / 2);
    ctx.scale(markSize / 24, markSize / 24);
    const path = new Path2D(mark.d);
    if (mark.paint === "fill") ctx.fill(path);
    else ctx.stroke(path);
    ctx.restore();
    x += markSize + markGap;
  }
  ctx.fillText(input.socialHandle, x, y);
  ctx.restore();
}

/**
 * Renders a 4:5 (1080x1350) Akwaan-branded PNG result card directly in the
 * browser for WhatsApp, Snapchat, Instagram Stories, and X.
 */
export async function renderMatchResultCardPng(
  input: ResultCardInput,
): Promise<Blob | null> {
  if (typeof document === "undefined") return null;

  const canvas = document.createElement("canvas");
  canvas.width = WIDTH;
  canvas.height = HEIGHT;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const fontStack =
    '"IBM Plex Sans Arabic", "Tajawal", "Cairo", system-ui, -apple-system, sans-serif';

  // Background
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  // Subtle decorative orbit rings
  ctx.save();
  ctx.strokeStyle = "rgba(242, 193, 78, 0.25)";
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(WIDTH / 2, 220, 480, 140, -0.15, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(111, 74, 242, 0.14)";
  ctx.beginPath();
  ctx.ellipse(WIDTH / 2, HEIGHT - 180, 520, 160, 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // Outer main sticker card
  drawStickerCard(ctx, 64, 68, WIDTH - 128, HEIGHT - 136, 48, COLORS.white, 14);

  // Brand header
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = COLORS.purple;
  ctx.font = `900 54px ${fontStack}`;
  ctx.fillText("أكوان", WIDTH / 2, 168);

  // Tilted gold ribbon badge
  ctx.save();
  ctx.translate(WIDTH / 2, 286);
  ctx.rotate(-0.035);
  drawStickerCard(ctx, -230, -48, 460, 96, 28, COLORS.gold, 10);
  ctx.fillStyle = COLORS.navy;
  ctx.font = `900 44px ${fontStack}`;
  ctx.fillText(input.tie ? "تعادل!" : "أبطال الأكوان", 0, 2);
  ctx.restore();

  // Winner headline
  ctx.fillStyle = COLORS.navy;
  ctx.font = `900 62px ${fontStack}`;
  const headline = input.tie
    ? "مباراة متقاربة بدون غالب"
    : input.winnerName
      ? `الفائز: ${input.winnerName}`
      : "النتيجة النهائية";
  ctx.fillText(headline, WIDTH / 2, 430, WIDTH - 200);

  // Team score cards (up to 2 primary sides)
  const teams = input.teams.slice(0, 2);
  const cardW = 390;
  const cardH = 260;
  const gap = 44;
  const startX = (WIDTH - (teams.length * cardW + (teams.length - 1) * gap)) / 2;
  const cardsY = 510;

  teams.forEach((team, index) => {
    const x = startX + index * (cardW + gap);
    const fill = team.isWinner ? "#FFF8E6" : COLORS.bg;
    drawStickerCard(ctx, x, cardsY, cardW, cardH, 34, fill, 10);

    ctx.fillStyle = COLORS.navy;
    ctx.font = `800 38px ${fontStack}`;
    ctx.fillText(team.name, x + cardW / 2, cardsY + 78, cardW - 48);

    ctx.fillStyle = team.isWinner ? COLORS.goldText : COLORS.navy;
    ctx.font = `900 108px ${fontStack}`;
    ctx.fillText(String(team.score), x + cardW / 2, cardsY + 182);
  });

  // Worlds played pills
  if (input.worlds.length > 0) {
    ctx.fillStyle = COLORS.slate;
    ctx.font = `700 30px ${fontStack}`;
    ctx.fillText("العوالم اللي لعبناها", WIDTH / 2, 854);

    const worldsLine = input.worlds.join("  •  ");
    drawRoundedRect(ctx, 130, 892, WIDTH - 260, 76, 38);
    ctx.fillStyle = COLORS.bg;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = COLORS.mist;
    ctx.stroke();

    ctx.fillStyle = COLORS.navy;
    ctx.font = `800 34px ${fontStack}`;
    ctx.fillText(worldsLine, WIDTH / 2, 932, WIDTH - 320);
  }

  // Bottom viral CTA banner
  drawStickerCard(ctx, 124, 1020, WIDTH - 248, 198, 34, COLORS.navy, 10);

  ctx.fillStyle = COLORS.gold;
  ctx.font = `900 40px ${fontStack}`;
  ctx.fillText("تقدرون تهزمون شلتكم؟", WIDTH / 2, 1086);

  ctx.fillStyle = COLORS.white;
  ctx.font = `700 30px ${fontStack}`;
  drawFooterLine(ctx, input, 1158);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), "image/png");
  });
}
