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

/** What is kept clear around the points of a view, in its pixels. */
interface MapRoom {
  /** More than the rest, for the pins' heads. */
  above: number;
  side: number;
  /** For what is laid over the map. */
  left?: number;
  right?: number;
  below?: number;
}

/**
 * The closest view holding every point, with room around it, and never past the
 * drawn land. On a map too narrow for that, every point comes before the rest.
 * The server takes a pin from any place on Earth, so one past the drawn land
 * counts from its edge.
 */
export function fitView(
  map: TravelCallMapFile,
  points: readonly MapPoint[],
  size: MapSize,
  room: MapRoom,
): MapView {
  const [tx, ty, tw, th] = map.tvBox;
  const drawn = {
    x: tx - DRAWN_PAST,
    y: ty - DRAWN_PAST,
    width: tw + 2 * DRAWN_PAST,
    height: th + 2 * DRAWN_PAST,
  };
  const onto = (at: number, from: number, length: number) =>
    Math.max(from, Math.min(from + length, at));
  const xs = points.map(([x]) => onto(x, drawn.x, drawn.width));
  const ys = points.map(([, y]) => onto(y, drawn.y, drawn.height));
  const left = Math.min(...xs);
  const top = Math.min(...ys);
  const width = Math.max(...xs) - left;
  const height = Math.max(...ys) - top;
  const side = Math.max(size.width * MARGIN, room.side);
  const padLeft = side + (room.left ?? 0);
  const padTop = Math.max(size.height * MARGIN, room.above);
  const padBottom = size.height * MARGIN + (room.below ?? 0);
  const across = size.width - padLeft - side - (room.right ?? 0);
  const down = size.height - padTop - padBottom;
  const scale = Math.max(
    Math.min(
      across / Math.max(width, 1),
      down / Math.max(height, 1),
      Math.min(size.width, size.height) / CLOSEST_UNITS,
    ),
    // Never so far out that the view is larger than the drawing, unless it takes
    // that to hold every point.
    Math.min(
      Math.max(size.width / drawn.width, size.height / drawn.height),
      size.width / Math.max(width, 1),
      size.height / Math.max(height, 1),
    ),
  );
  /** Where the view begins: with every point in it, then on the drawing. */
  const begin = (
    asked: number,
    view: number,
    [from, to]: [number, number],
    [first, last]: [number, number],
  ) =>
    Math.max(
      to - view,
      Math.min(first, last - view),
      Math.min(from, Math.max(first, last - view), asked),
    );
  return {
    scale,
    x: begin(
      left - (padLeft + (across - width * scale) / 2) / scale,
      size.width / scale,
      [left, left + width],
      [drawn.x, drawn.x + drawn.width],
    ),
    y: begin(
      top - (padTop + (down - height * scale) / 2) / scale,
      size.height / scale,
      [top, top + height],
      [drawn.y, drawn.y + drawn.height],
    ),
  };
}

/** Where the photo may be laid over the map; the first is its usual place. */
export const MAP_CORNERS = [
  { side: "left", end: "bottom" },
  { side: "right", end: "bottom" },
  { side: "left", end: "top" },
  { side: "right", end: "top" },
] as const;
export type MapCorner = (typeof MAP_CORNERS)[number];

const overlap = ([ax, ay, aw, ah]: MapBox, [bx, by, bw, bh]: MapBox): number =>
  Math.max(0, Math.min(ax + aw, bx + bw) - Math.max(ax, bx)) *
  Math.max(0, Math.min(ay + ah, by + bh) - Math.max(ay, by));

/** How much of a box is past the map's edge or under the photo, from 0 to 1. */
function unseenShare(
  box: MapBox,
  corner: MapCorner,
  photo: MapSize,
  size: MapSize,
): number {
  const covered: MapBox = [
    corner.side === "left" ? 0 : size.width - photo.width,
    corner.end === "top" ? 0 : size.height - photo.height,
    photo.width,
    photo.height,
  ];
  const seen =
    overlap(box, [0, 0, size.width, size.height]) - overlap(box, covered);
  return 1 - seen / (box[2] * box[3]);
}

/**
 * `fitView` with the photo in the corner, and beside or over what the result is
 * there to show, where most of that is seen. No single corner will do: a country
 * at the edge of its map cannot be moved out from under it.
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
  const tries = MAP_CORNERS.flatMap((corner) =>
    [
      { ...room, [corner.side]: photo.width },
      corner.end === "top"
        ? { ...room, above: room.above + photo.height }
        : { ...room, below: photo.height },
    ].map((kept) => {
      const view = fitView(map, points, size, kept);
      const unseen = shown(view).reduce(
        (sum, box) => sum + unseenShare(box, corner, photo, size),
        0,
      );
      return { view, corner, unseen };
    }),
  );
  return tries.reduce((best, next) => {
    const gain = Math.round((best.unseen - next.unseen) * 100);
    const closer = next.view.scale > best.view.scale * 1.01;
    return gain > 0 || (gain === 0 && closer) ? next : best;
  });
}
