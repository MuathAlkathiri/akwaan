import { readFileSync } from "fs";
import { resolve } from "path";
import { describe, expect, it } from "vitest";
import {
  teamIdentity,
  TEAM_SLOT_ORDER,
  TEAM_STICKER,
} from "@/lib/team-identity";

/**
 * The design tokens exist, and Tailwind can actually see them.
 *
 * Two failures this pins, both of which shipped once:
 *
 *  - Team utility classes are written *only* in `src/lib/team-identity.ts`. That
 *    directory was missing from Tailwind's `content` globs, so every class was
 *    emitted into the markup and never into the CSS: team colour resolved to
 *    transparent everywhere, silently, with no build error.
 *
 *  - Brand colours and gameplay team colours must remain separate. A token
 *    file is the one place those responsibilities could quietly blur.
 */
const read = (path: string) => readFileSync(resolve(process.cwd(), path), "utf8");

describe("Tailwind can see every file that writes utility classes", () => {
  it("includes the semantic layer in its content globs", () => {
    const config = read("tailwind.config.ts");
    expect(config).toMatch(/\.\/src\/lib\/\*\*/);
  });

  it("declares every team utility the identity layer emits", () => {
    const config = read("tailwind.config.ts");
    for (const slot of TEAM_SLOT_ORDER) {
      const identity = teamIdentity(slot);
      // Each class maps to a token the config actually defines. `solid` carries
      // several classes, so it is split before checking — and the «ملصق»
      // treatment it ends with is shared by both teams and belongs to the
      // brand, not to a team token, so it is checked separately below.
      const sticker = TEAM_STICKER.split(" ");
      const classes = [
        identity.surface,
        identity.border,
        identity.text,
        identity.dot,
        identity.ring,
        ...identity.solid.split(" ").filter((name) => !sticker.includes(name)),
      ];
      for (const className of classes) {
        const token = className.replace(/^(bg|text|border|ring)-/, "");
        expect(token.startsWith(`team-${slot}-`)).toBe(true);
        // `team-1-fill-foreground` is declared as a quoted key.
        const key = token.slice(`team-${slot}-`.length);
        expect(config).toMatch(
          new RegExp(`"?${key}"?:\\s*"(hsl\\()?var\\(--team-${slot}-${key}\\)`),
        );
      }
      // The treatment travels with the token, so a team surface cannot lose
      // its outline and shadow by being rendered somewhere new.
      for (const name of TEAM_STICKER.split(" ")) {
        expect(identity.solid).toContain(name);
      }
    }
  });

  it("draws the «ملصق» outline and shadow from the brand navy, not a team hue", () => {
    // Both teams share the outline: the colour inside it is what says whose
    // surface this is. A team-coloured outline would say it twice and read as
    // two different treatments side by side.
    expect(TEAM_STICKER).toContain("border-[3px]");
    expect(TEAM_STICKER).toContain("border-[hsl(var(--brand-navy))]");
    // Hard, unblurred: a sticker pressed onto the page, not a soft lift.
    expect(TEAM_STICKER).toContain("shadow-[0_6px_0_hsl(var(--brand-navy))]");
  });
});

describe("the semantic typography experiment", () => {
  it("loads Estedad for the site and Lalezar for the logo-style titles", () => {
    const layout = read("src/app/layout.tsx");
    expect(layout).toContain("Estedad/Estedad-Black.woff2");
    expect(layout).toContain('variable: "--font-estedad"');
    // The question is the same face, one step lighter.
    expect(layout).toContain("Estedad/Estedad-ExtraBold.woff2");
    expect(layout).toContain('variable: "--font-estedad-question"');
    expect(layout).toContain("Lalezar/Lalezar-Regular.ttf");
    // One drawing each, declared for every weight: the weight is the file's,
    // so `font-medium` cannot turn a line thin and 700 is never a fake bold.
    expect(layout.match(/weight: "100 900"/g)).toHaveLength(3);
    // Admin only, so a public page never downloads them up front.
    expect(layout).toMatch(
      /NotoKufiArabic-Variable\.ttf[^}]*?preload: false/,
    );
    expect(layout).toMatch(/ReadexPro-Variable\.ttf[^}]*?preload: false/);
    expect(layout).not.toContain("next/font/google");
    expect(layout).not.toContain("GoogleSans");
  });

  it("means Estedad by every face outside the admin", () => {
    const css = read("src/app/globals.css");
    for (const face of ["body", "display", "play", "numeral"]) {
      expect(css).toContain(`--font-${face}: var(--font-estedad);`);
    }
    expect(css).toContain("--font-question: var(--font-estedad-question);");
    // The admin keeps its own faces, the question's included.
    expect(css).toMatch(
      /:root:has\(\[data-admin-surface\]\) \{\s*--font-body: var\(--font-readex\);\s*--font-display: var\(--font-kufi\);\s*--font-question: var\(--font-kufi\);/,
    );
    expect(read("src/app/admin/layout.tsx")).toContain("data-admin-surface");
    expect(read("tailwind.config.ts")).toContain('question: ["var(--font-question)"');
  });

  it("gives Lalezar to the logo-style title and the new look's titles only", () => {
    const css = read("src/app/globals.css");
    expect(css.match(/var\(--font-lalezar\)/g)).toHaveLength(2);
    expect(css).toContain("--look-title-font: var(--font-lalezar),");
    expect(css).toMatch(
      /\.akwaan-logo-title \{[^}]*font-family: var\(--font-lalezar\)/,
    );
    // Behind the letters, or the outline eats them.
    expect(css).toMatch(/-webkit-text-stroke:[^;]*;\s*paint-order: stroke fill;/);
  });

  it("starts no transition at all under reduced motion", () => {
    // Even 1ms makes every element transition every property; Chrome then left
    // the drawn boards' marks outside their cells.
    const css = read("src/app/globals.css");
    expect(css).toContain("transition-duration: 0s !important;");
    expect(css).not.toMatch(/transition-duration: 1ms/);
  });

  it("maps headings to display and ordinary UI to body without changing scale", () => {
    const css = read("src/app/globals.css");
    const config = read("tailwind.config.ts");
    expect(config).toContain('display: ["var(--font-display)"');
    expect(config).toContain('body: ["var(--font-body)"');
    expect(css).toMatch(/h1,\s*\n\s*h2,\s*\n\s*h3\s*\{\s*\n\s*@apply font-display/);
    expect(css).toContain("@apply font-body");
    expect(css).toMatch(/\.akwaan-numeral\s*\{\s*\n\s*font-family: var\(--font-numeral\)/);
  });
});

describe("the canonical Akwaan brand asset", () => {
  it("uses the primary logo on active player-facing brand surfaces", () => {
    for (const path of [
      "src/components/layout/header.tsx",
      // The phone's join steps draw the header (batch 3).
      "src/features/live-game-session/components/join-screens.tsx",
    ]) {
      const source = read(path);
      // The 2026 identity's header mark. The guard's real job is that the
      // Lammah logo never comes back; the path it allows moves with the brand.
      expect(source).toMatch(/\/brand\/(logo-header\.svg|akwaan-logo\.png)/);
      expect(source).not.toContain('/brand/lammah-logo.png');
    }
  });
});

describe("the retired identity stays retired", () => {
  it("does not restore the retired purple canvas or glow", () => {
    const css = read("src/app/globals.css");
    // The old canvas, header and glow values.
    for (const retired of ["#130d27", "#211a38", "#110b25", "139, 92, 246"]) {
      expect(css).not.toContain(retired);
    }
  });

  it("exposes the approved Akwaan palette without changing team semantics", () => {
    const css = read("src/app/globals.css");
    expect(css).toContain("--brand-navy: 247 44% 16%");
    expect(css).toContain("--brand-purple: 254 58% 61%");
    expect(css).toContain("--brand-cyan: 188 49% 54%");
    expect(css).toContain("--brand-gold: 40 57% 63%");
  });

  it("keeps hue names out of the team token layer", () => {
    // A team is slot 1 or slot 2 and its colour is the host's pick. A token named
    // after a hue cannot survive a recolour, and is how "the green team" got back
    // into the copy last time.
    const css = read("src/app/globals.css");
    for (const hue of ["--team-green", "--team-coral", "--team-pink"]) {
      expect(css).not.toContain(hue);
    }
  });

  it("keeps the app background plain white", () => {
    // The warm off-white this used to guard was the pre-2026 room. The approved
    // identity puts the page on plain white and lets the sticker style — thick
    // navy outlines, hard unblurred shadows — do the separating. The guard is
    // kept rather than dropped because the thing it really defends against is
    // the retired dark canvas creeping back, which a loose background invites.
    const css = read("src/app/globals.css");
    const background = css.match(/--background:\s*(\d+)\s+(\d+)%\s+(\d+)%/);
    expect(background).not.toBeNull();
    const [, , saturation, lightness] = background!.map(Number);
    expect(saturation).toBe(0);
    expect(lightness).toBe(100);
  });

  it("tints team surfaces from the team's own base rather than a fourth hue", () => {
    // A surface that sits within a couple of points of the room reads as plain
    // white, which is how the first pass looked; deriving it from the base as an
    // alpha keeps the step honest *and* keeps it on the team's own hue after a
    // recolour.
    const css = read("src/app/globals.css");
    for (const slot of [1, 2]) {
      expect(css).toMatch(
        new RegExp(`--team-${slot}-tint:\\s*hsl\\(var\\(--team-${slot}-base\\)\\s*/\\s*0\\.1`),
      );
    }
  });
});
