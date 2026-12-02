/**
 * Which players a drawn picture needs a face for, and whether we hold one.
 *
 * A lineup badge carries faces all eleven or none: ten faces and a gap reads
 * as a mistake rather than a design, so a partial set is refused and the
 * badge falls back to names alone. That makes "which eleven, and which of
 * them is missing" the only question worth asking of the library, and it is
 * the question this file answers.
 *
 * Faces are matched by `libraryKey`, the same subject-token key every other
 * engine picture is found by — not by a player id, which would mean a second
 * naming scheme to keep in step with the squad record.
 *
 * The roster is derived, never typed twice: a player appears here because a
 * recorded lineup or a squad edition names them. Add a lineup and its eleven
 * appear; they cannot drift apart.
 */

import { libraryKey } from '../../application/media-library.service';
import { MATCH_LINEUPS, lineupNames } from './match-lineups';
import { WORLD_CUP_SQUADS, drawablePlayers } from './world-cup-squads';

/** A player a picture may have to draw, and where they are drawn. */
export interface FaceSubject {
  /** The Arabic name, as the picture says it — and what the key is built from. */
  name: string;
  /**
   * The squad record's Latin spelling, for a reviewer reading down the list.
   * Null when no squad names this player: the lineups store Arabic only, so a
   * man who started a final but is in no squad edition we hold has none.
   * Never post this back — the key is built from the Arabic name.
   */
  latin: string | null;
  /** `libraryKey(name)`, so a caller need not recompute it. */
  key: string;
  /** The teams this player is drawn for, Arabic, deduplicated. */
  teams: readonly string[];
  /**
   * What would use the face. `lineup:<year>-<round>` for a recorded match,
   * `squad:<year>` for a squad edition.
   */
  neededFor: readonly string[];
  /**
   * True when a lineup draws them. A lineup is eleven named men on a pitch, so
   * one missing face blocks that whole badge — these come first.
   */
  onALineup: boolean;
}

const slug = (lineup: (typeof MATCH_LINEUPS)[number]) =>
  `lineup:${lineup.year}-${lineup.round}`;

/**
 * Every player any drawing may name, by Arabic name.
 *
 * A squad player with no `ar` is left out: the composer will not draw them
 * either, so asking for their face would be asking for a picture nothing can
 * use.
 */
export const FACE_SUBJECTS: readonly FaceSubject[] = (() => {
  const byName = new Map<
    string,
    {
      teams: Set<string>;
      neededFor: Set<string>;
      onALineup: boolean;
      latin: string | null;
    }
  >();

  const touch = (name: string) => {
    let entry = byName.get(name);
    if (!entry) {
      entry = {
        teams: new Set<string>(),
        neededFor: new Set<string>(),
        onALineup: false,
        latin: null as string | null,
      };
      byName.set(name, entry);
    }
    return entry;
  };

  // The Latin spelling lives on the squad record, keyed by the Arabic name the
  // picture draws.
  const latinOf = new Map<string, string>();
  for (const squad of WORLD_CUP_SQUADS) {
    for (const player of squad.players) {
      if (player.ar && !latinOf.has(player.ar)) {
        latinOf.set(player.ar, player.latin);
      }
    }
  }

  // A side that lost the final is in no squad record, so its eleven carry
  // their own spellings. The squad record wins where both have one: it is the
  // source's, not a transcription beside it.
  for (const lineup of MATCH_LINEUPS) {
    for (const [name, latin] of Object.entries(lineup.latin ?? {})) {
      if (!latinOf.has(name)) latinOf.set(name, latin);
    }
  }

  for (const lineup of MATCH_LINEUPS) {
    for (const name of lineupNames(lineup)) {
      const entry = touch(name);
      entry.teams.add(lineup.team);
      entry.neededFor.add(slug(lineup));
      entry.onALineup = true;
    }
  }

  for (const squad of WORLD_CUP_SQUADS) {
    for (const name of drawablePlayers(squad)) {
      const entry = touch(name);
      entry.teams.add(squad.champion);
      entry.neededFor.add(`squad:${squad.year}`);
    }
  }

  return [...byName.entries()]
    .map(([name, entry]) => ({
      name,
      latin: latinOf.get(name) ?? null,
      key: libraryKey(name),
      teams: [...entry.teams].sort(),
      neededFor: [...entry.neededFor].sort(),
      onALineup: entry.onALineup,
    }))
    .sort((left, right) => {
      // The lineups first: they are the pictures a single gap blocks.
      if (left.onALineup !== right.onALineup) return left.onALineup ? -1 : 1;
      return left.name.localeCompare(right.name, 'ar');
    });
})();

/** The subject a library key answers for, if any. */
export const faceSubjectForKey = (key: string): FaceSubject | null =>
  FACE_SUBJECTS.find((subject) => subject.key === key) ?? null;

/**
 * The eleven faces of a lineup, or null.
 *
 * All or nothing is the whole contract: `held` is what the library has, and
 * one name missing from it returns null rather than ten URLs and a hole.
 */
export const lineupFaces = (
  lineup: (typeof MATCH_LINEUPS)[number],
  held: ReadonlyMap<string, string>,
): readonly string[] | null => {
  const faces = lineupNames(lineup).map((name) => held.get(libraryKey(name)));
  if (faces.some((url) => !url)) return null;
  return faces as readonly string[];
};
