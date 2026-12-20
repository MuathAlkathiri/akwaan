import { describe, expect, it } from "vitest";
import {
  trialFiles,
  validateTrialPack,
  type TrialChallengeOf,
  type TrialPack,
} from "./pack";
import { OFFERED_TRIAL_PACKS, trialPackById } from "./packs";
import { football1 } from "./packs/football-1";
import { games1 } from "./packs/games-1";
import { topFive } from "./top5-rules";

const closestOf = (pack: TrialPack) =>
  pack.challenges[0] as TrialChallengeOf<"closest">;
const ryoOf = (pack: TrialPack) =>
  pack.challenges[1] as TrialChallengeOf<"ryo">;
const top5Of = (pack: TrialPack) =>
  pack.challenges[2] as TrialChallengeOf<"top5">;

function broken(change: (pack: TrialPack) => void): string {
  const pack = structuredClone(football1);
  change(pack);
  return validateTrialPack(pack).join("\n");
}

describe("football-1", () => {
  it("is offered beside the games, under its own address", () => {
    expect(OFFERED_TRIAL_PACKS).toEqual([games1, football1]);
    expect(trialPackById("football-1")).toBe(football1);
    expect(validateTrialPack(football1)).toEqual([]);
  });

  it("asks the approved questions, word for word", () => {
    expect(
      closestOf(football1).rounds.flatMap((round) =>
        round.form === "number" ? [[round.item.prompt, round.item.answer]] : [],
      ),
    ).toEqual([
      ["كم هدف سجل ميسي في سنة 2012 كاملة، مع برشلونة والأرجنتين؟", 91],
      ["كم هدف سجل ريال مدريد في الدوري الإسباني موسم 2011-2012؟", 121],
    ]);
    const label = (turn: (typeof turns)[number], id: string) =>
      turn.question.options
        .find((option) => option.id === id)!
        .label.replace(/[\u2066-\u2069]/g, "");
    const { turns } = ryoOf(football1);
    expect(
      turns.map((turn) => [
        turn.by,
        turn.question.prompt,
        label(turn, turn.question.correctOptionId),
        turn.by === "opponent"
          ? label(turn, turn.opponentOptionId)
          : turn.opponentRead,
      ]),
    ).toEqual([
      [
        "opponent",
        "وش كان مكتوب على فانيلة بالوتيلي لما سجل في ديربي مانشستر 2011؟",
        "Why always me?",
        "Who's next?",
      ],
      [
        "player",
        "مين سجل هدف الفوز في نهائي كأس العالم 2014؟",
        "غوتزه",
        "trust",
      ],
      ["opponent", "مين فاز بالبالون دور 2010؟", "ميسي", "ميسي"],
      [
        "player",
        "كم هدف سجل هالاند في أول موسم له بالدوري الإنجليزي 2022-2023؟",
        "36",
        "steal",
      ],
    ]);
    expect(top5Of(football1).title).toBe(
      "أكثر 5 لاعبين تسجيلًا في الدوري الإنجليزي موسم 2021-2022",
    );
    expect(
      topFive(top5Of(football1).cards).map(({ name, value }) => [name, value]),
    ).toEqual([
      ["محمد صلاح", 23],
      ["سون", 23],
      ["كريستيانو رونالدو", 18],
      ["هاري كين", 17],
      ["ماني", 16],
    ]);
  });

  it("puts each right answer in a different place", () => {
    const places = ryoOf(football1).turns.map(({ question }) =>
      question.options.findIndex(({ id }) => id === question.correctOptionId),
    );
    expect(new Set(places).size).toBe(4);
  });

  it("names no colour where a colour is asked", () => {
    for (const round of closestOf(football1).rounds)
      if (round.form === "colour")
        for (const item of [round.item, round.item.alternate!])
          expect(`${item.prompt} ${item.picture?.alt ?? ""}`).not.toMatch(
            /أزرق|أصفر|أسود|أحمر|أخضر|برتقالي|بنفسجي/,
          );
  });

  it("fetches both logos before they are needed", () => {
    expect(trialFiles(closestOf(football1)).map(({ url }) => url)).toEqual([
      "/try/football-1/colour-hilal.webp",
      "/try/football-1/colour-dortmund.webp",
    ]);
    expect(trialFiles(top5Of(football1))).toEqual([]);
  });
});

describe("the validator, on the new kinds", () => {
  const number = (change: (item: Record<string, number>) => void) =>
    broken((pack) => {
      const round = closestOf(pack).rounds.find(
        (entry) => entry.form === "number",
      )!;
      change(round.item as unknown as Record<string, number>);
    });

  it("checks a colour round as any colour", () => {
    expect(
      broken((pack) => {
        const round = closestOf(pack).rounds[0]!;
        if (round.form === "colour") delete round.item.alternate;
      }),
    ).toContain("no drawing to fall back on");
  });
  it("refuses a number outside its range", () => {
    expect(number((item) => (item.answer = 900))).toContain("outside");
    expect(number((item) => (item.opponentAnswer = -1))).toContain("outside");
  });
  it("refuses an opponent who cannot be beaten", () => {
    expect(number((item) => (item.opponentAnswer = item.answer!))).toContain(
      "cannot be beaten",
    );
  });
  it("refuses a range whose middle gives the round away", () => {
    expect(
      number((item) => {
        item.min = item.answer! - 40;
        item.max = item.answer! + 40;
      }),
    ).toContain("middle");
  });
  it("refuses a top five with a shared cutoff or a missing card", () => {
    expect(
      broken((pack) => {
        top5Of(pack).cards.find((card) => card.value === 15)!.value = 16;
      }),
    ).toContain("cutoff");
    expect(broken((pack) => void top5Of(pack).cards.pop())).toContain(
      "not 10",
    );
  });
  it("refuses a move on the player's card, or none on the opponent's", () => {
    expect(
      broken((pack) => {
        top5Of(pack).cards[0]!.opponent = "keep";
      }),
    ).toContain("player's card");
    expect(
      broken((pack) => {
        delete top5Of(pack).cards[1]!.opponent;
      }),
    ).toContain("no move");
  });
  it("refuses a name that shows its own number", () => {
    expect(
      broken((pack) => {
        top5Of(pack).cards[0]!.name = "صلاح 23";
      }),
    ).toContain("number in its name");
  });
});
