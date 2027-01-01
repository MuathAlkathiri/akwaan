/**
 * Question families that look and play alike under different names.
 *
 * The owner turned down «كم بالمية مشت السيارة», how far the climber got and
 * «كم دائرة في الصورة» together, because they come so often that each feels
 * like the last one (2026-12-31). A player sees the picture and the task, not
 * the family key: a battery, a pizza and a car on a road are one question,
 * «how much of it, by eye?». So sameness is counted by group.
 *
 * A family that is paused today is listed too: it brings nothing new the day
 * it opens. A new family joins a group when a player who has just played one
 * of the group would say «نفس السؤال».
 */
export interface SameIdeaGroup {
  key: string;
  /** What the owner reads. */
  nameAr: string;
  familyKeys: readonly string[];
}

export const SAME_IDEA_GROUPS: readonly SameIdeaGroup[] = [
  {
    key: 'share-by-eye',
    nameAr: 'كم وصل أو كم باقي بالعين',
    familyKeys: [
      'how-far-along',
      'battery-level',
      'how-much-left',
      'copy-the-mark',
      'sentence-dotted-ratio',
      'ratio-intuition',
    ],
  },
  {
    key: 'count-in-picture',
    nameAr: 'كم واحد في الصورة',
    familyKeys: [
      'clutter-count',
      'dots-estimate',
      'letter-hunt-board',
      'cube-pile-count',
      'crowd-count',
      'count-in-clutter',
      'grid-squares',
      'mirrored-count',
      'occurrence-count',
      'sentence-dots-count',
      'spatial-cube-count',
    ],
  },
];

/** Every number of the rule for «مين أقرب», and why it is what it is. */
export const SAME_IDEA_LIMITS = {
  /** Two questions of one group side by side already read as a repeat. */
  groupPerBatch: 1,
  /** A drawn family outside every group: its templates carry two, not three. */
  drawnFamilyPerBatch: 2,
  /**
   * A family that asks about things (songs, years, episodes) changes with the
   * thing, but its question does not: five years and five view counts in ten
   * read as two questions (Music, 2026-12-31).
   */
  subjectFamilyPerBatch: 4,
  /** The same for a big batch: no family fills more than a third of it. */
  subjectFamilyShare: 1 / 3,
  /** Waiting + published in the World: one for each of five Matches, one spare. */
  groupPerWorld: 6,
  /** The same for a drawn family on its own: two a Match, two spare. */
  drawnFamilyPerWorld: 12,
} as const;

const GROUP_OF: ReadonlyMap<string, SameIdeaGroup> = new Map(
  SAME_IDEA_GROUPS.flatMap((group) =>
    group.familyKeys.map((familyKey) => [familyKey, group] as const),
  ),
);

export const sameIdeaGroupOf = (
  familyKey: string | null | undefined,
): SameIdeaGroup | undefined => GROUP_OF.get(familyKey ?? '');

/** What a family counts as: its group, or itself when nothing is like it. */
export const ideaKeyOf = (familyKey: string): string =>
  sameIdeaGroupOf(familyKey)?.key ?? familyKey;
