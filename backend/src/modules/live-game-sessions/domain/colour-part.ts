import { createHash } from 'crypto';
import {
  ClosestColourPaint,
  ClosestSliderConfig,
} from '../../world-content/domain/world-content.types';

/** What of a question decides whether its asked part can be painted. */
export interface ColourPartQuestion {
  media?: { type?: string; assets?: { url?: string }[] } | null;
  mechanicPayload?: Record<string, unknown>;
}

export const COLOUR_PART_LAYERS = ['picture', 'cover'] as const;
export type ColourPartLayer = (typeof COLOUR_PART_LAYERS)[number];

const isFraction = (value: unknown) =>
  typeof value === 'number' && value >= 0 && value <= 1;

function isOutline(outline: unknown): boolean {
  return (
    Array.isArray(outline) &&
    outline.length > 0 &&
    outline.every(
      (polygon) =>
        Array.isArray(polygon) &&
        polygon.length >= 3 &&
        polygon.every(
          (point) =>
            Array.isArray(point) &&
            point.length === 2 &&
            point.every(isFraction),
        ),
    )
  );
}

/**
 * The approval a colour question carries, or null when it has none that holds:
 * never given, given to a picture since replaced, or malformed. Null always
 * means the phone keeps its coloured circle.
 */
export function approvedColourPaint(
  item: ColourPartQuestion,
): ClosestColourPaint | null {
  const slider = item.mechanicPayload?.closestSlider as
    ClosestSliderConfig | undefined;
  if (slider?.mode !== 'colour-hue' || !slider.paint) return null;
  const { picture, outline } = slider.paint;
  if (!picture || item.media?.type !== 'image') return null;
  if (item.media.assets?.[0]?.url !== picture) return null;
  if (outline !== undefined && !isOutline(outline)) return null;
  return slider.paint;
}

/**
 * A name for exactly this approval, so a cached layer never outlives it. It is
 * sent to players, so it is made from the picture and the outline alone: a
 * digest that included the hue could be undone by trying all 360.
 */
export function colourPartVersion(item: ColourPartQuestion): string | null {
  const paint = approvedColourPaint(item);
  if (!paint) return null;
  const { picture, outline, spread, whole } = paint;
  return createHash('sha256')
    .update(JSON.stringify([picture, outline, spread, whole]))
    .digest('hex')
    .slice(0, 12);
}

export function colourPartUrls(
  itemId: string,
  version: string,
): Record<ColourPartLayer, string> {
  return {
    picture: `/colour-parts/${itemId}/${version}/picture.webp`,
    cover: `/colour-parts/${itemId}/${version}/cover.webp`,
  };
}
