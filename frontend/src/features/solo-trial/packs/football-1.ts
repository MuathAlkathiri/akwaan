import type { TrialPack } from "../pack";
import { ltr, question } from "./question";

/**
 * The football trial, with the questions the owner approved on 2026-12-20.
 * They belong to the trial alone; no Match ever asks them.
 *
 * Changing a question, an answer or an opponent's move means a new `version`.
 * Where the two logos came from: `public/try/football-1/SOURCES.md`.
 */

const LEAGUE = "الدوري الإنجليزي";
const file = (name: string) => `/try/football-1/${name}`;

export const football1: TrialPack = {
  id: "football-1",
  version: 1,
  title: "كرة القدم",
  picture: "/try/worlds/football.webp",
  opponent: { name: "مقمق" },
  disclaimer:
    "أسئلة من محبين كرة القدم، وما لها علاقة رسمية بالأندية أو الدوريات",
  challenges: [
    {
      kind: "closest",
      world: "كرة القدم",
      rounds: [
        {
          form: "colour",
          item: {
            id: "colour-hilal",
            prompt: "وش كان لون الشعار؟",
            picture: { url: file("colour-hilal.webp"), alt: "شعار الهلال" },
            hue: 230,
            opponentHue: 214,
            alternate: {
              id: "colour-shirt",
              prompt: "وش كان لون الفانيلة؟",
              drawing: "shirt",
              hue: 285,
              opponentHue: 269,
            },
          },
        },
        {
          form: "number",
          item: {
            id: "number-messi-2012",
            prompt:
              "كم هدف سجل ميسي في سنة 2012 كاملة، مع برشلونة والأرجنتين؟",
            unit: "هدف",
            min: 40,
            max: 160,
            answer: 91,
            opponentAnswer: 84,
          },
        },
        {
          form: "colour",
          item: {
            id: "colour-dortmund",
            // The letters and the ring are another colour, so the part is named.
            prompt: "وش اللون ورا الحروف؟",
            picture: {
              url: file("colour-dortmund.webp"),
              alt: "شعار بوروسيا دورتموند",
            },
            hue: 51,
            opponentHue: 39,
            alternate: {
              id: "colour-boot",
              prompt: "وش كان لون الجزمة؟",
              drawing: "boot",
              hue: 165,
              opponentHue: 153,
            },
          },
        },
        {
          form: "number",
          item: {
            id: "number-madrid-2012",
            prompt: "كم هدف سجل ريال مدريد في الدوري الإسباني موسم 2011-2012؟",
            unit: "هدف",
            min: 60,
            max: 150,
            answer: 121,
            opponentAnswer: 108,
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
          opponentOptionId: "c",
          question: question(
            "ryo-balotelli",
            LEAGUE,
            "وش كان مكتوب على فانيلة بالوتيلي لما سجل في ديربي مانشستر 2011؟",
            [
              [ltr("Why always me?")],
              ltr("Just do it"),
              ltr("Who's next?"),
              ltr("Sorry not sorry"),
            ],
          ),
        },
        {
          by: "player",
          opponentRead: "trust",
          question: question(
            "ryo-final-2014",
            "كأس العالم",
            "مين سجل هدف الفوز في نهائي كأس العالم 2014؟",
            ["مولر", ["غوتزه"], "كلوزه", "شورله"],
          ),
        },
        {
          by: "opponent",
          opponentLine: "صدّقني، أو لا تصدّقني.",
          opponentOptionId: "d",
          question: question(
            "ryo-ballon-2010",
            "البالون دور",
            "مين فاز بالبالون دور 2010؟",
            ["إنييستا", "تشافي", "سنايدر", ["ميسي"]],
          ),
        },
        {
          by: "player",
          opponentRead: "steal",
          question: question(
            "ryo-haaland",
            LEAGUE,
            "كم هدف سجل هالاند في أول موسم له بالدوري الإنجليزي 2022-2023؟",
            ["30", "33", ["36"], "39"],
          ),
        },
      ],
    },
    {
      kind: "top5",
      world: "كرة القدم",
      title: "أكثر 5 لاعبين تسجيلًا في الدوري الإنجليزي موسم 2021-2022",
      unit: "هدف",
      // The deal. The player decides the first card, the opponent the second.
      // Four of the real five come on the player's turns; keeping the first
      // trap leaves them full before the last two. Someone who knows every
      // name is full after four decisions, and wins 3-2.
      cards: [
        { id: "de-bruyne", name: "دي بروين", value: 15 },
        { id: "sterling", name: "ستيرلينغ", value: 13, opponent: "give" },
        { id: "mane", name: "ماني", value: 16 },
        { id: "salah", name: "محمد صلاح", value: 23, opponent: "keep" },
        { id: "son", name: "سون", value: 23 },
        { id: "zaha", name: "زاها", value: 14, opponent: "give" },
        { id: "kane", name: "هاري كين", value: 17 },
        { id: "jota", name: "جوتا", value: 15, opponent: "keep" },
        { id: "ronaldo", name: "كريستيانو رونالدو", value: 18 },
        { id: "vardy", name: "فاردي", value: 15, opponent: "keep" },
      ],
    },
  ],
};
