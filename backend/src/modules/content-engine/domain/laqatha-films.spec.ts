import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import {
  TOY_STORY,
  TOY_STORY_3,
  TOY_STORY_CLUES,
} from './laqatha-film.fixture';
import {
  filmDrawOrder,
  filmEntityId,
  filmHistory,
  isFilm,
  laqathaAcceptedAnswers,
  laqathaClueProblems,
  laqathaPayload,
  laqathaPayloadProblems,
  laqathaTextProblems,
  readClues,
  readFilmRecords,
  spreadSeries,
  type LaqathaFilmRecord,
} from './laqatha-films';
import { blindFindings, unsupportedParts } from './laqatha-writing';

const accepts = (film: LaqathaFilmRecord, answer: string) =>
  laqathaAcceptedAnswers(film)
    .map(normalizeAnswer)
    .includes(normalizeAnswer(answer));
const codes = (clues: string[], film = TOY_STORY) =>
  laqathaTextProblems(film, clues).map(({ code }) => code);
const withClue = (index: number, clue: string) =>
  TOY_STORY_CLUES.map((text, at) => (at === index ? clue : text));

describe('the accepted answers of a film', () => {
  it('shows the English title first', () => {
    expect(laqathaAcceptedAnswers(TOY_STORY_3)[0]).toBe('Toy Story 3');
  });

  it.each([
    'toy story 3',
    'Toy Story part three',
    'توي ستوري ٣',
    'حكاية لعبة الجزء الثالث',
    'توي ستوري الثالث',
  ])('takes a part by its number: %s', (answer) => {
    expect(accepts(TOY_STORY_3, answer)).toBe(true);
  });

  it('never takes the series alone for a later part', () => {
    expect(accepts(TOY_STORY_3, 'Toy Story')).toBe(false);
    expect(accepts(TOY_STORY_3, 'حكاية لعبة')).toBe(false);
    expect(accepts(TOY_STORY_3, 'توي ستوري ٢')).toBe(false);
  });

  it('takes the series alone for the film whose title it is', () => {
    expect(accepts(TOY_STORY, 'توي ستوري')).toBe(true);
    expect(accepts(TOY_STORY, 'Toy Story 1')).toBe(true);
  });

  it('refuses the series even for a first part with a longer title', () => {
    const potter: LaqathaFilmRecord = {
      ...TOY_STORY,
      titleEn: "Harry Potter and the Philosopher's Stone",
      titleAr: 'هاري بوتر وحجر الفيلسوف',
      accepted: ['هاري بوتر', 'حجر الفيلسوف'],
      series: { names: ['Harry Potter', 'هاري بوتر'], part: 1 },
    };
    expect(accepts(potter, 'Harry Potter')).toBe(false);
    expect(accepts(potter, 'هاري بوتر')).toBe(false);
    expect(accepts(potter, 'هاري بوتر ١')).toBe(true);
    expect(accepts(potter, 'حجر الفيلسوف')).toBe(true);
  });

  it('says every answer once', () => {
    const answers = laqathaAcceptedAnswers(TOY_STORY).map(normalizeAnswer);
    expect(new Set(answers).size).toBe(answers.length);
  });

  it('knows its film under a title with a year in brackets', () => {
    expect(isFilm(TOY_STORY, 'Toy Story (1995)')).toBe(true);
    expect(isFilm(TOY_STORY, 'Toy Story 2')).toBe(false);
    expect(isFilm(TOY_STORY, '')).toBe(false);
  });
});

describe('the rules of a clue', () => {
  it('passes both questions the owner approved', () => {
    expect(codes(TOY_STORY_CLUES)).toEqual([]);
    const knight: LaqathaFilmRecord = {
      ...TOY_STORY,
      key: 'the-dark-knight',
      titleEn: 'The Dark Knight',
      titleAr: 'فارس الظلام',
      accepted: ['دارك نايت'],
      series: undefined,
      giveaways: ['Batman', 'باتمان'],
    };
    expect(
      codes(
        [
          'سرقة بنك، وكل لص يقتل الثاني',
          'قلم رصاص يختفي',
          'سفينتين، وكل وحدة معها زر تفجير الثانية',
          'مدعي عام يحترق نص وجهه',
          'Joker يلخبط مدينة Gotham',
        ],
        knight,
      ),
    ).toEqual([]);
  });

  it.each([
    ['the English title', 'لعبة من Toy Story تضيع'],
    ['the Arabic title', 'هذي حكاية لعبة ضايعة'],
    ['the title joined to a letter', 'كلهم بتوي ستوري يخافون'],
  ])('catches %s', (_, clue) => {
    expect(codes(withClue(4, clue))).toContain('LAQATHA_CLUE_SAYS_TITLE');
  });

  it('catches a word that gives the title away', () => {
    expect(
      laqathaTextProblems(
        { ...TOY_STORY, giveaways: ['Buzz', 'بز'] },
        withClue(3, 'Buzz يحسب نفسه يطير'),
      ).map(({ code }) => code),
    ).toEqual(['LAQATHA_CLUE_SAYS_TITLE']);
  });

  it('counts words, not marks', () => {
    expect(
      codes(withClue(0, 'واحد اثنين ثلاثة أربعة خمسة ستة سبعة ، ثمانية')),
    ).toEqual([]);
    expect(
      codes(withClue(0, 'واحد اثنين ثلاثة أربعة خمسة ستة سبعة ثمانية تسعة')),
    ).toEqual(['LAQATHA_CLUE_TOO_LONG']);
  });

  it.each([
    ['LAQATHA_CLUE_NAMES_PERSON', 'توم هانكس يتكلم وهو لعبة'],
    ['LAQATHA_CLUE_ABOUT_THE_FILM', 'طلع في صيف ١٩٩٥'],
    ['LAQATHA_CLUE_ABOUT_THE_FILM', 'فاز بجائزة أوسكار'],
    ['LAQATHA_CLUE_BANNED_MENTION', 'رحلة إلى إسرائيل'],
    ['LAQATHA_CLUE_NOT_ARABIC', 'Andy leaves'],
    ['LAQATHA_CLUE_REPEATED', TOY_STORY_CLUES[0]],
  ])('refuses with %s: %s', (code, clue) => {
    expect(codes(withClue(1, clue))).toContain(code);
  });

  it('needs five clues', () => {
    expect(codes(TOY_STORY_CLUES.slice(1))).toEqual([
      'LAQATHA_CLUES_INCOMPLETE',
    ]);
  });
});

describe('a clue and its scene', () => {
  const reply = (scenes: unknown[]) =>
    readClues(TOY_STORY, {
      clues: TOY_STORY_CLUES.map((text, index) => ({
        text,
        scene: scenes[index],
      })),
    });

  it('takes clue N from a scene of level N', () => {
    expect(laqathaClueProblems(TOY_STORY, reply([1, 2, 3, 4, 5]))).toEqual([]);
    expect(laqathaClueProblems(TOY_STORY, reply([6, 2, 3, 4, 5]))).toEqual([]);
  });

  it.each([[[2, 1, 3, 4, 5]], [[1, 2, 3, 4, 99]], [[1, 2, 3, 4, null]]])(
    'refuses scenes %j',
    (scenes) => {
      expect(
        laqathaClueProblems(TOY_STORY, reply(scenes)).map(({ code }) => code),
      ).toContain('LAQATHA_CLUE_WRONG_SCENE');
    },
  );
});

describe('the payload the game plays', () => {
  const payload = laqathaPayload(TOY_STORY_CLUES.map((text) => ({ text })));

  it('is five clues worth 5 down to 1', () => {
    expect(payload.clues.map(({ order, value }) => [order, value])).toEqual([
      [1, 5],
      [2, 4],
      [3, 3],
      [4, 2],
      [5, 1],
    ]);
    expect(laqathaPayloadProblems(payload)).toEqual([]);
  });

  it('is refused out of order, short or empty', () => {
    const { clues } = payload;
    for (const broken of [
      undefined,
      { clues: clues.slice(1) },
      { clues: [...clues].reverse() },
      { clues: clues.map((clue) => ({ ...clue, text: { ar: ' ' } })) },
    ])
      expect(laqathaPayloadProblems(broken)).toHaveLength(1);
  });
});

describe('which films are left', () => {
  const films = [TOY_STORY, TOY_STORY_3];
  const asked = (
    acceptedAnswers: string[],
    over: Record<string, unknown> = {},
  ) => ({
    draft: { answerPayload: { mode: 'match', acceptedAnswers } },
    mechanicKeys: ['laqatha'],
    ...over,
  });
  const first = filmEntityId('toy-story');

  it('knows a hand-written question by any of its answers', () => {
    expect(filmHistory(films, [asked(['حكايه لعبه'])])).toEqual({
      used: [first],
      tried: [],
    });
  });

  it('knows its own by the id, whatever the answers became', () => {
    expect(
      filmHistory(films, [
        { ...asked([]), draft: { metadata: { entityId: first } } },
      ]).used,
    ).toEqual([first]);
  });

  it('counts a film the Bomb asks, and no other challenge', () => {
    const inChallenge = (slug: string) =>
      filmHistory(films, [asked(['Toy Story'], { mechanicKeys: [slug] })]).used;
    expect(inChallenge('bomb')).toEqual([first]);
    expect(inChallenge('read-your-opponent')).toEqual([]);
  });

  it('draws last what was refused, and forgets what a service dropped', () => {
    const refused = (over: Record<string, unknown>) =>
      filmHistory(films, [asked(['Toy Story'], over)]);
    const last = { used: [], tried: [first] };
    expect(refused({ engineDropped: true })).toEqual(last);
    expect(refused({ ownerRejected: true })).toEqual(last);
    expect(refused({ engineDropped: true, serviceDropped: true })).toEqual({
      used: [],
      tried: [],
    });
    // A film the Bomb refused was never tried here.
    expect(
      refused({ engineDropped: true, mechanicKeys: ['bomb'] }).tried,
    ).toEqual([]);
  });

  it('draws unused films in the order of the seed, tried ones last', () => {
    const many = ['a', 'b', 'c', 'd'].map((key) => ({ ...TOY_STORY, key }));
    const keys = filmDrawOrder(
      many,
      'seed',
      [filmEntityId('a')],
      [filmEntityId('b')],
    ).map(({ key }) => key);
    expect([...keys].sort()).toEqual(['b', 'c', 'd']);
    expect(keys[2]).toBe('b');
    expect(
      filmDrawOrder(many, 'seed', [filmEntityId('a')], [filmEntityId('b')]).map(
        ({ key }) => key,
      ),
    ).toEqual(keys);
  });
});

describe('two films of one series in a batch', () => {
  const named = (key: string, ...giveaways: string[]) => ({
    ...TOY_STORY,
    key,
    giveaways,
  });
  const dawn = named('dawn', 'Narnia');
  const caspian = named('caspian', 'narnia ', 'Caspian');
  const rings = named('rings', 'Lord of the Rings');
  const keys = (films: LaqathaFilmRecord[]) => films.map(({ key }) => key);

  it('gives way to a film of another series', () => {
    expect(keys(spreadSeries([dawn, caspian, rings], 2))).toEqual([
      'dawn',
      'rings',
    ]);
  });

  it('counts a film the batch already holds', () => {
    expect(keys(spreadSeries([caspian, rings], 1, [dawn]))).toEqual(['rings']);
  });

  it('is still drawn when no other series is left', () => {
    expect(keys(spreadSeries([dawn, caspian, rings], 3))).toEqual([
      'dawn',
      'rings',
      'caspian',
    ]);
  });
});

describe('reading a list', () => {
  const read = (film: unknown) => readFilmRecords({ films: [film] }).length;

  it('leaves out a film that cannot give five clues', () => {
    expect(read(TOY_STORY)).toBe(1);
    expect(
      read({
        ...TOY_STORY,
        scenes: TOY_STORY.scenes.filter(({ level }) => level !== 3),
      }),
    ).toBe(0);
    expect(read({ ...TOY_STORY, titleAr: '' })).toBe(0);
    expect(
      read({ ...TOY_STORY, scenes: [{ ...TOY_STORY.scenes[0], quote: '' }] }),
    ).toBe(0);
    expect(read(null)).toBe(0);
  });

  it('leaves out a film that mentions Israel', () => {
    const [scene, ...rest] = TOY_STORY.scenes;
    expect(
      read({
        ...TOY_STORY,
        scenes: [{ ...scene, fact: 'A trip to Israel.' }, ...rest],
      }),
    ).toBe(0);
  });
});

describe('what the checks answer', () => {
  const blind = (over: Record<string, unknown> = {}) =>
    blindFindings(TOY_STORY, {
      index: 1,
      afterClue4: 'Toy Story',
      afterClue5: 'Toy Story (1995)',
      alsoFits: [],
      outOfOrder: [],
      unclear: [],
      ...over,
    });
  const found = (over: Record<string, unknown>) => {
    const { blocking, notes } = blind(over)!;
    return [blocking, notes].map((list) => list.map(({ code }) => code));
  };

  it('has nothing to say of a film found by clue 4', () => {
    expect(blind()).toEqual({ blocking: [], notes: [] });
  });

  it('refuses a film nobody gets, or two films', () => {
    expect(found({ afterClue5: 'Up' })).toEqual([
      ['LAQATHA_NOT_GUESSABLE'],
      [],
    ]);
    expect(found({ alsoFits: ['Toy Story', 'Toy Story 2'] })).toEqual([
      ['LAQATHA_ANOTHER_FILM_FITS'],
      [],
    ]);
  });

  it('only notes what is weak', () => {
    expect(found({ afterClue4: '', outOfOrder: [1], unclear: [2] })).toEqual([
      [],
      ['LAQATHA_LATE', 'LAQATHA_ORDER', 'LAQATHA_UNCLEAR'],
    ]);
    // Clue 5 has none after it to be easier than.
    expect(found({ outOfOrder: [5, 9, 'x'] })).toEqual([[], []]);
  });

  it('says when nobody answered', () => {
    expect(blindFindings(TOY_STORY, undefined)).toBeNull();
    expect(unsupportedParts(undefined)).toBeNull();
  });

  it('lets a way of saying it pass, and no new claim', () => {
    expect(
      unsupportedParts([
        { detail: 'يخوّفهم', kind: 'wording' },
        { detail: 'في المطار', kind: 'place' },
        null,
      ]),
    ).toEqual(['«في المطار» (place)', '«» ()']);
  });
});
