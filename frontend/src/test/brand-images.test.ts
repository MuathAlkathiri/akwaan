import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import { SITE_BACKGROUND_COLOR, SITE_THEME_COLOR } from "@/lib/site";

const at = (path: string) => join(process.cwd(), path);
/** A PNG says its width and height in its first bytes. */
const pngSize = (path: string) => {
  const file = readFileSync(at(path));
  return [file.readUInt32BE(16), file.readUInt32BE(20)];
};
const css = readFileSync(at("src/app/globals.css"), "utf8");

describe("the pictures that carry the site elsewhere", () => {
  it("opens the installed app on the look's own charcoal", () => {
    expect(css).toContain(`--look-page: ${SITE_THEME_COLOR};`);
    expect(css).toContain(`--look-surface-2: ${SITE_BACKGROUND_COLOR};`);
  });

  it("serves every home-screen icon at the size it declares", () => {
    for (const icon of manifest().icons ?? []) {
      const [width] = pngSize(`public${icon.src.split("?")[0]}`);
      expect(icon.sizes).toBe(`${width}x${width}`);
    }
  });

  it("draws the approved icon: the noon under its ringed planet", () => {
    const icon = readFileSync(at("public/icon.svg"), "utf8");
    // The noon, the planet and the ring; a tab's small drawing has no ring.
    const [full, tiny] = icon.split('<g class="t"');
    for (const colour of ["#f7f4ed", "#9179f2", "#efcf8e"])
      expect(full).toContain(colour);
    expect(tiny).toContain("#9179f2");
    expect(tiny).not.toContain("#efcf8e");
  });

  it("asks for every icon under the one new version", () => {
    const asked = ["src/app/layout.tsx", "src/app/manifest.ts"].flatMap(
      (path) => readFileSync(at(path), "utf8").match(/\?v=\d+"/g) ?? [],
    );
    expect(asked).toHaveLength(7);
    expect(new Set(asked)).toEqual(new Set(['?v=4"']));
  });

  it("packs a tab-sized drawing first in the .ico, then 32 and 48", () => {
    const ico = readFileSync(at("public/favicon.ico"));
    expect(ico.readUInt16LE(4)).toBe(3);
    expect([6, 22, 38].map((entry) => ico.readUInt8(entry))).toEqual([
      16, 32, 48,
    ]);
  });

  it("keeps the link preview small enough for chat apps", () => {
    const file = readFileSync(at("src/app/opengraph-image.jpg"));
    // A JPEG says its size in its frame header: height, then width.
    const frame = [0xc0, 0xc2]
      .map((kind) => file.indexOf(Buffer.from([0xff, kind, 0x00, 0x11])))
      .find((index) => index > 0)!;
    expect(file.readUInt16BE(frame + 7)).toBe(1200);
    expect(file.readUInt16BE(frame + 5)).toBe(630);
    expect(file.length).toBeLessThan(300 * 1024);
  });

  it("keeps serving the pictures older sign-in emails load", () => {
    for (const name of [
      "email-logo.png",
      "email-logo-dark.png",
      "email-logo-charcoal.png",
      "email-team.png",
    ])
      expect(readFileSync(at(`public/brand/${name}`)).length).toBeGreaterThan(
        0,
      );
  });
});
