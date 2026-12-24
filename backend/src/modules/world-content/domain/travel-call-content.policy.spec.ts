import {
  characterPoints,
  distanceKm,
  travelCallKm,
  travellerPoints,
  validateTravelCallPayload,
} from './travel-call-content.policy';
import {
  TRAVEL_CALL_DISTANCES_KM,
  TRAVEL_CALL_MAP_KEYS,
  TRAVEL_CALL_NOT_ASKED,
} from './travel-call-maps';
import { ContentMediaType } from './world-content.constants';
import { ContentItemMedia, TravelCallPayload } from './world-content.types';

const image: ContentItemMedia = {
  type: ContentMediaType.IMAGE,
  assets: [{ url: 'https://media.example.test/anfield.webp' }],
};

const anfield = (over: Partial<TravelCallPayload> = {}): TravelCallPayload => ({
  variant: 'travel-call',
  mapKey: 'western-europe',
  answer: 'landmark',
  placeName: { ar: 'ملعب أنفيلد', en: 'Anfield' },
  country: { ar: 'إنجلترا', en: 'England' },
  countryIso3: 'GBR',
  lat: 53.4308,
  lng: -2.9608,
  positionSource: 'https://www.wikidata.org/wiki/Q45671',
  forbidden: [
    { label: 'أنفيلد', forms: ['أنفيلد', 'Anfield'] },
    { label: 'ليفربول', forms: ['ليفربول', 'Liverpool'] },
    { label: 'إنجلترا', forms: ['إنجلترا', 'England'] },
  ],
  clues: [
    { ar: 'أنا في مدينة ميناء طلعت منها أشهر فرقة' },
    { ar: 'قدامي كراسي حمراء والجمهور يغني' },
    { ar: 'صلاح لعب هنا سنين' },
  ],
  clueSources: ['https://www.liverpoolfc.com'],
  ...over,
});

/** A whole country. It has no spot of its own: all of it is right. */
const jordan = (over: Partial<TravelCallPayload> = {}): TravelCallPayload => ({
  variant: 'travel-call',
  mapKey: 'arab-countries',
  answer: 'country',
  placeName: { ar: 'الأردن', en: 'Jordan' },
  country: { ar: 'الأردن', en: 'Jordan' },
  countryIso3: 'JOR',
  sight: { ar: 'البتراء', en: 'Petra' },
  forbidden: [
    { label: 'الأردن', forms: ['أردني', 'Jordan'] },
    { label: 'عمّان', forms: ['Amman'] },
    { label: 'البتراء', forms: ['البترا', 'Petra'] },
  ],
  clues: [
    { ar: 'سبحت في بحر ما تغرق فيه' },
    { ar: 'أكلت منسف وشربت شاي بمريمية' },
    { ar: 'مشيت بين جبلين لين طلعت لي خزنة منحوتة' },
  ],
  clueSources: ['https://en.wikipedia.org/wiki/Jordan'],
  ...over,
});

const codes = (
  over: Partial<TravelCallPayload>,
  media: ContentItemMedia | undefined = image,
) => validateTravelCallPayload(anfield(over), media).map((i) => i.code);
const countryCodes = (over: Partial<TravelCallPayload>) =>
  validateTravelCallPayload(jordan(over), image).map((i) => i.code);

describe('travel-call points', () => {
  it.each(TRAVEL_CALL_MAP_KEYS)(
    '%s pays a landmark 3, 2, 1, 0 at its boundaries',
    (mapKey) => {
      const [a, b, c] = TRAVEL_CALL_DISTANCES_KM[mapKey];
      expect(
        [a, a + 0.1, b, b + 0.1, c, c + 0.1].map((km) =>
          travellerPoints({ mapKey, answer: 'landmark' }, km),
        ),
      ).toEqual([3, 2, 2, 1, 1, 0]);
    },
  );

  it.each(TRAVEL_CALL_MAP_KEYS)(
    '%s pays a country 3 inside it only, then 2 and 1 by its border',
    (mapKey) => {
      const [a, b] = TRAVEL_CALL_DISTANCES_KM[mapKey];
      expect(
        [0, 0.1, a, a + 0.1, b, b + 0.1].map((km) =>
          travellerPoints({ mapKey, answer: 'country' }, km),
        ),
      ).toEqual([3, 2, 2, 1, 1, 0]);
    },
  );

  it('measures a landmark from its spot, and a country from its border', () => {
    const riyadh = { lat: 24.7136, lng: 46.6753 };
    // Petra, about 1,250 km away; the Kingdom's own border with Jordan is nearer.
    const petra = { lat: 30.3285, lng: 35.4444 };
    const place = { mapKey: 'arab-countries', countryIso3: 'JOR' } as const;
    expect(
      travelCallKm({ ...place, answer: 'landmark', ...petra }, riyadh),
    ).toBeCloseTo(distanceKm(petra, riyadh), 6);
    const toBorder = travelCallKm({ ...place, answer: 'country' }, riyadh);
    expect(toBorder).toBeGreaterThan(900);
    expect(toBorder).toBeLessThan(distanceKm(petra, riyadh) - 100);
    expect(travelCallKm({ ...place, answer: 'country' }, petra)).toBe(0);
  });

  it('measures across the 180° line', () =>
    expect(
      distanceKm({ lat: 0, lng: 179.5 }, { lat: 0, lng: -179.5 }),
    ).toBeCloseTo(111.2, 0));

  it('measures a known distance and never breaks on opposite points', () => {
    // London to Paris, about 344 km.
    expect(
      distanceKm({ lat: 51.5074, lng: -0.1278 }, { lat: 48.8566, lng: 2.3522 }),
    ).toBeCloseTo(343.6, 0);
    expect(distanceKm({ lat: 90, lng: 0 }, { lat: -90, lng: 180 })).toBeCloseTo(
      Math.PI * 6371,
      0,
    );
  });

  it('pays the character form by clue, inside the 2-point distance only', () => {
    const place = { mapKey: 'western-europe', answer: 'landmark' } as const;
    expect(
      [0, 1, 2].map((i) => characterPoints(place, 500, i as 0 | 1 | 2)),
    ).toEqual([3, 2, 1]);
    expect(characterPoints(place, 501, 0)).toBe(0);
  });

  it('pays the character form for a country only inside it', () => {
    const place = { mapKey: 'western-europe', answer: 'country' } as const;
    expect(
      [0, 1, 2].map((i) => characterPoints(place, 0, i as 0 | 1 | 2)),
    ).toEqual([3, 2, 1]);
    expect(characterPoints(place, 0.1, 0)).toBe(0);
  });
});

describe('validateTravelCallPayload', () => {
  it('accepts a complete landmark, and a complete country', () => {
    expect(validateTravelCallPayload(anfield(), image)).toEqual([]);
    expect(validateTravelCallPayload(jordan(), image)).toEqual([]);
  });

  it('must say which of the two it asks for', () => {
    for (const answer of [undefined, 'city' as never])
      expect(codes({ answer })).toEqual(['TRAVEL_CALL_ANSWER_INVALID']);
  });

  it.each([undefined, 'المملكة المتحدة', 'gbr', 'POL'])(
    'refuses the country code %s: not one the map draws as its own',
    (countryIso3) => {
      expect(codes({ countryIso3 })).toEqual([
        'TRAVEL_CALL_COUNTRY_CODE_INVALID',
      ]);
    },
  );

  it('never asks about what the owner has not decided, either way', () => {
    expect(TRAVEL_CALL_NOT_ASKED).toEqual(['PSE', 'IRN', 'TWN']);
    expect(countryCodes({ countryIso3: 'PSE' })).toEqual([
      'TRAVEL_CALL_COUNTRY_NOT_ASKED',
    ]);
    expect(codes({ mapKey: 'east-asia', countryIso3: 'TWN' })).toEqual([
      'TRAVEL_CALL_COUNTRY_NOT_ASKED',
    ]);
  });

  it('needs the name of the sight in a country’s photo, and forbids it', () => {
    for (const sight of [undefined, { ar: ' ' }])
      expect(countryCodes({ sight })).toEqual(['TRAVEL_CALL_SIGHT_REQUIRED']);
    expect(countryCodes({ sight: { ar: 'وادي رم' } })).toEqual([
      'TRAVEL_CALL_SIGHT_NOT_FORBIDDEN',
    ]);
    expect(countryCodes({ sight: { ar: 'خزنة البترا' } })).toEqual([]);
  });

  it('refuses an item with no payload, or another mechanic’s', () => {
    for (const raw of [undefined, { variant: 'ekshifni' } as never])
      expect(validateTravelCallPayload(raw, image).map((i) => i.code)).toEqual([
        'TRAVEL_CALL_PAYLOAD_REQUIRED',
      ]);
  });

  it('needs a photo, not a sound', () => {
    expect(
      validateTravelCallPayload(anfield(), undefined).map((i) => i.code),
    ).toEqual(['TRAVEL_CALL_IMAGE_REQUIRED']);
    expect(codes({}, { ...image, type: ContentMediaType.AUDIO })).toEqual([
      'TRAVEL_CALL_IMAGE_REQUIRED',
    ]);
    expect(codes({}, { ...image, assets: [] })).toEqual([
      'TRAVEL_CALL_IMAGE_REQUIRED',
    ]);
  });

  it('needs a known map, a place name and a country', () => {
    expect(codes({ mapKey: 'oceania' as never })).toEqual([
      'TRAVEL_CALL_MAP_INVALID',
    ]);
    expect(codes({ placeName: { ar: ' ' } })).toEqual([
      'TRAVEL_CALL_PLACE_NAME_REQUIRED',
    ]);
    expect(codes({ country: undefined })).toEqual([
      'TRAVEL_CALL_COUNTRY_REQUIRED',
    ]);
  });

  const word = { label: 'كلمة', forms: ['كلمة'] };
  it.each([2, 6])('refuses %s forbidden words', (count) => {
    expect(codes({ forbidden: Array(count).fill(word) })).toEqual([
      'TRAVEL_CALL_FORBIDDEN_COUNT_INVALID',
    ]);
  });

  it('refuses a forbidden word with nothing to compare', () => {
    expect(
      codes({ forbidden: [word, word, { label: 'بيزا', forms: [] }] }),
    ).toEqual(['TRAVEL_CALL_FORBIDDEN_WORD_INVALID']);
  });

  it.each([2, 4])('refuses %s clues', (count) => {
    expect(codes({ clues: Array(count).fill({ ar: 'أنا هنا' }) })).toEqual([
      'TRAVEL_CALL_CLUE_COUNT_INVALID',
    ]);
  });

  it.each([
    ['a forbidden word', { ar: 'أنا جنب كلمة' }],
    ['a forbidden word with a letter in front', { ar: 'وصلت بالكلمة' }],
    ['the place itself', { ar: 'أنا في انفيلد' }],
    ['a forbidden word in its English text', { ar: 'أنا هنا', en: 'my WORD' }],
  ])('refuses a clue that says %s', (_what, clue) => {
    const said = { label: 'كلمة', forms: ['كلمة', 'word'] };
    expect(
      codes({
        placeName: { ar: 'أنفيلد', en: 'Anfield' },
        forbidden: [said, said, said],
        clues: [{ ar: 'أ' }, clue, { ar: 'ب' }],
      }),
    ).toEqual(['TRAVEL_CALL_CLUE_SAYS_FORBIDDEN']);
  });

  it('refuses an empty clue and a clue with no source', () => {
    expect(codes({ clues: [{ ar: 'أ' }, { ar: '' }, { ar: 'ب' }] })).toEqual([
      'TRAVEL_CALL_CLUE_REQUIRED',
    ]);
    expect(codes({ clueSources: [] })).toEqual([
      'TRAVEL_CALL_CLUE_SOURCE_REQUIRED',
    ]);
  });

  it.each([
    [91, 0],
    [-91, 0],
    [0, 181],
    [0, -181],
    [Number.NaN, 0],
    ['53' as never, 0],
  ])('refuses the position %s, %s', (lat, lng) => {
    expect(codes({ lat, lng })).toEqual(['TRAVEL_CALL_POSITION_INVALID']);
  });

  it('refuses a position with no source', () => {
    for (const positionSource of ['', 'wikidata', undefined])
      expect(codes({ positionSource })).toEqual([
        'TRAVEL_CALL_POSITION_SOURCE_REQUIRED',
      ]);
  });

  it.each<[string, Partial<TravelCallPayload>]>([
    ['the place', { placeName: { ar: 'مكان في إسرائيل' } }],
    ['the country', { country: { ar: 'اسرائيل' } }],
    ['the English country', { country: { ar: 'بلد', en: 'Israel' } }],
    ['a clue', { clues: [{ ar: 'أ' }, { ar: 'ب' }, { ar: 'جنب إسرائيل' }] }],
    [
      'a forbidden word',
      { forbidden: [word, word, { label: 'بلد', forms: ['Israel'] }] },
    ],
  ])('refuses a mention of Israel in %s', (_where, over) => {
    expect(codes(over)).toEqual(['MENTIONS_ISRAEL']);
  });
});
