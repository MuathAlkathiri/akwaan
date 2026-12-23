import {
  characterPoints,
  distanceKm,
  travellerPoints,
  validateTravelCallPayload,
} from './travel-call-content.policy';
import {
  TRAVEL_CALL_DISTANCES_KM,
  TRAVEL_CALL_MAP_KEYS,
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
  placeName: { ar: 'ملعب أنفيلد', en: 'Anfield' },
  country: { ar: 'إنجلترا', en: 'England' },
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

const codes = (
  over: Partial<TravelCallPayload>,
  media: ContentItemMedia | undefined = image,
) => validateTravelCallPayload(anfield(over), media).map((i) => i.code);

describe('travel-call points', () => {
  it.each(TRAVEL_CALL_MAP_KEYS)(
    '%s pays 3, 2, 1, 0 at its boundaries',
    (key) => {
      const [a, b, c] = TRAVEL_CALL_DISTANCES_KM[key];
      expect(
        [a, a + 0.1, b, b + 0.1, c, c + 0.1].map((km) =>
          travellerPoints(key, km),
        ),
      ).toEqual([3, 2, 2, 1, 1, 0]);
    },
  );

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
    expect(
      [0, 1, 2].map((i) =>
        characterPoints('western-europe', 500, i as 0 | 1 | 2),
      ),
    ).toEqual([3, 2, 1]);
    expect(characterPoints('western-europe', 501, 0)).toBe(0);
  });
});

describe('validateTravelCallPayload', () => {
  it('accepts a complete place', () => {
    expect(validateTravelCallPayload(anfield(), image)).toEqual([]);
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
