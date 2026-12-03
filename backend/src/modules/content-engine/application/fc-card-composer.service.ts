import { Injectable } from '@nestjs/common';
import {
  FC_BADGE_ROW,
  FC_CARD_BOX,
  FC_CARD_BLEED,
  FC_PILL_STYLE,
  FC_FACE,
  FC_FRAME_NATURAL,
  FC_INK,
  FC_PILLS,
  FC_STAT_COLUMNS,
  FC_STAT_ORDER,
  FC_TYPOGRAPHY,
  type FcMaskSlot,
  type FcTextSlot,
} from '../domain/fc-card-layout';
import type { FcCardRecord } from '../domain/fc-card.policy';
import {
  prepareComposerFonts,
  SvgRasterizer,
} from '../infrastructure/svg-rasterizer';

export class FcCardCompositionError extends Error {}

/** The layer bytes a card needs. A layer the card shows must be present. */
export interface FcCardLayers {
  frame: Buffer;
  face?: Buffer;
  flag?: Buffer;
  league?: Buffer;
  club?: Buffer;
  playStyles?: Buffer[];
}

export interface FcComposeInput {
  card: FcCardRecord;
  layers: FcCardLayers;
  /** Slots this question hides. D-113: a hidden slot is left EMPTY. */
  hide?: readonly FcMaskSlot[];
  /** Output scale; 1 renders the 285x389 box at its CSS size. */
  scale?: number;
}

const esc = (value: string): string =>
  value.replace(/[&<>"']/g, (c) =>
    c === '&'
      ? '&amp;'
      : c === '<'
        ? '&lt;'
        : c === '>'
          ? '&gt;'
          : c === '"'
            ? '&quot;'
            : '&apos;',
  );

const href = (bytes: Buffer): string =>
  `data:image/png;base64,${bytes.toString('base64')}`;

@Injectable()
export class FcCardComposer {
  constructor(private readonly rasterizer: SvgRasterizer) {}

  /**
   * Draws the card as an SVG. Masking is omission: a hidden slot produces no
   * element at all — no silhouette, no blur, no placeholder (D-113).
   */
  buildSvg(input: FcComposeInput): string {
    const { card, layers } = input;
    const hide = new Set<FcMaskSlot>(input.hide ?? []);
    const scale = input.scale ?? 1;
    const W = FC_CARD_BOX.w * scale;
    const H = FC_CARD_BOX.h * scale;
    const bleed = Math.round(FC_CARD_BLEED * W); // whole pixels: this raster
    const canvasW = W + bleed * 2;
    const px = (fraction: number) => fraction * W;
    const py = (fraction: number) => fraction * H;

    if (!layers.frame?.length) {
      throw new FcCardCompositionError('frame layer is required');
    }

    const parts: string[] = [];

    // Frame: object-fit: contain, centred — EA does not stretch it.
    const fit = Math.min(W / FC_FRAME_NATURAL.w, H / FC_FRAME_NATURAL.h);
    const fw = FC_FRAME_NATURAL.w * fit;
    const fh = FC_FRAME_NATURAL.h * fit;
    parts.push(
      `<image x="${(W - fw) / 2}" y="${(H - fh) / 2}" width="${fw}" height="${fh}" href="${href(layers.frame)}"/>`,
    );

    if (!hide.has('face') && layers.face?.length) {
      const side = px(FC_FACE.w);
      parts.push(
        `<image x="${px(FC_FACE.x)}" y="${py(FC_FACE.y)}" width="${side}" height="${side}" preserveAspectRatio="none" href="${href(layers.face)}"/>`,
      );
    }

    const text = (slot: FcTextSlot, value: string, left: number): string => {
      const size = slot.sizeFrac * H;
      const centreX = px(left) + px(slot.w) / 2;
      // line-height equals the font size, so the line box centre is y + size/2
      const centreY = py(slot.y) + size / 2;
      const tracking = slot.trackingEm
        ? ` letter-spacing="${slot.trackingEm * size}"`
        : '';
      const weight = slot.weight === 500 ? ' font-weight="500"' : '';
      return (
        `<text x="${centreX}" y="${centreY}" font-family="${slot.family}"` +
        `${weight} font-size="${size}" fill="${FC_INK}"` +
        ` text-anchor="middle" dominant-baseline="central"${tracking}>` +
        `${esc(value)}</text>`
      );
    };

    if (!hide.has('rating')) {
      parts.push(
        text(FC_TYPOGRAPHY.rating, String(card.rating), FC_TYPOGRAPHY.rating.x),
      );
    }
    if (!hide.has('position')) {
      parts.push(
        text(FC_TYPOGRAPHY.position, card.position, FC_TYPOGRAPHY.position.x),
      );
    }
    if (!hide.has('name')) {
      parts.push(text(FC_TYPOGRAPHY.name, card.name, FC_TYPOGRAPHY.name.x));
    }

    FC_STAT_ORDER.forEach((key, index) => {
      const column = FC_STAT_COLUMNS[index];
      if (hide.has(key)) return; // the label goes with its value
      parts.push(text(FC_TYPOGRAPHY.statLabel, key.toUpperCase(), column));
      parts.push(
        text(FC_TYPOGRAPHY.statValue, String(card.stats[key]), column),
      );
    });

    const badge = (
      slot: 'nationFlag' | 'leagueLogo' | 'clubBadge',
      bytes: Buffer | undefined,
      size: { w: number; h: number },
      centreIndex: number,
    ): void => {
      if (hide.has(slot) || !bytes?.length) return;
      const w = px(size.w);
      const h = py(size.h);
      const cx = px(FC_BADGE_ROW.centresX[centreIndex]);
      const y = py(FC_BADGE_ROW.y) + (py(FC_BADGE_ROW.rowH) - h) / 2;
      parts.push(
        `<image x="${cx - w / 2}" y="${y}" width="${w}" height="${h}" href="${href(bytes)}"/>`,
      );
    };
    badge('nationFlag', layers.flag, FC_BADGE_ROW.flag, 0);
    badge('leagueLogo', layers.league, FC_BADGE_ROW.league, 1);
    badge('clubBadge', layers.club, FC_BADGE_ROW.club, 2);

    // Our three pills, in the bleed margin. See FC_PILL_STYLE.
    const pill = (
      slot: 'altPositions' | 'foot' | 'skillWeakFoot',
      box: { x0: number; x1: number; y0: number; y1: number },
      lines: string[],
    ): void => {
      if (hide.has(slot) || !lines.length) return;
      const x = px(box.x0);
      const y = py(box.y0);
      const w = px(box.x1) - x;
      const h = py(box.y1) - y;
      const size = FC_PILL_STYLE.size * H;
      parts.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}"` +
          ` rx="${h * FC_PILL_STYLE.radiusOfHeight}"` +
          ` fill="${FC_PILL_STYLE.fill}"/>`,
      );
      // Lines share the pill's height evenly and each is centred in its band.
      lines.forEach((line, index) => {
        const band = h / lines.length;
        parts.push(
          `<text x="${x + w / 2}" y="${y + band * (index + 0.5)}"` +
            ` font-family="${FC_PILL_STYLE.family}" font-size="${size}"` +
            ` fill="${FC_PILL_STYLE.ink}" text-anchor="middle"` +
            ` dominant-baseline="central">${esc(line)}</text>`,
        );
      });
    };
    pill('altPositions', FC_PILLS.altPosition, card.altPositions.slice(0, 2));
    pill('foot', FC_PILLS.foot, [card.foot]);
    pill('skillWeakFoot', FC_PILLS.skillWeakFoot, [
      `SM ${card.skillMoves}`,
      `WF ${card.weakFoot}`,
    ]);

    if (!hide.has('playStyle') && layers.playStyles?.length) {
      const spec = FC_PILLS.playStyle;
      layers.playStyles.forEach((bytes, index) => {
        if (!bytes?.length) return;
        parts.push(
          `<image x="${px(spec.x)}" y="${py(spec.y) + index * py(spec.h)}"` +
            ` width="${px(spec.w)}" height="${py(spec.h)}" href="${href(bytes)}"/>`,
        );
      });
    }

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${canvasW}" height="${H}"` +
      ` viewBox="0 0 ${canvasW} ${H}">` +
      // The card is drawn in its own coordinates and shifted right by the
      // bleed, so the pills that hang off its edges stay inside the canvas.
      `<g transform="translate(${bleed},0)">` +
      parts.join('') +
      `</g></svg>`
    );
  }

  async compose(input: FcComposeInput): Promise<Buffer> {
    prepareComposerFonts();
    return this.rasterizer.toPng(this.buildSvg(input));
  }
}
