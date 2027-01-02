import {
  LAQATHA_CLUE_COUNT,
  LAQATHA_CLUE_MAX_WORDS,
  isFilm,
  type LaqathaFilmRecord,
  type LaqathaProblem,
} from './laqatha-films';

/** What the model is asked for, and what the two checks are asked for. */

export const LAQATHA_TASK_GUIDANCE = [
  '## «القطها» — WHAT YOU WRITE',
  'The engine already chose the film of every slot and lists its scenes. You write only its five clues. Players see them one by one, hardest first, and the first to shout the film wins: 5 points after clue 1, 1 point after clue 5. Never write about another film, and never add a scene from memory.',
  '',
  'Five clues, in order:',
  '- Clue N says ONE listed scene of level N: clue 1 a level 1 scene, clue 5 a level 5 scene. "scene" is the number of that scene in the list. Five different scenes.',
  '- Choose the scenes that make the best five together: the moments people still talk about, each telling something the one before did not. Most players should get the film at clue 3 or 4, and after clue 5 only this film is possible.',
  '- Clue 1 is a true, specific moment that starts an argument because it fits several films. It is never vague: «شخص عنده مشكلة» helps nobody. Clue 5 nearly gives it away.',
  `- At most ${LAQATHA_CLUE_MAX_WORDS} words. Count them. Say less before you say it badly.`,
  '- The way a Saudi tells a friend about a film: simple spoken words, present tense, straight to the scene. «قلم رصاص يختفي», not «يقوم بإخفاء قلم رصاص». No «في مشهد», no «البطل يقوم بـ», no narration, no question, no joke of yours.',
  '- Read it aloud alone: who does what must be clear without having seen the film. If a word reads as something else in Arabic, use another.',
  '- Names of films and characters stay in English letters (Andy, Joker, Gotham). A name goes in clue 5, or in clue 4 when the scene needs it; before that say what they are: «مدعي عام», «جارهم».',
  '- Keep to what the scene says. Do not add a place, number, reason or result it does not give.',
  '- Never the title, a word that gives it away, the name of the series or the number of the part, in Arabic or English. The list under "Never say" holds them; a translation or a play on them counts too.',
  '- Never an actor, a director, a year, an award, box office, or how the film ends.',
  '- Never mention Israel, in any language.',
  '',
  'The owner approved these two. Learn their length, tone and steps; never copy them:',
  '- Toy Story: «عيد ميلاد يخوّفهم كلهم» / «جنود صغار يتجسسون على الهدايا» / «جارهم ولد يخرّب كل شي عنده» / «واحد فيهم مقتنع إنه رائد فضاء» / «ألعاب تتحرك إذا طلع Andy من الغرفة»',
  '- The Dark Knight: «سرقة بنك، وكل لص يقتل الثاني» / «قلم رصاص يختفي» / «سفينتين، وكل وحدة معها زر تفجير الثانية» / «مدعي عام يحترق نص وجهه» / «Joker يلخبط مدينة Gotham»',
].join('\n');

export const LAQATHA_CANDIDATE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['candidates'],
  properties: {
    candidates: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['clues'],
        properties: {
          clues: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['scene', 'text'],
              properties: {
                scene: { type: 'integer' },
                text: { type: 'string' },
              },
            },
          },
        },
      },
    },
  },
} as const;

const filmBlock = (film: LaqathaFilmRecord, index: number): string =>
  [
    `### FILM ${index}: ${film.titleEn}`,
    `Never say: ${[
      film.titleEn,
      film.titleAr,
      ...film.giveaways,
      ...(film.series?.names ?? []),
    ].join('، ')}`,
    'Scenes:',
    ...film.scenes.map(
      (scene, number) => `${number + 1}. [level ${scene.level}] ${scene.fact}`,
    ),
  ].join('\n');

/** The batch's films; the model answers slot N with film N. */
export const formatLaqathaFilms = (
  films: readonly LaqathaFilmRecord[],
): string =>
  ['## THE FILMS', 'Slot N is FILM N.', ...films.map(filmBlock)].join('\n\n');

export function laqathaRewritePrompt(
  failed: ReadonlyArray<{
    film: LaqathaFilmRecord;
    raw: unknown;
    problems: readonly LaqathaProblem[];
  }>,
): string {
  return [
    LAQATHA_TASK_GUIDANCE,
    '## WRITE THESE AGAIN',
    `Each film below was written once and something in it was weak or wrong. Return JSON matching the schema with exactly ${failed.length} candidate(s), in this order. Fix what is listed, with another scene of the same level when the words cannot be fixed, and keep what was fine.`,
    ...failed.map(({ film, raw, problems }, index) =>
      [
        filmBlock(film, index),
        `What was written: ${JSON.stringify(raw ?? null)}`,
        `What to fix:\n${problems.map((p) => `- ${p.detail}`).join('\n')}`,
      ].join('\n'),
    ),
  ].join('\n\n');
}

/** What a clue may hold beyond its source: how it is said, and no more. */
const ADDED_KINDS = [
  'wording',
  'follows',
  'name',
  'number',
  'place',
  'event',
  'conflict',
] as const;
const HARMLESS: readonly unknown[] = ['wording', 'follows'];

/** What a clue says that its source does not; null when nobody answered. */
export function unsupportedParts(added: unknown): string[] | null {
  if (!Array.isArray(added)) return null;
  return (added as Array<{ detail?: unknown; kind?: unknown } | null>)
    .filter((entry) => !HARMLESS.includes(entry?.kind))
    .map(
      (entry) =>
        `«${String(entry?.detail ?? '').slice(0, 150)}» (${String(entry?.kind ?? '')})`,
    );
}

export const LAQATHA_SOURCE_CHECK_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['clues'],
  properties: {
    clues: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['index', 'added'],
        properties: {
          index: { type: 'integer' },
          added: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['detail', 'kind'],
              properties: {
                detail: { type: 'string' },
                kind: { type: 'string', enum: ADDED_KINDS },
              },
            },
          },
        },
      },
    },
  },
} as const;

export const laqathaSourceCheckPrompt = (
  clues: ReadonlyArray<{
    film: string;
    text: string;
    fact: string;
    quote: string;
  }>,
): string =>
  [
    'You check short Arabic clues for a film quiz. Each clue describes one scene, and comes with the words of a page that prove the scene (QUOTE) and the same scene in plain English (SCENE, which says who «he» or «they» are). Compare the clue with them and nothing else: never add what you remember of the film.',
    'A clue leaves things out on purpose, and may call a person by what they are instead of by name. That needs no entry. For everything the clue says that QUOTE and SCENE do not, add an entry to "added": "detail", the clue\'s own words for it, and "kind":',
    [
      '- "wording": the same thing said the way people talk, or a feeling or tone anybody would read in the scene.',
      '- "follows": a plain consequence of the scene.',
      '- "name": a person, group or thing the two do not have.',
      '- "number": a count, age or size they do not give.',
      '- "place": where or when it happens, if they do not say it.',
      '- "event": something that happens, a reason or a result they do not give.',
      '- "conflict": the clue says other than they do, such as the wrong one doing it, or its main point is in neither.',
    ].join('\n'),
    'An empty "added" means they say it all. Answer every clue by its index.',
    ...clues.map((clue, index) =>
      [
        `CLUE ${index + 1} (${clue.film}): ${clue.text}`,
        `SCENE ${index + 1}: ${clue.fact}`,
        `QUOTE ${index + 1}: ${clue.quote}`,
      ].join('\n'),
    ),
  ].join('\n\n');

export const LAQATHA_BLIND_CHECK_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['questions'],
  properties: {
    questions: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'index',
          'afterClue4',
          'afterClue5',
          'alsoFits',
          'outOfOrder',
          'unclear',
        ],
        properties: {
          index: { type: 'integer' },
          afterClue4: { type: 'string' },
          afterClue5: { type: 'string' },
          alsoFits: { type: 'array', items: { type: 'string' } },
          outOfOrder: { type: 'array', items: { type: 'integer' } },
          unclear: { type: 'array', items: { type: 'integer' } },
        },
      },
    },
  },
} as const;

/** The player's seat: the clues alone, never the film. */
export const laqathaBlindCheckPrompt = (
  questions: ReadonlyArray<readonly string[]>,
): string =>
  [
    'You play a film guessing game in Arabic. Each question is one film and five clues, shown one by one, hardest first. You are not told the film. For a part of a series the answer is that part, so name it in full.',
    [
      'For every question, by its index:',
      '- "afterClue4": the English title of the film you would say having seen clues 1 to 4 only. Empty when you could not choose one.',
      '- "afterClue5": the same having seen all five.',
      '- "alsoFits": other films, or other parts of the same series, that ALL five clues truly describe. Check each clue against the film you remember. Almost always empty.',
      '- "outOfOrder": the numbers of clues that give the film away clearly more than the clue after them. A small difference is fine.',
      '- "unclear": the numbers of clues a player could not picture, or that could describe almost any film.',
    ].join('\n'),
    ...questions.map((clues, index) =>
      [
        `QUESTION ${index + 1}`,
        ...clues.map((clue, order) => `${order + 1}. ${clue}`),
      ].join('\n'),
    ),
  ].join('\n\n');

/**
 * What the blind player found. `blocking`: the question does not lead to its
 * film, or leads to two. `notes`: it does, but less well than it could; worth
 * the one rewrite, and shown to the reviewer if it stays. Null: no answer.
 */
export function blindFindings(
  film: LaqathaFilmRecord,
  reply: unknown,
): { blocking: LaqathaProblem[]; notes: LaqathaProblem[] } | null {
  const answer = (reply ?? {}) as Record<string, unknown>;
  const { afterClue4, afterClue5, alsoFits } = answer;
  if (typeof afterClue5 !== 'string' || !Array.isArray(alsoFits)) return null;
  const blocking: LaqathaProblem[] = [];
  const notes: LaqathaProblem[] = [];
  if (!isFilm(film, afterClue5))
    blocking.push({
      code: 'LAQATHA_NOT_GUESSABLE',
      detail: `someone who saw all five clues said «${afterClue5 || 'nothing'}»`,
    });
  else if (!isFilm(film, afterClue4))
    notes.push({
      code: 'LAQATHA_LATE',
      detail: `only clue 5 gave the film away; after clue 4 the guess was «${typeof afterClue4 === 'string' && afterClue4 ? afterClue4 : 'nothing'}»`,
    });
  const others = alsoFits.filter(
    (name): name is string =>
      typeof name === 'string' && name.trim() !== '' && !isFilm(film, name),
  );
  if (others.length)
    blocking.push({
      code: 'LAQATHA_ANOTHER_FILM_FITS',
      detail: `all five clues also fit ${others.map((name) => `«${name}»`).join(', ')}`,
    });
  const numbers = (value: unknown, last: number): number[] =>
    (Array.isArray(value) ? value : []).filter(
      (entry): entry is number =>
        Number.isInteger(entry) && entry >= 1 && entry <= last,
    );
  // The last clue has none after it to be easier than.
  const order = numbers(answer.outOfOrder, LAQATHA_CLUE_COUNT - 1);
  if (order.length)
    notes.push({
      code: 'LAQATHA_ORDER',
      detail: `clue ${order.join(', ')} gives away more than the clue after it`,
    });
  const unclear = numbers(answer.unclear, LAQATHA_CLUE_COUNT);
  if (unclear.length)
    notes.push({
      code: 'LAQATHA_UNCLEAR',
      detail: `clue ${unclear.join(', ')} is vague or hard to picture`,
    });
  return { blocking, notes };
}
