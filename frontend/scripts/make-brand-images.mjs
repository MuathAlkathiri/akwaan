/**
 * Redraws every picture that carries أكوان outside its own pages: the link
 * previews (the home page's, a trial result's and the bomb's), the browser and home-screen icons, and the two pictures in the
 * sign-in email. Run it from the frontend directory and commit what it wrote:
 *
 *     node scripts/make-brand-images.mjs                 # every picture
 *     node scripts/make-brand-images.mjs --icon=robot    # another direction
 *
 * Headless Chrome draws them, because it shapes Arabic with the site's own
 * fonts and reads the characters from `look-character.tsx` as the pages do, so
 * nothing here is a second copy. `next/og` was tried once and cannot join
 * Arabic letters. The result is checked in: a build never depends on this file.
 *
 * After redrawing the icons, bump every `?v=` in `layout.tsx`. After redrawing
 * an email picture, give it a NEW file name: old emails still load the old one
 * and mail apps keep their copy.
 */
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "esbuild";
import { chromium } from "playwright";
import sharp from "sharp";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const option = (name, fallback) =>
  process.argv.find((arg) => arg.startsWith(`--${name}=`))?.split("=")[1] ??
  fallback;
/** Somewhere else to write, for comparing directions without touching the site. */
const OUT = option("out", ROOT);
const ICON = option("icon", "noon");

const css = readFileSync(join(ROOT, "src/app/globals.css"), "utf8");
const look = (name) => {
  const value = css.match(new RegExp(`--look-${name}: (#[0-9a-f]{6});`))?.[1];
  if (!value) throw new Error(`--look-${name} is not in globals.css`);
  return value;
};
const team = (slot) => {
  const value = css.match(new RegExp(`--team-${slot}-base: ([^;]+);`))?.[1];
  if (!value) throw new Error(`--team-${slot}-base is not in globals.css`);
  return `hsl(${value})`;
};
const TILE = look("surface-2");
const INK = look("ink");
const GOLD = look("gold");
const CREAM = look("cream");
/** The planet's light side; its shade is the look's own purple. */
const PLANET = "#9179f2";

const dataUrl = (path, type) =>
  `data:${type};base64,${readFileSync(join(ROOT, path)).toString("base64")}`;

function save(path, bytes) {
  const file = join(OUT, path);
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, bytes);
  console.log(`${path} (${Math.ceil(bytes.length / 1024)} KB)`);
}

/* ── Icons ─────────────────────────────────────────────────────────────── */

/**
 * «ن» from the site's own font (Estedad), centred on 0,0 and 725 wide. `width`
 * is how wide to draw it and `foot` where it ends, on a 512 grid.
 */
const noon = (width, foot, thicker) => {
  const scale = width / 725;
  return `<path transform="translate(256 ${foot - 327 * scale}) scale(${scale})" fill="${CREAM}" stroke="${CREAM}" stroke-width="${thicker / scale}" stroke-linejoin="round" d="M127.5 -242 287.5 -327Q316.5 -245 332.5 -191Q348.5 -137 355.5 -100Q362.5 -63 362.5 -32Q362.5 77 315 157.5Q267.5 238 181 282.5Q94.5 327 -22.5 327Q-182.5 327 -272.5 247Q-362.5 167 -362.5 25Q-362.5 -30 -349 -99.5Q-335.5 -169 -311.5 -241L-163.5 -195Q-180.5 -136 -190.5 -85.5Q-200.5 -35 -200.5 -3Q-200.5 67 -152.5 103Q-104.5 139 -12.5 139Q85.5 139 142 99.5Q198.5 60 198.5 -8Q198.5 -46 180.5 -106Q162.5 -166 127.5 -242Z"/>`;
};

/** The planet above the noon, with a clean gap where its ring passes. */
function ringedPlanet(x, y, r) {
  const turn = `rotate(-18 ${x} ${y})`;
  const back = `rotate(18 ${x} ${y})`;
  const all = `x="-200" y="-200" width="912" height="912"`;
  /** Below the ring's long axis: the half that passes in front. */
  const front = `<rect x="${x - 2 * r}" y="${y}" width="${4 * r}" height="${2 * r}"`;
  const ring = (stroke, colour) =>
    `<ellipse cx="${x}" cy="${y}" rx="${r * 1.5}" ry="${r * 0.42}" fill="none" stroke="${colour}" stroke-width="${stroke}"/>`;
  const thick = r * 0.22;
  return `<defs>
      <clipPath id="front">${front}/></clipPath>
      <clipPath id="ball"><circle cx="${x}" cy="${y}" r="${r}"/></clipPath>
      <mask id="gap" maskUnits="userSpaceOnUse" ${all}><rect ${all} fill="#fff"/><g transform="${turn}" clip-path="url(#front)">${ring(thick * 2.1, "#000")}</g></mask>
      <mask id="behind" maskUnits="userSpaceOnUse" ${all}><rect ${all} fill="#fff"/><g transform="${back}"><circle cx="${x}" cy="${y}" r="${r + thick * 0.55}" fill="#000"/></g>${front} fill="#fff"/></mask>
    </defs>
    <g mask="url(#gap)">
      <circle cx="${x}" cy="${y}" r="${r}" fill="${PLANET}"/>
      <path clip-path="url(#ball)" fill="${look("purple")}" fill-rule="evenodd" d="M${x - 2 * r} ${y - 2 * r}h${4 * r}v${4 * r}h${-4 * r}zM${x - r * 1.2} ${y - r * 0.22}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z"/>
    </g>
    <g transform="${turn}"><g mask="url(#behind)">${ring(thick, GOLD)}</g></g>`;
}

/** The noon's tile: charcoal lit from above, lighter where it is tiny. */
const charcoal = (top, bottom) =>
  `<defs><linearGradient id="${top.slice(1)}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>`;

/** The approved strength, .16, over a tile that already carries .2. */
const GRAIN = `<defs><pattern id="grain" width="220" height="220" patternUnits="userSpaceOnUse"><image width="220" height="220" href="data:image/png;base64,${(
  await sharp(join(ROOT, "src/components/look/grain.webp")).png().toBuffer()
).toString("base64")}"/></pattern></defs>`;

/**
 * Each direction is two drawings: `full` on a 64 grid, and `tiny` on a 16 grid
 * for anything under 40 pixels, with nothing thinner than two pixels. `noon`,
 * the approved one, also brings its own tile and needs no extra room.
 */
const ICONS = {
  noon: {
    lit: true,
    full: `<g transform="scale(.125)">${noon(312, 446, 16)}${ringedPlanet(262, 114, 62)}</g>`,
    tiny: `<g transform="scale(.03125)"><defs><mask id="around" maskUnits="userSpaceOnUse" x="0" y="0" width="512" height="512"><rect width="512" height="512" fill="#fff"/><circle cx="254" cy="138" r="116"/></mask></defs><g mask="url(#around)">${noon(404, 474, 20)}</g><circle cx="254" cy="138" r="92" fill="${PLANET}"/></g>`,
  },
  planet: {
    full: `
      <g transform="rotate(-24 32 32)" fill="none" stroke="${GOLD}" stroke-width="4.6" stroke-linecap="round">
        <path d="M5.5 34a26.5 8.5 0 0 1 53 0"/>
      </g>
      <circle cx="32" cy="31" r="18" fill="#8468E4"/>
      <g fill="${INK}"><ellipse cx="25.5" cy="24.5" rx="2.5" ry="3.5"/><ellipse cx="37.5" cy="24.5" rx="2.5" ry="3.5"/></g>
      <path d="M27.5 31.200q4 3.6 8 0" fill="none" stroke="${INK}" stroke-width="2.3" stroke-linecap="round"/>
      <g transform="rotate(-24 32 32)" fill="none" stroke="${GOLD}" stroke-width="4.6" stroke-linecap="round">
        <path d="M5.5 34a26.5 8.5 0 0 0 53 0"/>
      </g>`,
    tiny: `
      <g transform="rotate(-24 8 8)" fill="none" stroke="${GOLD}" stroke-width="1.7" stroke-linecap="round"><path d="M1.4 8.4a6.6 2.6 0 0 1 13.2 0"/></g>
      <circle cx="8" cy="7.8" r="4.5" fill="#8468E4"/>
      <g transform="rotate(-24 8 8)" fill="none" stroke="${GOLD}" stroke-width="1.9" stroke-linecap="round"><path d="M1.4 8.4a6.6 2.6 0 0 0 13.2 0"/></g>`,
  },
  alien: {
    full: `
      <g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="${team(2)}">
        <path d="M22 17 17.5 9M42 17l4.5-8" fill="none" stroke="${team(2)}" stroke-width="3.4"/>
        <circle cx="17" cy="8.5" r="3.8"/><circle cx="47" cy="8.5" r="3.8"/>
        <path d="M32 12c12.5 0 19.5 10 19.5 22S44 57 32 57 12.5 46 12.5 34 19.5 12 32 12z"/>
        <ellipse cx="32" cy="32" rx="12" ry="10.5" fill="#fff"/>
      </g>
      <circle cx="32" cy="32.5" r="5.2" fill="${INK}"/><circle cx="34.2" cy="30.3" r="1.7" fill="#fff"/>
      <path d="M26.5 48.500q5.5 4.2 11 0" fill="none" stroke="${INK}" stroke-width="2.6" stroke-linecap="round"/>`,
    tiny: `
      <path d="M5 5 3.3 2.300M11 5l1.7-2.7" stroke="${team(2)}" stroke-width="2" stroke-linecap="round"/>
      <ellipse cx="8" cy="9.2" rx="5.5" ry="5.6" fill="${team(2)}"/>
      <circle cx="8" cy="8.8" r="3.3" fill="#fff"/><circle cx="8" cy="8.8" r="1.5" fill="${INK}"/>`,
  },
  robot: {
    full: `
      <g stroke="${INK}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" fill="${team(1)}">
        <path d="M32 18v-7" fill="none" stroke="${team(1)}" stroke-width="3.4"/>
        <circle cx="32" cy="9" r="3.9"/>
        <rect x="5.5" y="30" width="9" height="14" rx="3.5"/><rect x="49.5" y="30" width="9" height="14" rx="3.5"/>
        <rect x="11.5" y="17.5" width="41" height="38" rx="10"/>
      </g>
      <g fill="${INK}"><rect x="19" y="28" width="9.5" height="8.5" rx="2.8"/><rect x="35.5" y="28" width="9.5" height="8.5" rx="2.8"/></g>
      <path d="M26 44.500q6 5 12 0" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"/>`,
    tiny: `
      <path d="M8 4V2.5" stroke="${team(1)}" stroke-width="2" stroke-linecap="round"/>
      <rect x="1" y="7" width="14" height="4" rx="1.5" fill="${team(1)}"/>
      <rect x="2.5" y="4" width="11" height="10" rx="2.8" fill="${team(1)}"/>
      <rect x="4" y="7" width="3" height="3" rx=".8" fill="#fff"/><rect x="9" y="7" width="3" height="3" rx=".8" fill="#fff"/>`,
  },
};

const svg = (size, body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}">${body}</svg>`;
const { lit, tiny } = ICONS[ICON];
/** Room around the drawing, for the corners a phone rounds off. */
const full = lit
  ? ICONS[ICON].full
  : `<g transform="translate(32 32) scale(.92) translate(-32 -32)">${ICONS[ICON].full}</g>`;
/** The tile behind the drawing, `size` wide with corners of `rx`. */
const tile = (size, rx, { small = false, grain = false } = {}) => {
  const box = `<rect width="${size}" height="${size}" rx="${rx}"`;
  if (!lit) return `${box} fill="${TILE}"/>`;
  const [top, bottom] = small ? ["#45454f", "#33333b"] : ["#3a3a43", "#232328"];
  return `${charcoal(top, bottom)}${box} fill="url(#${top.slice(1)})"/>${
    grain
      ? `${GRAIN}<g transform="scale(${size / 512})" opacity=".8"><rect width="512" height="512" rx="${(rx * 512) / size}" fill="url(#grain)"/></g>`
      : ""
  }`;
};
/** A tab may take the SVG over the .ico, so it carries the tiny drawing too. */
const iconSvg = svg(
  64,
  `<style>.t{display:none}@media (max-width:39px){.f{display:none}.t{display:inline}}</style>` +
    `<g class="f">${tile(64, 14.5)}${full}</g><g class="t">${tile(64, 14.5, { small: true })}<g transform="scale(4)">${tiny}</g></g>`,
).replace(/\s*\n\s*/g, "");
const tinySvg = svg(16, `${tile(16, 3.6, { small: true })}${tiny}`);
const rounded = svg(64, `${tile(64, 14.5, { grain: true })}${full}`);
/** A square tile: the phone cuts its own corners. */
const squareSvg = svg(64, `${tile(64, 0, { grain: true })}${full}`);
/** Android may cut to a circle 80% wide, so the drawing keeps inside it. */
const maskableSvg = svg(
  64,
  `${tile(64, 0, { grain: true })}<g transform="translate(32 32) scale(${lit ? 0.92 : 0.78}) translate(-32 -32)">${full}</g>`,
);
const png = (drawing, size) =>
  sharp(Buffer.from(drawing), { density: 72 * (1024 / 64) })
    .resize(size, size)
    .png()
    .toBuffer();

/** An .ico is a small table of contents in front of ordinary PNGs. */
function ico(images) {
  const head = Buffer.alloc(6 + 16 * images.length);
  head.writeUInt16LE(1, 2);
  head.writeUInt16LE(images.length, 4);
  let offset = head.length;
  images.forEach(({ size, data }, index) => {
    const at = 6 + 16 * index;
    head.writeUInt8(size, at);
    head.writeUInt8(size, at + 1);
    head.writeUInt16LE(1, at + 4);
    head.writeUInt16LE(32, at + 6);
    head.writeUInt32LE(data.length, at + 8);
    head.writeUInt32LE(offset, at + 12);
    offset += data.length;
  });
  return Buffer.concat([head, ...images.map((image) => image.data)]);
}

save("public/icon.svg", Buffer.from(iconSvg));
save(
  "public/favicon.ico",
  ico([
    { size: 16, data: await png(tinySvg, 16) },
    { size: 32, data: await png(tinySvg, 32) },
    { size: 48, data: await png(rounded, 48) },
  ]),
);
save("public/favicon-96.png", await png(rounded, 96));
save("public/apple-icon.png", await png(squareSvg, 180));
save("public/brand/icon-192.png", await png(rounded, 192));
save("public/brand/icon-512.png", await png(rounded, 512));
save("public/brand/icon-maskable-512.png", await png(maskableSvg, 512));
if (process.argv.includes("--icons-only")) process.exit(0);

/* ── Pictures drawn by the browser ─────────────────────────────────────── */

/** The two whole team characters, from the component the pages use. */
async function teamCharacters(poses = ["cheer", "cheer"]) {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { renderToStaticMarkup } from "react-dom/server";
        import { TeamCharacter } from "@/components/look/look-character";
        const poses = ${JSON.stringify(poses)};
        export const markup = ["1", "2"].map((slot, index) =>
          renderToStaticMarkup(<TeamCharacter slot={slot} pose={poses[index]} />));`,
      loader: "tsx",
      resolveDir: ROOT,
    },
    alias: { "@": join(ROOT, "src") },
    jsx: "automatic",
    bundle: true,
    write: false,
    platform: "node",
    format: "cjs",
    external: ["react", "react-dom"],
  });
  const bundle = { exports: {} };
  new Function("require", "module", "exports", outputFiles[0].text)(
    createRequire(pathToFileURL(join(ROOT, "package.json"))),
    bundle,
    bundle.exports,
  );
  return bundle.exports.markup
    .join("")
    .replaceAll("hsl(var(--team-1-base))", team(1))
    .replaceAll("hsl(var(--team-2-base))", team(2));
}

const logo = dataUrl("public/brand/logo-header-dark.svg", "image/svg+xml");
const browser = await chromium.launch({ channel: "chrome", headless: true });

async function draw({ html, width, height, scale = 1, transparent = false }) {
  const page = await browser.newPage({
    viewport: { width, height },
    deviceScaleFactor: scale,
  });
  await page.setContent(
    `<!doctype html><html lang="ar" dir="rtl"><style>*{margin:0;box-sizing:border-box}body{width:${width}px;height:${height}px;overflow:hidden}</style>${html}`,
  );
  await page.evaluate(async () => {
    await document.fonts.ready;
    await Promise.all([...document.images].map((image) => image.decode()));
  });
  const shot = await page.screenshot({ omitBackground: transparent });
  await page.close();
  return shot;
}

/**
 * The link preview. Everything stands inside the middle 630 pixels, which is
 * what an app that crops to a square keeps. A JPEG: the grain makes a PNG too
 * heavy for chat apps.
 */
save(
  "src/app/opengraph-image.jpg",
  await sharp(
    await draw({
      width: 1200,
      height: 630,
      html: `<style>
        @font-face{font-family:Title;src:url(${dataUrl("src/app/fonts/Lalezar/Lalezar-Regular.ttf", "font/ttf")});size-adjust:115%;ascent-override:92%;descent-override:38%;line-gap-override:0%}
        body{background:
          url(${dataUrl("src/components/look/grain.webp", "image/webp")}),
          radial-gradient(ellipse 600px 330px at 50% 46%,#4a2a9ecc,#4a2a9e57 55%,transparent),
          ${look("surface-2")}}
        img{position:absolute;left:50%;transform:translateX(-50%)}
        h1{position:absolute;inset:124px 0 auto;text-align:center;font:400 86px/1.35 Title;color:#fff}
        span{position:relative;display:inline-block}
        svg{position:absolute;left:-2%;bottom:-.14em;width:104%;height:.24em;overflow:visible}
      </style>
      <img src="${logo}" style="top:12px;height:118px">
      <h1>كل جولة لعبة <span>ثانية<svg viewBox="0 0 200 12" preserveAspectRatio="none"><path d="M3 8Q44 1 92 6T197 5" fill="none" stroke="${look("gold-deep")}" stroke-width="6" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg></span></h1>
      <img src="${dataUrl("public/home/sofa.webp", "image/webp")}" style="top:281px;width:618px">`,
    }),
  )
    .jpeg({ quality: 86, chromaSubsampling: "4:4:4", mozjpeg: true })
    .toBuffer(),
);

/**
 * The preview of a trial's result link, one picture for each way it can end.
 * Every word is drawn here; `card.png/route.tsx` adds the numbers and
 * nothing else, so a link can never put its own words on our picture. Drawn
 * after `trial-card-image.ts`: the same headline, light and characters. No
 * grain: the server writes a PNG, which it would make too heavy.
 */
const RESULTS = {
  won: { lead: "غلبت", mark: "مقمق!", glow: "35,71,181", poses: ["cheer", "sad"] },
  lost: { lead: "مقمق", mark: "غلبني!", glow: "163,36,92", poses: ["sad", "cheer"] },
  draw: { lead: "تعادلت مع", mark: "مقمق!", glow: "74,42,158", poses: ["stand", "stand"] },
};
for (const [name, { lead, mark, glow, poses }] of Object.entries(RESULTS))
  save(
    `src/features/solo-trial/link-card/${name}.png`,
    await sharp(
      await draw({
        width: 1200,
        height: 630,
        html: `<style>
          @font-face{font-family:Title;src:url(${dataUrl("src/app/fonts/Lalezar/Lalezar-Regular.ttf", "font/ttf")});size-adjust:115%;ascent-override:92%;descent-override:38%;line-gap-override:0%}
          body{background:radial-gradient(ellipse 620px 400px at 50% 52%,rgba(${glow},.85),rgba(${glow},.4) 55%,transparent),${look("surface-2")};color:${CREAM};font-family:Title}
          img{position:absolute;top:18px;left:50%;height:92px;transform:translateX(-50%)}
          h1{position:absolute;inset:116px 0 auto;text-align:center;font-weight:400;font-size:92px;line-height:1.35}
          h1 b{font-weight:400;color:${GOLD}}
          i{position:absolute;top:327px;left:580px;width:40px;height:14px;border-radius:7px;background:${CREAM}}
          p{position:absolute;top:458px;left:370px;width:460px;height:112px;border-radius:56px;background:${GOLD}}
          p span{position:absolute;right:194px;top:0;color:${INK};font-size:58px;line-height:112px;white-space:nowrap}
          svg{position:absolute;bottom:48px;width:auto}
          svg:nth-of-type(1){right:44px}svg:nth-of-type(2){left:44px}
          ${poses.map((pose, index) => `svg:nth-of-type(${index + 1}){height:${pose === "cheer" ? 400 : pose === "sad" ? 330 : 370}px}`).join("")}
        </style>
        <img src="${logo}"><h1>${lead} <b>${mark}</b></h1><i></i><p><span>من</span></p>
        ${await teamCharacters(poses)}`,
      }),
    )
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );

/**
 * «قنبلة أكوان»: the page's own preview, and the one a friend's link shows. No
 * name is ever drawn: the link does not carry one.
 */
const { outputFiles: bombCode } = await build({
  stdin: {
    contents: `
      import { renderToStaticMarkup } from "react-dom/server";
      import { BombMark, BoomBurst } from "@/features/live-game-session/match/components/stage/bomb-dial";
      export const markup = renderToStaticMarkup(<BombMark />);
      export const boom = renderToStaticMarkup(<BoomBurst />);
      export { cardText } from "@/features/bomb/copy";
      export { REGION_KEYS } from "@/features/bomb/regions";
      export { PAD } from "@/features/bomb/link-card/words";`,
    loader: "tsx",
    resolveDir: ROOT,
  },
  alias: { "@": join(ROOT, "src") },
  jsx: "automatic",
  bundle: true,
  write: false,
  outdir: "bomb",
  format: "cjs",
  platform: "node",
});
const bombModule = { exports: {} };
new Function(
  "module",
  "exports",
  "require",
  bombCode.find((file) => file.path.endsWith(".js")).text,
)(bombModule, bombModule.exports, createRequire(import.meta.url));
for (const [name, title] of Object.entries({
  link: "القنبلة وصلتك",
  "link-thrown": "خويك رمى عليك قنبلة",
}))
  save(
    `public/bomb/${name}.jpg`,
    await sharp(
      await draw({
        width: 1200,
        height: 630,
        html: `<style>
          @font-face{font-family:Title;src:url(${dataUrl("src/app/fonts/Lalezar/Lalezar-Regular.ttf", "font/ttf")});size-adjust:115%;ascent-override:92%;descent-override:38%;line-gap-override:0%}
          body{--look-cream:${CREAM};--brand-navy:${css.match(/--brand-navy: ([^;]+);/)[1]};--brand-gold:${css.match(/--brand-gold: ([^;]+);/)[1]};background:radial-gradient(ellipse 560px 420px at 27% 52%,rgba(74,42,158,.9),rgba(74,42,158,.4) 55%,transparent),${look("page")};color:#fff;font-family:Title}
          img{position:absolute;top:44px;right:70px;height:84px}
          h1{position:absolute;right:70px;top:176px;width:600px;font-weight:400;font-size:104px;line-height:1.25;text-wrap:balance}
          p{position:absolute;right:70px;bottom:56px;padding:4px 40px 14px;border-radius:34px;background:${GOLD};color:${INK};font-size:54px;line-height:1.5}
          svg{position:absolute;left:70px;top:84px;width:440px;height:480px;overflow:visible;transform:rotate(-8deg)}
        </style>
        <img src="${logo}"><h1>${title}</h1><p>عندك 7 ثواني</p>${bombModule.exports.markup}`,
      }),
    )
      .jpeg({ quality: 86, chromaSubsampling: "4:4:4", mozjpeg: true })
      .toBuffer(),
  );

/**
 * How a bomb ended, for a reply on X: the two pictures, and apart from them
 * every word they can say, because the numbers between the words change. The
 * server puts them together (`result-link-card.tsx`). No grain here either.
 */
const { boom, cardText, REGION_KEYS, PAD } = bombModule.exports;
const ring = `<circle cx="62" cy="72" r="37" fill="none" stroke="${GOLD}" stroke-width="5"/>`;
/** Room for the number: the shine on the bomb makes way for a whole ring. */
const ringed = bombModule.exports.markup.replace(
  /<path d="M34 66[^>]*>(?:<\/path>)?/,
  ring,
);
if (!ringed.includes(ring)) throw new Error("BombMark has no shine any more");
const resultFonts = `
  @font-face{font-family:Estedad;src:url(${dataUrl("src/app/fonts/Estedad/Estedad-ExtraBold.woff2", "font/woff2")})}
  @font-face{font-family:Title;src:url(${dataUrl("src/app/fonts/Lalezar/Lalezar-Regular.ttf", "font/ttf")})}`;
for (const [name, art] of Object.entries({ fire: boom, bomb: ringed }))
  save(
    `src/features/bomb/link-card/${name}.png`,
    await sharp(
      await draw({
        width: 1200,
        height: 630,
        html: `<style>${resultFonts}
          body{--look-cream:${CREAM};--brand-navy:${css.match(/--brand-navy: ([^;]+);/)[1]};background:radial-gradient(circle at 300px 320px,#402578 0,#33254f 300px,#1e1e22 640px)}
          img{position:absolute;top:48px;right:70px;height:74px}
          .art,.art>div{position:absolute;left:58px;top:58px;width:500px!important;height:500px!important}
          .art>div{left:0;top:0}
          svg{width:100%;height:100%;overflow:visible}
          span{position:absolute;inset:0;display:grid;place-items:center;transform:rotate(-5deg)}
          rect[class]{transform:translateX(-12px)}
          strong{font:400 124px Title;color:#fff;-webkit-text-stroke:16px ${INK};paint-order:stroke fill}
        </style><img src="${logo}"><div class="art">${art.replaceAll("hsl(var(--brand-gold))", GOLD)}</div>`,
      }),
    )
      .png({ compressionLevel: 9 })
      .toBuffer(),
  );

const WORD_STYLE = {
  title: "font-size:104px;line-height:1.3;color:#fff",
  line: "font-size:42px;color:#cfc5f0",
  chip: `font-size:40px;color:${INK}`,
};
const said = { title: new Set(), line: new Set(), chip: new Set() };
for (const result of [
  ...[0, 1, 2, 3, 11].map((count) => ({ outcome: "blew-up", count })),
  { outcome: "survived", count: 1234567890 },
  ...REGION_KEYS.map((key, at) => ({
    outcome: "friend",
    region: { key, place: at + 1 },
  })),
])
  for (const [kind, text] of Object.entries(
    cardText({ count: 0, region: null, ...result }),
  ))
    for (const word of text?.split(" ") ?? [])
      for (const part of /^\d+$/.test(word) ? word : [word])
        said[kind].add(part);
const words = {};
const wordPage = await browser.newPage({
  viewport: { width: 900, height: 300 },
});
for (const [kind, set] of Object.entries(said)) {
  words[kind] = {};
  for (const word of [" ", ...[...set].sort()]) {
    await wordPage.setContent(
      `<!doctype html><html lang="ar" dir="rtl"><style>${resultFonts}*{margin:0}b{position:absolute;left:0;top:0;padding:${PAD}px;white-space:pre;font-family:Estedad;font-weight:800;${WORD_STYLE[kind]}}</style><b>${word}</b>`,
    );
    await wordPage.evaluate(() => document.fonts.ready);
    const box = await wordPage.evaluate(() => {
      const { width, height } = document
        .querySelector("b")
        .getBoundingClientRect();
      return { width: Math.round(width), height: Math.round(height) };
    });
    const shot = await wordPage.screenshot({
      omitBackground: true,
      clip: { x: 0, y: 0, ...box },
    });
    words[kind][word] = {
      width: box.width - 2 * PAD,
      height: box.height - 2 * PAD,
      src: `data:image/png;base64,${(await sharp(shot).png({ compressionLevel: 9 }).toBuffer()).toString("base64")}`,
    };
  }
}
save(
  "src/features/bomb/link-card/words.json",
  Buffer.from(`${JSON.stringify(words, null, 1)}\n`),
);

/** The email's logo and characters, at twice the size they are shown. */
const trimmed = async (shot, width) =>
  sharp(await sharp(shot).trim().toBuffer())
    .resize({ width })
    .png({ palette: true })
    .toBuffer();
save(
  "public/brand/email-logo-charcoal.png",
  await trimmed(
    await draw({
      width: 900,
      height: 600,
      transparent: true,
      html: `<img src="${logo}" style="width:900px">`,
    }),
    300,
  ),
);
save(
  "public/brand/email-team.png",
  await trimmed(
    await draw({
      width: 1160,
      height: 640,
      transparent: true,
      html: `<style>body{display:flex;gap:20px}svg{width:570px;height:631px}</style>${await teamCharacters()}`,
    }),
    440,
  ),
);
await browser.close();
