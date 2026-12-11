import { Injectable } from '@nestjs/common';
import { drawnItems, type RecipePicture } from '../domain/recipe-picture';
import {
  prepareComposerFonts,
  SvgRasterizer,
} from '../infrastructure/svg-rasterizer';

export class RecipeCompositionError extends Error {}

/**
 * The Crafting window as the game draws it: a light grey panel with a
 * bevelled edge, nine sunken slots, an arrow and the result slot. Sizes are
 * the game's GUI (18 px slots) at 4×, so the item icons — 16 px art scaled
 * 4× by the dataset builder — land on whole pixels.
 */
export const CRAFTING_LAYOUT = {
  width: 640,
  height: 360,
  slot: 72,
  icon: 64,
  gridX: 64,
  gridY: 72,
  resultSlot: 104,
  resultX: 468,
  panel: '#C6C6C6',
  slotFill: '#8B8B8B',
  light: '#FFFFFF',
  dark: '#373737',
  edge: '#000000',
  ink: '#404040',
  /** Akwaan's gold: the one mark that is ours, on the asked slot only. */
  ask: '#F2B544',
} as const;

/**
 * Resident Evil's inventory, read as a sum: two or three item tiles on a dark
 * panel, plus signs, an arrow, the result tile, and the game's title above,
 * because a recipe holds in one title and not the next. Item art is a
 * rendered model on black (Evil Resource, 450×360), so the tiles keep its
 * 5:4 shape and are scaled smoothly; nothing here is pixel art.
 */
export const COMBINE_LAYOUT = {
  width: 960,
  height: 400,
  tileW: 220,
  tileH: 176,
  gap: 56,
  arrow: 86,
  rowY: 150,
  background: '#060707',
  panelEdge: '#2a2f33',
  tile: '#0b0c0d',
  tileEdge: '#4a5258',
  ink: '#c9d1d5',
  caption: '#9aa3a8',
  ask: '#F2B544',
} as const;

const href = (bytes: Buffer): string =>
  `data:image/png;base64,${bytes.toString('base64')}`;

const escapeXml = (value: string): string =>
  value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function sunkenSlot(x: number, y: number, size: number): string {
  const L = CRAFTING_LAYOUT;
  const b = 4;
  return (
    `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${L.slotFill}"/>` +
    `<rect x="${x}" y="${y}" width="${size}" height="${b}" fill="${L.dark}"/>` +
    `<rect x="${x}" y="${y}" width="${b}" height="${size}" fill="${L.dark}"/>` +
    `<rect x="${x}" y="${y + size - b}" width="${size}" height="${b}" fill="${L.light}"/>` +
    `<rect x="${x + size - b}" y="${y}" width="${b}" height="${size}" fill="${L.light}"/>`
  );
}

type Need = (item: string) => Buffer;

/** Minecraft's Crafting window (D-127), unchanged from its own composer. */
function craftingGridSvg(picture: RecipePicture, need: Need): string {
  const L = CRAFTING_LAYOUT;
  const parts: string[] = [];
  // Panel with the game's raised bevel.
  parts.push(
    `<rect width="${L.width}" height="${L.height}" fill="${L.edge}"/>`,
    `<rect x="4" y="4" width="${L.width - 8}" height="${L.height - 8}" fill="${L.light}"/>`,
    `<rect x="12" y="12" width="${L.width - 16}" height="${L.height - 16}" fill="#555555"/>`,
    `<rect x="12" y="12" width="${L.width - 24}" height="${L.height - 24}" fill="${L.panel}"/>`,
    `<text x="${L.gridX}" y="52" font-family="sans-serif" font-size="28" fill="${L.ink}">Crafting</text>`,
  );
  picture.cells.forEach((item, index) => {
    const x = L.gridX + (index % 3) * L.slot;
    const y = L.gridY + Math.floor(index / 3) * L.slot;
    parts.push(sunkenSlot(x, y, L.slot));
    const pad = (L.slot - L.icon) / 2;
    if (index === picture.hidden) {
      parts.push(
        `<rect x="${x + 3}" y="${y + 3}" width="${L.slot - 6}" height="${L.slot - 6}" fill="none" stroke="${L.ask}" stroke-width="6"/>`,
        `<text x="${x + L.slot / 2}" y="${y + L.slot / 2 + 2}" font-family="sans-serif" font-weight="700" font-size="44" fill="${L.ask}" text-anchor="middle" dominant-baseline="central">?</text>`,
      );
      return;
    }
    if (!item) return;
    parts.push(
      `<image x="${x + pad}" y="${y + pad}" width="${L.icon}" height="${L.icon}" image-rendering="optimizeSpeed" href="${href(need(item))}"/>`,
    );
  });
  // The arrow, in the game's flat grey.
  const midY = L.gridY + (3 * L.slot) / 2;
  const ax = L.gridX + 3 * L.slot + 44;
  parts.push(
    `<path d="M ${ax} ${midY - 10} h 60 v -18 l 34 28 l -34 28 v -18 h -60 z" fill="#8B8B8B"/>`,
  );
  const rx = L.resultX;
  const ry = midY - L.resultSlot / 2;
  parts.push(sunkenSlot(rx, ry, L.resultSlot));
  const rp = (L.resultSlot - L.icon) / 2;
  parts.push(
    `<image x="${rx + rp}" y="${ry + rp}" width="${L.icon}" height="${L.icon}" image-rendering="optimizeSpeed" href="${href(need(picture.result))}"/>`,
  );
  if (picture.count > 1) {
    // The stack count, white with the game's drop shadow.
    const tx = rx + L.resultSlot - 10;
    const ty = ry + L.resultSlot - 10;
    parts.push(
      `<text x="${tx + 4}" y="${ty + 4}" font-family="sans-serif" font-weight="700" font-size="32" fill="#3F3F3F" text-anchor="end">${picture.count}</text>`,
      `<text x="${tx}" y="${ty}" font-family="sans-serif" font-weight="700" font-size="32" fill="#FFFFFF" text-anchor="end">${picture.count}</text>`,
    );
  }
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L.width}" height="${L.height}" viewBox="0 0 ${L.width} ${L.height}" shape-rendering="crispEdges">` +
    parts.join('') +
    `</svg>`
  );
}

/** Item A + item B (+ C) → result, one spot asked. */
function combineRowSvg(picture: RecipePicture, need: Need): string {
  const L = COMBINE_LAYOUT;
  const n = picture.cells.length;
  const total = (n + 1) * L.tileW + (n - 1) * L.gap + L.gap / 2 + L.arrow;
  let x = Math.round((L.width - total) / 2);
  const y = L.rowY;
  const tile = (left: number, item: string | null, asked: boolean) => {
    const frame = `<rect x="${left}" y="${y}" width="${L.tileW}" height="${L.tileH}" rx="6" fill="${L.tile}" stroke="${asked ? L.ask : L.tileEdge}" stroke-width="${asked ? 6 : 2}"/>`;
    if (asked)
      return (
        frame +
        `<text x="${left + L.tileW / 2}" y="${y + L.tileH / 2 + 4}" font-family="sans-serif" font-weight="700" font-size="84" fill="${L.ask}" text-anchor="middle" dominant-baseline="central">?</text>`
      );
    if (!item) return frame;
    return (
      frame +
      `<image x="${left + 10}" y="${y + 8}" width="${L.tileW - 20}" height="${L.tileH - 16}" preserveAspectRatio="xMidYMid meet" href="${href(need(item))}"/>`
    );
  };
  const parts: string[] = [
    `<rect width="${L.width}" height="${L.height}" fill="${L.background}"/>`,
    `<rect x="10" y="10" width="${L.width - 20}" height="${L.height - 20}" fill="url(#panel)" stroke="${L.panelEdge}" stroke-width="2"/>`,
  ];
  if (picture.title)
    parts.push(
      `<text x="40" y="62" font-family="sans-serif" font-size="26" fill="${L.caption}" letter-spacing="3">${escapeXml(picture.title.toUpperCase())}</text>`,
      `<rect x="40" y="80" width="${L.width - 80}" height="1" fill="${L.panelEdge}"/>`,
    );
  picture.cells.forEach((item, index) => {
    parts.push(tile(x, item, picture.hidden === index));
    x += L.tileW;
    if (index < n - 1)
      parts.push(
        `<text x="${x + L.gap / 2}" y="${y + L.tileH / 2}" font-family="sans-serif" font-size="56" fill="${L.ink}" text-anchor="middle" dominant-baseline="central">+</text>`,
      );
    x += index < n - 1 ? L.gap : 0;
  });
  const midY = y + L.tileH / 2;
  parts.push(
    `<path d="M ${x + 18} ${midY - 8} h 30 v -14 l 26 22 l -26 22 v -14 h -30 z" fill="${L.ink}"/>`,
  );
  x += L.gap / 2 + L.arrow;
  parts.push(tile(x, picture.result, picture.hidden === 'result'));
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${L.width}" height="${L.height}" viewBox="0 0 ${L.width} ${L.height}">` +
    `<defs><radialGradient id="panel" cx="50%" cy="55%" r="70%"><stop offset="0" stop-color="#1c2124"/><stop offset="1" stop-color="#0a0b0c"/></radialGradient></defs>` +
    parts.join('') +
    `</svg>`
  );
}

/**
 * The recipe compositor: one service that draws a recipe picture for any
 * Scope that supplies an item-icon dataset and a layout. The asked spot is
 * marked with Akwaan's gold «?»; every other drawn item must have its icon.
 */
@Injectable()
export class RecipeCompositor {
  constructor(private readonly rasterizer: SvgRasterizer) {}

  buildSvg(picture: RecipePicture, icons: ReadonlyMap<string, Buffer>): string {
    const need: Need = (item) => {
      const bytes = icons.get(item);
      if (!bytes?.length)
        throw new RecipeCompositionError(`icon missing: ${item}`);
      return bytes;
    };
    if (picture.layout === 'minecraft-crafting-grid')
      return craftingGridSvg(picture, need);
    if (picture.layout === 'combine-row') {
      if (picture.cells.length < 2 || picture.cells.length > 3)
        throw new RecipeCompositionError(
          `combine-row draws 2 or 3 items, not ${picture.cells.length}`,
        );
      return combineRowSvg(picture, need);
    }
    throw new RecipeCompositionError(
      `unknown recipe layout: ${String((picture as { layout?: unknown }).layout)}`,
    );
  }

  /** True when every item the picture draws has its icon. */
  canDraw(picture: RecipePicture, icons: ReadonlyMap<string, Buffer>): boolean {
    return drawnItems(picture).every((item) =>
      Boolean(icons.get(item)?.length),
    );
  }

  async compose(
    picture: RecipePicture,
    icons: ReadonlyMap<string, Buffer>,
  ): Promise<Buffer> {
    prepareComposerFonts();
    return this.rasterizer.toPng(this.buildSvg(picture, icons));
  }
}
