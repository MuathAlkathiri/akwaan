/**
 * Redraws every picture that carries أكوان outside its own pages: the link
 * preview, the browser and home-screen icons, and the two pictures in the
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
const ICON = option("icon", "planet");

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
 * Each direction is two drawings: `full` on a 64 grid, and `tiny` on a 16 grid
 * for the browser tab, with nothing thinner than two pixels.
 */
const ICONS = {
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
const { tiny } = ICONS[ICON];
/** Room around the drawing, for the corners a phone rounds off. */
const full = `<g transform="translate(32 32) scale(.92) translate(-32 -32)">${ICONS[ICON].full}</g>`;
/** A tab may take the SVG over the .ico, so it carries the tiny drawing too. */
const iconSvg = svg(
  64,
  `<style>.t{display:none}@media (max-width:24px){.f{display:none}.t{display:inline}}</style>` +
    `<rect width="64" height="64" rx="15" fill="${TILE}"/>` +
    `<g class="f">${full}</g><g class="t" transform="scale(4)">${tiny}</g>`,
).replace(/\s*\n\s*/g, "");
const tinySvg = svg(
  16,
  `<rect width="16" height="16" rx="3.5" fill="${TILE}"/>${tiny}`,
);
/** A square tile: the phone cuts its own corners. */
const squareSvg = svg(
  64,
  `<rect width="64" height="64" fill="${TILE}"/>${full}`,
);
/** Android may cut to a circle 80% wide, so the drawing keeps inside it. */
const maskableSvg = svg(
  64,
  `<rect width="64" height="64" fill="${TILE}"/><g transform="translate(32 32) scale(.78) translate(-32 -32)">${full}</g>`,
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

const rounded = svg(
  64,
  `<rect width="64" height="64" rx="15" fill="${TILE}"/>${full}`,
);
save("public/icon.svg", Buffer.from(iconSvg));
save(
  "public/favicon.ico",
  ico([
    { size: 16, data: await png(tinySvg, 16) },
    { size: 32, data: await png(rounded, 32) },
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
async function teamCharacters() {
  const { outputFiles } = await build({
    stdin: {
      contents: `
        import { renderToStaticMarkup } from "react-dom/server";
        import { TeamCharacter } from "@/components/look/look-character";
        export const markup = ["1", "2"].map((slot) =>
          renderToStaticMarkup(<TeamCharacter slot={slot} pose="cheer" />));`,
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
