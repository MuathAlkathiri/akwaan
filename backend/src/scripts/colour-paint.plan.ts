import { isDeepStrictEqual } from 'util';
import {
  approvedColourPaint,
  ColourPartQuestion,
} from '../modules/live-game-sessions/domain/colour-part';
import { ClosestColourPaint } from '../modules/world-content/domain/world-content.types';

export interface ColourPaintPlan {
  write: { id: string; paint: ClosestColourPaint }[];
  unchanged: string[];
  /** The question is here but this approval is not for it as it stands. */
  refused: string[];
  absent: string[];
}

/** Which approvals this database's questions can take. Writes nothing. */
export function planColourPaint(
  items: (ColourPartQuestion & { _id: unknown })[],
  approvals: Record<string, ClosestColourPaint>,
): ColourPaintPlan {
  const byId = new Map(items.map((item) => [String(item._id), item]));
  const plan: ColourPaintPlan = {
    write: [],
    unchanged: [],
    refused: [],
    absent: [],
  };
  for (const [id, paint] of Object.entries(approvals)) {
    const item = byId.get(id);
    if (!item) {
      plan.absent.push(id);
      continue;
    }
    const slider = item.mechanicPayload?.closestSlider as
      { paint?: ClosestColourPaint } | undefined;
    const approved = approvedColourPaint({
      media: item.media,
      mechanicPayload: { closestSlider: { ...slider, paint } },
    });
    if (!approved) plan.refused.push(id);
    else if (isDeepStrictEqual(slider?.paint, paint)) plan.unchanged.push(id);
    else plan.write.push({ id, paint });
  }
  return plan;
}
