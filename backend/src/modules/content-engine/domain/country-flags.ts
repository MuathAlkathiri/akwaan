import { existsSync, readFileSync } from 'fs';
import { dirname, join } from 'path';

/**
 * The flags a lineup is drawn with.
 *
 * The files are the `flag-icons` 1x1 set (MIT, licence beside them), vendored
 * rather than imported so that drawing never depends on a package being
 * installed on the host. Each is a square SVG on a 512 viewBox.
 *
 * Inlining several of them into one picture needs care: the files carry their
 * own element ids (`sa-a`, `br-b`), and two flags in one document would
 * collide and clip each other. Every inlined flag therefore has its ids
 * rewritten to a prefix of its own.
 */

const FLAG_VIEWBOX = 512;

export function findFlagDirectory(start = __dirname): string | null {
  let directory = start;
  for (let depth = 0; depth < 8; depth += 1) {
    const candidate = join(directory, 'assets', 'flags');
    if (existsSync(join(candidate, 'sa.svg'))) return candidate;
    const parent = dirname(directory);
    if (parent === directory) break;
    directory = parent;
  }
  return null;
}

const cache = new Map<string, string | null>();

/** The inner markup of a flag, or null when this host has no such flag. */
function flagBody(code: string): string | null {
  const key = code.toLowerCase();
  if (cache.has(key)) return cache.get(key) ?? null;
  const directory = findFlagDirectory();
  const file = directory ? join(directory, `${key}.svg`) : null;
  if (!file || !existsSync(file)) {
    cache.set(key, null);
    return null;
  }
  const raw = readFileSync(file, 'utf8');
  const opening = raw.indexOf('>');
  const closing = raw.lastIndexOf('</svg>');
  const body = opening < 0 || closing < 0 ? null : raw.slice(opening + 1, closing);
  cache.set(key, body);
  return body;
}

export const hasFlag = (code: string): boolean => flagBody(code) !== null;

/**
 * A flag drawn as a circle of radius `r` centred on (cx, cy), with a ring
 * around it so a pale flag still reads against the pitch. Returns null when
 * the flag is missing, so the caller can fall back to the country's name.
 */
export function flagCircleSvg(
  code: string,
  cx: number,
  cy: number,
  r: number,
  uid: string,
  ring = '#F6F1E7',
): string | null {
  const body = flagBody(code);
  if (body === null) return null;

  const prefix = `f${uid}`;
  // Rewrite the file's own ids so two flags in one picture cannot collide.
  const scoped = body
    .replace(/id="([^"]+)"/g, (_match, id: string) => `id="${prefix}-${id}"`)
    .replace(/url\(#([^)]+)\)/g, (_match, id: string) => `url(#${prefix}-${id})`)
    .replace(
      /(xlink:href|href)="#([^"]+)"/g,
      (_match, attr: string, id: string) => `${attr}="#${prefix}-${id}"`,
    );

  const scale = (r * 2) / FLAG_VIEWBOX;
  // The clip and the transform must sit on different elements. A clip path is
  // resolved in the coordinate system of the element that references it, so a
  // circle written beside a `scale(0.23)` would be shrunk along with the flag
  // and land off the picture — which is exactly what happened the first time:
  // every badge rendered empty.
  return [
    `<clipPath id="${prefix}-clip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath>`,
    `<g clip-path="url(#${prefix}-clip)">`,
    `<g transform="translate(${cx - r} ${cy - r}) scale(${scale})">`,
    scoped,
    '</g></g>',
    `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${ring}" stroke-width="3"/>`,
  ].join('');
}
