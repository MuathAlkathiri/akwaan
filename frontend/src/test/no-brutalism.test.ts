import { readFileSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * The old look (a thick navy outline and a hard offset shadow) may not come
 * back to a file that has been converted to the new one.
 *
 * Every wave lists its converted files in `look-converted/<name>.json`, paths
 * from `src/`. A line that draws an object or a device frame may opt out with
 * `look-allow: <reason>` on the line itself.
 */
const SRC = resolve(process.cwd(), "src");
const LISTS = resolve(SRC, "test/look-converted");

export const BRUTAL: ReadonlyArray<RegExp> = [
  /shadow-\[-?\d+px_-?\d+px_0/,
  /box-shadow:\s*-?\d+px -?\d+px 0/,
  /border-\[(2\.5|3|4)px\][^"]*border-(brand-navy|foreground)/,
  // The same two, as this codebase most often writes them.
  /border-\[(2\.5|3|4)px\][^"]*border-\[hsl\(var\(--brand-navy\)\)\]/,
  /^\s*-?\d+px -?\d+px 0 hsl\(var\(--brand-navy\)\)/,
];

const ALLOWED = /look-allow: \S+/;

function brutalLines(name: string, source: string): string[] {
  return source
    .split("\n")
    .flatMap((line, index) =>
      !ALLOWED.test(line) && BRUTAL.some((pattern) => pattern.test(line))
        ? [`${name}:${index + 1} ${line.trim()}`]
        : [],
    );
}

const converted = readdirSync(LISTS)
  .filter((file) => file.endsWith(".json"))
  .flatMap((file) => {
    const paths = JSON.parse(
      readFileSync(resolve(LISTS, file), "utf8"),
    ) as string[];
    return paths.map((path) => ({ list: file, path }));
  });

describe("no brutalism", () => {
  it("catches the old look and honours a stated exception", () => {
    expect(
      brutalLines("a.tsx", 'x="shadow-[4px_5px_0_hsl(var(--brand-navy))]"'),
    ).toHaveLength(1);
    expect(brutalLines("a.css", "  box-shadow: 3px 4px 0 navy;")).toHaveLength(
      1,
    );
    expect(
      brutalLines("a.tsx", 'x="border-[3px] p-2 border-brand-navy"'),
    ).toHaveLength(1);
    expect(
      brutalLines(
        "a.tsx",
        'x="border-[3px] border-brand-navy" // look-allow: phone frame',
      ),
    ).toHaveLength(0);
  });

  it("has files to check", () => {
    expect(converted.length).toBeGreaterThan(0);
  });

  it.each(converted)("$path ($list)", ({ path }) => {
    const source = readFileSync(resolve(SRC, path), "utf8");
    expect(brutalLines(path, source)).toEqual([]);
  });
});
