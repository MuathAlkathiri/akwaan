import { readFileSync } from 'fs';
import { join } from 'path';
import { findForbidden } from '../../world-content/domain/travel-call-forbidden.policy';
import {
  TRAVEL_CALL_CLUE_MAX_CHARS,
  assembleTravelCallPlace,
  placeDrawOrder,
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
      placeName: { ar: 'جبل فوجي', en: 'Mount Fuji' },
      country: { ar: 'اليابان' },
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
      'طوكيو',
      'اليابان',
      'بركان',
      'سوشي',
    ]);
    expect(payload.forbidden[0].forms).toEqual([
      'جبل فوجي',
      'Mount Fuji',
      'فوجي',
      'Fuji',
      'Fujisan',
    ]);
    expect(payload.forbidden[2].forms).toEqual([
      'اليابان',
      'ياباني',
      'Japan',
      'Japanese',
    ]);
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

  it('refuses a country with no English spelling', () => {
    expect(codes(reply({ countryForms: ['ياباني'] }))).toEqual([
      'TRAVEL_CALL_ENGLISH_SPELLING_MISSING',
    ]);
  });

  it('answers with the game contract for an empty or broken reply', () => {
    for (const raw of [null, 'x', {}, { clues: 'no' }]) {
      expect(codes(raw)).toEqual(
        expect.arrayContaining([
          'TRAVEL_CALL_FORBIDDEN_COUNT_INVALID',
          'TRAVEL_CALL_CLUE_COUNT_INVALID',
        ]),
      );
    }
  });

  it('never asks for the photo here: it is found later', () => {
    expect(codes(reply())).not.toContain('TRAVEL_CALL_IMAGE_REQUIRED');
  });
});

/** What a clue may not say, however little the model wrote. */
describe('the forbidden words of the real lists', () => {
  const lists = ['arab-countries', 'east-asia', 'western-europe'].flatMap(
    (scope) =>
      readPlaceRecords(
        JSON.parse(
          readFileSync(
            join(__dirname, '../../../../../', travelCallPlacesPath(scope)),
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

  it('reads all 51 places', () => expect(lists).toHaveLength(51));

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
      const said = [
        ...record.nameAr.split(/[،()]/),
        ...record.nameEn.split(/[,()]/),
        ...record.telling,
        ...(record.city ? [record.city.label, ...record.city.forms] : []),
        record.countryAr,
      ].filter((word) => word.trim());
      expect(
        said.filter(
          (word) => !findForbidden(`أنا عند ${word} الحين`, payload.forbidden),
        ),
      ).toEqual([]);
    },
  );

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
