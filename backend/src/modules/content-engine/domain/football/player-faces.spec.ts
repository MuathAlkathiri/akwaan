import { MATCH_LINEUPS, lineupNames } from './match-lineups';
import { WORLD_CUP_SQUADS, drawablePlayers } from './world-cup-squads';
import { FACE_SUBJECTS, faceSubjectForKey, lineupFaces } from './player-faces';
import { composeSquadEdition } from './../composed-football';
import { libraryKey } from '../../application/media-library.service';

describe('the faces a drawing needs', () => {
  it('names every player a lineup or a drawable squad holds, and no one else', () => {
    const expected = new Set<string>();
    for (const lineup of MATCH_LINEUPS) {
      for (const name of lineupNames(lineup)) expected.add(name);
    }
    for (const squad of WORLD_CUP_SQUADS) {
      for (const name of drawablePlayers(squad)) expected.add(name);
    }
    expect(new Set(FACE_SUBJECTS.map((s) => s.name))).toEqual(expected);
  });

  /**
   * A squad player with no Arabic name is not drawn, so asking for their face
   * would be asking for a picture nothing can use.
   */
  it('leaves out a squad player the composer cannot draw', () => {
    const undrawable = WORLD_CUP_SQUADS.flatMap((squad) =>
      squad.players
        .filter((player) => !player.ar)
        .map((player) => player.latin),
    );
    expect(undrawable.length).toBeGreaterThan(0);
    for (const latin of undrawable) {
      expect(FACE_SUBJECTS.some((s) => s.name === latin)).toBe(false);
    }
  });

  it('counts one player once, however many pictures name them', () => {
    const names = FACE_SUBJECTS.map((s) => s.name);
    expect(new Set(names).size).toBe(names.length);
    const keys = FACE_SUBJECTS.map((s) => s.key);
    expect(new Set(keys).size).toBe(keys.length);
    // Vieira started the 2006 final and was in the 1998 squad: one subject,
    // two occasions.
    const shared = FACE_SUBJECTS.filter((s) => s.neededFor.length > 1);
    expect(shared.length).toBeGreaterThan(0);
  });

  it('puts the lineup players first, because one gap blocks a whole badge', () => {
    const onALineup = FACE_SUBJECTS.filter((s) => s.onALineup);
    expect(onALineup.length).toBe(
      new Set(MATCH_LINEUPS.flatMap((l) => lineupNames(l))).size,
    );
    // No lineup player sorted after a squad-only one.
    const firstSquadOnly = FACE_SUBJECTS.findIndex((s) => !s.onALineup);
    expect(FACE_SUBJECTS.slice(firstSquadOnly).every((s) => !s.onALineup)).toBe(
      true,
    );
  });

  /**
   * `latin` is for reading down a list; `name` is what the key is built from.
   * They were one field, which made a reviewer's Latin line unreachable: the
   * condition comparing them could never be true.
   */
  it('carries the squad spelling for display, and never as the key', () => {
    const withLatin = FACE_SUBJECTS.filter((s) => s.latin);
    expect(withLatin.length).toBeGreaterThan(FACE_SUBJECTS.length / 2);
    for (const subject of withLatin) {
      expect(subject.latin).not.toBe(subject.name);
      expect(subject.key).toBe(libraryKey(subject.name));
      expect(subject.key).not.toBe(libraryKey(subject.latin!));
    }
    // A lineup player no squad edition names has none, and that is not a gap
    // to fill with the Arabic name.
    const without = FACE_SUBJECTS.filter((s) => !s.latin);
    expect(without.every((s) => s.latin === null)).toBe(true);
  });

  it('finds a subject by the key the library stores', () => {
    const subject = FACE_SUBJECTS[0];
    expect(faceSubjectForKey(subject.key)?.name).toBe(subject.name);
    expect(faceSubjectForKey('no-such-key')).toBeNull();
  });
});

describe('all eleven or none', () => {
  const lineup = MATCH_LINEUPS[0];
  const full = new Map(
    lineupNames(lineup).map((name) => [libraryKey(name), `https://x/${name}`]),
  );

  it('hands over eleven when eleven are held', () => {
    const faces = lineupFaces(lineup, full);
    expect(faces).toHaveLength(lineupNames(lineup).length);
    expect(faces!.every((url) => url.startsWith('https://'))).toBe(true);
  });

  it('refuses the set when one is missing', () => {
    const short = new Map(full);
    short.delete(libraryKey(lineupNames(lineup)[3]));
    expect(lineupFaces(lineup, short)).toBeNull();
  });

  it('keeps the order the picture draws in', () => {
    const faces = lineupFaces(lineup, full)!;
    lineupNames(lineup).forEach((name, index) => {
      expect(faces[index]).toBe(`https://x/${name}`);
    });
  });
});

/**
 * The reason the field exists: a face has to reach the drawing. Until this
 * spec, `faces` was declared, rendered, and never passed by anything.
 */
describe('the composer draws the faces it is given', () => {
  const lookupAll = (name: string) => `https://x/${encodeURIComponent(name)}`;

  it('puts an image in the badge when every face is on hand', () => {
    const item = composeSquadEdition('seed:faces', undefined, lookupAll)!;
    expect(item.svg).toContain('<image');
    expect(item.svg).toContain('clip-path');
  });

  it('draws plain badges when no lookup is given', () => {
    const item = composeSquadEdition('seed:faces', undefined)!;
    expect(item.svg).not.toContain('<image');
  });

  it('draws plain badges when one face is missing', () => {
    let calls = 0;
    const missOne = (name: string) => {
      calls += 1;
      return calls === 4 ? null : lookupAll(name);
    };
    const item = composeSquadEdition('seed:faces', undefined, missOne)!;
    expect(item.svg).not.toContain('<image');
  });

  it('asks for the same eleven the picture names', () => {
    const asked: string[] = [];
    const item = composeSquadEdition('seed:faces', undefined, (name) => {
      asked.push(name);
      return lookupAll(name);
    })!;
    expect(item.svg).toContain('<image');
    expect(asked.length).toBe(11);
    expect(new Set(asked).size).toBe(11);
    for (const name of asked) {
      expect(FACE_SUBJECTS.some((s) => s.name === name)).toBe(true);
    }
  });
});
