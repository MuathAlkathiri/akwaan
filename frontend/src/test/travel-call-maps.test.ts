import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { gzipSync } from "node:zlib";
import {
  geoConicConformal,
  geoConicEqualArea,
  geoDistance,
  geoMercator,
} from "d3-geo";
import { describe, expect, it } from "vitest";
import {
  fitView,
  mapProjection,
  type TravelCallMapFile,
} from "@/features/live-game-session/match/travel-call-map.geometry";

const DIR = path.resolve(__dirname, "../../public/maps/travel-call");
/** The 3-point distance of each map, from the server's travel-call-maps.ts. */
const NEAR_KM: Record<string, number> = {
  "arab-countries": 200,
  "western-europe": 150,
  "eastern-europe": 150,
  "east-asia": 300,
  "central-south-asia": 300,
  africa: 200,
  "north-america": 300,
  "south-america": 300,
};
type Point = [number, number];
type Box = [number, number, number, number];

const SERVER = path.resolve(
  __dirname,
  "../../../backend/src/modules/world-content/domain",
);
/** The countries of each map, from the list the server scores with. */
const COUNTRIES = Object.fromEntries(
  [
    ...readFileSync(path.join(SERVER, "travel-call-maps.ts"), "utf8").matchAll(
      /^ {2}'?([a-z-]+)'?: \[\n((?: {4}'[^\]]+)+) {2}\]/gm,
    ),
  ].map(([, key, codes]) => [key!, codes!.match(/[A-Z]{3}/g)!]),
);
/** The outlines the server scores with, as rings of longitude and latitude. */
const SCORED = new Map(
  [
    ...readFileSync(
      path.join(SERVER, "travel-call-outlines.data.ts"),
      "utf8",
    ).matchAll(/^ {2}([A-Z]{3}): '([^']+)'/gm),
  ].map(([, code, written]) => [
    code!,
    written!.split(";").map((ring) => {
      let [lng, lat] = [0, 0];
      return ring.split(" ").map((step): Point => {
        const [dx, dy] = step.split(",").map(Number);
        return [(lng += dx!) / 1000, (lat += dy!) / 1000];
      });
    }),
  ]),
);

function load(key: string) {
  const text = readFileSync(path.join(DIR, `${key}.json`), "utf8");
  const map = JSON.parse(text) as {
    key: string;
    projection: {
      type: "conicConformal" | "conicEqualArea" | "mercator";
      parallels?: Point;
      rotate: Point;
      scale: number;
      translate: Point;
    };
    phoneBox: Box;
    tvBox: Box;
    land: string;
    faint: string;
    borders: string;
    countries: Record<string, { outline: string; box: Box }>;
  };
  const { type, parallels, rotate, scale, translate } = map.projection;
  const projection =
    type === "mercator"
      ? geoMercator()
      : (type === "conicConformal"
          ? geoConicConformal()
          : geoConicEqualArea()
        ).parallels(parallels!);
  projection.rotate(rotate).scale(scale).translate(translate);
  return { map, text, projection };
}

const lines = (d: string): Point[][] =>
  d
    .split("M")
    .filter(Boolean)
    .map((part) =>
      part
        .replace(/Z/g, "")
        .split("L")
        .map((p) => p.split(",").map(Number) as Point),
    );

function inside([x, y]: Point, ring: Point[]) {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi)
      hit = !hit;
  }
  return hit;
}

const side = (a: Point, b: Point, c: Point) =>
  Math.sign((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]));
const cross = (a: Point, b: Point, c: Point, d: Point) =>
  side(a, b, c) !== side(a, b, d) && side(c, d, a) !== side(c, d, b);
const crosses = (walk: Point[], paths: Point[][]) =>
  walk
    .slice(1)
    .some((b, i) =>
      paths.some((path_) =>
        path_.slice(1).some((d, k) => cross(walk[i], b, path_[k], d)),
      ),
    );

/** Whether a browser paints this spot: it counts how often a path turns round it. */
function painted([x, y]: Point, rings: Point[][]) {
  let turns = 0;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [[ax, ay], [bx, by]] = [ring[j]!, ring[i]!];
      if (ay > y === by > y) continue;
      if (x < ((bx - ax) * (y - ay)) / (by - ay) + ax)
        turns += by > ay ? 1 : -1;
    }
  return turns !== 0;
}

/** How far a spot is from the nearest side of any of these rings. */
function reach([x, y]: Point, rings: Point[][]) {
  let near = Infinity;
  for (const ring of rings)
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [ax, ay] = ring[j]!;
      const [dx, dy] = [ring[i]![0] - ax, ring[i]![1] - ay];
      const t = ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1);
      const s = Math.max(0, Math.min(1, t));
      near = Math.min(near, Math.hypot(x - ax - s * dx, y - ay - s * dy));
    }
  return near;
}

const KEYS = Object.keys(NEAR_KM);

describe("travel-call map files", () => {
  it("has exactly the eight maps", () => {
    expect(readdirSync(DIR).sort()).toEqual(
      KEYS.map((k) => `${k}.json`).sort(),
    );
  });

  it.each(KEYS)(
    "%s: the 3-point circle is at least 8 px on a 360 px phone",
    (key) => {
      const { map, projection } = load(key);
      const [x, y, w, h] = map.phoneBox;
      const mid: Point = [x + w / 2, y + h / 2];
      // Average over the four directions, because no flat map keeps all of them.
      const reach = 1;
      const around: Point[] = [
        [mid[0] + reach, mid[1]],
        [mid[0] - reach, mid[1]],
        [mid[0], mid[1] + reach],
        [mid[0], mid[1] - reach],
      ];
      const kmPerUnit =
        around.reduce(
          (sum, p) =>
            sum +
            geoDistance(projection.invert!(mid)!, projection.invert!(p)!) *
              6371,
          0,
        ) / 4;
      expect((NEAR_KM[key] / kmPerUnit) * (324 / w)).toBeGreaterThanOrEqual(8);
    },
  );

  it.each(KEYS)(
    "%s: a point survives there and back, corners included",
    (key) => {
      const { map, projection } = load(key);
      for (const [x, y, w, h] of [map.phoneBox, map.tvBox])
        for (const fx of [0, 0.5, 1])
          for (const fy of [0, 0.5, 1]) {
            const at = projection.invert!([x + w * fx, y + h * fy])!;
            expect(at.every(Number.isFinite)).toBe(true);
            const back = projection.invert!(projection(at)!)!;
            expect(Math.abs(back[0] - at[0])).toBeLessThan(0.01);
            expect(Math.abs(back[1] - at[1])).toBeLessThan(0.01);
          }
    },
  );

  it.each(KEYS)(
    "%s: the frames keep their shape and the phone's sits in the TV's",
    (key) => {
      const { map } = load(key);
      expect(map.key).toBe(key);
      expect(map.phoneBox[2] / map.phoneBox[3]).toBeCloseTo(354 / 392, 2);
      expect(map.tvBox[2] / map.tvBox[3]).toBeCloseTo(920 / 524, 2);
      for (const d of [map.land, map.faint, map.borders])
        expect(d).not.toMatch(/\d\.\d{3}|NaN/);
    },
  );

  it.each(KEYS)("%s: stays small and never names Israel", (key) => {
    const { text } = load(key);
    // What a phone downloads: the site sends these files compressed.
    expect(gzipSync(text).length).toBeLessThanOrEqual(100 * 1024);
    expect(text).not.toMatch(/israel|إسرائيل|اسرائيل/i);
  });

  it.each([
    [
      "Haifa to Ramallah",
      "arab-countries",
      [
        [35.06, 32.72],
        [35.2, 31.9],
      ],
    ],
    [
      "Laayoune to Agadir",
      "arab-countries",
      [
        [-13.0, 27.1],
        [-11.5, 27.7],
        [-10.0, 28.9],
        [-9.3, 30.3],
      ],
    ],
    [
      "Dakhla to Marrakech",
      "arab-countries",
      [
        [-14.5, 23.9],
        [-13.0, 26.5],
        [-9.5, 29.2],
        [-8.0, 31.6],
      ],
    ],
    [
      "Hargeisa to Mogadishu",
      "arab-countries",
      [
        [44.06, 9.56],
        [47.6, 8.7],
        [48.5, 7.5],
        [45.4, 2.3],
      ],
    ],
    [
      "Damascus to the Golan",
      "arab-countries",
      [
        [36.2, 33.5],
        [35.75, 33.0],
      ],
    ],
    [
      "Nicosia north to south",
      "western-europe",
      [
        [33.36, 35.28],
        [33.36, 35.05],
      ],
    ],
    [
      "Srinagar to Gilgit",
      "central-south-asia",
      [
        [74.8, 34.1],
        [74.3, 35.9],
      ],
    ],
    [
      "Srinagar to Aksai Chin",
      "central-south-asia",
      [
        [74.8, 34.1],
        [77.5, 34.2],
        [79.3, 35.2],
      ],
    ],
    [
      "Crimea to Kherson",
      "eastern-europe",
      [
        [34.1, 45.3],
        [33.9, 45.95],
        [33.7, 46.4],
      ],
    ],
  ] as [string, string, Point[]][])(
    "%s is one land with no line across it",
    (_name, key, walk) => {
      const { map, projection } = load(key);
      const steps = walk.map((p) => projection(p) as Point);
      const rings = lines(map.land);
      const ring = rings.find((r) => inside(steps[0], r));
      expect(ring).toBeDefined();
      for (const step of steps) expect(inside(step, ring!)).toBe(true);
      expect(crosses(steps, lines(map.borders))).toBe(false);
    },
  );

  it.each([
    ["arab-countries", [63, 12]],
    ["western-europe", [-15, 50]],
    ["eastern-europe", [35, 43.3]],
    ["east-asia", [150, 25]],
    ["central-south-asia", [65, 10]],
    ["africa", [0, -15]],
    ["north-america", [-140, 35]],
    ["south-america", [-90, -35]],
  ] as [string, Point][])("%s keeps its sea open", (key, sea) => {
    const { map, projection } = load(key);
    const at = projection(sea) as Point;
    for (const shape of [map.land, map.faint])
      expect(lines(shape).filter((ring) => inside(at, ring)).length % 2).toBe(
        0,
      );
  });

  it("still draws ordinary borders: Riyadh to Baghdad crosses one", () => {
    const { map, projection } = load("arab-countries");
    const walk = [
      [46.7, 24.7],
      [44.4, 33.3],
    ].map((p) => projection(p as Point) as Point);
    expect(crosses(walk, lines(map.borders))).toBe(true);
  });

  it("follows the Saudi survey authority's border at its turning points", () => {
    const { map, projection } = load("arab-countries");
    const segments = lines(map.borders).flatMap((l) =>
      l.slice(1).map((p, i) => [l[i], p] as [Point, Point]),
    );
    const reach = (p: Point, [a, b]: [Point, Point]) => {
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const t =
        ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1);
      const s = Math.max(0, Math.min(1, t));
      return Math.hypot(p[0] - a[0] - s * dx, p[1] - a[1] - s * dy);
    };
    // Read from GEOSA's map: Oman corner, Umm az-Zumul, the Jordan corner, UAE.
    for (const corner of [
      [55, 20],
      [55.668, 22],
      [38.007, 30.503],
      [51.971, 23.686],
    ]) {
      const at = projection(corner as Point) as Point;
      const gap = Math.min(...segments.map((s) => reach(at, s)));
      expect(gap).toBeLessThan(0.2);
    }
  });

  it.each(KEYS)("%s: outlines each of its countries, and no other", (key) => {
    const { map } = load(key);
    expect(Object.keys(map.countries).sort()).toEqual(
      [...COUNTRIES[key]!].sort(),
    );
    const [x, y, w, h] = map.tvBox;
    for (const [code, { outline, box }] of Object.entries(map.countries)) {
      expect(
        lines(outline).some((ring) => ring.length > 2),
        code,
      ).toBe(true);
      expect(outline, code).not.toMatch(/\d\.\d{3}|NaN/);
      expect(box.every(Number.isFinite), code).toBe(true);
      expect(Math.min(box[2], box[3]), code).toBeGreaterThan(0);
      // Somewhere a room's screen shows: the reveal has to hold it.
      expect(box[0], code).toBeLessThan(x + w);
      expect(box[0] + box[2], code).toBeGreaterThan(x);
      expect(box[1], code).toBeLessThan(y + h);
      expect(box[1] + box[3], code).toBeGreaterThan(y);
    }
  });

  it.each(KEYS)("%s: what is drawn is what the server scores", (key) => {
    const { map, projection } = load(key);
    const [x, y, w, h] = map.tvBox;
    for (const [code, { outline }] of Object.entries(map.countries)) {
      const scored = SCORED.get(code)!.map((ring) =>
        ring.map((p) => projection(p) as Point),
      );
      const off = lines(outline)
        .flat()
        // The drawing stops a little past the room's screen.
        .filter(([px, py]) => px > x && px < x + w && py > y && py < y + h)
        .filter((_, i) => i % 7 === 0)
        .map((p) => reach(p, scored));
      // In map units, which are phone pixels.
      expect(Math.max(0, ...off), code).toBeLessThan(0.6);
    }
  });

  it("holds a country's body in its box, without an island far out at sea", () => {
    const { map, projection } = load("western-europe");
    const holds = (code: string, at: Point) => {
      const [x, y, w, h] = map.countries[code]!.box;
      const [px, py] = projection(at) as Point;
      return px >= x && px <= x + w && py >= y && py <= y + h;
    };
    expect(holds("PRT", [-9.14, 38.72])).toBe(true);
    expect(holds("PRT", [-25.5, 37.8])).toBe(false);
    expect(holds("GRC", [24.9, 35.2])).toBe(true);
  });

  it.each(KEYS)("%s: no pin on Earth pulls the result off the map", (key) => {
    // The server takes any position, so a tampered phone can send these.
    const map = load(key).map as unknown as TravelCallMapFile;
    const project = mapProjection(map);
    const [, , width, height] = map.tvBox;
    const size = { width: 693, height: 447 };
    const wholeMap = Math.min(
      size.width / (width + 24),
      size.height / (height + 24),
    );
    for (const lat of [-90, -45, 0, 45, 90]) {
      for (const lng of [-150, -90, -30, 30, 90, 150]) {
        const view = fitView(
          map,
          [[map.phoneBox[0], map.phoneBox[1]], project([lng, lat])!],
          size,
          { above: 130, side: 62 },
        );
        expect(view.scale).toBeGreaterThanOrEqual(wholeMap - 0.001);
      }
    }
  });

  it.each(KEYS)("%s: a country's box is what a phone can pin of it", (key) => {
    const { map } = load(key);
    const [left, top, width, height] = map.phoneBox;
    const past = Object.entries(map.countries).filter(
      ([, { box }]) =>
        box[0] < left ||
        box[1] < top ||
        box[0] + box[2] > left + width + 0.01 ||
        box[1] + box[3] > top + height + 0.01,
    );
    // Cape Verde is off that map, so `check_travel_call_places.py` refuses it.
    expect(past.map(([code]) => code)).toEqual(key === "africa" ? ["CPV"] : []);
  });

  it.each([
    ["Srinagar", "central-south-asia", [74.8, 34.1], ["PAK", "IND"]],
    ["Gilgit", "central-south-asia", [74.3, 35.9], ["PAK", "IND"]],
    ["Simferopol", "eastern-europe", [34.1, 44.95], ["RUS", "UKR"]],
    ["Laayoune", "arab-countries", [-13, 27.1], ["MAR"]],
    ["Maseru, inside South Africa", "africa", [28.3, -29.6], ["LSO"]],
    ["Mariehamn", "western-europe", [19.95, 60.18], ["FIN"]],
  ] as [string, string, Point, string[]][])(
    "%s is drawn in every country that calls it its own",
    (_name, key, at, codes) => {
      const { map, projection } = load(key);
      const spot = projection(at) as Point;
      const owners = Object.entries(map.countries)
        .filter(([, { outline }]) => painted(spot, lines(outline)))
        .map(([code]) => code);
      expect(owners.sort()).toEqual([...codes].sort());
    },
  );
});
