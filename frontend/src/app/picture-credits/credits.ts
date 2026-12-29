/**
 * Pictures in the game whose licence asks for a visible credit. One entry a
 * picture; `name` says no more than the picture's own title does, since the
 * picture may be a question.
 */
export interface PictureCredit {
  name: string;
  author: string;
  licence: { name: string; url: string };
  sourceUrl: string;
  /** Set when what is shown is a cut of the original. */
  cropped?: true;
}

const CC_BY_SA_4 = {
  name: "CC BY-SA 4.0",
  url: "https://creativecommons.org/licenses/by-sa/4.0/",
} as const;

export const PICTURE_CREDITS: readonly PictureCredit[] = [
  {
    name: "القرد بانش",
    author: "Daiei Onoguchi",
    licence: CC_BY_SA_4,
    sourceUrl:
      "https://commons.wikimedia.org/wiki/File:Punch_the_Monkey_Ichikawa_City_Zoo_2026_3.png",
  },
];
