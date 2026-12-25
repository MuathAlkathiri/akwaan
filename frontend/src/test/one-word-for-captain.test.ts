import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { expect, it } from "vitest";

const files = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) =>
    entry.isDirectory()
      ? files(join(dir, entry.name))
      : /\.tsx?$/.test(entry.name)
        ? [join(dir, entry.name)]
        : [],
  );

/** Players read one word for the role, on every screen: «القائد». */
it.each(["live-game-session", "challenge-explainer"])(
  "never says «كابتن» in %s",
  (feature) => {
    const found = files(resolve(__dirname, "../features", feature)).filter(
      (file) => /كابتن|كباتن/.test(readFileSync(file, "utf8")),
    );
    expect(found).toEqual([]);
  },
);
