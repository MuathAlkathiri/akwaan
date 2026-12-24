/**
 * Draws the eight region maps of «رسالة من المسافر» into
 * `public/maps/travel-call/<mapKey>.json`, and writes the outlines the server
 * scores a whole country with into `backend/.../travel-call-outlines.data.ts`.
 * Both come from the same repaired lines, so what a player sees and what pays
 * cannot drift apart. Run from `frontend`:
 *
 *   node scripts/build-travel-call-maps.mjs
 *
 * Outlines: Natural Earth (public domain), 1:50m, through `world-atlas`.
 * Regions: `backend/.../travel-call-maps.ts`, the list the server scores with.
 * Borders: section 10 of docs/superpowers/specs/2026-12-22-travel-call-design.md.
 * The Kingdom's border is the Saudi survey authority's own line, not Natural
 * Earth's. No map carries a name of any kind.
 */
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  geoArea,
  geoConicConformal,
  geoConicEqualArea,
  geoContains,
  geoMercator,
  geoPath,
} from "d3-geo";
import { merge, mesh } from "topojson-client";
import {
  TRAVEL_CALL_COUNTRIES,
  TRAVEL_CALL_MAP_KEYS,
} from "../../backend/src/modules/world-content/domain/travel-call-maps.ts";

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, "../public/maps/travel-call");
const SCORED = path.join(
  here,
  "../../backend/src/modules/world-content/domain/travel-call-outlines.data.ts",
);
const require = createRequire(import.meta.url);

// ---------------------------------------------------------------- border lines

/**
 * The Kingdom's land border, read from the line stored inside GEOSA's
 * georeferenced PDF «خارطة المملكة والإقليم المجاور (1).pdf» on
 * https://www.geosa.gov.sa/ar/Pages/BorderMaps.aspx (read 2026-12-22), thinned
 * to about 1 km. Each line is named after the neighbour on its other side.
 */
// prettier-ignore
const KINGDOM_BORDER = {
  Yemen: [[42.774,16.402],[42.806,16.402],[42.832,16.377],[42.956,16.402],[42.936,16.409],[42.949,16.5],[43.02,16.526],[43.118,16.526],[43.124,16.578],[43.144,16.604],[43.144,16.675],[43.234,16.642],[43.234,16.688],[43.209,16.707],[43.228,16.746],[43.254,16.74],[43.267,16.753],[43.254,16.759],[43.267,16.798],[43.234,16.805],[43.221,16.837],[43.15,16.876],[43.137,16.915],[43.196,16.947],[43.176,16.967],[43.189,16.98],[43.176,17.025],[43.228,17.012],[43.234,17.032],[43.247,17.012],[43.228,17.077],[43.189,17.096],[43.163,17.09],[43.15,17.174],[43.215,17.213],[43.196,17.246],[43.209,17.265],[43.338,17.304],[43.325,17.33],[43.228,17.388],[43.247,17.401],[43.228,17.434],[43.254,17.46],[43.241,17.479],[43.358,17.557],[43.377,17.544],[43.377,17.557],[43.423,17.564],[43.474,17.55],[43.494,17.525],[43.559,17.492],[43.682,17.369],[43.786,17.375],[43.831,17.337],[43.967,17.33],[44.013,17.401],[44.026,17.388],[44.065,17.408],[44.11,17.369],[44.136,17.408],[44.35,17.434],[44.467,17.434],[44.551,17.408],[44.648,17.434],[45.219,17.434],[45.375,17.343],[45.427,17.33],[46.127,17.246],[46.367,17.233],[46.75,17.285],[47.003,16.947],[47.184,16.947],[47.47,17.116],[47.599,17.453],[48.183,18.167],[49.091,18.608],[50.836,18.796],[51.978,18.997]],
  Oman: [[51.978,18.997],[55,20.002],[55.668,22],[55.201,22.707]],
  "United Arab Emirates": [[51.588,24.264],[51.588,24.127],[51.971,23.686],[52.581,22.94],[55.136,22.629],[55.201,22.707]],
  Qatar: [[50.81,24.744],[50.927,24.542],[50.998,24.497],[51.096,24.471],[51.316,24.484],[51.368,24.523],[51.413,24.594],[51.4,24.627]],
  Kuwait: [[48.43,28.531],[47.703,28.525],[47.71,28.544],[47.651,28.596],[47.593,28.687],[47.587,28.836],[47.463,28.998],[46.575,29.102],[46.51,29.089]],
  Iraq: [[46.51,29.089],[46.438,29.063],[46.367,29.063],[44.72,29.199],[43.247,30.289],[42.087,31.113],[41.438,31.372],[40.413,31.949],[39.2,32.157]],
  Jordan: [[39.2,32.157],[39.006,32.001],[37.008,31.502],[38.007,30.503],[37.669,30.334],[37.507,30.004],[36.755,29.867],[36.508,29.498],[36.074,29.186],[34.958,29.355]],
};

/**
 * Edges of areas GEOSA's maps do not settle, from Natural Earth's 1:10m
 * disputed-areas layer (ne_10m_admin_0_disputed_areas). The Golan is Syria's, so
 * its western edge is the border. Kashmir is kept in one piece, so its outer
 * edge replaces the lines that run through it.
 */
// prettier-ignore
const GOLAN_WEST = [[35.636,32.679],[35.612,32.682],[35.595,32.707],[35.641,32.772],[35.641,32.865],[35.602,32.909],[35.62,32.984],[35.588,33.018],[35.634,33.052],[35.672,33.15],[35.666,33.247],[35.604,33.24],[35.62,33.27],[35.654,33.262],[35.712,33.307],[35.716,33.327],[35.769,33.343],[35.821,33.407]];
// prettier-ignore
const KASHMIR_NORTH = [[75.981,36.445],[76.149,36.425],[76.239,36.32],[76.389,36.31],[76.469,36.22],[76.719,36.16],[76.779,36.04],[76.779,35.91],[76.839,35.86],[77.009,35.82],[77.09,35.74],[77.209,35.71],[77.349,35.72],[77.421,35.64],[77.469,35.652],[77.52,35.477]];
// prettier-ignore
const KASHMIR_EAST = [[77.52,35.477],[77.8,35.495],[77.89,35.482],[77.955,35.562],[78.102,35.538],[78.162,35.624],[78.276,35.695],[78.545,35.781],[78.665,35.853],[78.971,35.887],[79.133,35.836],[79.194,35.887],[79.184,35.941],[79.324,35.98],[79.4,35.962],[79.461,35.886],[79.738,35.802],[79.876,35.785],[80.005,35.839],[80.111,35.68],[80.292,35.607],[80.326,35.467],[80.284,35.446],[80.261,35.27],[80.188,35.151],[80.163,34.951],[80.078,34.837],[80.05,34.673],[79.996,34.647],[79.867,34.658],[79.813,34.565],[79.702,34.52],[79.737,34.463],[79.713,34.415],[79.523,34.426],[79.552,34.21],[79.488,34.182],[79.495,34.106],[79.406,34.022],[79.132,34.026],[78.903,33.983],[78.898,33.907],[78.991,33.752],[79.013,33.634],[78.896,33.62],[78.918,33.386]];

/**
 * The two sides of Kashmir that are no country's border, so the outlines do not
 * have them: the Indian states south of it, and the Pakistani provinces west of
 * it. Placed by hand to about 15 km, under half a phone pixel on that map.
 */
// prettier-ignore
const KASHMIR_SOUTH = [[78.4,32.53],[78,32.6],[77.58,32.92],[77.2,32.9],[76.8,33.1],[76.4,33.17],[76.05,32.95],[75.93,32.88],[75.9,32.62],[75.72,32.45],[75.58,32.37],[75.36,32.27]];
// prettier-ignore
const KASHMIR_WEST = [[74.4,32.78],[74.1,32.86],[73.64,33.1],[73.6,33.4],[73.55,33.65],[73.48,34],[73.42,34.35],[73.5,34.6],[73.75,34.82],[74.05,35.15],[73.8,35.3],[73.45,35.52],[73.1,35.7],[72.75,35.9],[72.52,36.07],[72.6,36.35],[73,36.7],[73.6,36.9]];
/** Where Afghanistan, Pakistan and China meet: Kashmir's far corner. */
const KASHMIR_CORNER = [74.9, 37.23];

/** Where no line may show: the control line in Kashmir, and Crimea's isthmus. */
const NO_LINE = [
  { between: ["IND", "PAK"], box: [73.3, 32.45, 77.9, 35.8] },
  { between: ["RUS", "UKR"], box: [33.3, 45.5, 35.4, 46.3] },
];

// -------------------------------------------------------------- country codes

/** Natural Earth shapes that belong to another country on our maps. */
const PART_OF = {
  Israel: "PSE",
  "W. Sahara": "MAR",
  Somaliland: "SOM",
  "N. Cyprus": "CYP",
  Åland: "FIN",
  "Siachen Glacier": "IND",
  Kosovo: "XKX",
};

/** ISO numeric (what world-atlas stores) for each alpha-3 code we draw. */
// prettier-ignore
const NUMERIC = {
  SAU:682,ARE:784,KWT:414,QAT:634,BHR:48,OMN:512,YEM:887,IRQ:368,SYR:760,LBN:422,JOR:400,PSE:275,EGY:818,SDN:729,LBY:434,TUN:788,DZA:12,MAR:504,MRT:478,SOM:706,DJI:262,COM:174,
  GBR:826,IRL:372,FRA:250,ESP:724,PRT:620,ITA:380,DEU:276,NLD:528,BEL:56,LUX:442,CHE:756,AUT:40,DNK:208,NOR:578,SWE:752,FIN:246,ISL:352,GRC:300,AND:20,MCO:492,SMR:674,LIE:438,MLT:470,VAT:336,CYP:196,
  RUS:643,UKR:804,BLR:112,MDA:498,POL:616,CZE:203,SVK:703,HUN:348,ROU:642,BGR:100,SRB:688,MNE:499,MKD:807,ALB:8,BIH:70,HRV:191,SVN:705,EST:233,LVA:428,LTU:440,
  CHN:156,JPN:392,KOR:410,PRK:408,MNG:496,TWN:158,HKG:344,MAC:446,VNM:704,LAO:418,KHM:116,THA:764,MMR:104,MYS:458,SGP:702,IDN:360,BRN:96,PHL:608,TLS:626,
  TUR:792,GEO:268,ARM:51,AZE:31,IRN:364,KAZ:398,UZB:860,TKM:795,KGZ:417,TJK:762,AFG:4,PAK:586,IND:356,NPL:524,BTN:64,BGD:50,LKA:144,MDV:462,
  KEN:404,TZA:834,UGA:800,RWA:646,BDI:108,ETH:231,ERI:232,SSD:728,COD:180,COG:178,GAB:266,GNQ:226,CMR:120,CAF:140,TCD:148,NER:562,NGA:566,BEN:204,TGO:768,GHA:288,CIV:384,BFA:854,MLI:466,SEN:686,GMB:270,GNB:624,GIN:324,SLE:694,LBR:430,CPV:132,STP:678,AGO:24,ZMB:894,MWI:454,MOZ:508,ZWE:716,BWA:72,NAM:516,ZAF:710,LSO:426,SWZ:748,MDG:450,MUS:480,SYC:690,
  USA:840,CAN:124,MEX:484,GTM:320,BLZ:84,HND:340,SLV:222,NIC:558,CRI:188,PAN:591,CUB:192,JAM:388,HTI:332,DOM:214,PRI:630,BHS:44,TTO:780,BRB:52,LCA:662,VCT:670,GRD:308,DMA:212,ATG:28,KNA:659,
  BRA:76,ARG:32,CHL:152,PER:604,COL:170,VEN:862,ECU:218,BOL:68,PRY:600,URY:858,GUY:328,SUR:740,
};
const ALPHA = new Map(
  Object.entries(NUMERIC).map(([code, n]) => [
    String(n).padStart(3, "0"),
    code,
  ]),
);

// ---------------------------------------------------------------------- frames

/**
 * `keep` are the farthest places a pin must reach; the frame is the tightest
 * one that holds them all.
 */
const FRAMES = {
  "arab-countries": {
    type: "conicEqualArea",
    parallels: [5, 32],
    rotate: [-21.3, 0],
    keep: [
      [-17, 21],
      [-13, 28],
      [59.9, 22.5],
      [44, 37.3],
      [10, 37.5],
      [43.5, -12.3],
    ],
  },
  "western-europe": {
    type: "conicConformal",
    parallels: [42, 58],
    rotate: [-5, 0],
    keep: [
      [-10.5, 36],
      [-10.5, 52],
      [-8, 60],
      [19, 60],
      [19, 36],
      [5, 61.5],
      [5, 35.6],
      [-23.8, 64.5],
      [28.5, 69.8],
      [34.6, 34.6],
    ],
  },
  "eastern-europe": {
    type: "conicConformal",
    parallels: [44, 62],
    rotate: [-37, 0],
    keep: [
      [12, 50.3],
      [13.4, 45.4],
      [19.3, 39.6],
      [33, 69.5],
      [60, 66],
      [61, 55],
      [47.5, 41.3],
    ],
  },
  "east-asia": {
    type: "conicEqualArea",
    parallels: [5, 40],
    rotate: [-109, 0],
    keep: [
      [74, 39],
      [88, 49],
      [120, 53],
      [145.7, 43.8],
      [95, 5.5],
      [105, -7],
      [140.9, -9],
    ],
  },
  "central-south-asia": {
    type: "conicEqualArea",
    parallels: [12, 45],
    rotate: [-61, 0],
    keep: [
      [26, 41],
      [27, 36.5],
      [51, 51],
      [70, 55],
      [87, 49],
      [97, 28],
      [92.5, 20.8],
      [73.2, -0.8],
    ],
  },
  africa: {
    type: "conicEqualArea",
    parallels: [-28, 14],
    rotate: [-20, 0],
    keep: [
      [-17.6, 14.7],
      [57.8, -20.3],
      [55.6, -4.6],
      [18.5, -34.9],
      [15, 23],
    ],
  },
  "north-america": {
    type: "conicEqualArea",
    parallels: [20, 60],
    rotate: [98, 0],
    keep: [
      [-166, 65],
      [-156, 71],
      [-155, 58],
      [-117, 32],
      [-105, 20],
      [-79, 7.2],
      [-59.4, 13],
      [-52.7, 47.5],
      [-65, 68],
    ],
  },
  "south-america": {
    type: "conicEqualArea",
    parallels: [-42, 0],
    rotate: [63, 0],
    keep: [
      [-91.7, -0.5],
      [-72, 12.4],
      [-34.8, -8],
      [-68, -55.8],
      [-75.7, -50],
      [-109.4, -27.1],
    ],
  },
};
const PHONE = [354, 392];
const TV = [920, 524];
/** Space round the outermost place, in map units. */
const EDGE = 5;
/** Land drawn past the frames, so a zoomed reveal never meets a cut edge. */
const BLEED = 12;
/** Coast detail kept, in map units: under a fifth of a phone pixel. */
const DETAIL = 0.14;
/** The same for the server, in kilometres: a sixth of that pixel at its finest. */
const DETAIL_KM = 3;
/** A country drawn on its own keeps a short border's shape: this share of it. */
const SHORT_LINE = 0.03;
/** A finger's spot, 8 px on a 360 px phone, whose map is 324 px wide. */
const FINGER = (8 * PHONE[0]) / 324;

// ------------------------------------------------------------- topology repair

const topology = loadTopology();
const countries = topology.objects.countries;

function loadTopology() {
  const t = JSON.parse(
    readFileSync(require.resolve("world-atlas/countries-50m.json"), "utf8"),
  );
  const { scale, translate } = t.transform;
  t.arcs = t.arcs.map((arc) => {
    let x = 0;
    let y = 0;
    return arc.map(([dx, dy]) => [
      (x += dx) * scale[0] + translate[0],
      (y += dy) * scale[1] + translate[1],
    ]);
  });
  delete t.transform;
  return t;
}

const named = (name) => {
  const found = countries.geometries.find((g) => g.properties.name === name);
  if (!found) throw new Error(`world-atlas has no «${name}»`);
  return found;
};
const arcsOf = (geometry) =>
  new Set(geometry.arcs.flat(Infinity).map((i) => (i < 0 ? ~i : i)));
const gap = (a, b) =>
  Math.hypot(a[0] - b[0], a[1] - b[1], (a[2] ?? 0) - (b[2] ?? 0));
const same = (a, b) => gap(a, b) < 1e-9;
const closest = (line, point) =>
  line.reduce(
    (best, p, i) => (gap(p, point) < gap(line[best], point) ? i : best),
    0,
  );

/** The shared border of two countries, as chains of touching arcs. */
function sharedChains(a, b) {
  const inB = arcsOf(named(b));
  const left = [...arcsOf(named(a))].filter((i) => inB.has(i));
  const chains = [];
  while (left.length) {
    const chain = [{ i: left.shift(), flip: false }];
    const end = (link, last) =>
      topology.arcs[link.i].at(last !== link.flip ? -1 : 0);
    for (let grew = true; grew;) {
      grew = false;
      for (const i of left) {
        const arc = topology.arcs[i];
        const tail = end(chain.at(-1), true);
        const head = end(chain[0], false);
        if (same(arc[0], tail)) chain.push({ i, flip: false });
        else if (same(arc.at(-1), tail)) chain.push({ i, flip: true });
        else if (same(arc.at(-1), head)) chain.unshift({ i, flip: false });
        else if (same(arc[0], head)) chain.unshift({ i, flip: true });
        else continue;
        left.splice(left.indexOf(i), 1);
        grew = true;
        break;
      }
    }
    chains.push(chain);
  }
  return chains;
}

const chainLine = (chain, arcs = topology.arcs) =>
  chain.flatMap(({ i, flip }) => (flip ? [...arcs[i]].reverse() : arcs[i]));
const nearest = (chains, spot) =>
  chains.sort(
    (p, q) =>
      Math.min(...chainLine(p).map((x) => gap(x, spot))) -
      Math.min(...chainLine(q).map((x) => gap(x, spot))),
  )[0];

/**
 * Puts `redraw(old line)` in place of one border, and moves every other line
 * that met it to the new end, so all neighbours stay closed.
 */
function redrawBorder(a, b, redraw, near) {
  const chains = sharedChains(a, b);
  const chain = near ? nearest(chains, near) : chains[0];
  if (!chain || (!near && chains.length !== 1))
    throw new Error(`${a}–${b}: expected one border, found ${chains.length}`);
  const old = chainLine(chain);
  let line = redraw(old);
  if (gap(line[0], old[0]) > gap(line.at(-1), old[0]))
    line = [...line].reverse();
  const [oldStart, oldEnd] = [old[0], old.at(-1)];
  const [start, end] = [line[0], line.at(-1)];
  chain.forEach(({ i, flip }, n) => {
    const part = n ? [end, end] : line;
    topology.arcs[i] = flip ? [...part].reverse() : part;
  });
  const own = new Set(chain.map(({ i }) => i));
  topology.arcs.forEach((arc, i) => {
    if (own.has(i)) return;
    for (const at of [0, arc.length - 1]) {
      if (same(arc[at], oldStart)) arc[at] = start;
      else if (same(arc[at], oldEnd)) arc[at] = end;
    }
  });
}

for (const [neighbour, line] of Object.entries(KINGDOM_BORDER))
  redrawBorder("Saudi Arabia", neighbour, () => line);

redrawBorder(
  "Israel",
  "Jordan",
  (old) => {
    const north = old[0][1] > old.at(-1)[1] ? [...old].reverse() : old;
    return [...north.slice(0, closest(north, GOLAN_WEST[0])), GOLAN_WEST[0]];
  },
  [35.6, 32.6],
);
redrawBorder("Israel", "Syria", () => GOLAN_WEST);

redrawBorder("Pakistan", "China", (old) => {
  const west = old[0][0] < old.at(-1)[0] ? old : [...old].reverse();
  return [...west.slice(0, closest(west, KASHMIR_NORTH[0])), ...KASHMIR_NORTH];
});
redrawBorder("China", "Siachen Glacier", (old) => [old[0], old[0]]);
redrawBorder(
  "India",
  "China",
  (old) => {
    const south = old[0][1] > old.at(-1)[1] ? old : [...old].reverse();
    return [
      ...KASHMIR_EAST,
      ...south.slice(closest(south, KASHMIR_EAST.at(-1)) + 1),
    ];
  },
  [79, 34],
);

// From here on every shape answers to our own codes.
for (const g of countries.geometries)
  g.id = PART_OF[g.properties.name] ?? ALPHA.get(g.id) ?? null;
// French Guiana is drawn inside France; on our maps it is its own piece.
const france = countries.geometries.find((g) => g.id === "FRA");
const inSouthAmerica = (polygon) =>
  polygon[0].every((i) => {
    const [x, y] = topology.arcs[i < 0 ? ~i : i][0];
    return x > -56 && x < -50 && y > 0 && y < 7;
  });
countries.geometries.push({
  ...france,
  id: "GUF",
  arcs: france.arcs.filter(inSouthAmerica),
});
france.arcs = france.arcs.filter((polygon) => !inSouthAmerica(polygon));

/**
 * Kashmir in one piece, along the very lines its neighbours are drawn with, and
 * its own two sides between them.
 */
function kashmir({ arcs }) {
  const [north, east, south, west] = [
    ["Pakistan", "China", KASHMIR_NORTH[0]],
    ["India", "China", KASHMIR_EAST[0]],
    ["India", "Pakistan", KASHMIR_SOUTH.at(-1)],
    ["Afghanistan", "Pakistan", KASHMIR_CORNER],
  ].map(([a, b, near]) => chainLine(nearest(sharedChains(a, b), near), arcs));
  const along = (line, from, to) => {
    const [i, j] = [closest(line, from), closest(line, to)];
    return i <= j ? line.slice(i, j + 1) : line.slice(j, i + 1).reverse();
  };
  const ring = [
    ...along(north, KASHMIR_CORNER, KASHMIR_NORTH.at(-1)),
    ...along(east, KASHMIR_EAST[0], KASHMIR_SOUTH[0]),
    ...KASHMIR_SOUTH,
    ...along(south, KASHMIR_SOUTH.at(-1), KASHMIR_WEST[0]),
    ...KASHMIR_WEST,
    ...along(west, KASHMIR_WEST.at(-1), KASHMIR_CORNER),
  ];
  return [[...ring, ring[0]]];
}

/** Crimea is a piece of its own in the outlines, under Russia. */
function crimea(topo) {
  const { coordinates } = outline(topo, [named("Russia")]);
  return coordinates.find((rings) =>
    geoContains({ type: "Polygon", coordinates: rings }, [34.1, 45.2]),
  );
}

/** Land two countries both call their own is inside either of them. */
const SHARED_LAND = [
  { between: ["IND", "PAK"], piece: kashmir },
  { between: ["RUS", "UKR"], piece: crimea },
];

/** One country, whole: all its pieces, and land it shares with another. */
function landOf(topo, code) {
  const own = countries.geometries.filter((g) => g.id === code);
  if (!own.length) throw new Error(`no outline for ${code}`);
  return {
    type: "MultiPolygon",
    coordinates: [
      ...outline(topo, own).coordinates,
      ...SHARED_LAND.filter(({ between }) => between.includes(code)).map(
        ({ piece }) => piece(topo),
      ),
    ],
  };
}

// --------------------------------------------------------------------- drawing

const round = (value) => Math.round(value * 100) / 100;

/** Douglas–Peucker, in whatever units the line is in. */
function thin(line, tolerance) {
  if (line.length < 3) return line;
  const [a, b] = [line[0], line.at(-1)];
  const length = gap(a, b);
  let far = 0;
  let at = 0;
  for (let i = 1; i < line.length - 1; i++) {
    const p = line[i];
    let d = gap(p, a);
    if (length > 0) {
      const t =
        a.reduce((sum, v, n) => sum + (p[n] - v) * (b[n] - v), 0) / length ** 2;
      const s = Math.max(0, Math.min(1, t));
      d = gap(
        p,
        a.map((v, n) => v + s * (b[n] - v)),
      );
    }
    if (d > far) [far, at] = [d, i];
  }
  if (far <= tolerance) return [a, b];
  return [
    ...thin(line.slice(0, at + 1), tolerance).slice(0, -1),
    ...thin(line.slice(at), tolerance),
  ];
}

/**
 * Thins every arc once, so neighbours keep sharing exactly the same line.
 * `share` keeps more of a line that is itself short.
 */
function thinned(projection, detail, share = Infinity) {
  const arcs = topology.arcs.map((arc) => {
    const flat = arc.map((p, i) =>
      Object.assign(projection(p) ?? [NaN, NaN], { i }),
    );
    if (flat.some((p) => !p.every(Number.isFinite))) return arc;
    const length = flat.reduce(
      (sum, p, i) => sum + gap(p, flat[i - 1] ?? p),
      0,
    );
    const kept = thin(flat, Math.min(detail, share * (length || 1)));
    // A small island must stay an island, not fold into a line.
    if (same(arc[0], arc.at(-1)) && kept.length < 4) {
      const third = Math.max(1, Math.floor(arc.length / 3));
      return arc.length < 5
        ? arc
        : [arc[0], arc[third], arc[2 * third], arc.at(-1)];
    }
    return kept.map((p) => arc[p.i]);
  });
  return { ...topology, arcs };
}

/**
 * One outline round a set of countries. Thinning can fold a speck of an island
 * flat, and a flat ring reads as "everything but this", which would flood the
 * sea. Those specks are smaller than a fifth of a pixel, so they go.
 */
function outline(topo, geometries) {
  const merged = merge(topo, geometries);
  const solid = merged.coordinates.filter(
    (rings) => geoArea({ type: "Polygon", coordinates: rings }) < 2 * Math.PI,
  );
  return { type: "MultiPolygon", coordinates: solid };
}

/** The bounds of a country without the specks that lie far from the rest of it. */
function bodyBox(draw, shape) {
  const pieces = shape.coordinates
    .map((coordinates) => ({ type: "Polygon", coordinates }))
    .map((piece) => ({ area: draw.area(piece), bounds: draw.bounds(piece) }))
    .filter(({ area }) => area > 0)
    .sort((a, b) => b.area - a.area);
  const whole = pieces.reduce((sum, { area }) => sum + area, 0);
  const box = pieces.reduce((held, { area, bounds: [low, high] }, i) => {
    if (!i) return [...low, ...high];
    const wider = [
      Math.min(held[0], low[0]),
      Math.min(held[1], low[1]),
      Math.max(held[2], high[0]),
      Math.max(held[3], high[1]),
    ];
    const grows = Math.max(
      (wider[2] - wider[0]) / (held[2] - held[0]),
      (wider[3] - wider[1]) / (held[3] - held[1]),
    );
    return area < whole * 0.04 && grows > 1.25 ? held : wider;
  }, []);
  return [box[0], box[1], box[2] - box[0], box[3] - box[1]].map(round);
}

/**
 * As much of a box as the phones' map shows: nobody can pin the rest of Russia,
 * and no view is wide enough for it. One wholly past it stays as it is.
 */
function onPhones(box, frame) {
  const [x, y] = [0, 1].map((i) => Math.max(box[i], frame[i]));
  const [right, bottom] = [0, 1].map((i) =>
    Math.min(box[i] + box[i + 2], frame[i] + frame[i + 2]),
  );
  return right > x && bottom > y
    ? [x, y, right - x, bottom - y].map(round)
    : box;
}

/** Whether a finger can be sure of landing in it: a spot 8 px wide on a phone. */
function holdsAFinger(shape, projection) {
  const need = FINGER / 2;
  return shape.coordinates.some((polygon) => {
    const rings = polygon.map((ring) => ring.map((p) => projection(p)));
    /** How deep a point is inside, or minus how far outside. */
    const depth = ([x, y]) => {
      let near = Infinity;
      let within = false;
      for (const ring of rings)
        for (let i = 1; i < ring.length; i++) {
          const [a, b] = [ring[i - 1], ring[i]];
          const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
          const t =
            ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1);
          const s = Math.max(0, Math.min(1, t));
          near = Math.min(near, gap([x, y], [a[0] + s * dx, a[1] + s * dy]));
          if (a[1] > y !== b[1] > y && x < (dx * (y - a[1])) / dy + a[0])
            within = !within;
        }
      return within ? near : -near;
    };
    const [xs, ys] = [0, 1].map((n) => rings[0].map((p) => p[n]));
    const [left, top] = [Math.min(...xs), Math.min(...ys)];
    const [width, height] = [Math.max(...xs) - left, Math.max(...ys) - top];
    if (Math.min(width, height) < FINGER) return false;
    // Squares over the piece, halved while one could still hold the spot.
    let half = Math.min(width, height) / 2;
    let squares = [];
    for (let x = left + half; x < left + width + half; x += 2 * half)
      for (let y = top + half; y < top + height + half; y += 2 * half)
        squares.push([x, y]);
    while (squares.length && half > 0.02) {
      const quarter = half / 2;
      const next = [];
      for (const [x, y] of squares) {
        const deep = depth([x, y]);
        if (deep >= need) return true;
        if (deep + half * Math.SQRT2 >= need)
          for (const dx of [-quarter, quarter])
            for (const dy of [-quarter, quarter]) next.push([x + dx, y + dy]);
      }
      squares = next;
      half = quarter;
    }
    return false;
  });
}

function hides([x, y], rule) {
  const [x0, y0, x1, y1] = rule.box;
  return x >= x0 && x <= x1 && y >= y0 && y <= y1;
}

/** The region's inner borders, without the lines we must not draw. */
function innerBorders(topo, geometries) {
  const all = { type: "GeometryCollection", geometries };
  const apart = (a, b) => a.id !== b.id;
  const isPair = (rule, a, b) =>
    rule.between.includes(a.id) && rule.between.includes(b.id);
  const plain = mesh(
    topo,
    all,
    (a, b) => apart(a, b) && !NO_LINE.some((rule) => isPair(rule, a, b)),
  );
  const partial = NO_LINE.flatMap((rule) =>
    mesh(
      topo,
      all,
      (a, b) => apart(a, b) && isPair(rule, a, b),
    ).coordinates.flatMap((line) => {
      const pieces = [[]];
      for (const p of line)
        if (hides(p, rule)) pieces.push([]);
        else pieces.at(-1).push(p);
      return pieces.filter((piece) => piece.length > 1);
    }),
  );
  return {
    type: "MultiLineString",
    coordinates: [...plain.coordinates, ...partial],
  };
}

function build(key) {
  const { type, parallels, rotate, keep } = FRAMES[key];
  const make = {
    conicConformal: geoConicConformal,
    conicEqualArea: geoConicEqualArea,
    mercator: geoMercator,
  }[type];
  const projection = make().rotate(rotate).precision(0);
  if (parallels) projection.parallels(parallels);
  const [w, h] = PHONE;
  projection.fitExtent(
    [
      [EDGE, EDGE],
      [w - EDGE, h - EDGE],
    ],
    {
      type: "MultiPoint",
      coordinates: keep,
    },
  );
  // Round what is published first, then draw with exactly those numbers.
  projection.scale(round(projection.scale()));
  projection.translate(projection.translate().map(round));

  const spots = keep.map((p) => projection(p));
  const [left, right] = [
    Math.min(...spots.map((p) => p[0])),
    Math.max(...spots.map((p) => p[0])),
  ];
  const [top, bottom] = [
    Math.min(...spots.map((p) => p[1])),
    Math.max(...spots.map((p) => p[1])),
  ];
  // The TV shows the same rows as the phone and more to both sides.
  const tvHeight = Math.max(h, ((right - left + 2 * EDGE) * TV[1]) / TV[0]);
  const tvWidth = (tvHeight * TV[0]) / TV[1];
  const phoneBox = [0, 0, w, h];
  const tvBox = [
    (left + right) / 2 - tvWidth / 2,
    (top + bottom) / 2 - tvHeight / 2,
    tvWidth,
    tvHeight,
  ].map(round);

  projection.clipExtent([
    [Math.min(0, tvBox[0]) - BLEED, Math.min(0, tvBox[1]) - BLEED],
    [
      Math.max(w, tvBox[0] + tvBox[2]) + BLEED,
      Math.max(h, tvBox[1] + tvBox[3]) + BLEED,
    ],
  ]);
  const flat = make()
    .rotate(rotate)
    .scale(projection.scale())
    .translate(projection.translate());
  if (parallels) flat.parallels(parallels);
  const topo = thinned(flat, DETAIL);
  const alone = thinned(flat, DETAIL, SHORT_LINE);
  const draw = geoPath(projection).digits(2);
  const mine = new Set(TRAVEL_CALL_COUNTRIES[key]);
  const own = countries.geometries.filter((g) => mine.has(g.id));
  const rest = countries.geometries.filter((g) => !mine.has(g.id));
  const each = [...mine].map((code) => {
    const shape = landOf(alone, code);
    const box = onPhones(bodyBox(draw, shape), phoneBox);
    return { code, shape, outline: draw(shape), box };
  });

  return {
    map: {
      key,
      projection: {
        type,
        ...(parallels ? { parallels } : {}),
        rotate,
        scale: projection.scale(),
        translate: projection.translate(),
      },
      phoneBox,
      tvBox,
      land: draw(outline(topo, own)) ?? "",
      faint: draw(outline(topo, rest)) ?? "",
      borders: draw(innerBorders(topo, own)) ?? "",
      countries: Object.fromEntries(
        each.map(({ code, outline, box }) => [code, { outline, box }]),
      ),
    },
    small: each
      .filter(({ shape }) => !holdsAFinger(shape, flat))
      .map(({ code }) => code),
  };
}

// ------------------------------------------------------- the server's outlines

/** On a globe of 6371 km, so a kilometre is one everywhere and 180° is no edge. */
const onGlobe = ([lng, lat]) => {
  const [x, y] = [(lng * Math.PI) / 180, (lat * Math.PI) / 180];
  return [
    6371 * Math.cos(y) * Math.cos(x),
    6371 * Math.cos(y) * Math.sin(x),
    6371 * Math.sin(y),
  ];
};

/**
 * Rings as text, in thousandths of a degree: a first «lng,lat», then the step to
 * each next point. A ring that crosses 180° goes on past it instead of jumping.
 */
function written({ coordinates }) {
  return coordinates
    .flat()
    .map((ring) => {
      let turn = 0;
      let last;
      const steps = [];
      ring.slice(0, -1).forEach(([lng, lat], i) => {
        if (i && Math.abs(lng - ring[i - 1][0]) > 180)
          turn += lng < ring[i - 1][0] ? 360 : -360;
        const at = [lng + turn, lat].map((v) => Math.round(v * 1000));
        const step = last ? [at[0] - last[0], at[1] - last[1]] : at;
        if (!last || step[0] || step[1]) steps.push(step.join(","));
        last = at;
      });
      return steps.length > 2 ? steps.join(" ") : "";
    })
    .filter(Boolean)
    .join(";");
}

mkdirSync(OUT, { recursive: true });
const small = [];
for (const key of TRAVEL_CALL_MAP_KEYS) {
  const built = build(key);
  const text = JSON.stringify(built.map);
  writeFileSync(path.join(OUT, `${key}.json`), `${text}\n`);
  small.push(...built.small);
  console.log(
    key,
    `${Math.round(text.length / 1024)} KB, too small for a finger:`,
    built.small.join(" ") || "none",
  );
}

const globe = thinned(onGlobe, DETAIL_KM, SHORT_LINE);
const scored = [
  "/**",
  " * Written by `frontend/scripts/build-travel-call-maps.mjs`, the run that draws",
  " * the maps players see. Do not edit: run it again.",
  " */",
  "",
  "/**",
  " * Every country's outline by its code. Rings are split by «;», in thousandths of",
  " * a degree: a first «lng,lat», then the step to each next point. Land two",
  " * countries both call their own is in both.",
  " */",
  "// prettier-ignore",
  "export const TRAVEL_CALL_OUTLINES: Readonly<Record<string, string>> = {",
  ...TRAVEL_CALL_MAP_KEYS.flatMap((key) => TRAVEL_CALL_COUNTRIES[key]).map(
    (code) => `  ${code}: '${written(landOf(globe, code))}',`,
  ),
  "};",
  "",
  "/** Land that is in no map's list. A pin on it is not a pin in the sea. */",
  "// prettier-ignore",
  "export const TRAVEL_CALL_OTHER_LAND =",
  `  '${written(
    outline(
      globe,
      countries.geometries.filter(
        // No map reaches it, and its outline goes round the pole.
        (g) => !g.id && g.properties.name !== "Antarctica",
      ),
    ),
  )}';`,
  "",
  "/** Countries with no spot 8 px wide on a 360 px phone's map. */",
  "// prettier-ignore",
  "export const TRAVEL_CALL_SMALL_COUNTRIES: readonly string[] = [",
  ...Array.from(
    { length: Math.ceil(small.length / 12) },
    (_, row) =>
      `  ${small
        .slice(row * 12, row * 12 + 12)
        .map((code) => `'${code}',`)
        .join(" ")}`,
  ),
  "];",
  "",
].join("\n");
writeFileSync(SCORED, scored);
console.log("the server's outlines", `${Math.round(scored.length / 1024)} KB`);
