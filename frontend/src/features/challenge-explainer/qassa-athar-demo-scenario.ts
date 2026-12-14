import type { QassaAtharTutorialScenario } from "./tutorial-scenario";

/**
 * The «خمّن المخفي» tutorial in its stored shape, for the dev preview and tests.
 *
 * This file mirrors what the server derives; it is not a second source of the
 * rules. Every value was worked by hand from the backend's own files:
 *
 * - each animal's values from its published Content Item (D-138; taken from
 *   the list in code that the items were imported from)
 *   (الأسد 199 كجم · الحمار الوحشي 280 كجم · المها 155 كجم ·
 *   الجمل 500 كجم; all four are mammals with 4 legs),
 * - column labels and vocabulary labels from `qassa-athar-columns.ts`,
 * - cell labels by `formatQassaAtharNumber` (kg under a tonne → «N كجم»,
 *   `count` → the bare number), verdicts by `computeQassaAtharFeedback`
 *   (`higher` = the hidden animal is above the guess),
 * - the clue summary by `summarizeQassaAtharClues` over the guesses *before*
 *   the winning one — the table the room reads in step 2. A matched column
 *   collapses to its confirmed value; the weight keeps only its tightest
 *   bound, الحمار الوحشي at 280 كجم,
 * - the points by `qassaAtharPointsForGuess(4)` = 2, which the server's
 *   tutorial derivation also writes as `matchPointDelta`.
 *
 * If one of these animals' published values changes, this file has to be
 * worked again from it.
 */
export const SAMPLE_QASSA_ATHAR_TUTORIAL_SCENARIO: QassaAtharTutorialScenario =
  {
    kind: "qassa-athar",
    version: 1,
    hiddenAnimalId: "dromedary-camel",
    guesses: [
      { team: "team-a", animalId: "lion" },
      { team: "team-b", animalId: "plains-zebra" },
      { team: "team-a", animalId: "arabian-oryx" },
      { team: "team-b", animalId: "dromedary-camel" },
    ],
    columns: [
      { key: "class", labelAr: "الفئة", kind: "categorical" },
      { key: "diet", labelAr: "الأكل", kind: "categorical" },
      { key: "habitat", labelAr: "البيئة", kind: "categorical" },
      { key: "weightKg", labelAr: "الوزن", kind: "numeric" },
      { key: "legs", labelAr: "الأرجل", kind: "numeric" },
    ],
    hiddenAnimalNameAr: "الجمل",
    rows: [
      {
        kind: "guess",
        guessNumber: 1,
        team: "team-a",
        animalId: "lion",
        nameAr: "الأسد",
        correct: false,
        cells: [
          {
            column: "class",
            value: "mammal",
            labelAr: "ثدييات",
            verdict: "match",
          },
          {
            column: "diet",
            value: "carnivore",
            labelAr: "ياكل لحم",
            verdict: "mismatch",
          },
          {
            column: "habitat",
            value: "savanna",
            labelAr: "سهول أفريقيا",
            verdict: "mismatch",
          },
          {
            column: "weightKg",
            value: 199,
            labelAr: "199 كجم",
            verdict: "higher",
          },
          { column: "legs", value: 4, labelAr: "4", verdict: "match" },
        ],
      },
      {
        kind: "guess",
        guessNumber: 2,
        team: "team-b",
        animalId: "plains-zebra",
        nameAr: "الحمار الوحشي",
        correct: false,
        cells: [
          {
            column: "class",
            value: "mammal",
            labelAr: "ثدييات",
            verdict: "match",
          },
          {
            column: "diet",
            value: "herbivore",
            labelAr: "ياكل نبات",
            verdict: "match",
          },
          {
            column: "habitat",
            value: "savanna",
            labelAr: "سهول أفريقيا",
            verdict: "mismatch",
          },
          {
            column: "weightKg",
            value: 280,
            labelAr: "280 كجم",
            verdict: "higher",
          },
          { column: "legs", value: 4, labelAr: "4", verdict: "match" },
        ],
      },
      {
        kind: "guess",
        guessNumber: 3,
        team: "team-a",
        animalId: "arabian-oryx",
        nameAr: "المها",
        correct: false,
        cells: [
          {
            column: "class",
            value: "mammal",
            labelAr: "ثدييات",
            verdict: "match",
          },
          {
            column: "diet",
            value: "herbivore",
            labelAr: "ياكل نبات",
            verdict: "match",
          },
          {
            column: "habitat",
            value: "desert",
            labelAr: "صحراء",
            verdict: "match",
          },
          {
            column: "weightKg",
            value: 155,
            labelAr: "155 كجم",
            verdict: "higher",
          },
          { column: "legs", value: 4, labelAr: "4", verdict: "match" },
        ],
      },
      {
        kind: "guess",
        guessNumber: 4,
        team: "team-b",
        animalId: "dromedary-camel",
        nameAr: "الجمل",
        correct: true,
        cells: [
          {
            column: "class",
            value: "mammal",
            labelAr: "ثدييات",
            verdict: "match",
          },
          {
            column: "diet",
            value: "herbivore",
            labelAr: "ياكل نبات",
            verdict: "match",
          },
          {
            column: "habitat",
            value: "desert",
            labelAr: "صحراء",
            verdict: "match",
          },
          {
            column: "weightKg",
            value: 500,
            labelAr: "500 كجم",
            verdict: "match",
          },
          { column: "legs", value: 4, labelAr: "4", verdict: "match" },
        ],
      },
    ],
    clues: [
      {
        column: "class",
        kind: "confirmed",
        value: "mammal",
        labelAr: "ثدييات",
      },
      {
        column: "diet",
        kind: "confirmed",
        value: "herbivore",
        labelAr: "ياكل نبات",
      },
      {
        column: "habitat",
        kind: "confirmed",
        value: "desert",
        labelAr: "صحراء",
      },
      { column: "legs", kind: "confirmed", value: 4, labelAr: "4" },
      {
        column: "weightKg",
        kind: "above",
        value: 280,
        labelAr: "280 كجم",
        animalId: "plains-zebra",
        animalNameAr: "الحمار الوحشي",
      },
    ],
    outcome: {
      winnerTeam: "team-b",
      guessNumber: 4,
      points: 2,
      // As the server's `deriveQassaAtharTutorial` writes it: the find's points.
      matchPointDelta: 2,
      reason: "qassa-athar.found",
    },
  };
