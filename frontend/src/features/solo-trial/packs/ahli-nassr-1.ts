import type { TrialPack } from "../pack";
import { question } from "./question";

/**
 * Al-Ahli and Al-Nassr, for the day of the 2026 Super Cup final between them,
 * with the questions the owner approved on 2026-12-20, all from games between
 * the two. They belong to the trial alone; no Match ever asks them.
 * When `/try` offers it: `super-cup-2026.ts`.
 *
 * Changing a question, an answer or an opponent's move means a new `version`.
 */

const file = (name: string) => `/try/ahli-nassr-1/${name}`;

/**
 * The files in `public/try/ahli-nassr-1/`. A crest that is not listed here is
 * not shown: its round asks the colour of one of our drawings instead.
 * Where they came from: `SOURCES.md` beside them.
 */
const PUBLISHED_FILES: readonly string[] = [
  "colour-nassr.webp",
  "colour-ahli.webp",
];

const draft: TrialPack = {
  id: "ahli-nassr-1",
  version: 1,
  title: "الأهلي والنصر",
  picture: "/try/worlds/football.webp",
  opponent: { name: "مقمق" },
  disclaimer: "أسئلة من محبين كرة القدم، وما لها علاقة رسمية بالأهلي أو النصر",
  challenges: [
    {
      kind: "closest",
      world: "كرة القدم",
      rounds: [
        {
          form: "colour",
          item: {
            id: "colour-nassr",
            // The ring is navy, so the question names the yellow centre.
            prompt: "وش اللون ورا الخريطة؟",
            picture: { url: file("colour-nassr.webp"), alt: "شعار النصر" },
            hue: 52,
            opponentHue: 66,
            alternate: {
              id: "colour-shirt-yellow",
              prompt: "وش كان لون الفانيلة؟",
              drawing: "shirt",
              hue: 52,
              opponentHue: 66,
            },
          },
        },
        {
          form: "number",
          item: {
            id: "number-ibanez-2025",
            prompt:
              "في أي دقيقة سجل إيبانيز هدف التعادل 2-2 في نهائي السوبر الماضي؟",
            unit: "دقيقة",
            min: 1,
            max: 130,
            answer: 89,
            opponentAnswer: 80,
          },
        },
        {
          form: "colour",
          item: {
            id: "colour-ahli",
            // The palm is white on the green shield, so the question names
            // what is behind it, as with the map on Al-Nassr's crest.
            prompt: "وش اللون ورا النخلة؟",
            picture: { url: file("colour-ahli.webp"), alt: "شعار الأهلي" },
            hue: 160,
            opponentHue: 146,
            alternate: {
              id: "colour-boot-green",
              prompt: "وش كان لون الجزمة؟",
              drawing: "boot",
              hue: 150,
              opponentHue: 136,
            },
          },
        },
        {
          form: "number",
          item: {
            id: "number-somah-2016",
            prompt:
              "في أي دقيقة سجل السومة هدف الفوز على النصر في نهائي كأس الملك 2016؟",
            unit: "دقيقة",
            min: 1,
            max: 130,
            answer: 115,
            opponentAnswer: 104,
          },
        },
      ],
    },
    {
      kind: "ryo",
      world: "كرة القدم",
      turns: [
        {
          by: "opponent",
          opponentLine: "شكلك متردد.",
          opponentOptionId: "d",
          question: question(
            "ryo-ibanez-2025",
            "نهائي السوبر 2025",
            "مين سجل هدف الأهلي الثاني (2-2) في نهائي السوبر الماضي؟",
            ["كيسيه", "توني", ["إيبانيز"], "محرز"],
          ),
        },
        {
          by: "player",
          opponentRead: "trust",
          question: question(
            "ryo-somah-2016",
            "كأس الملك 2016",
            "مين سجل هدفين للأهلي في نهائي كأس الملك 2016 ضد النصر؟",
            ["مهند عسيري", ["السومة"], "تيسير الجاسم", "سلمان المؤشر"],
          ),
        },
        {
          by: "opponent",
          opponentLine: "صدّقني، أو لا تصدّقني.",
          opponentOptionId: "d",
          question: question(
            "ryo-ronaldo-2026-11",
            "الدوري 2026-2027",
            "وش صار لرونالدو لما فاز الأهلي 3-1 على النصر في نوفمبر 2026؟",
            ["سجل هاتريك", "انطرد", "ما لعب", ["سجل وضيّع ضربة جزاء"]],
          ),
        },
        {
          by: "player",
          opponentRead: "steal",
          question: question(
            "ryo-nassr-2026-04",
            "الدوري 2025-2026",
            "مين سجل هدفي النصر لما فاز 2-0 على الأهلي في أبريل 2026؟",
            ["رونالدو وماني", "فيليكس وكومان", ["رونالدو وكومان"], "رونالدو وفيليكس"],
          ),
        },
      ],
    },
    {
      kind: "top5",
      world: "كرة القدم",
      title: "اللاعبين اللي سجلوا في مباراة النصر 4-3 الأهلي (سبتمبر 2023)",
      unit: "هدف",
      // Al-Awwal Park, 22 September 2023. Every trap started that match and did
      // not score (ESPN's line-ups, game 682134). The deal is football-1's:
      // four of the real five on the player's turns, and someone who knows
      // every name wins 3-2.
      cards: [
        { id: "mane", name: "ماني", value: 0 },
        { id: "brozovic", name: "بروزوفيتش", value: 0, opponent: "give" },
        { id: "kessie", name: "كيسيه", value: 1 },
        { id: "ronaldo", name: "رونالدو", value: 2, opponent: "keep" },
        { id: "talisca", name: "تاليسكا", value: 2 },
        { id: "firmino", name: "فيرمينو", value: 0, opponent: "give" },
        { id: "mahrez", name: "محرز", value: 1 },
        { id: "otavio", name: "أوتافيو", value: 0, opponent: "keep" },
        { id: "buraikan", name: "البريكان", value: 1 },
        { id: "laporte", name: "لابورت", value: 0, opponent: "keep" },
      ],
    },
  ],
};

/** The pack with only `files` published; tests try it with and without. */
export function ahliNassr1With(files: readonly string[]): TrialPack {
  return {
    ...draft,
    challenges: draft.challenges.map((challenge) =>
      challenge.kind === "closest"
        ? {
            ...challenge,
            rounds: challenge.rounds.map((round) =>
              round.form === "colour" &&
              round.item.picture &&
              !files.some((name) => file(name) === round.item.picture!.url)
                ? { ...round, item: round.item.alternate ?? round.item }
                : round,
            ),
          }
        : challenge,
    ),
  };
}

export const ahliNassr1: TrialPack = ahliNassr1With(PUBLISHED_FILES);
