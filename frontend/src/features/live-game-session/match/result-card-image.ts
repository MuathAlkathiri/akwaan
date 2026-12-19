import { createElement } from "react";
import type { TeamSlot } from "@/lib/team-identity";
import { PlayerCharacterIcon } from "../components/player-characters";
import { artDocument, MVP_MEDAL_ART, titleArt } from "./match-end-titles";

/**
 * The picture a phone shares at the end of a Match (batch 7, «EndShare» and
 * «EndShareTitle»): 1080×1350, drawn in the browser on a canvas — the dark
 * purple rays, the logo, «المباراة لـ…!», the two podiums with the winner
 * crowned, and under them either how each World went or this player's title.
 */

export interface ResultCardTeam {
  name: string;
  score: number | string;
  slot: TeamSlot;
  /** Crowned and gold; on a tie both are gold and neither is crowned. */
  isWinner: boolean;
}

export interface ResultCardWorld {
  name: string;
  /** The World's own pastel. */
  color: string;
  planetUrl?: string;
  /** Challenges each team took in it. */
  wins: Record<TeamSlot, number>;
}

export interface ResultCardTitle {
  mvp: boolean;
  titleKey?: string;
  modeKey?: string;
  titleAr: string;
  statAr: string;
  holderName: string;
  holderSlot: TeamSlot;
  /** A player's character; absent for a team, which wears its own. */
  holderAvatarKey?: string | null;
  holderIsTeam: boolean;
}

export interface ResultCardInput {
  tie: boolean;
  /** «المباراة لمعذه!» or «تعادل!». */
  headline: string;
  teams: ResultCardTeam[];
  worlds: ResultCardWorld[];
  /** This player's title, drawn instead of the Worlds. */
  title?: ResultCardTitle;
  siteLabel: string;
}

// The pieces below are shared with the solo trial's card (`trial-card-image.ts`).
export const WIDTH = 1080;
export const HEIGHT = 1350;

export const NAVY = "#1B173B";
export const GOLD = "#D9B168";
export const SLATE = "#4A5468";
export const PURPLE = "#57429F";
export const PANEL = "#F5F2FD";
export const TEAM: Record<TeamSlot, string> = { "1": "#1F5BFF", "2": "#E00B6E" };
const RING_TINT: Record<TeamSlot, string> = { "1": "#DDE5FC", "2": "#F9D8E4" };

export const ROBOT = `<g stroke="#1B173B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M60 24V10" fill="none"/><circle cx="60" cy="9" r="6" fill="#1F5BFF"/><rect x="38" y="92" width="44" height="30" rx="12" fill="#1F5BFF"/><rect x="16" y="24" width="88" height="72" rx="32" fill="#1F5BFF"/><rect x="28" y="44" width="64" height="32" rx="16" fill="#DDE3F5"/><path d="M47 57v6M73 57v6" stroke-width="7" fill="none"/></g>`;
export const MONSTER = `<g stroke="#1B173B" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"><path d="M38 38L26 16M82 38l12-22" fill="none"/><circle cx="25" cy="14" r="7" fill="#E00B6E"/><circle cx="95" cy="14" r="7" fill="#E00B6E"/><path d="M60 28c28 0 42 20 42 46 0 30-18 48-42 48S18 104 18 74c0-26 14-46 42-46z" fill="#E00B6E"/><ellipse cx="60" cy="68" rx="25" ry="21" fill="#FFFFFF"/><circle cx="64" cy="69" r="9" fill="#1B173B"/><path d="M46 101c8 8 20 8 28 0" fill="none"/></g>`;
export const CROWN = `<path d="M8 58L4 16l22 17L46 5l20 28 22-17-4 42z" fill="#D9B168" stroke="#1B173B" stroke-width="5" stroke-linejoin="round"/><circle cx="46" cy="44" r="5" fill="#E00B6E" stroke="#1B173B" stroke-width="3"/>`;

export function svgUrl(markup: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup)}`;
}

export function loadImage(src: string, crossOrigin = false): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image();
    if (crossOrigin) image.crossOrigin = "anonymous";
    image.onload = () => resolve(image);
    image.onerror = () => resolve(null);
    image.src = src;
  });
}

export function roundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number | [number, number, number, number],
) {
  const [tl, tr, br, bl] = typeof r === "number" ? [r, r, r, r] : r;
  ctx.beginPath();
  ctx.moveTo(x + tl, y);
  ctx.lineTo(x + w - tr, y);
  ctx.arcTo(x + w, y, x + w, y + tr, tr);
  ctx.lineTo(x + w, y + h - br);
  ctx.arcTo(x + w, y + h, x + w - br, y + h, br);
  ctx.lineTo(x + bl, y + h);
  ctx.arcTo(x, y + h, x, y + h - bl, bl);
  ctx.lineTo(x, y + tl);
  ctx.arcTo(x, y, x + tl, y, tl);
  ctx.closePath();
}

export function dot(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  fill: string,
) {
  ctx.beginPath();
  ctx.arc(cx, cy, size / 2 - 2, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
}

/** The play face, as the page loaded it; a plain sans when it has none. */
export function playFamily(): string {
  if (typeof getComputedStyle !== "function") return "sans-serif";
  const value =
    getComputedStyle(document.documentElement)
      .getPropertyValue("--font-play")
      .trim() ||
    getComputedStyle(document.body).getPropertyValue("--font-play").trim();
  return value ? `${value}, sans-serif` : "sans-serif";
}

export function fitFont(
  ctx: CanvasRenderingContext2D,
  text: string,
  weight: number,
  size: number,
  family: string,
  maxWidth: number,
  min = size * 0.5,
): number {
  let current = size;
  ctx.font = `${weight} ${current}px ${family}`;
  while (current > min && ctx.measureText(text).width > maxWidth) {
    current -= 2;
    ctx.font = `${weight} ${current}px ${family}`;
  }
  return current;
}

/** Text wrapped to a width, right-aligned lines (RTL), centred on `cy`. */
function wrapped(
  ctx: CanvasRenderingContext2D,
  text: string,
  right: number,
  cy: number,
  maxWidth: number,
  lineHeight: number,
) {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const word of words) {
    const next = line ? `${line} ${word}` : word;
    if (line && ctx.measureText(next).width > maxWidth) {
      lines.push(line);
      line = word;
    } else line = next;
  }
  if (line) lines.push(line);
  const top = cy - ((lines.length - 1) * lineHeight) / 2;
  ctx.textAlign = "right";
  lines.forEach((entry, index) =>
    ctx.fillText(entry, right, top + index * lineHeight, maxWidth),
  );
}

export function drawRays(ctx: CanvasRenderingContext2D, height: number) {
  ctx.fillStyle = "#3B3278";
  ctx.fillRect(0, 0, WIDTH, height);
  const cx = WIDTH / 2;
  const cy = HEIGHT * 0.52;
  const step = Math.PI / 12;
  ctx.fillStyle = "#2E2860";
  for (let k = 0; k < 12; k += 1) {
    // A conic gradient starts at twelve o'clock and turns clockwise.
    const from = -Math.PI / 2 + k * 2 * step;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 2400, from, from + step);
    ctx.closePath();
    ctx.fill();
  }
}

async function avatarMarkup(avatarKey: string | null | undefined) {
  if (!avatarKey) return undefined;
  try {
    const { renderToStaticMarkup } = await import("react-dom/server");
    const markup = renderToStaticMarkup(
      createElement(PlayerCharacterIcon, { characterKey: avatarKey, size: 120 }),
    );
    return markup.includes("xmlns")
      ? markup
      : markup.replace("<svg", '<svg xmlns="http://www.w3.org/2000/svg"');
  } catch {
    return undefined;
  }
}

/**
 * Renders the 4:5 (1080×1350) share picture. Answers `null` where the
 * browser cannot draw one.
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

  const family = playFamily();
  try {
    await Promise.all(
      [400, 500, 700].map((weight) =>
        document.fonts?.load(`${weight} 40px ${family}`, "أكوان 0123"),
      ),
    );
  } catch {
    // Drawn in whatever face the browser has.
  }

  const crowned = input.teams.find((team) => team.isWinner && !input.tie);
  const [logo, robot, monster, crown, titleIcon, avatar, ...planets] =
    await Promise.all([
      loadImage("/brand/logo-header.svg"),
      loadImage(svgUrl(artDocument(ROBOT, "0 0 120 130"))),
      loadImage(svgUrl(artDocument(MONSTER, "0 0 120 130"))),
      loadImage(svgUrl(artDocument(CROWN, "0 0 92 66"))),
      input.title
        ? loadImage(
            svgUrl(
              artDocument(
                input.title.mvp
                  ? MVP_MEDAL_ART
                  : titleArt(input.title.titleKey ?? "", input.title.modeKey),
              ),
            ),
          )
        : Promise.resolve(null),
      input.title && !input.title.holderIsTeam
        ? avatarMarkup(input.title.holderAvatarKey).then((markup) =>
            markup ? loadImage(svgUrl(markup)) : null,
          )
        : Promise.resolve(null),
      ...input.worlds.map((world) =>
        world.planetUrl ? loadImage(world.planetUrl, true) : Promise.resolve(null),
      ),
    ]);
  const mascot = (slot: TeamSlot) => (slot === "1" ? robot : monster);

  // The panel at the foot: the Worlds, or the title.
  const rowHeight = input.title ? 226 : 244;
  const panelTop = HEIGHT - (28 + rowHeight + 20 + 56 + 32) - 7;

  drawRays(ctx, panelTop);
  ctx.direction = "rtl";
  ctx.textBaseline = "middle";

  // The logo on its white tile.
  roundedRect(ctx, 410, 36, 260, 132, 36);
  ctx.fillStyle = "#FFFFFF";
  ctx.fill();
  ctx.lineWidth = 6;
  ctx.strokeStyle = NAVY;
  ctx.stroke();
  if (logo) ctx.drawImage(logo, 448, 46, 184, 112);

  // «المباراة لمعذه!»
  ctx.fillStyle = "#FFFFFF";
  ctx.textAlign = "center";
  fitFont(ctx, input.headline, 700, 76, family, 980);
  ctx.fillText(input.headline, WIDTH / 2, 230);

  // The podiums: the first team on the right, as everywhere in the Match.
  const ordered = [...input.teams].sort((a, b) => a.slot.localeCompare(b.slot));
  ordered.slice(0, 2).forEach((team, index) => {
    const left = index === 0 ? 540 : 160;
    const width = 380;
    const gold = input.tie || team.isWinner;
    const barHeight = input.tie ? 312 : team.isWinner ? 344 : 280;
    const top = panelTop - barHeight;
    const art = mascot(team.slot);
    const mascotWidth = input.tie ? 200 : team.isWinner ? 228 : 188;
    const mascotHeight = (mascotWidth * 130) / 120;
    const mascotTop = top + 8 - mascotHeight;
    if (art) {
      ctx.drawImage(
        art,
        left + (width - mascotWidth) / 2,
        mascotTop,
        mascotWidth,
        mascotHeight,
      );
    }
    if (crown && crowned === team) {
      const crownWidth = mascotWidth * 0.54;
      ctx.save();
      ctx.translate(left + width / 2, mascotTop - mascotHeight * 0.185 + crownWidth * 0.36);
      ctx.rotate((-6 * Math.PI) / 180);
      ctx.drawImage(
        crown,
        -crownWidth / 2,
        -crownWidth * 0.36,
        crownWidth,
        (crownWidth * 66) / 92,
      );
      ctx.restore();
    }
    roundedRect(ctx, left, top, width, barHeight + 10, [44, 44, 0, 0]);
    ctx.fillStyle = gold ? GOLD : "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    ctx.fillStyle = NAVY;
    ctx.textAlign = "center";
    ctx.font = `700 184px ${family}`;
    ctx.fillText(String(team.score), left + width / 2, top + 112);
    fitFont(ctx, team.name, 700, 40, family, width - 90, 24);
    const nameWidth = ctx.measureText(team.name).width;
    const nameY = top + 236;
    ctx.textAlign = "center";
    ctx.fillText(team.name, left + width / 2 - 23, nameY);
    dot(ctx, left + width / 2 - 23 + nameWidth / 2 + 8 + 15, nameY, 30, TEAM[team.slot]);
  });

  // The panel.
  ctx.fillStyle = PANEL;
  ctx.fillRect(0, panelTop, WIDTH, HEIGHT - panelTop);
  ctx.fillStyle = NAVY;
  ctx.fillRect(0, panelTop, WIDTH, 7);
  const rowTop = panelTop + 7 + 28;

  if (input.title) {
    const title = input.title;
    roundedRect(ctx, 48, rowTop, 984, rowHeight, 40);
    ctx.fillStyle = "#FFFFFF";
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    // The drawing in its circle, at the start (the right).
    const iconCx = 1032 - 36 - 92;
    const iconCy = rowTop + rowHeight / 2;
    ctx.beginPath();
    ctx.arc(iconCx, iconCy, 89, 0, Math.PI * 2);
    ctx.fillStyle = title.mvp ? GOLD : "#EAE4FA";
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = NAVY;
    ctx.stroke();
    if (titleIcon) ctx.drawImage(titleIcon, iconCx - 68, iconCy - 68, 136, 136);
    // Who holds it, and the title.
    const textRight = iconCx - 92 - 32;
    const avatarCx = textRight - 38;
    const nameY = iconCy - 40;
    ctx.beginPath();
    ctx.arc(avatarCx, nameY, 36, 0, Math.PI * 2);
    ctx.fillStyle = RING_TINT[title.holderSlot];
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = TEAM[title.holderSlot];
    ctx.stroke();
    const holderArt = title.holderIsTeam ? mascot(title.holderSlot) : avatar;
    if (holderArt) {
      const h = title.holderIsTeam ? 56 : 60;
      const w = title.holderIsTeam ? (h * 120) / 130 : h;
      ctx.drawImage(holderArt, avatarCx - w / 2, nameY - h / 2, w, h);
    }
    ctx.fillStyle = NAVY;
    ctx.textAlign = "right";
    fitFont(ctx, title.holderName, 700, 42, family, 300, 26);
    ctx.fillText(title.holderName, avatarCx - 38 - 16, nameY);
    fitFont(ctx, title.titleAr, 700, 64, family, 380, 36);
    ctx.fillText(title.titleAr, textRight, iconCy + 40);
    // The stat, at the far end.
    ctx.fillStyle = SLATE;
    ctx.font = `400 34px ${family}`;
    wrapped(ctx, title.statAr, 48 + 36 + 300, iconCy, 300, 50);
  } else {
    const count = Math.max(1, input.worlds.length);
    const gap = 20;
    const cardWidth = (984 - gap * (count - 1)) / count;
    input.worlds.forEach((world, index) => {
      // The first World on the right.
      const x = 1032 - (index + 1) * cardWidth - index * gap;
      roundedRect(ctx, x, rowTop, cardWidth, rowHeight, 36);
      ctx.fillStyle = world.color;
      ctx.fill();
      ctx.lineWidth = 5;
      ctx.strokeStyle = NAVY;
      ctx.stroke();
      const cx = x + cardWidth / 2;
      const planet = planets[index];
      if (planet) ctx.drawImage(planet, cx - 46, rowTop + 16, 92, 92);
      ctx.fillStyle = NAVY;
      ctx.textAlign = "center";
      fitFont(ctx, world.name, 500, 34, family, cardWidth - 24, 22);
      ctx.fillText(world.name, cx, rowTop + 16 + 92 + 25);
      // «1 : 3», read left to right: the second team first.
      ctx.font = `700 40px ${family}`;
      ctx.direction = "ltr";
      const score = `${world.wins["2"]} : ${world.wins["1"]}`;
      const scoreWidth = ctx.measureText(score).width;
      const scoreY = rowTop + 16 + 92 + 50 + 28;
      ctx.fillText(score, cx, scoreY);
      dot(ctx, cx - scoreWidth / 2 - 14 - 13, scoreY, 26, TEAM["2"]);
      dot(ctx, cx + scoreWidth / 2 + 14 + 13, scoreY, 26, TEAM["1"]);
      ctx.direction = "rtl";
    });
  }

  // «تقدرون علينا؟ playakwaan.com»
  const footY = rowTop + rowHeight + 20 + 28;
  ctx.font = `700 40px ${family}`;
  const lead = "تقدرون علينا؟ ";
  const leadWidth = ctx.measureText(lead).width;
  const siteWidth = ctx.measureText(input.siteLabel).width;
  const start = (WIDTH + leadWidth + siteWidth) / 2;
  ctx.textAlign = "right";
  ctx.fillStyle = NAVY;
  ctx.fillText(lead, start, footY);
  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.fillStyle = PURPLE;
  ctx.fillText(input.siteLabel, start - leadWidth - siteWidth, footY);

  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}
