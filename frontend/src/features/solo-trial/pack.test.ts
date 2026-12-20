import { existsSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { hueDistance } from "@/features/live-game-session/closest-colour";
import {
  trialFiles,
  validateTrialPack,
  type TrialChallenge,
  type TrialPack,
  type TrialQuestion,
} from "./pack";
import { ALL_TRIAL_PACKS, trialPackById } from "./packs";
import { GAMES_1_FILES, games1, games1With } from "./packs/games-1";

/** The pack as written, every picture and clip in place. */
const withMedia = games1With(GAMES_1_FILES);

type Of<K extends TrialChallenge["kind"]> = Extract<
  TrialChallenge,
  { kind: K }
>;

function broken(change: (pack: TrialPack) => void): string[] {
  const pack = structuredClone(withMedia);
  change(pack);
  return validateTrialPack(pack);
}

function part<K extends TrialChallenge["kind"]>(pack: TrialPack, kind: K) {
  return pack.challenges.find((entry) => entry.kind === kind) as Of<K>;
}

describe("the solo trial packs", () => {
  it.each(ALL_TRIAL_PACKS)("$id is valid", (pack) =>
    expect(validateTrialPack(pack)).toEqual([]),
  );

  it("games-1 is valid with every picture and clip in place", () => {
    expect(validateTrialPack(withMedia)).toEqual([]);
  });

  it("asks the text alternate of any file that is not published", () => {
    const hard = (files: string[]) =>
      part(games1With(files), "race").turns.map((turn) => turn.questions.hard);
    expect(hard([]).map((question) => question.id)).toEqual([
      "race-cod-announcer-alt",
      "race-gta-boobie-alt",
      "race-fifa-mendes-alt",
    ]);
    expect(hard(["gta-boobie.webp"]).map((question) => question.id)).toEqual([
      "race-cod-announcer-alt",
      "race-gta-boobie",
      "race-fifa-mendes-alt",
    ]);
  });

  it("remembers a drawing where a colour picture is not published", () => {
    const looks = (files: string[]) =>
      part(games1With(files), "colour").items.map((item) => item.id);
    expect(looks([])).toEqual([
      "colour-car",
      "colour-boot",
      "colour-controller",
    ]);
    expect(looks(["colour-robot.webp"])[1]).toBe("colour-robot");
  });

  it.each(ALL_TRIAL_PACKS)("$id ships every file it shows, small", (pack) => {
    const files = pack.challenges.flatMap(trialFiles);
    // Its two crests wait on the owner, so it shows drawings only for now.
    if (pack.id !== "ahli-nassr-1") expect(files.length).toBeGreaterThan(0);
    for (const media of files) {
      const path = join(process.cwd(), "public", media.url);
      expect(existsSync(path), media.url).toBe(true);
      expect(statSync(path).size, media.url).toBeLessThanOrEqual(
        (media.type === "image" ? 150 : 120) * 1024,
      );
    }
  });

  it("keeps the opponent as near the colour as before, picture or drawing", () => {
    const gaps = part(games1, "colour").items.flatMap((item) =>
      [item, item.alternate!].map((look) =>
        hueDistance(look.hue, look.opponentHue),
      ),
    );
    expect(gaps).toEqual([20, 20, 50, 50, 7, 7]);
  });

  it("games-1 holds the approved shape", () => {
    expect(games1).toMatchObject({
      id: "games-1",
      version: 2,
      opponent: { name: "مقمق" },
    });
    expect(games1.challenges.map((challenge) => challenge.kind)).toEqual([
      "colour",
      "ryo",
      "race",
    ]);
  });

  it("finds a pack by its id, and nothing for an unknown one", () => {
    expect(trialPackById("games-1")).toBe(games1);
    expect(trialPackById("games-9")).toBeUndefined();
  });

  it("asks each game once per difficulty", () => {
    const race = part(withMedia, "race");
    for (const level of ["easy", "medium", "hard"] as const) {
      const games = race.turns.map((turn) => turn.questions[level].game);
      expect(new Set(games).size).toBe(3);
    }
  });
});

describe("validateTrialPack", () => {
  const easy = (pack: TrialPack): TrialQuestion =>
    part(pack, "race").turns[0]!.questions.easy;
  const withMedia = (pack: TrialPack): TrialQuestion =>
    part(pack, "race").turns[0]!.questions.medium;

  it.each<[string, (pack: TrialPack) => void]>([
    [
      "a correct option missing from the options",
      (pack) => (easy(pack).correctOptionId = "nope"),
    ],
    [
      "a question without exactly four options",
      (pack) => {
        const question = easy(pack);
        question.options = question.options.filter(
          (option, index) =>
            option.id === question.correctOptionId || index % 2 === 0,
        );
        if (question.options.length === 4) throw new Error("not broken");
      },
    ],
    [
      "two options with the same id",
      (pack) => {
        const question = easy(pack);
        const wrong = question.options.filter(
          (option) => option.id !== question.correctOptionId,
        );
        wrong[0]!.id = wrong[1]!.id;
      },
    ],
    [
      "a duplicate question id",
      (pack) =>
        (easy(pack).id = part(pack, "race").turns[1]!.questions.easy.id),
    ],
    [
      "an opponent option that is not among the options",
      (pack) => {
        const turn = part(pack, "ryo").turns[1]!;
        if (turn.by === "opponent") turn.opponentOptionId = "nope";
      },
    ],
    [
      "a die outside its band",
      (pack) => (part(pack, "race").turns[0]!.dice.easy = 5),
    ],
    [
      "media without a text alternate",
      (pack) => delete withMedia(pack).alternate,
    ],
    [
      "an alternate that needs media itself",
      (pack) =>
        (withMedia(pack).alternate!.media = { ...withMedia(pack).media! }),
    ],
    [
      "a boost leaving the board",
      (pack) => (part(pack, "race").board.boosts = { 3: 11 }),
    ],
    [
      "a trap leaving the board",
      (pack) => (part(pack, "race").board.traps = { 9: 0 }),
    ],
    [
      "a hue off the wheel",
      (pack) => (part(pack, "colour").items[0]!.hue = 360),
    ],
    [
      "an opponent hue off the wheel",
      (pack) => (part(pack, "colour").items[0]!.opponentHue = -1),
    ],
    [
      "a colour picture without a drawing to fall back on",
      (pack) => delete part(pack, "colour").items[0]!.alternate,
    ],
    [
      "a colour with nothing to look at",
      (pack) => delete part(pack, "colour").items[0]!.alternate!.drawing,
    ],
    [
      "a fallback that needs a picture itself",
      (pack) => {
        const item = part(pack, "colour").items[0]!;
        item.alternate!.picture = { ...item.picture! };
        delete item.alternate!.drawing;
      },
    ],
    [
      "a fallback hue off the wheel",
      (pack) => (part(pack, "colour").items[0]!.alternate!.hue = 400),
    ],
    [
      "every race answer in the same position",
      (pack) => {
        for (const turn of part(pack, "race").turns) {
          for (const question of Object.values(turn.questions)) {
            question.options.sort(
              (a, b) =>
                Number(b.id === question.correctOptionId) -
                Number(a.id === question.correctOptionId),
            );
          }
        }
      },
    ],
  ])("reports %s once", (_name, change) => {
    expect(broken(change)).toHaveLength(1);
  });
});
