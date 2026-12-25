import { createElement, type ReactElement } from "react";
import { LookCharacter, TeamCharacter } from "@/components/look/look-character";
import type { TeamSlot } from "@/lib/team-identity";
import { PLAYER_CHARACTER_KEYS } from "../components/player-characters";
import { artDocument, MVP_MEDAL_ART, titleArt } from "./match-end-titles";

/**
 * The picture a phone shares at the end of a Match: 1080×1350, drawn in the
 * browser on a canvas — the charcoal page lit in the winner's colour, the logo,
 * «المباراة لـ…!», the two characters over their scores with the winner
 * crowned, and under them either how each World went or this player's title.
 */

export interface ResultCardTeam {
  name: string;
  score: number | string;
  slot: TeamSlot;
  /** Crowned, cheering and bigger; on a tie the two stand the same. */
  isWinner: boolean;
}

export interface ResultCardWorld {
  name: string;
  /** The World's own colour (`worldColour`). */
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

/* This card's own colours: a canvas reads no CSS variables. */
const LOOK = {
  ground: "#2B2B31",
  ink: "#1B173B",
  outline: "#120F2B",
  gold: "#EFCF8E",
  cream: "#F7F4ED",
  inkSoft: "#4A4668",
};
const GLOW: Record<TeamSlot | "tie", [number, number, number]> = {
  "1": [35, 71, 181],
  "2": [163, 36, 92],
  tie: [74, 42, 158],
};
/** The width a drawing takes for its height: the characters' own frame. */
const CHARACTER_RATIO = 280 / 310;

/** One of the page's own faces, as it loaded; the play face when it has none. */
function lookFamily(variable: string): string {
  if (typeof getComputedStyle !== "function") return playFamily();
  const value = [document.documentElement, document.body]
    .map((element) =>
      getComputedStyle(element).getPropertyValue(variable).trim(),
    )
    .find(Boolean);
  return value ? `${value}, ${playFamily()}` : playFamily();
}

let characterMarkup: Promise<typeof import("react-dom/server")> | undefined;

/**
 * Fetches what draws the characters. Called while the phone waits for the
 * result: a tap on «شاركوا النتيجة» must not wait on the network, or an iPhone
 * refuses to open the share sheet.
 */
export function prepareResultCard(): Promise<
  typeof import("react-dom/server")
> {
  characterMarkup ??= import("react-dom/server").catch((error: unknown) => {
    characterMarkup = undefined;
    throw error;
  });
  return characterMarkup;
}

/** A character as a picture: its own size, and its colours spelled out. */
async function characterImage(
  element: ReactElement,
  slot: TeamSlot,
): Promise<HTMLImageElement | null> {
  try {
    const { renderToStaticMarkup } = await prepareResultCard();
    const markup = renderToStaticMarkup(element)
      .replace(
        "<svg",
        '<svg xmlns="http://www.w3.org/2000/svg" width="560" height="620"',
      )
      .replace(/hsl\(var\(--team-([12])-base\)\)/g, (_, slot: TeamSlot) => TEAM[slot])
      .replace(/var\((--look-[a-z0-9-]+)\)/g, (_, name: string) =>
        getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
      );
    const image = await loadImage(svgUrl(markup));
    if (image) return image;
  } catch {
    // Drawn from the plain mascot below.
  }
  return loadImage(
    svgUrl(artDocument(slot === "1" ? ROBOT : MONSTER, "3 -3 114 126")),
  );
}

/** The charcoal page and its one glow, gone before the edges. */
function drawGround(
  ctx: CanvasRenderingContext2D,
  [r, g, b]: [number, number, number],
) {
  ctx.fillStyle = LOOK.ground;
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = "rgba(255,255,255,0.055)";
  for (let y = 22; y < HEIGHT; y += 44) {
    for (let x = 22; x < WIDTH; x += 44) ctx.fillRect(x, y, 5, 5);
  }
  ctx.save();
  ctx.translate(WIDTH / 2, 560);
  ctx.scale(1, 1.05);
  const light = ctx.createRadialGradient(0, 0, 0, 0, 0, 530);
  light.addColorStop(0, `rgba(${r},${g},${b},0.85)`);
  light.addColorStop(0.55, `rgba(${r},${g},${b},0.4)`);
  light.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = light;
  ctx.fillRect(-WIDTH / 2, -530, WIDTH, 1060);
  ctx.restore();
}

/** Where the letters stand so that their middle is on `y`. */
function standAt(ctx: CanvasRenderingContext2D, y: number) {
  const size = Number(/([\d.]+)px/.exec(ctx.font)?.[1] ?? 0);
  return y + size * 0.32;
}

/**
 * Words and numbers, each drawn on its own from the right: Safari's canvas
 * lifts a number that shares one string with Arabic words («14 جواب»). Text
 * with Latin letters is left whole, for the browser to order.
 */
export function textRuns(text: string): string[] {
  return /[\u0600-\u06ff]/.test(text) && !/[a-z]/i.test(text)
    ? text.split(/(\d+(?:[.,:/]\d+)*)/).filter(Boolean)
    : [text];
}

/** One line of text, by the canvas's own alignment, filled or outlined. */
function putText(
  ctx: CanvasRenderingContext2D,
  how: "fillText" | "strokeText",
  text: string,
  x: number,
  y: number,
  maxWidth = Number.POSITIVE_INFINITY,
) {
  const line = standAt(ctx, y);
  const runs = textRuns(text);
  const widths = runs.map((run) => ctx.measureText(run).width);
  const total = widths.reduce((sum, width) => sum + width, 0);
  if (runs.length === 1 || total > maxWidth) {
    if (Number.isFinite(maxWidth)) ctx[how](text, x, line, maxWidth);
    else ctx[how](text, x, line);
    return;
  }
  const align = ctx.textAlign;
  let right = align === "center" ? x + total / 2 : x;
  ctx.textAlign = "right";
  runs.forEach((run, index) => {
    ctx[how](run, right, line);
    right -= widths[index] ?? 0;
  });
  ctx.textAlign = align;
}

/** Text at `x`, shrunk until it fits. The canvas's own alignment is kept. */
function fitted(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: {
    size: number;
    family: string;
    maxWidth: number;
    fill: string;
    weight?: number;
    min?: number;
  },
) {
  fitFont(
    ctx,
    text,
    options.weight ?? 400,
    options.size,
    options.family,
    options.maxWidth,
    options.min,
  );
  ctx.fillStyle = options.fill;
  putText(ctx, "fillText", text, x, y, options.maxWidth);
}

/** «المباراة» in cream and whose it is in gold, both in a thick outline. */
function drawHeadline(
  ctx: CanvasRenderingContext2D,
  headline: string,
  y: number,
  family: string,
) {
  const size = fitFont(ctx, headline, 400, 96, family, 940, 44);
  const cut = headline.indexOf(" ") + 1;
  const lead = headline.slice(0, cut);
  const mark = headline.slice(cut);
  const leadWidth = lead ? ctx.measureText(lead).width : 0;
  const right = (WIDTH + leadWidth + ctx.measureText(mark).width) / 2;
  ctx.textAlign = "right";
  ctx.lineJoin = "round";
  ctx.lineWidth = size * 0.17;
  ctx.strokeStyle = LOOK.outline;
  if (lead) putText(ctx, "strokeText", lead, right, y);
  putText(ctx, "strokeText", mark, right - leadWidth, y);
  ctx.fillStyle = LOOK.cream;
  if (lead) putText(ctx, "fillText", lead, right, y);
  ctx.fillStyle = LOOK.gold;
  putText(ctx, "fillText", mark, right - leadWidth, y);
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

  const body = playFamily();
  const titles = lookFamily("--font-lalezar");
  const numbers = lookFamily("--font-changa");
  try {
    await Promise.all([
      document.fonts?.load(`500 40px ${body}`, "أكوان 0123"),
      document.fonts?.load(`700 40px ${body}`, "أكوان 0123"),
      document.fonts?.load(`400 40px ${titles}`, "أكوان"),
      document.fonts?.load(`800 40px ${numbers}`, "0123"),
    ]);
  } catch {
    // Drawn in whatever face the browser has.
  }

  const winner = input.tie
    ? undefined
    : input.teams.find((team) => team.isWinner);
  const title = input.title;
  // The first team on the right, as everywhere in the Match.
  const teams = [...input.teams]
    .sort((a, b) => a.slot.localeCompare(b.slot))
    .slice(0, 2);
  const [logo, titleIcon, holder, figures, planets] = await Promise.all([
    loadImage("/brand/logo-header.svg"),
    title
      ? loadImage(
          svgUrl(
            artDocument(
              title.mvp
                ? MVP_MEDAL_ART
                : titleArt(title.titleKey ?? "", title.modeKey),
            ),
          ),
        )
      : null,
    title
      ? characterImage(
          !title.holderIsTeam &&
            title.holderAvatarKey &&
            PLAYER_CHARACTER_KEYS.includes(title.holderAvatarKey)
            ? createElement(LookCharacter, {
                characterKey: title.holderAvatarKey,
                pose: "cheer",
              })
            : createElement(TeamCharacter, {
                slot: title.holderSlot,
                pose: "cheer",
              }),
          title.holderSlot,
        )
      : null,
    Promise.all(
      teams.map((team) =>
        characterImage(
          createElement(TeamCharacter, {
            slot: team.slot,
            pose: !winner ? "stand" : team === winner ? "cheer" : "sad",
          }),
          team.slot,
        ),
      ),
    ),
    Promise.all(
      input.worlds.map((world) =>
        world.planetUrl ? loadImage(world.planetUrl, true) : null,
      ),
    ),
  ]);
  const crown = winner
    ? await loadImage(svgUrl(artDocument(CROWN.split(GOLD).join(LOOK.gold), "0 0 92 66")))
    : null;

  drawGround(ctx, GLOW[winner?.slot ?? "tie"]);
  ctx.direction = "rtl";
  ctx.textBaseline = "alphabetic";
  if (logo) ctx.drawImage(logo, 452, 34, 176, 107);
  drawHeadline(ctx, input.headline, 212, titles);

  // The two characters over their scores, on one line.
  const floor = 690;
  teams.forEach((team, index) => {
    const cx = index === 0 ? 768 : 312;
    const height = !winner ? 340 : team === winner ? 372 : 292;
    const width = height * CHARACTER_RATIO;
    ctx.beginPath();
    ctx.ellipse(cx, floor, width * 0.32, 12, 0, 0, Math.PI * 2);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    ctx.fill();
    const figure = figures[index];
    if (figure) ctx.drawImage(figure, cx - width / 2, floor - height, width, height);
    if (crown && team === winner) {
      // On the head itself: over the robot's one antenna, between the alien's.
      const lift = team.slot === "1" ? 6 : 34;
      ctx.drawImage(crown, cx - 62, floor - height - lift, 124, 89);
    }
    ctx.textAlign = "center";
    fitted(ctx, String(team.score), cx, 770, {
      size: 132,
      weight: 800,
      family: numbers,
      maxWidth: 380,
      fill: team === winner ? LOOK.gold : LOOK.cream,
    });
    const nameSize = { size: 46, family: titles, maxWidth: 380, min: 26 };
    fitFont(ctx, team.name, 400, nameSize.size, titles, nameSize.maxWidth, 26);
    const nameWidth = Math.min(380, ctx.measureText(team.name).width);
    ctx.textAlign = "right";
    fitted(ctx, team.name, cx + nameWidth / 2 - 18, 868, {
      ...nameSize,
      fill: LOOK.cream,
    });
    ctx.beginPath();
    ctx.arc(cx + nameWidth / 2 + 10, 868, 14, 0, Math.PI * 2);
    ctx.fillStyle = TEAM[team.slot];
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = "#FFFFFF";
    ctx.stroke();
  });

  const rowTop = 938;
  const rowHeight = 268;
  if (title) {
    // This player's title on its own card: the drawing, who holds it, for what.
    roundedRect(ctx, 48, rowTop, 984, rowHeight, 44);
    ctx.fillStyle = title.mvp ? LOOK.gold : LOOK.cream;
    ctx.fill();
    if (titleIcon) ctx.drawImage(titleIcon, 1032 - 34 - 200, rowTop + 34, 200, 200);
    const right = 1032 - 34 - 200 - 34;
    const holderWidth = 176 * CHARACTER_RATIO;
    const textWidth = right - 48 - 30 - holderWidth - 24;
    ctx.textAlign = "right";
    fitted(ctx, title.titleAr, right, rowTop + 64, {
      size: 74,
      family: titles,
      maxWidth: textWidth,
      fill: LOOK.ink,
      min: 38,
    });
    fitFont(ctx, title.holderName, 400, 42, titles, textWidth - 60, 24);
    const pillWidth =
      Math.min(textWidth - 60, ctx.measureText(title.holderName).width) + 60;
    roundedRect(ctx, right - pillWidth, rowTop + 122, pillWidth, 62, 31);
    ctx.fillStyle = TEAM[title.holderSlot];
    ctx.fill();
    fitted(ctx, title.holderName, right - 30, rowTop + 154, {
      size: 42,
      family: titles,
      maxWidth: textWidth - 60,
      fill: "#FFFFFF",
      min: 24,
    });
    fitted(ctx, title.statAr, right, rowTop + 222, {
      size: 34,
      weight: 500,
      family: body,
      maxWidth: textWidth,
      fill: LOOK.inkSoft,
      min: 20,
    });
    if (holder) {
      ctx.drawImage(holder, 48 + 30, rowTop + 46, holderWidth, 176);
    }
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
      // A little up from the page's own glow, as on the big screen.
      ctx.fillStyle = "rgba(255,255,255,0.14)";
      ctx.fill();
      const cx = x + cardWidth / 2;
      const planet = planets[index];
      if (planet) ctx.drawImage(planet, cx - 54, rowTop + 16, 108, 108);
      ctx.textAlign = "center";
      fitted(ctx, world.name, cx, rowTop + 156, {
        size: 42,
        family: titles,
        maxWidth: cardWidth - 28,
        fill: "#FFFFFF",
        min: 24,
      });
      // «1 : 3», read left to right: the second team first.
      ctx.font = `800 48px ${numbers}`;
      ctx.direction = "ltr";
      const score = `${world.wins["2"]} : ${world.wins["1"]}`;
      const side = ctx.measureText(score).width / 2 + 28;
      const scoreY = rowTop + 220;
      ctx.fillStyle = "#FFFFFF";
      ctx.fillText(score, cx, standAt(ctx, scoreY));
      ctx.lineWidth = 4;
      ctx.strokeStyle = "#FFFFFF";
      for (const [slot, at] of [["2", cx - side], ["1", cx + side]] as const) {
        ctx.beginPath();
        ctx.arc(at, scoreY, 14, 0, Math.PI * 2);
        ctx.fillStyle = TEAM[slot];
        ctx.fill();
        ctx.stroke();
      }
      ctx.direction = "rtl";
    });
  }

  // «تقدرون علينا؟ playakwaan.com»
  const footY = 1280;
  ctx.font = `400 48px ${titles}`;
  const lead = "تقدرون علينا؟ ";
  const leadWidth = ctx.measureText(lead).width;
  const siteWidth = ctx.measureText(input.siteLabel).width;
  const start = (WIDTH + leadWidth + siteWidth) / 2;
  ctx.textAlign = "right";
  ctx.fillStyle = LOOK.cream;
  ctx.fillText(lead, start, standAt(ctx, footY));
  ctx.direction = "ltr";
  ctx.textAlign = "left";
  ctx.fillStyle = LOOK.gold;
  ctx.fillText(input.siteLabel, start - leadWidth - siteWidth, standAt(ctx, footY));

  return new Promise((resolve) => {
    try {
      canvas.toBlob((blob) => resolve(blob), "image/png");
    } catch {
      resolve(null);
    }
  });
}
