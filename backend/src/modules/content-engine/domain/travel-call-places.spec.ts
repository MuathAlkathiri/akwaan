import { existsSync, readFileSync } from 'fs';
import { join } from 'path';
import { distanceKm } from '../../world-content/domain/travel-call-content.policy';
import { findForbidden } from '../../world-content/domain/travel-call-forbidden.policy';
import {
  TRAVEL_CALL_DISTANCES_KM,
  TRAVEL_CALL_MAP_KEYS,
} from '../../world-content/domain/travel-call-maps';
import { READY_COUNTRY, READY_LANDMARK } from './travel-call-ready.fixture';
import { placeKindOf, wordFamilyOf } from './travel-call-words';
import {
  TRAVEL_CALL_CLUE_MAX_CHARS,
  assembleTravelCallPlace,
  isReady,
  placeDrawOrder,
  placeHistory,
  travelCallAnswers,
  placeEntityId,
  readPlaceRecords,
  travelCallPlaceProblems,
  travelCallPlacesPath,
  type TravelCallPlaceRecord,
} from './travel-call-places';

const ARTICLE = {
  url: 'https://en.wikipedia.org/wiki/Mount_Fuji',
  text:
    'Mount Fuji is an active stratovolcano on the island of Honshu.\n' +
    'About 300,000 people climb it every year, most of them at night to see the sunrise. ' +
    'Its symmetrical cone is snow-capped for about five months of the year.',
};

const fuji: TravelCallPlaceRecord = {
  key: 'mount-fuji',
  nameAr: 'جبل فوجي',
  nameEn: 'Mount Fuji',
  telling: ['فوجي', 'Fuji'],
  countryAr: 'اليابان',
  countryIso3: 'JPN',
  lat: 35.360556,
  lng: 138.7275,
  positionSource: 'https://www.wikidata.org/wiki/Q39231',
  article: ARTICLE.url,
};

const reply = (over: Record<string, unknown> = {}) => ({
  placeForms: ['فوجي', 'Fuji', 'Fujisan'],
  city: { label: '', forms: [] },
  countryForms: ['ياباني', 'Japan', 'Japanese'],
  giveaways: [
    { label: 'بركان', forms: ['بركان', 'volcano'] },
    { label: 'سوشي', forms: ['سوشي', 'sushi'] },
  ],
  clues: [
    {
      text: 'صحينا بنص الليل ومشينا بالظلام عشان نلحق الشروق',
      quote: 'most of them at night to see the sunrise',
    },
    {
      text: 'قمته بيضا نص السنة، وشكله متساوي كأنه مرسوم',
      quote:
        'Its symmetrical cone is snow-capped for about five months of the year',
    },
    {
      text: 'مئات الآلاف يطلعونه كل سنة',
      quote: 'About 300,000 people climb it every year',
    },
  ],
  ...over,
});

/** Whatever names the place, its city or its country, each on its own. */
const namesOf = (record: TravelCallPlaceRecord): string[] =>
  [
    ...record.nameAr.split(/[،()]/),
    ...record.nameEn.split(/[,()]/),
    ...(record.telling ?? []),
    ...(record.city ? [record.city.label, ...record.city.forms] : []),
    record.countryAr,
  ].filter((name) => name.trim());

const codes = (raw: unknown, article = ARTICLE) =>
  travelCallPlaceProblems({
    record: fuji,
    article,
    ...assembleTravelCallPlace(fuji, 'east-asia', raw),
  }).map((problem) => problem.code);

describe('the places list', () => {
  it('reads whole records and drops what cannot be a question', () => {
    const rows = readPlaceRecords({
      places: [
        fuji,
        { ...fuji, key: 'no-article', article: undefined },
        { ...fuji, key: 'no-position', lat: 'x' },
        { ...fuji, key: 'no-telling-word', telling: [] },
        { ...fuji, key: 'eiffel-tower', nameAr: 'برج إيفل' },
        { ...fuji, key: 'banned', countryAr: 'إسرائيل' },
      ],
    });
    expect(rows.map((row) => row.key)).toEqual(['mount-fuji']);
    expect(readPlaceRecords(null)).toEqual([]);
  });

  it('draws every place once, in an order of the seed, never a used one', () => {
    const rows = ['a', 'b', 'c', 'd', 'e'].map((key) => ({ ...fuji, key }));
    const order = placeDrawOrder(rows, 'job-1', [placeEntityId('c')]);
    expect(order.map((row) => row.key).sort()).toEqual(['a', 'b', 'd', 'e']);
    expect(placeDrawOrder(rows, 'job-1', [placeEntityId('c')])).toEqual(order);
  });

  it('draws a place that failed before again, after every fresh one', () => {
    const rows = ['a', 'b', 'c', 'd', 'e'].map((key) => ({ ...fuji, key }));
    for (const seed of ['job-1', 'job-2', 'job-3']) {
      const order = placeDrawOrder(
        rows,
        seed,
        [placeEntityId('c')],
        [placeEntityId('a'), placeEntityId('e')],
      ).map((row) => row.key);
      expect(order.slice(0, 2).sort()).toEqual(['b', 'd']);
      expect(order.slice(2).sort()).toEqual(['a', 'e']);
    }
  });

  it('spends only the places the owner was shown', () => {
    const of = (key: string, over: Record<string, unknown> = {}) => ({
      draft: { metadata: { entityId: placeEntityId(key) } },
      ...over,
    });
    expect(
      placeHistory([
        of('published'),
        of('waiting'),
        of('turned-down', { ownerRejected: true }),
        of('refused', { engineDropped: true }),
        of('unchecked', { engineDropped: true, serviceDropped: true }),
        // Refused once, then made well in a later batch.
        of('second-time', { engineDropped: true }),
        of('second-time'),
        { draft: {} },
      ]),
    ).toEqual({
      used: ['published', 'waiting', 'turned-down', 'second-time'].map(
        placeEntityId,
      ),
      tried: [placeEntityId('refused')],
    });
  });
});

describe('a place written by the model', () => {
  it('keeps the name, country and position of the list', () => {
    const { payload } = assembleTravelCallPlace(fuji, 'east-asia', {
      ...reply(),
      placeName: 'شي ثاني',
      lat: 1,
      country: 'الصين',
    });
    expect(payload).toMatchObject({
      variant: 'travel-call',
      mapKey: 'east-asia',
      answer: 'landmark',
      placeName: { ar: 'جبل فوجي', en: 'Mount Fuji' },
      country: { ar: 'اليابان' },
      countryIso3: 'JPN',
      lat: 35.360556,
      lng: 138.7275,
      positionSource: fuji.positionSource,
      clueSources: [ARTICLE.url],
    });
    expect(codes(reply())).toEqual([]);
  });

  it('always forbids the place and its country, and at most five words', () => {
    const { payload } = assembleTravelCallPlace(
      fuji,
      'east-asia',
      reply({
        city: { label: 'طوكيو', forms: ['Tokyo'] },
        giveaways: ['بركان', 'سوشي', 'ثلج', 'ساكورا'].map((label) => ({
          label,
          forms: [label],
        })),
      }),
    );
    expect(payload.forbidden.map((word) => word.label)).toEqual([
      'جبل فوجي',
      'اليابان',
      'جبل',
      'طوكيو',
      'بركان',
    ]);
    expect(payload.forbidden[0].forms).toEqual([
      'جبل فوجي',
      'Mount Fuji',
      'فوجي',
      'Fuji',
      'Fujisan',
    ]);
    expect(payload.forbidden[1].forms).toEqual(
      expect.arrayContaining(['اليابان', 'ياباني', 'يابانيين', 'Japanese']),
    );
  });

  it('does not forbid one word twice when the place is its own city', () => {
    const { payload } = assembleTravelCallPlace(
      { ...fuji, nameAr: 'ترومسو' },
      'east-asia',
      reply({ city: { label: 'ترومسو', forms: ['Tromsø'] } }),
    );
    expect(payload.forbidden.map((word) => word.label)).toEqual([
      'ترومسو',
      'اليابان',
      'بركان',
      'سوشي',
    ]);
  });

  it('refuses a clue whose quote is not in the article', () => {
    const clues = reply().clues;
    clues[1] = { ...clues[1], quote: 'It is the tallest mountain in Asia' };
    expect(codes(reply({ clues }))).toEqual(['TRAVEL_CALL_CLUE_QUOTE_MISSING']);
  });

  it('refuses a clue too long to be one message, and a repeated one', () => {
    const clues = reply().clues;
    clues[0] = {
      ...clues[0],
      text: 'م'.repeat(TRAVEL_CALL_CLUE_MAX_CHARS + 1),
    };
    clues[2] = { ...clues[1] };
    expect(codes(reply({ clues }))).toEqual([
      'TRAVEL_CALL_CLUE_TOO_LONG',
      'TRAVEL_CALL_CLUE_REPEATED',
    ]);
  });

  it('refuses a country with no English spelling, when we hold none', () => {
    const record = { ...fuji, countryAr: 'بلد', countryIso3: 'XXX' };
    expect(
      travelCallPlaceProblems({
        record,
        article: ARTICLE,
        ...assembleTravelCallPlace(
          record,
          'east-asia',
          reply({ countryForms: ['بلدي'] }),
        ),
      }).map((problem) => problem.code),
    ).toEqual([
      // No map draws it either.
      'TRAVEL_CALL_COUNTRY_CODE_INVALID',
      'TRAVEL_CALL_ENGLISH_SPELLING_MISSING',
    ]);
    expect(codes(reply({ countryForms: [] }))).toEqual([]);
  });

  it('answers with the game contract for an empty or broken reply', () => {
    for (const raw of [null, 'x', {}, { clues: 'no' }]) {
      expect(codes(raw)).toEqual(['TRAVEL_CALL_CLUE_COUNT_INVALID']);
    }
  });

  it('never asks for the photo here: it is found later', () => {
    expect(codes(reply())).not.toContain('TRAVEL_CALL_IMAGE_REQUIRED');
  });
});

/** Version 2 of the list: the words come with the record, and no model writes. */
describe('a place that comes written', () => {
  const made = (record: TravelCallPlaceRecord, raw?: unknown) =>
    assembleTravelCallPlace(record, 'east-asia', raw);
  const codesOf = (record: TravelCallPlaceRecord) =>
    travelCallPlaceProblems({ record, article: null, ...made(record) }).map(
      (problem) => problem.code,
    );

  it('is read whole, a country and a landmark, beside the old records', () => {
    const rows = readPlaceRecords({
      version: 2,
      places: [READY_COUNTRY, READY_LANDMARK, fuji],
    });
    expect(rows.map((row) => row.key)).toEqual([
      'ready-country',
      'ready-landmark',
      'mount-fuji',
    ]);
  });

  it('is dropped when it cannot be a question', () => {
    const { photo } = READY_COUNTRY;
    const places = [
      // The model writes landmarks only.
      { ...READY_COUNTRY, key: 'no-clues', clues: undefined },
      { ...READY_COUNTRY, key: 'empty-clues', clues: [] },
      { ...READY_COUNTRY, key: 'no-photo', photo: undefined },
      { ...READY_COUNTRY, key: 'no-sight', photo: { ...photo, nameAr: '' } },
      { ...READY_LANDMARK, key: 'no-position', lat: undefined },
      // The owner has not decided on these, or their land is disputed.
      ...['PSE', 'IRN', 'TWN'].flatMap((countryIso3) => [
        { ...READY_COUNTRY, key: `whole-${countryIso3}`, countryIso3 },
        { ...READY_LANDMARK, key: `in-${countryIso3}`, countryIso3 },
        { ...fuji, key: `old-${countryIso3}`, countryIso3 },
      ]),
    ];
    expect(readPlaceRecords({ places })).toEqual([]);
  });

  it('gives a country its borders for an answer, and the photo its sight', () => {
    expect(made(READY_COUNTRY)).toEqual({
      payload: {
        variant: 'travel-call',
        mapKey: 'east-asia',
        answer: 'country',
        placeName: { ar: 'تايلاند', en: 'Thailand' },
        country: { ar: 'تايلاند' },
        countryIso3: 'THA',
        sight: { ar: 'معلم الاختبار', en: 'Test Sight' },
        forbidden: expect.any(Array),
        clues: [
          { ar: 'أول رسالة من هنا' },
          { ar: 'ثاني رسالة من هنا' },
          { ar: 'ثالث رسالة من هنا' },
        ],
        clueSources: ['one', 'two', 'three'].map(
          (page) => `https://example.test/${page}`,
        ),
      },
      quotes: ['one', 'two', 'three'].map(
        (page) => `the words of page ${page}`,
      ),
    });
    expect(codesOf(READY_COUNTRY)).toEqual([]);
  });

  it('gives a landmark its spot, with a source for each clue', () => {
    const { payload } = made(READY_LANDMARK);
    expect(payload).toMatchObject({
      answer: 'landmark',
      placeName: { ar: 'مرصد الاختبار', en: 'Test Observatory' },
      lat: 35.5,
      lng: 138.5,
      positionSource: 'https://www.wikidata.org/wiki/Q1',
      clueSources: ['four', 'five', 'six'].map(
        (page) => `https://example.test/${page}`,
      ),
    });
    expect(payload).not.toHaveProperty('sight');
    expect(codesOf(READY_LANDMARK)).toEqual([]);
  });

  it('forbids its own words, each with every spelling we know', () => {
    const { forbidden } = made(READY_COUNTRY).payload;
    expect(forbidden.map(({ label }) => label)).toEqual([
      'تايلاند',
      'عاصمة الاختبار',
      'معلم الاختبار',
    ]);
    // The label is what the traveller reads; only `forms` are read elsewhere.
    expect(forbidden[1].forms).toEqual(['عاصمة الاختبار', 'Test Capital']);
    expect(forbidden[0].forms).toEqual(
      expect.arrayContaining(['تايلاند', 'Siam', 'تايلنديين', 'Thai']),
    );
    const temple = made(READY_LANDMARK).payload.forbidden[2];
    expect(temple.label).toBe('معبد');
    expect(temple.forms).toEqual(expect.arrayContaining(['معابد', 'temple']));
  });

  it('takes no word from a model', () => {
    expect(made(READY_COUNTRY, reply())).toEqual(made(READY_COUNTRY));
    expect(made(READY_LANDMARK, reply())).toEqual(made(READY_LANDMARK));
  });

  const [first, second, third] = READY_COUNTRY.clues!;
  it.each<[string, Partial<TravelCallPlaceRecord>, string[]]>([
    [
      'has two clues',
      { clues: [first, second] },
      ['TRAVEL_CALL_CLUE_COUNT_INVALID'],
    ],
    [
      'has a clue too long for one message',
      { clues: [first, second, { ...third, text: 'م'.repeat(91) }] },
      ['TRAVEL_CALL_CLUE_TOO_LONG'],
    ],
    [
      'says one thing twice',
      { clues: [first, second, { ...third, text: first.text }] },
      ['TRAVEL_CALL_CLUE_REPEATED'],
    ],
    [
      'proves a clue with nothing',
      { clues: [first, second, { ...third, quote: 'yes' }] },
      ['TRAVEL_CALL_CLUE_QUOTE_MISSING'],
    ],
    [
      'does not say where a clue was read',
      { clues: [first, second, { ...third, source: '' }] },
      ['TRAVEL_CALL_CLUE_SOURCE_REQUIRED'],
    ],
    [
      'says a forbidden word in a clue',
      { clues: [first, second, { ...third, text: 'أكل تايلندي' }] },
      ['TRAVEL_CALL_CLUE_SAYS_FORBIDDEN'],
    ],
    [
      'leaves the sight in its photo sayable',
      { photo: { ...READY_COUNTRY.photo!, nameAr: 'معبد ثاني' } },
      ['TRAVEL_CALL_SIGHT_NOT_FORBIDDEN'],
    ],
    [
      'does not forbid the country itself',
      {
        forbidden: ['واحد', 'اثنين', 'معلم الاختبار'].map((label) => ({
          label,
          forms: [],
        })),
      },
      ['TRAVEL_CALL_ENGLISH_SPELLING_MISSING'],
    ],
    [
      'holds a list that is not one',
      { forbidden: 'no' as never, clues: ['no'] as never },
      [
        'TRAVEL_CALL_FORBIDDEN_COUNT_INVALID',
        'TRAVEL_CALL_CLUE_COUNT_INVALID',
        'TRAVEL_CALL_SIGHT_NOT_FORBIDDEN',
        'TRAVEL_CALL_CLUE_SOURCE_REQUIRED',
      ],
    ],
  ])('keeps the reason when it %s', (_name, over, expected) =>
    expect(codesOf({ ...READY_COUNTRY, ...over })).toEqual(expected),
  );

  it('reads the photo of a country for the names of the sight too', () => {
    const answers = travelCallAnswers({
      answerPayload: { mode: 'travel_call' },
      mechanicPayload: made(READY_COUNTRY).payload,
    });
    expect(answers).toEqual(
      expect.arrayContaining([
        'تايلاند',
        'Thailand',
        'عاصمة الاختبار',
        'معلم الاختبار',
        'Test Sight',
      ]),
    );
    const named = { ...READY_COUNTRY.photo!, nameEn: 'Sight Of The Test' };
    expect(
      travelCallAnswers({
        answerPayload: { mode: 'travel_call' },
        mechanicPayload: made({ ...READY_COUNTRY, photo: named }).payload,
      }),
    ).toContain('Sight Of The Test');
  });
});

/** The lists the engine draws from: every record comes written. */
describe('the real lists', () => {
  const lists = TRAVEL_CALL_MAP_KEYS.flatMap((scope) => {
    const file = join(
      __dirname,
      '../../../../../',
      travelCallPlacesPath(scope),
    );
    if (!existsSync(file)) return [];
    const { places } = JSON.parse(readFileSync(file, 'utf8')) as {
      places: TravelCallPlaceRecord[];
    };
    return [{ scope, places, records: readPlaceRecords({ places }) }];
  });

  it.each(lists)(
    '$scope: every record can be asked as it is',
    ({ places, records }) =>
      expect(records.filter(isReady).map(({ key }) => key)).toEqual(
        places.map(({ key }) => key),
      ),
  );

  it.each(
    lists.flatMap(({ scope, records }) =>
      records.map((record) => ({ scope, record, key: record.key })),
    ),
  )(
    '$key: forbids its names in 3 to 5 words, and no clue says one',
    ({ scope, record }) => {
      const made = assembleTravelCallPlace(record, scope, undefined);
      const { forbidden, clues } = made.payload;
      expect(forbidden.length).toBeGreaterThanOrEqual(3);
      expect(forbidden.length).toBeLessThanOrEqual(5);
      expect(forbidden.map(({ label }) => label)).toContain(record.countryAr);
      expect(
        namesOf(record).filter(
          (name) => !findForbidden(`أنا عند ${name} الحين`, forbidden),
        ),
      ).toEqual([]);
      expect(clues.filter(({ ar }) => findForbidden(ar, forbidden))).toEqual(
        [],
      );
      expect(
        travelCallPlaceProblems({ record, article: null, ...made }),
      ).toEqual([]);
    },
  );

  it.each(lists)(
    '$scope: no two landmarks inside one 3-point ring',
    ({ scope, records }) => {
      const landmarks = records
        .filter(({ answer }) => answer !== 'country')
        .map(({ key, lat, lng }) => ({ key, lat: lat!, lng: lng! }));
      expect(landmarks.length).toBeGreaterThan(1);
      expect(
        landmarks.flatMap((one, index) =>
          landmarks
            .slice(index + 1)
            .filter(
              (two) =>
                distanceKm(one, two) < TRAVEL_CALL_DISTANCES_KM[scope][0],
            )
            .map((two) => `${one.key} and ${two.key}`),
        ),
      ).toEqual([]);
    },
  );
});

/**
 * What a clue may not say, however little the model wrote. These are the first
 * lists (2026-12-22) as they were: their records came without clues, and the
 * engine still takes one that does.
 */
describe('the forbidden words of a place the model writes', () => {
  const lists = ['arab-countries', 'east-asia', 'western-europe'].flatMap(
    (scope) =>
      readPlaceRecords(
        JSON.parse(
          readFileSync(
            join(
              __dirname,
              '__fixtures__/travel-call-first-lists',
              `${scope}.json`,
            ),
            'utf8',
          ),
        ),
      ).map((record) => ({ scope, record, key: record.key })),
  );
  const thin = reply({
    placeForms: [],
    countryForms: ['Country'],
    giveaways: ['أ', 'ب', 'ت', 'ث'].map((letter) => ({
      label: `كلمة${letter}`,
      forms: [],
    })),
  });

  it('reads all 51 places, none of them written', () => {
    expect(lists).toHaveLength(51);
    expect(lists.filter(({ record }) => isReady(record))).toEqual([]);
  });

  it.each(lists)(
    '$key: place, city and country stay forbidden, each word alone',
    ({ scope, record }) => {
      const { payload } = assembleTravelCallPlace(record, scope, thin);
      expect(payload.forbidden.length).toBeLessThanOrEqual(5);
      const labels = payload.forbidden.map((word) => word.label);
      expect(labels).toEqual(
        expect.arrayContaining([
          record.nameAr,
          record.countryAr,
          ...(record.city ? [record.city.label] : []),
        ]),
      );
      expect(
        namesOf(record).filter(
          (word) => !findForbidden(`أنا عند ${word} الحين`, payload.forbidden),
        ),
      ).toEqual([]);
    },
  );

  it.each(lists)(
    '$key: its people and what it is are forbidden, with nothing from the model',
    ({ record, scope }) => {
      const { payload } = assembleTravelCallPlace(record, scope, {});
      const country = payload.forbidden.find(
        (word) => word.label === record.countryAr,
      )!;
      // The country, its adjective for a man and a woman, and its people.
      expect(
        country.forms.filter((form) => /[ء-ي]/.test(form)).length,
      ).toBeGreaterThanOrEqual(4);
      expect(country.forms.some((form) => /[a-z]/i.test(form))).toBe(true);
      if (record.kind) expect(wordFamilyOf(record.kind)).not.toBeNull();
      const kind = placeKindOf(record);
      if (kind)
        expect(payload.forbidden.map((word) => word.label)).toContain(
          kind.label,
        );
    },
  );

  const said = (key: string, message: string, giveaways: unknown[] = []) => {
    const { record, scope } = lists.find((entry) => entry.key === key)!;
    return findForbidden(
      message,
      assembleTravelCallPlace(record, scope, reply({ giveaways })).payload
        .forbidden,
    );
  };
  const ball = { label: 'كرة', forms: ['كرات'] };
  const tank = { label: 'خزان', forms: [] };
  const market = { label: 'سوق', forms: [] };

  // What passed in the first real batch (owner, 2026-12-23).
  it.each([
    ['kuwait-towers', 'ثلاث أبراج زرقا على البحر'],
    ['kuwait-towers', 'برجين جنب بعض'],
    ['kuwait-towers', 'فيه كور زرقا'],
    ['kuwait-towers', 'كورة زرقا'],
    ['kuwait-towers', 'خزان موية'],
    ['kuwait-towers', 'خزانات فوق'],
    ['kuwait-towers', 'كويتيين كثير'],
    ['jemaa-el-fnaa', 'ساحات كبيرة'],
    ['jemaa-el-fnaa', 'حولي أسواق'],
    ['jemaa-el-fnaa', 'كلهم مغاربة'],
    ['samarra-minaret', 'مئذنة ملفوفة'],
    ['burj-khalifa', 'ناطحة سحاب'],
    ['colosseum', 'طليان'],
    ['neuschwanstein', 'قلاع قديمة'],
  ])('%s: «%s» is caught', (key, message) =>
    expect(
      said(key, message, key === 'jemaa-el-fnaa' ? [market] : [ball, tank]),
    ).not.toBeNull(),
  );

  it.each([
    ['kuwait-towers', 'قدامي البحر والجو حار'],
    ['kuwait-towers', 'شي أزرق عالي وشكله من الفضاء'],
    ['rijal-almaa', 'البيوت من حجر مع بعض'],
    ['jemaa-el-fnaa', 'دخان شوي وطبول وناس بالليل'],
    ['neuschwanstein', 'ماني قادر أوصف جماله'],
    ['bab-al-yaman', 'مدخل قديم والناس تدخل وتطلع'],
    ['bab-al-yaman', 'ريحة كباب من بعيد'],
    ['kuwait-towers', 'أشوفكم بكرة وعندي فكرة'],
    ['venice-rialto', 'قوارب في القناة الكبرى'],
  ])('%s: «%s» can still be said', (key, message) =>
    expect(said(key, message, [ball, market])).toBeNull(),
  );

  it('spends no slot on a giveaway another word already covers', () => {
    const { record, scope } = lists.find(({ key }) => key === 'kuwait-towers')!;
    const { payload } = assembleTravelCallPlace(
      record,
      scope,
      reply({
        giveaways: [
          { label: 'أبراج', forms: ['بروج عالية'] },
          { label: 'كور', forms: [] },
          { label: 'كرات', forms: [] },
          tank,
        ],
      }),
    );
    expect(payload.forbidden.map((word) => word.label)).toEqual([
      'أبراج الكويت',
      'الكويت',
      'برج',
      'كرة',
      'خزان',
    ]);
    expect(payload.forbidden[2].forms).toContain('بروج عالية');
  });

  const wordsAt = (key: string, over: Record<string, unknown>) => {
    const { record, scope } = lists.find((entry) => entry.key === key)!;
    return assembleTravelCallPlace(record, scope, reply(over)).payload;
  };

  it('keeps every known word of a giveaway of two', () => {
    const { forbidden } = wordsAt('big-ben', {
      giveaways: [{ label: 'برج الساعة', forms: ['clock tower'] }],
    });
    expect(findForbidden('قدامي أبراج', forbidden)).toBe('برج');
    expect(findForbidden('شفت tower', forbidden)).toBe('برج');
  });

  it('gives a giveaway its own slot when only part of it is forbidden', () => {
    const { forbidden } = wordsAt('mount-fuji', {
      giveaways: [{ label: 'قطار اليابان', forms: ['قطار'] }],
    });
    expect(findForbidden('ركبت قطار', forbidden)).toBe('قطار اليابان');
  });

  it('takes no slot for a city that is the country said again', () => {
    const { forbidden } = wordsAt('kuwait-towers', {
      city: { label: 'مدينة الكويت', forms: ['Kuwait City'] },
      giveaways: [ball, tank],
    });
    expect(forbidden.map((word) => word.label)).toEqual([
      'أبراج الكويت',
      'الكويت',
      'برج',
      'كرة',
      'خزان',
    ]);
  });

  it('reads the photo for the names, not for a sign that says HOTEL', () => {
    const answers = travelCallAnswers({
      answerPayload: { mode: 'travel_call' },
      mechanicPayload: wordsAt('marina-bay-sands', {
        giveaways: [{ label: 'سفينة', forms: ['ship'] }],
      }),
    });
    expect(answers).not.toContain('hotel');
    expect(answers).toEqual(
      expect.arrayContaining([
        'Marina Bay Sands, Singapore',
        'سنغافورة',
        'ship',
      ]),
    );
  });

  it('keeps the spellings of both when city and country share a name', () => {
    const { record, scope } = lists.find(
      ({ key }) => key === 'marina-bay-sands',
    )!;
    const { payload } = assembleTravelCallPlace(
      record,
      scope,
      reply({ countryForms: ['Singaporean'] }),
    );
    expect(
      payload.forbidden.find((word) => word.label === 'سنغافورة')?.forms,
    ).toEqual(expect.arrayContaining(['Singapore', 'Singaporean']));
  });

  it('tells the writer which clue said which word', () => {
    const clues = reply().clues;
    clues[2] = { ...clues[2], text: 'الناس تطلع فوجي كل سنة' };
    const [problem] = travelCallPlaceProblems({
      record: fuji,
      article: ARTICLE,
      ...assembleTravelCallPlace(fuji, 'east-asia', reply({ clues })),
    });
    expect(problem.code).toBe('TRAVEL_CALL_CLUE_SAYS_FORBIDDEN');
    expect(problem.detail).toContain('clue 3');
    expect(problem.detail).toContain('جبل فوجي');
  });
});
