import {
  geoConicConformal,
  geoConicEqualArea,
  geoMercator,
  type GeoProjection,
} from "d3-geo";

/** A place on the earth, as the server takes it. */
export interface LatLng {
  lat: number;
  lng: number;
}
export type MapPoint = [number, number];
/** x, y, width, height in the map file's own units. */
export type MapBox = [number, number, number, number];

/** One prepared map: `frontend/scripts/build-travel-call-maps.mjs` writes it. */
export interface TravelCallMapFile {
  key: string;
  projection: {
    type: "conicConformal" | "conicEqualArea" | "mercator";
    parallels?: [number, number];
    rotate: [number, number];
    scale: number;
    translate: [number, number];
  };
  phoneBox: MapBox;
  tvBox: MapBox;
  land: string;
  faint: string;
  borders: string;
  /** Every country of the region by its code, for lighting one in a result. */
  countries: Record<string, { outline: string; box: MapBox }>;
}

/** Turns a longitude and latitude into the exact spot on the drawing, and back. */
export function mapProjection(map: TravelCallMapFile): GeoProjection {
  const { type, parallels, rotate, scale, translate } = map.projection;
  const projection =
    type === "mercator"
      ? geoMercator()
      : (type === "conicConformal"
          ? geoConicConformal()
          : geoConicEqualArea()
        ).parallels(parallels ?? [0, 60]);
  return projection.rotate(rotate).scale(scale).translate(translate);
}

/** How far past its frames the builder draws the land. */
const DRAWN_PAST = 12;
/** The share of the view kept clear around every point of a zoomed reveal. */
const MARGIN = 0.12;
/** The closest the reveal zooms: past this the coastline is only straight lines. */
const CLOSEST_UNITS = 70;

export interface MapSize {
  width: number;
  height: number;
}
/** Map units at the view's top left corner, and pixels per unit. */
export interface MapView {
  x: number;
  y: number;
  scale: number;
}

/** Where a point of the map file stands in a view, in its pixels. */
export function pointInView([x, y]: MapPoint, view: MapView): MapPoint {
  return [(x - view.x) * view.scale, (y - view.y) * view.scale];
}

/** The whole frame, centred in the space the map has. */
export function frameView(box: MapBox, size: MapSize): MapView {
  const scale = Math.min(size.width / box[2], size.height / box[3]);
  return {
    scale,
    x: box[0] + box[2] / 2 - size.width / scale / 2,
    y: box[1] + box[3] / 2 - size.height / scale / 2,
  };
}

/**
 * The closest view holding every point, with room around it — more above, for
 * the pins' heads — and never past the drawn land. `left` and `right` are kept
 * clear for what is laid over the map.
 */
export function fitView(
  map: TravelCallMapFile,
  points: readonly MapPoint[],
  size: MapSize,
  room: { above: number; side: number; left?: number; right?: number },
): MapView {
  const [tx, ty, tw, th] = map.tvBox;
  const drawn = {
    x: tx - DRAWN_PAST,
    y: ty - DRAWN_PAST,
    width: tw + 2 * DRAWN_PAST,
    height: th + 2 * DRAWN_PAST,
  };
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const side = Math.max(size.width * MARGIN, room.side);
  const padLeft = side + (room.left ?? 0);
  const padTop = Math.max(size.height * MARGIN, room.above);
  const padBottom = size.height * MARGIN;
  const across = size.width - padLeft - side - (room.right ?? 0);
  const down = size.height - padTop - padBottom;
  const scale = Math.max(
    Math.min(
      across / Math.max(width, 1),
      down / Math.max(height, 1),
      Math.min(size.width, size.height) / CLOSEST_UNITS,
    ),
    // Never so far out that the view is larger than the drawing.
    size.width / drawn.width,
    size.height / drawn.height,
  );
  const clamp = (value: number, low: number, high: number) =>
    Math.max(low, Math.min(high, value));
  return {
    scale,
    x: clamp(
      left - (padLeft + (across - width * scale) / 2) / scale,
      drawn.x,
      drawn.x + drawn.width - size.width / scale,
    ),
    y: clamp(
      top - (padTop + (down - height * scale) / 2) / scale,
      drawn.y,
      drawn.y + drawn.height - size.height / scale,
    ),
  };
}

/** Where the photo may be laid over the map; the first is its usual place. */
const CORNERS = [
  { side: "left", end: "bottom" },
  { side: "right", end: "bottom" },
  { side: "left", end: "top" },
  { side: "right", end: "top" },
] as const;
export type MapCorner = (typeof CORNERS)[number];

/** How much of `[x, y, width, height]` lies under the photo, from 0 to 1. */
function hiddenShare(
  [x, y, width, height]: MapBox,
  corner: MapCorner,
  photo: MapSize,
  size: MapSize,
): number {
  const left = corner.side === "left" ? 0 : size.width - photo.width;
  const top = corner.end === "top" ? 0 : size.height - photo.height;
  const across = Math.min(x + width, left + photo.width) - Math.max(x, left);
  const down = Math.min(y + height, top + photo.height) - Math.max(y, top);
  return (Math.max(0, across) * Math.max(0, down)) / (width * height);
}

/**
 * `fitView` with the photo in the corner where it hides the least of what the
 * result is there to show. No single corner will do: a country at the edge of
 * its map cannot be moved out from under it.
 */
export function fitViewBesidePhoto(
  map: TravelCallMapFile,
  points: readonly MapPoint[],
  size: MapSize,
  room: { above: number; side: number },
  photo: MapSize,
  /** What has to be seen, in pixels of the view. */
  shown: (view: MapView) => readonly MapBox[],
): { view: MapView; corner: MapCorner } {
  const tries = CORNERS.map((corner) => {
    const view = fitView(map, points, size, {
      ...room,
      [corner.side]: photo.width,
    });
    const hidden = shown(view).reduce(
      (sum, box) => sum + hiddenShare(box, corner, photo, size),
      0,
    );
    return { view, corner, hidden };
  });
  return tries.reduce((best, next) =>
    next.hidden < best.hidden ? next : best,
  );
}
