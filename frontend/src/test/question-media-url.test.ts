import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Question media is stored as `/uploads/...`. That path lives on the API, not
 * on the site, so a raw `src` 404s on playakwaan.com and the picture is simply
 * missing on the phone or the TV (found in a real playtest, 2026-12-04). Every
 * `<img>`/`<audio>`/`<video>` that takes a question's `.url` (or a reveal's
 * `correctMedia.value`) must go through
 * `getMediaUrl` — or through a component that does (MarhalaQuestionImage,
 * MarhalaQuestionAudio, EkshifniBoard, which take `url=`, not `src=`).
 */
describe("question media URLs", () => {
  it("never puts a raw media url into src", () => {
    const dir = join(__dirname, "../features/live-game-session");
    const offenders: string[] = [];
    const walk = (path: string) => {
      for (const entry of readdirSync(path, { withFileTypes: true })) {
        const full = join(path, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (entry.name.endsWith(".tsx")) {
          readFileSync(full, "utf8")
            .split("\n")
            .forEach((line, index) => {
              if (
                /\bsrc=\{[^}]*\.(?:url|value)\}/.test(line) &&
                !line.includes("getMediaUrl")
              )
                offenders.push(`${full}:${index + 1}`);
            });
        }
      }
    };
    walk(dir);
    expect(offenders).toEqual([]);
  });
});
