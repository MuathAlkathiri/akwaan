import { readdirSync, readFileSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import {
  PERSON_PHRASES,
  personNameOf,
  personPhrase,
} from "@/features/live-game-session/match/person-phrases";

/**
 * A player's name is never followed by a verb: Arabic would have to say
 * whether the player is a man or a woman, and the Match does not know. This
 * reads the source of every Match screen and fails on a template that puts a
 * singular verb straight after a name. A team takes the plural («يختارون»).
 */
const MATCH_SOURCE = join(__dirname, "../features/live-game-session");

/** The singular verbs the Match's moments could be told with. */
const STEMS =
  "ختار|كتب|بدأ|بدا|نقل|جاوب|رمي|لعب|حدد|قرر|مسك|ضغط|سمع|قول|سجل|سجّل|شوف|خمن|خمّن|راهن|زايد|سرق|اخذ|أخذ|فكر|فكّر|نتظر|دور|دوّر|ضيف|ستلم|كمل|كمّل|حرك|حرّك|لمس|لقط|ستعد|قدر|عرف|فوز|كسب|خسر|سبق|وصل|توقع|توقّع|رتب|رتّب|سحب|شارك|قود|دخل|طلع|غلط";
const PAST =
  "اختار|كتب|بدأ|جاوب|رمى|لعب|ضغط|سجل|سجّل|لقط|لقطها|سبق|فاز|كسب|خسر|وصل|أجاب|غلط|شاف|عرف|عرفها|سرق|طلع|دخل|لمس";
const VERB = `(?:[يت](?:${STEMS})(?:نا|ها|ه|كم|هم)?|${PAST}|(?:دوره|دورها|عنده|عندها|بيده|بيدها))`;
/** The end of an interpolation or of the name's own tag, then the verb. */
const AFTER_NAME = new RegExp(
  `(?:\\}|</bdi>|</strong>|</BidiText>)(?:\\s|&nbsp;|\\{" "\\})+${VERB}(?![\\u0621-\\u0652])`,
  "gu",
);

function sources(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    if (statSync(path).isDirectory()) return sources(path);
    return /\.tsx?$/.test(entry) && !/\.test\.tsx?$/.test(entry) ? [path] : [];
  });
}

const withoutComments = (text: string) =>
  text.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

const genderedIn = (text: string) =>
  [...withoutComments(text).matchAll(AFTER_NAME)].map((match) => match[0].trim());

describe("what the Match says about a player", () => {
  it("puts no singular verb straight after a name, on any screen", () => {
    const found = sources(MATCH_SOURCE).flatMap((path) =>
      genderedIn(readFileSync(path, "utf8")).map(
        (phrase) => `${relative(MATCH_SOURCE, path)}: ${phrase}`,
      ),
    );
    expect(found).toEqual([]);
  });

  it("would catch the phrases it replaced, and lets a team's plural through", () => {
    expect(genderedIn("`${name} يختار التحدي الجاي`")).toHaveLength(1);
    expect(genderedIn("`${name} ينقلنا`")).toHaveLength(1);
    expect(genderedIn("<bdi>{name}</bdi> يكتب")).toHaveLength(1);
    expect(genderedIn("<bdi>{name}</bdi>\n  لقطها")).toHaveLength(1);
    expect(genderedIn("`${team} تبدأ`")).toHaveLength(1);
    expect(genderedIn("`${team} يختارون المنطقة`")).toEqual([]);
    expect(genderedIn("`${team} جاوبوا`")).toEqual([]);
  });

  it("ends every phrase in the name itself", () => {
    for (const [kind, words] of Object.entries(PERSON_PHRASES)) {
      expect(personPhrase(kind as keyof typeof PERSON_PHRASES, "معاذ")).toBe(
        `${words} معاذ`,
      );
      expect(words).toMatch(/(?:على|عند)$/);
    }
  });

  it("names the player, and the captaincy only when the name is missing", () => {
    expect(personNameOf({ displayName: "سارة", teamName: "النسور" })).toBe("سارة");
    expect(personNameOf({ displayName: undefined, teamName: "النسور" })).toBe(
      "كابتن النسور",
    );
  });
});
