import { readFileSync } from 'fs';
import { join } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  laqathaAcceptedAnswers,
  laqathaFilmsPath,
  readFilmRecords,
  spreadSeries,
  type LaqathaFilmRecord,
} from './laqatha-films';

/** The four checked lists of «القطها», as the engine reads them. */

const ROOT = join(__dirname, '../../../../..');
const SCOPES = ['superheroes', 'disney-pixar', 'fantasy', 'movies-mix'];
const raw = (scope: string) =>
  JSON.parse(readFileSync(join(ROOT, laqathaFilmsPath(scope)), 'utf8')) as {
    films: LaqathaFilmRecord[];
  };
const scopeFilms = (scope: string): string[] => {
  const knowledge = readFileSync(
    join(
      ROOT,
      `ai/.opencode/skills/worlds/movies/scopes/${scope}/KNOWLEDGE.md`,
    ),
    'utf8',
  );
  const block = /```akwaan-films\n([\s\S]*?)\n```/.exec(knowledge)![1];
  return (JSON.parse(block) as { films: string[] }).films;
};
const all = SCOPES.flatMap((scope) =>
  raw(scope).films.map((film) => ({ scope, film })),
);

describe('the film lists', () => {
  it.each(SCOPES)('%s: every film listed can become a question', (scope) => {
    const { films } = raw(scope);
    expect(readFilmRecords({ films }).map(({ key }) => key)).toEqual(
      films.map(({ key }) => key),
    );
    // Fantasy is as long as its boundary allows.
    expect(films.length).toBeGreaterThanOrEqual(scope === 'fantasy' ? 17 : 20);
  });

  it.each(SCOPES)('%s: lists only films of its own Scope', (scope) => {
    const own = scopeFilms(scope).map(normalizeAnswer);
    expect(
      raw(scope)
        .films.map(({ titleEn }) => titleEn)
        .filter((title) => !own.includes(normalizeAnswer(title))),
    ).toEqual([]);
  });

  it('holds a film once in the World, under answers no other film has', () => {
    const keys = all.map(({ film }) => film.key);
    expect(new Set(keys).size).toBe(keys.length);
    const owner = new Map<string, string>();
    const shared: string[] = [];
    for (const { film } of all)
      for (const answer of laqathaAcceptedAnswers(film).map(normalizeAnswer)) {
        const other = owner.get(answer);
        if (other && other !== film.key)
          shared.push(`${answer}: ${other}, ${film.key}`);
        owner.set(answer, film.key);
      }
    expect(shared).toEqual([]);
  });

  it.each([
    ['fantasy', 'Narnia'],
    ['superheroes', 'Batman'],
    ['superheroes', 'Spider-Man'],
    ['disney-pixar', 'Toy Story'],
  ])('%s: a batch of six holds one %s film', (scope, name) => {
    const { films } = raw(scope);
    const ofSeries = (film: LaqathaFilmRecord) => film.giveaways.includes(name);
    // The series first, so only the spread can keep its second film out.
    const order = [
      ...films.filter(ofSeries),
      ...films.filter((film) => !ofSeries(film)),
    ];
    expect(order.filter(ofSeries).length).toBeGreaterThan(1);
    expect(spreadSeries(order, 6).filter(ofSeries)).toHaveLength(1);
  });

  it('says no size for the Winter Soldier ships: their page gives none', () => {
    const ships = all
      .find(({ film }) => film.titleEn.endsWith('The Winter Soldier'))!
      .film.scenes.find(({ quote }) => quote.includes('Helicarriers'))!;
    expect(ships.fact).not.toMatch(/giant|huge/iu);
  });

  it('shows the English title first', () => {
    for (const { film } of all)
      expect(laqathaAcceptedAnswers(film)[0]).toBe(film.titleEn);
  });

  it('gives the writer a choice: eight scenes or more, no scene twice', () => {
    for (const { film } of all) {
      expect(film.scenes.length).toBeGreaterThanOrEqual(8);
      expect(new Set(film.scenes.map(({ fact }) => fact)).size).toBe(
        film.scenes.length,
      );
    }
  });

  it('reaches production: the image copies the folder', () => {
    expect(readFileSync(join(ROOT, 'backend/Dockerfile'), 'utf8')).toContain(
      '/app/content-sources/movies ./content-sources/movies',
    );
  });
});
