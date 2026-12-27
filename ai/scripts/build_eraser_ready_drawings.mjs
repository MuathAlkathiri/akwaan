/**
 * «رسمسح»: turns Lucide icons (ISC, see lucide.dev/license) into the drawings
 * the Akwaan character draws for a team of one.
 *
 *   node ai/scripts/build_eraser_ready_drawings.mjs           # writes the JSON
 *   node ai/scripts/build_eraser_ready_drawings.mjs --sheet x.png   # to look at
 *
 * The browser follows each path, so arcs and curves need no parser here.
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const require = createRequire(join(root, 'frontend/package.json'));
const { chromium } = require('playwright');
const icons = join(root, 'frontend/node_modules/lucide-react/dist/esm/icons');
const out = join(
  root,
  'backend/src/modules/live-game-sessions/domain/eraser-ready-drawings.data.json',
);
const [DARK, GREY, BROWN, RED, ORANGE, YELLOW, GREEN, BLUE, PINK] =
  Array(9).keys();

/** [the word, spelled as in the lists; icon; colour, or one for each stroke; other words of the lists it also is]. */
const DRAWINGS = [
  ['طيارة', 'plane', BLUE],
  ['صاروخ', 'rocket', RED],
  ['مظلة', 'umbrella', [PINK, BROWN, BROWN]],
  ['لمبة', 'lightbulb', ORANGE],
  ['مقص', 'scissors', RED],
  ['مفتاح', 'key', ORANGE],
  ['كرسي', 'armchair', BROWN],
  ['قفل', 'lock', GREY],
  ['ميزان', 'scale', BROWN],
  ['دراجة', 'bike', GREEN],
  ['قطار', 'train-front', RED],
  ['مغناطيس', 'magnet', RED],
  ['هاتف', 'phone', DARK],
  ['سماعة', 'headphones', DARK],
  ['لابتوب', 'laptop', GREY],
  ['تلفزيون', 'tv', DARK],
  ['ماوس', 'mouse', GREY],
  ['بطارية', 'battery-full', GREEN],
  ['طابعة', 'printer', GREY],
  ['ميكروفون', 'mic', DARK],
  ['روبوت', 'bot', BLUE],
  ['الكاميرا', 'camera', DARK],
  ['ساعة', 'watch', BROWN],
  ['قمر', 'moon', GREY, ['هلال']],
  ['شمس', 'sun', ORANGE],
  ['نجمة', 'star', ORANGE],
  ['برق', 'zap', ORANGE],
  ['غيمة', 'cloud', BLUE],
  ['مطر', 'cloud-rain', BLUE],
  ['حريق', 'flame', RED],
  ['ساعة منبه', 'alarm-clock', RED],
  ['إعصار', 'tornado', GREY],
  ['ثلج', 'snowflake', BLUE],
  ['قوس قزح', 'rainbow', [RED, ORANGE, BLUE]],
  ['خريطة', 'map', GREEN],
  ['ساعة رملية', 'hourglass', BROWN],
  ['مروحة', 'fan', BLUE],
  ['ميكروسكوب', 'microscope', DARK],
  ['شوربة', 'soup', ORANGE],
  ['خيمة رمضان', 'tent', GREEN],
  ['طبلة', 'drum', RED],
  ['يد بلايستيشن', 'gamepad-2', DARK],
  ['الآلة الحاسبة', 'calculator', DARK],
  ['نظارة شمسية', 'glasses', DARK],
  ['محفظة', 'wallet', BROWN],
  ['قمر صناعي', 'satellite', GREY],
  ['شنطة سفر', 'luggage', RED],
  ['بوصلة', 'compass', RED],
  ['جوال', 'smartphone', DARK],
];

const nodes = await Promise.all(
  DRAWINGS.map(async ([, icon]) => {
    // The icon's shapes are plain data in its module; React is not needed.
    const source = readFileSync(join(icons, `${icon}.js`), 'utf8');
    return new Function(
      `return ${source.match(/createLucideIcon\("\w+", (\[[\s\S]*?\n\])\)/)[1]}`,
    )();
  }),
);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent('<svg id="s" xmlns="http://www.w3.org/2000/svg"></svg>');
const strokes = await page.evaluate((all) => {
  const svg = document.getElementById('s');
  // Icons are 24 wide; the paper is 256, with a margin all round.
  const cell = (value) => Math.round(24 + (value * 208) / 24);
  const away = ([x, y], [ax, ay], [bx, by]) => {
    const length = Math.hypot(bx - ax, by - ay);
    return length
      ? Math.abs((bx - ax) * (ay - y) - (ax - x) * (by - ay)) / length
      : Math.hypot(x - ax, y - ay);
  };
  const simple = (points) => {
    if (points.length < 3) return points;
    let far = 0;
    let at = 0;
    for (let i = 1; i < points.length - 1; i += 1) {
      const d = away(points[i], points[0], points[points.length - 1]);
      if (d > far) [far, at] = [d, i];
    }
    return far <= 0.8
      ? [points[0], points[points.length - 1]]
      : [...simple(points.slice(0, at + 1)).slice(0, -1), ...simple(points.slice(at))];
  };
  return all.map((shapes) =>
    shapes.flatMap(([tag, attributes]) => {
      const shape = document.createElementNS('http://www.w3.org/2000/svg', tag);
      for (const [name, value] of Object.entries(attributes))
        shape.setAttribute(name, value);
      svg.append(shape);
      const total = shape.getTotalLength();
      const parts = [];
      let last = null;
      for (let at = 0; ; at = Math.min(total, at + 0.05)) {
        const { x, y } = shape.getPointAtLength(at);
        // A jump is the pen being lifted: a new stroke.
        if (!last || Math.hypot(x - last[0], y - last[1]) > 0.2) parts.push([]);
        parts[parts.length - 1].push([x, y]);
        last = [x, y];
        if (at >= total) break;
      }
      return parts.map((part) =>
        simple(part.map(([x, y]) => [cell(x), cell(y)])).flat(),
      );
    }),
  );
}, nodes);

const drawings = DRAWINGS.map(([word, icon, colour, others = []], index) => ({
  id: icon,
  words: [word, ...others],
  strokes: strokes[index].map((points, at) => [
    Array.isArray(colour) ? colour[at] : colour,
    points,
  ]),
}));

const sheet = process.argv.indexOf('--sheet');
if (sheet > 0) {
  const colours = '#1b173b #8b8996 #8a5a34 #e5322d #f28c1e #f5c518 #2f9e4f #2d7ff0 #f07fb0'.split(' ');
  await page.setViewportSize({ width: 1300, height: 1200 });
  await page.setContent(
    `<body style="display:grid;grid-template-columns:repeat(9,1fr);gap:8px;font:16px sans-serif;text-align:center">${drawings
      .map(
        (d) =>
          `<div><svg viewBox="0 0 256 256" style="border:1px solid #ccc">${d.strokes
            .map(
              ([colour, points]) =>
                `<polyline points="${points.join(' ')}" fill="none" stroke="${colours[colour]}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`,
            )
            .join('')}</svg>${d.words.join('، ')}</div>`,
      )
      .join('')}</body>`,
  );
  await page.screenshot({ path: process.argv[sheet + 1] });
}
await browser.close();
writeFileSync(
  out,
  `${JSON.stringify({ source: 'Lucide 0.294.0, ISC licence, lucide.dev/license', drawings: [] }, null, 2).replace(
    '[]',
    `[\n${drawings.map((d) => `    ${JSON.stringify(d)}`).join(',\n')}\n  ]`,
  )}\n`,
);
console.log(`${drawings.length} drawings, ${pathToFileURL(out)}`);
