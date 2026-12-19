import type { TrialPack, TrialQuestion } from "../pack";

/**
 * The first trial: GTA 6, FIFA, Call of Duty and God of War, as the owner
 * approved it (docs/superpowers/specs/2026-12-19-solo-trial-link-design.md §8).
 * These questions belong to the trial alone; no Match ever asks them.
 *
 * Changing a question, an answer or an opponent's move means a new `version`.
 */

const GTA = "GTA 6";
const FIFA = "فيفا";
const COD = "كود";

/** `[right]` marks the right option; the list is the display order. */
function question(
  id: string,
  game: string,
  prompt: string,
  labels: (string | [string])[],
  extra: Pick<TrialQuestion, "media" | "alternate"> = {},
): TrialQuestion {
  const options = labels.map((entry, index) => ({
    id: String.fromCharCode(97 + index),
    label: typeof entry === "string" ? entry : entry[0],
  }));
  const right = labels.findIndex((entry) => typeof entry !== "string");
  return {
    id,
    game,
    prompt,
    options,
    correctOptionId: options[right]?.id ?? "",
    ...extra,
  };
}

/**
 * An English name that ends in a mark or brackets, held together inside Arabic:
 * «Quick Step+» would otherwise show as «+Quick Step».
 */
const ltr = (name: string) => `\u2066${name}\u2069`;

const file = (name: string) => `/try/games-1/${name}`;

/**
 * The files in `public/try/games-1/`. A question whose picture or clip is not
 * listed here plays its alternate from the start, so one file can be pulled
 * by deleting its line. Where each came from: `SOURCES.md` beside them.
 * `cod-announcer.mp3` is missing: YouTube refused the download.
 */
const PUBLISHED_FILES: readonly string[] = [
  "colour-axe.webp",
  "colour-robot.webp",
  "colour-poison.webp",
  "cod-map.webp",
  "cod-weapon.webp",
  "fifa-neuer.webp",
  "fifa-mendes.webp",
  "gta-cal.webp",
  "gta-boobie.webp",
];

const games1Draft: TrialPack = {
  id: "games-1",
  version: 2,
  title: "الألعاب",
  opponent: { name: "مقمق" },
  disclaimer: "أسئلة من محبين الألعاب، وما لها علاقة رسمية بالشركات المالكة",
  challenges: [
    {
      kind: "colour",
      world: "الألعاب",
      items: [
        {
          id: "colour-axe",
          prompt: "وش كان لون توهج الفأس؟",
          picture: { url: file("colour-axe.webp"), alt: "فأس كريتوس" },
          hue: 190,
          opponentHue: 210,
          alternate: {
            id: "colour-car",
            prompt: "وش كان لون السيارة؟",
            drawing: "car",
            hue: 285,
            opponentHue: 265,
          },
        },
        {
          id: "colour-robot",
          prompt: "وش كان لون الروبوت؟",
          picture: { url: file("colour-robot.webp"), alt: "روبوت دي فا" },
          hue: 319,
          opponentHue: 269,
          alternate: {
            id: "colour-boot",
            prompt: "وش كان لون الجزمة؟",
            drawing: "boot",
            hue: 165,
            opponentHue: 215,
          },
        },
        {
          id: "colour-poison",
          prompt: "وش كان لون السم؟",
          picture: { url: file("colour-poison.webp"), alt: "يد فايبر والسم" },
          hue: 141,
          opponentHue: 148,
          alternate: {
            id: "colour-controller",
            prompt: "وش كان لون يد التحكم؟",
            drawing: "controller",
            hue: 225,
            opponentHue: 218,
          },
        },
      ],
    },
    {
      kind: "ryo",
      world: "الألعاب",
      turns: [
        {
          by: "player",
          opponentRead: "trust",
          question: question("ryo-gta-army", GTA, "مين كان في الجيش قبل؟", [
            "كال",
            "بوبي آيك",
            ["جيسون"],
            "دريكوان",
          ]),
        },
        {
          by: "opponent",
          opponentLine: "هالاند؟ من يومه وحش!",
          opponentOptionId: "d",
          question: question(
            "ryo-fifa-haaland",
            FIFA,
            "هالاند في FIFA 18، كم كان تقييمه؟",
            [["58"], "64", "70", "75"],
          ),
        },
        {
          by: "player",
          opponentRead: "steal",
          question: question(
            "ryo-cod-hive",
            COD,
            `مين سلاحه ${ltr("H.I.V.E.")} في Black Ops 3؟`,
            ["Seraph", ["Nomad"], "Spectre", "Battery"],
          ),
        },
        {
          by: "opponent",
          opponentLine: "مختمها مرتين، لا تشك فيني.",
          opponentOptionId: "c",
          question: question(
            "ryo-gow-son",
            "God of War",
            "وش اسم ولد كريتوس؟",
            ["بالدر", "ميمير", ["أتريوس"], "مودي"],
          ),
        },
      ],
    },
    {
      kind: "race",
      world: "الألعاب",
      board: { length: 10, rowLength: 5, boosts: { 3: 6 }, traps: { 9: 4 } },
      bands: {
        easy: { min: 1, max: 2 },
        medium: { min: 2, max: 3 },
        hard: { min: 3, max: 4 },
      },
      turns: [
        {
          dice: { easy: 1, medium: 3, hard: 3 },
          opponent: { level: "hard", correct: false },
          questions: {
            easy: question(
              "race-gta-leonida",
              GTA,
              "أي ولاية حقيقية مستوحاة منها ليونيدا؟",
              ["تكساس", ["فلوريدا"], "كاليفورنيا", "نيويورك"],
            ),
            medium: question(
              "race-fifa-neuer",
              FIFA,
              "بطاقة Shapeshifters من FIFA 23 لحارس صار مهاجم، مين اللاعب؟",
              ["كورتوا", "أليسون", ["نوير"], "تير شتيغن"],
              {
                media: {
                  type: "image",
                  url: file("fifa-neuer.webp"),
                  alt: "بطاقة لاعب مخفي اسمه ووجهه وناديه",
                },
                alternate: question(
                  "race-fifa-neuer-alt",
                  FIFA,
                  "مين كان على غلاف FIFA 17؟",
                  ["كريستيانو رونالدو", "ميسي", "نيمار", ["ماركو رويس"]],
                ),
              },
            ),
            hard: question(
              "race-cod-announcer",
              COD,
              "صوت المعلق هذا من أي جزء؟",
              [
                "Call of Duty 4",
                ltr("Modern Warfare 3 (2011)"),
                "Black Ops",
                [ltr("Modern Warfare 2 (2009)")],
              ],
              {
                media: {
                  type: "audio",
                  url: file("cod-announcer.mp3"),
                  alt: "صوت المعلق",
                },
                alternate: question(
                  "race-cod-announcer-alt",
                  COD,
                  "مين فيهم أول ظهور له في Black Ops 4؟",
                  ["Ruin", ["Ajax"], "Nomad", "Firebreak"],
                ),
              },
            ),
          },
        },
        {
          dice: { easy: 2, medium: 2, hard: 4 },
          opponent: { level: "hard", correct: true },
          questions: {
            easy: question(
              "race-fifa-cover-24",
              FIFA,
              "مين على غلاف FC 24 العادي؟",
              ["مبابي", "بيلينغهام", ["هالاند"], "فينيسيوس"],
            ),
            medium: question(
              "race-cod-weapon",
              COD,
              "وش اسم هالسلاح؟",
              [["Kilo 141"], "M4A1", "RAM-7", "Grau 5.56"],
              {
                media: {
                  type: "image",
                  url: file("cod-weapon.webp"),
                  alt: "صورة سلاح من اللعبة",
                },
                alternate: question(
                  "race-cod-weapon-alt",
                  COD,
                  "وين أول ظهور لخريطة Nuketown؟",
                  [
                    "World at War",
                    "Black Ops 2",
                    ["Black Ops"],
                    "Modern Warfare 2",
                  ],
                ),
              },
            ),
            hard: question(
              "race-gta-boobie",
              GTA,
              "الجاكيت والخواتم والفلوس، مين صاحبها؟",
              ["دريكوان بريست", ["بوبي آيك"], "راؤول باوتيستا", "كال هامبتون"],
              {
                media: {
                  type: "image",
                  url: file("gta-boobie.webp"),
                  alt: "جاكيت وخواتم وفلوس بدون وجه صاحبها",
                },
                alternate: question(
                  "race-gta-boobie-alt",
                  GTA,
                  "منطقة Grassrivers في GTA 6 مستوحاة من أي مكان حقيقي؟",
                  [["إيفرغليدز"], "الأمازون", "بحيرة تاهو", "دلتا المسيسيبي"],
                ),
              },
            ),
          },
        },
        {
          dice: { easy: 2, medium: 2, hard: 4 },
          opponent: { level: "easy", correct: true },
          questions: {
            easy: question(
              "race-cod-map",
              COD,
              "وش اسم هالخريطة؟",
              ["Terminal", "Scrapyard", "Afghan", ["Rust"]],
              {
                media: {
                  type: "image",
                  url: file("cod-map.webp"),
                  alt: "صورة خريطة من اللعبة",
                },
                alternate: question(
                  "race-cod-map-alt",
                  COD,
                  "خريطة صغيرة مشهورة بنزالات 1 ضد 1، وش اسمها؟",
                  ["Scrapyard", ["Rust"], "Terminal", "Afghan"],
                ),
              },
            ),
            medium: question(
              "race-gta-cal",
              GTA,
              "وش اسم هالشخصية؟",
              [
                "براين هيدر",
                "راؤول باوتيستا",
                "دريكوان بريست",
                ["كال هامبتون"],
              ],
              {
                media: {
                  type: "image",
                  url: file("gta-cal.webp"),
                  alt: "صورة شخصية من اللعبة",
                },
                alternate: question(
                  "race-gta-cal-alt",
                  GTA,
                  "مين مخلّي جيسون يسكن عنده بدون إيجار؟",
                  ["كال", "راؤول", ["براين"], "بوبي آيك"],
                ),
              },
            ),
            hard: question(
              "race-fifa-mendes",
              FIFA,
              `بطاقة نونو مينديز TOTY في FC 26 فيها ${ltr("Quick Step+")} و${ltr("Jockey+")}، وش الثالث؟`,
              [
                [ltr("Pinged Pass+")],
                ltr("Long Ball Pass+"),
                ltr("Incisive Pass+"),
                ltr("Tiki Taka+"),
              ],
              {
                media: {
                  type: "image",
                  url: file("fifa-mendes.webp"),
                  alt: "بطاقة لاعب مغطى فيها رمز واحد",
                },
                alternate: question(
                  "race-fifa-mendes-alt",
                  FIFA,
                  "مبابي في FIFA 17، كم كان تقييمه؟",
                  ["64", ["71"], "78", "83"],
                ),
              },
            ),
          },
        },
      ],
    },
  ],
};

/** The pack as it plays when only `files` are there to be shown. */
export function games1With(files: readonly string[]): TrialPack {
  const missing = (shown?: { url: string }) =>
    shown !== undefined && !files.some((name) => file(name) === shown.url);
  const asked = (entry: TrialQuestion): TrialQuestion =>
    missing(entry.media) ? (entry.alternate ?? entry) : entry;
  return {
    ...games1Draft,
    challenges: games1Draft.challenges.map((challenge) =>
      challenge.kind === "colour"
        ? {
            ...challenge,
            items: challenge.items.map((item) =>
              missing(item.picture) ? (item.alternate ?? item) : item,
            ),
          }
        : challenge.kind === "race"
          ? {
              ...challenge,
              turns: challenge.turns.map((turn) => ({
                ...turn,
                questions: {
                  easy: asked(turn.questions.easy),
                  medium: asked(turn.questions.medium),
                  hard: asked(turn.questions.hard),
                },
              })),
            }
          : challenge,
    ),
  };
}

/** Every file the pack was written for. */
export const GAMES_1_FILES: readonly string[] = [
  "colour-axe.webp",
  "colour-robot.webp",
  "colour-poison.webp",
  "cod-map.webp",
  "cod-weapon.webp",
  "cod-announcer.mp3",
  "fifa-neuer.webp",
  "fifa-mendes.webp",
  "gta-cal.webp",
  "gta-boobie.webp",
];

export const games1: TrialPack = games1With(PUBLISHED_FILES);
