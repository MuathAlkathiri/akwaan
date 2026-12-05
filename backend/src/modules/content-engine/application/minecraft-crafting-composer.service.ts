import { Injectable } from '@nestjs/common';
import type { CraftingItemPlan } from '../domain/minecraft-crafting';
import {
  prepareComposerFonts,
  SvgRasterizer,
} from '../infrastructure/svg-rasterizer';

export class CraftingCompositionError extends Error {}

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

const href = (bytes: Buffer): string =>
  `data:image/png;base64,${bytes.toString('base64')}`;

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

@Injectable()
export class MinecraftCraftingComposer {
  constructor(private readonly rasterizer: SvgRasterizer) {}

  /**
   * The grid with the plan's cell left empty and marked as the one asked.
   * `icons` maps an item id to its PNG; every drawn item must have one.
   */
  buildSvg(plan: CraftingItemPlan, icons: ReadonlyMap<string, Buffer>): string {
    const L = CRAFTING_LAYOUT;
    const need = (item: string): Buffer => {
      const bytes = icons.get(item);
      if (!bytes?.length)
        throw new CraftingCompositionError(`icon missing: ${item}`);
      return bytes;
    };
    const parts: string[] = [];
    // Panel with the game's raised bevel.
    parts.push(
      `<rect width="${L.width}" height="${L.height}" fill="${L.edge}"/>`,
      `<rect x="4" y="4" width="${L.width - 8}" height="${L.height - 8}" fill="${L.light}"/>`,
      `<rect x="12" y="12" width="${L.width - 16}" height="${L.height - 16}" fill="#555555"/>`,
      `<rect x="12" y="12" width="${L.width - 24}" height="${L.height - 24}" fill="${L.panel}"/>`,
      `<text x="${L.gridX}" y="52" font-family="sans-serif" font-size="28" fill="${L.ink}">Crafting</text>`,
    );
    plan.cells.forEach((item, index) => {
      const x = L.gridX + (index % 3) * L.slot;
      const y = L.gridY + Math.floor(index / 3) * L.slot;
      parts.push(sunkenSlot(x, y, L.slot));
      const pad = (L.slot - L.icon) / 2;
      if (index === plan.missingIndex) {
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
      `<image x="${rx + rp}" y="${ry + rp}" width="${L.icon}" height="${L.icon}" image-rendering="optimizeSpeed" href="${href(need(plan.recipe.result))}"/>`,
    );
    if (plan.recipe.count > 1) {
      // The stack count, white with the game's drop shadow.
      const tx = rx + L.resultSlot - 10;
      const ty = ry + L.resultSlot - 10;
      parts.push(
        `<text x="${tx + 4}" y="${ty + 4}" font-family="sans-serif" font-weight="700" font-size="32" fill="#3F3F3F" text-anchor="end">${plan.recipe.count}</text>`,
        `<text x="${tx}" y="${ty}" font-family="sans-serif" font-weight="700" font-size="32" fill="#FFFFFF" text-anchor="end">${plan.recipe.count}</text>`,
      );
    }
    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${L.width}" height="${L.height}" viewBox="0 0 ${L.width} ${L.height}" shape-rendering="crispEdges">` +
      parts.join('') +
      `</svg>`
    );
  }

  async compose(
    plan: CraftingItemPlan,
    icons: ReadonlyMap<string, Buffer>,
  ): Promise<Buffer> {
    prepareComposerFonts();
    return this.rasterizer.toPng(this.buildSvg(plan, icons));
  }
}
