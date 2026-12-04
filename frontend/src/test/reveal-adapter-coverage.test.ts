import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import {
  REVEAL_ADAPTERS,
  REVEAL_EXCEPTIONS,
  REVEAL_PENDING,
} from "@/features/live-game-session/match/reveal/read-reveal-moment";

const MATCH_DIR = join(__dirname, "../features/live-game-session/match");
const ROUTER = readFileSync(join(MATCH_DIR, "match-stage-router.tsx"), "utf8");

/** Every mode key the router renders, with imported constants resolved. */
function routerModeKeys(): string[] {
  const keys: string[] = [];
  for (const [, label] of ROUTER.matchAll(/^\s*case\s+([^:]+):/gm)) {
    const literal = label.match(/^"([^"]+)"$/);
    if (literal) {
      keys.push(literal[1]);
      continue;
    }
    // An imported constant: read its value from the file it comes from.
    const source = ROUTER.match(
      new RegExp(
        `import\\s*\\{[^}]*\\b${label}\\b[^}]*\\}\\s*from\\s*"\\./([^"]+)"`,
      ),
    );
    if (!source) throw new Error(`cannot resolve router case ${label}`);
    const file = readFileSync(join(MATCH_DIR, `${source[1]}.ts`), "utf8");
    const value = file.match(new RegExp(`const\\s+${label}\\s*=\\s*"([^"]+)"`));
    if (!value) throw new Error(`cannot read the value of ${label}`);
    keys.push(value[1]);
  }
  return keys;
}

describe("reveal adapter coverage", () => {
  it("every mode the router renders has an adapter or a named exception", () => {
    const keys = routerModeKeys();
    expect(keys.length).toBeGreaterThan(10);
    // REVEAL_PENDING is the to-do list for a mechanic whose adapter is in progress.
    const covered = new Set([
      ...Object.keys(REVEAL_ADAPTERS),
      ...Object.keys(REVEAL_EXCEPTIONS),
      ...REVEAL_PENDING,
    ]);
    expect(keys.filter((key) => !covered.has(key))).toEqual([]);
  });

  it("a pending mode is not also an adapter or an exception", () => {
    const settled = new Set([
      ...Object.keys(REVEAL_ADAPTERS),
      ...Object.keys(REVEAL_EXCEPTIONS),
    ]);
    expect(REVEAL_PENDING.filter((key) => settled.has(key))).toEqual([]);
  });

  it("pending lists only modes the router renders", () => {
    const keys = new Set(routerModeKeys());
    expect(REVEAL_PENDING.filter((key) => !keys.has(key))).toEqual([]);
  });
});
