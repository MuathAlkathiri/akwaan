import { Injectable } from '@nestjs/common';
import {
  FC_BADGE_ROW,
  FC_CARD_BOX,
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

    // Our own annotations, in Akwaan's plum, inside the card where futwiz
    // showed these belong. See FC_PILL_STYLE and FC_PILLS.
    const panel = (box: { x: number; y: number; w: number; h: number }) =>
      `<rect x="${px(box.x)}" y="${py(box.y)}" width="${px(box.w)}"` +
      ` height="${py(box.h)}" rx="${py(box.h) * FC_PILL_STYLE.radiusOfHeight}"` +
      ` fill="${FC_PILL_STYLE.fill}"/>`;
    const pillText = (
      box: { x: number; y: number; w: number; h: number },
      line: string,
      size: number,
    ) =>
      `<text x="${px(box.x + box.w / 2)}" y="${py(box.y + box.h / 2)}"` +
      ` font-family="${FC_PILL_STYLE.family}" font-size="${size * H}"` +
      ` fill="${FC_PILL_STYLE.ink}" text-anchor="middle"` +
      ` dominant-baseline="central">${esc(line)}</text>`;

    if (!hide.has('altPositions')) {
      // Tags stack downward from the measured first one; every one is
      // drawn (REVIEW.md round 1: a third pill is part of the card).
      card.altPositions.forEach((position, index) => {
        const tag = {
          ...FC_PILLS.altPosition,
          y: FC_PILLS.altPosition.y + index * FC_PILLS.altPosition.h,
        };
        parts.push(panel(tag), pillText(tag, position, FC_PILL_STYLE.tagSize));
      });
    }

    // One panel carries both, so it is drawn when either is still showing,
    // and each line answers to its own mask slot.
    const showSkills = !hide.has('skillWeakFoot');
    const showFoot = !hide.has('foot');
    if (showSkills || showFoot) {
      const box = FC_PILLS.statsPanel;
      parts.push(panel(box));
      const lines: Array<string | null> = [
        showSkills ? `SM ${card.skillMoves}` : null,
        showSkills ? `WF ${card.weakFoot}` : null,
        showFoot ? (card.foot === 'R' ? 'Right' : 'Left') : null,
      ];
      lines.forEach((line, index) => {
        if (!line) return;
        const band = box.h / lines.length;
        parts.push(
          pillText(
            { ...box, y: box.y + band * index, h: band },
            line,
            FC_PILL_STYLE.statSize,
          ),
        );
      });
    }

    if (!hide.has('playStyle') && layers.playStyles?.length) {
      const spec = FC_PILLS.playStyle;
      layers.playStyles.forEach((bytes, index) => {
        if (!bytes?.length) return;
        parts.push(
          `<image x="${px(spec.x)}" y="${py(spec.y + index * spec.h)}"` +
            ` width="${px(spec.w)}" height="${py(spec.h)}" href="${href(bytes)}"/>`,
        );
      });
    }

    return (
      `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">` +
      parts.join('') +
      `</svg>`
    );
  }

  async compose(input: FcComposeInput): Promise<Buffer> {
    prepareComposerFonts();
    // Every layer is embedded as PNG: the SVG renderer draws a WebP layer
    // (the stored FC27 Gold frame is one) as nothing, silently.
    const png = (bytes?: Buffer) =>
      bytes?.length
        ? this.rasterizer.rasterToPng(bytes)
        : Promise.resolve(bytes);
    const { layers } = input;
    const normalised: FcCardLayers = {
      frame: (await png(layers.frame))!,
      face: await png(layers.face),
      flag: await png(layers.flag),
      league: await png(layers.league),
      club: await png(layers.club),
      playStyles: layers.playStyles
        ? ((await Promise.all(layers.playStyles.map(png))) as Buffer[])
        : undefined,
    };
    return this.rasterizer.toPng(
      this.buildSvg({ ...input, layers: normalised }),
    );
  }
}
