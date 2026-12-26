import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { composeBomb } from './composed-bomb';
import { drawnTitleEntityId, drawnTitlesLeft } from './composed-in-drawings';
import { DRAWN_TITLES } from './drawn-titles.data';
import { familyRoomLeft } from './family-room-left';

const CELLS = [
  ...new Set(DRAWN_TITLES.map(({ family, scope }) => `${family}|${scope}`)),
].map((cell) => cell.split('|') as [string, string]);
const titles = (family: string, scope: string) =>
  DRAWN_TITLES.filter((t) => t.family === family && t.scope === scope);
const compose = (family: string, scopeKey: string, ordinal: number) =>
  composeBomb(family as never, `s:${ordinal}`, 'drawings', {
    scopeKey,
    place: { seed: 's', ordinal },
  });

describe('the titles said in drawings', () => {
  it('lists each title once, and no two that the game folds into one', () => {
    const ids = DRAWN_TITLES.map(drawnTitleEntityId);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [family, scope] of CELLS) {
      const names = titles(family, scope).map((t) => normalizeAnswer(t.title));
      expect(new Set(names).size).toBe(names.length);
    }
  });

  it.each(CELLS)('%s in %s asks every title once', (family, scope) => {
    const list = titles(family, scope);
    const batch = list.map((_, at) => compose(family, scope, at));
    expect(new Set(batch.map(({ svg }) => svg)).size).toBe(list.length);
    for (const item of batch) {
      expect(item.prompt.split(' ').length).toBeLessThanOrEqual(9);
      expect(item.svg).not.toMatch(/NaN|undefined/);
      // No drawing spells the title.
      const written = [...item.svg.matchAll(/<text[^>]*>([^<]*)</g)].map(
        ([, words]) => normalizeAnswer(words),
      );
      for (const answer of item.acceptedAnswers)
        expect(written).not.toContain(normalizeAnswer(answer));
    }
  });

  it('counts the titles that were never asked', () => {
    const [first] = titles('film-in-drawings', 'fantasy');
    const all = titles('film-in-drawings', 'fantasy').length;
    const used = new Set([drawnTitleEntityId(first)]);
    expect(drawnTitlesLeft('film-in-drawings', 'fantasy', used)).toBe(all - 1);
    expect(
      familyRoomLeft({
        family: { familyKey: 'film-in-drawings', variants: [] },
        mechanicKey: 'bomb',
        scopeKey: 'fantasy',
        used,
      }),
    ).toEqual({ total: all - 1 });
  });
});
