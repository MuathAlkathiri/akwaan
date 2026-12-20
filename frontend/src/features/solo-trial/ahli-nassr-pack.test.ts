import { describe, expect, it } from "vitest";
import {
  validateTrialPack,
  type TrialChallengeOf,
  type TrialPack,
} from "./pack";
import { ALL_TRIAL_PACKS, offeredTrialPacks, trialPackById } from "./packs";
import { ahliNassr1, ahliNassr1With } from "./packs/ahli-nassr-1";
import { football1 } from "./packs/football-1";
import { games1 } from "./packs/games-1";
import { dealTop5, topFive, type Top5Action } from "./top5-rules";

const closestOf = (pack: TrialPack) =>
  pack.challenges[0] as TrialChallengeOf<"closest">;
const ryoOf = (pack: TrialPack) =>
  pack.challenges[1] as TrialChallengeOf<"ryo">;
const top5Of = (pack: TrialPack) =>
  pack.challenges[2] as TrialChallengeOf<"top5">;
const plain = (label: string) => label.replace(/[\u2066-\u2069]/g, "");

describe("ahli-nassr-1", () => {
  it("opens under its own address, counted under its own id", () => {
    expect(ALL_TRIAL_PACKS).toContain(ahliNassr1);
    expect(trialPackById("ahli-nassr-1")).toBe(ahliNassr1);
    expect(ahliNassr1.title).toBe("الأهلي والنصر");
    expect(ahliNassr1.picture).toBe(football1.picture);
    expect(ahliNassr1.disclaimer).toBe(
      "أسئلة من محبين كرة القدم، وما لها علاقة رسمية بالأهلي أو النصر",
    );
  });

  it.each([
    ["without the crests", ahliNassr1With([])],
    ["with both crests", ahliNassr1With(["colour-nassr.webp", "colour-ahli.webp"])],
  ])("is valid %s", (_, pack) => expect(validateTrialPack(pack)).toEqual([]));

  it("asks the crest's colour where the crest is published, else a drawing", () => {
    const colours = (pack: TrialPack) =>
      closestOf(pack).rounds.flatMap((round) =>
        round.form === "colour" ? [[round.item.prompt, !!round.item.picture]] : [],
      );
    expect(
      colours(ahliNassr1With(["colour-nassr.webp", "colour-ahli.webp"])),
    ).toEqual([
      ["وش اللون ورا الخريطة؟", true],
      ["وش اللون ورا النخلة؟", true],
    ]);
    // The owner chose both crests on 2026-12-20.
    expect(colours(ahliNassr1)).toEqual(
      colours(ahliNassr1With(["colour-nassr.webp", "colour-ahli.webp"])),
    );
    expect(colours(ahliNassr1With([]))).toEqual([
      ["وش كان لون الفانيلة؟", false],
      ["وش كان لون الجزمة؟", false],
    ]);
  });

  it("asks the approved questions, word for word", () => {
    expect(
      closestOf(ahliNassr1).rounds.flatMap((round) =>
        round.form === "number" ? [[round.item.prompt, round.item.answer]] : [],
      ),
    ).toEqual([
      ["في أي دقيقة سجل إيبانيز هدف التعادل 2-2 في نهائي السوبر الماضي؟", 89],
      ["في أي دقيقة سجل السومة هدف الفوز على النصر في نهائي كأس الملك 2016؟", 115],
    ]);
    const labels = (turn: (typeof turns)[number]) =>
      turn.question.options.map((option) => plain(option.label));
    const right = (turn: (typeof turns)[number]) =>
      plain(
        turn.question.options.find(
          (option) => option.id === turn.question.correctOptionId,
        )!.label,
      );
    const { turns } = ryoOf(ahliNassr1);
    expect(
      turns.map((turn) => [
        turn.by,
        turn.question.game,
        turn.question.prompt,
        right(turn),
        labels(turn).sort(),
      ]),
    ).toEqual([
      [
        "opponent",
        "نهائي السوبر 2025",
        "مين سجل هدف الأهلي الثاني (2-2) في نهائي السوبر الماضي؟",
        "إيبانيز",
        ["إيبانيز", "كيسيه", "توني", "محرز"].sort(),
      ],
      [
        "player",
        "كأس الملك 2016",
        "مين سجل هدفين للأهلي في نهائي كأس الملك 2016 ضد النصر؟",
        "السومة",
        ["السومة", "مهند عسيري", "تيسير الجاسم", "سلمان المؤشر"].sort(),
      ],
      [
        "opponent",
        "الدوري 2026-2027",
        "وش صار لرونالدو لما فاز الأهلي 3-1 على النصر في نوفمبر 2026؟",
        "سجل وضيّع ضربة جزاء",
        ["سجل وضيّع ضربة جزاء", "سجل هاتريك", "انطرد", "ما لعب"].sort(),
      ],
      [
        "player",
        "الدوري 2025-2026",
        "مين سجل هدفي النصر لما فاز 2-0 على الأهلي في أبريل 2026؟",
        "رونالدو وكومان",
        ["رونالدو وكومان", "رونالدو وماني", "فيليكس وكومان", "رونالدو وفيليكس"].sort(),
      ],
    ]);
    // Shuffled: the right answer is not always in the same place.
    expect(
      new Set(turns.map((turn) => turn.question.correctOptionId)).size,
    ).toBeGreaterThan(1);
  });

  it("deals the scorers of Nassr 4-3 Ahli, with traps who played and did not score", () => {
    const { title, unit, cards } = top5Of(ahliNassr1);
    expect(title).toBe(
      "اللاعبين اللي سجلوا في مباراة النصر 4-3 الأهلي (سبتمبر 2023)",
    );
    expect(unit).toBe("هدف");
    expect(
      Object.fromEntries(cards.map((card) => [card.name, card.value])),
    ).toEqual({
      رونالدو: 2,
      تاليسكا: 2,
      كيسيه: 1,
      محرز: 1,
      البريكان: 1,
      ماني: 0,
      بروزوفيتش: 0,
      فيرمينو: 0,
      أوتافيو: 0,
      لابورت: 0,
    });
  });

  it("is won by knowing all five, and lost by keeping everything", () => {
    const { cards } = top5Of(ahliNassr1);
    const real = new Set(topFive(cards).map((card) => card.id));
    const play = (choose: (id: string) => Top5Action) => {
      const choices: Top5Action[] = [];
      for (;;) {
        const dealt = dealTop5(cards, choices);
        if (dealt.length === cards.length) return dealt;
        choices.push(choose(cards[dealt.length]!.id));
      }
    };
    const mine = (dealt: ReturnType<typeof play>) =>
      dealt.filter((card) => card.owner === "player" && real.has(card.id))
        .length;
    expect(mine(play((id) => (real.has(id) ? "keep" : "give")))).toBe(3);
    expect(mine(play(() => "keep"))).toBeLessThan(3);
  });
});

describe("what /try offers on the Super Cup final", () => {
  const at = (riyadh: string) => new Date(`${riyadh}+03:00`);
  it.each([
    ["2026-12-22T23:59:59", [games1, football1]],
    ["2026-12-23T00:00:00", [games1, football1]],
    ["2026-12-23T17:29:59", [games1, football1]],
    ["2026-12-23T17:30:00", [games1, ahliNassr1]],
    ["2026-12-23T19:00:00", [games1, ahliNassr1]],
    ["2026-12-24T05:59:59", [games1, ahliNassr1]],
    ["2026-12-24T06:00:00", [games1, football1]],
  ])("at %s in Riyadh", (time, packs) =>
    expect(offeredTrialPacks(at(time))).toEqual(packs),
  );
});
