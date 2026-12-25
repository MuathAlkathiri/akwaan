import { readFileSync } from 'fs';
import { resolve } from 'path';
import type { FamilyVariant } from './canonical-family.types';
import { familyBankEntityId, planFamilyBank } from './family-bank';
import { familyRoomLeft } from './family-room-left';
import { firstNoteSongsOf } from './first-note-songs';
import {
  planSourcedNumberItem,
  SOURCED_NUMBER_FAMILIES,
  sourcedDatasetPolicy,
  sourcedNumberEntityId,
  sourcedNumberFamilyOf,
  usableSourcedRecords,
  type SourcedNumberRecord,
} from './sourced-numbers';

const template = (key: string, over = {}): FamilyVariant =>
  ({ key, name: key, brief: key, ...over }) as FamilyVariant;

// Template `v` has 3 entries; `w` has 2 and takes the given state.
const family = (w = {}, v = {}) => ({
  familyKey: 'f',
  variants: [template('v', v), template('w', w)],
  bank: ['v1', 'v2', 'v3', 'w1', 'w2'].map((key) => ({
    key,
    variant: key[0],
    brief: key,
  })),
});
const withTemplate = (f: ReturnType<typeof family>, key: string) => ({
  ...f,
  variants: [...f.variants, template(key)],
});
const bankClosedTo = (mechanicKey: string) =>
  family({ pausedFor: [mechanicKey] }, { pausedFor: [mechanicKey] });

const left = (
  f: Parameters<typeof familyRoomLeft>[0]['family'],
  used: string[] = [],
) =>
  familyRoomLeft({
    family: f,
    mechanicKey: 'closest',
    scopeKey: 's',
    used: new Set(used),
  });

describe('familyRoomLeft, a family with a bank', () => {
  it('is the open part of the bank, minus what was used', () => {
    expect(left(family())).toEqual({ total: 5 });
    expect(left(family(), [familyBankEntityId('f', 'v1')])).toEqual({
      total: 4,
    });
    expect(left(family({ status: 'paused' }))).toEqual({ total: 3 });
    expect(left(family({ pausedFor: ['closest'] }))).toEqual({ total: 3 });
  });

  it('is bounded by its bank even when an open template has no entry of its own', () => {
    expect(left(withTemplate(family(), 'x'))).toEqual({ total: 5 });
  });

  it('has no number for a family the model writes', () => {
    expect(left({ familyKey: 'f', variants: [] })).toBeNull();
    // Every banked template is closed to this challenge and `x` is open to
    // it: the family's other home (D-114).
    expect(left(withTemplate(bankClosedTo('closest'), 'x'))).toBeNull();
  });

  it('counts the flags of a Scope, which are a fixed list too', () => {
    const flags = (used: string[], scopeKey = 'north-america') =>
      familyRoomLeft({
        family: { familyKey: 'country-flag', variants: [] },
        mechanicKey: 'bomb',
        scopeKey,
        used: new Set(used),
      });
    expect(flags([])).toEqual({ total: 6 });
    expect(flags(['composed:bomb:flag-us'])).toEqual({ total: 5 });
    expect(flags([], 'saudi-league')).toEqual({ total: 0 });
  });

  it('is exactly what a fresh draw can serve', () => {
    const used = new Set([familyBankEntityId('f', 'w1')]);
    const f = withTemplate(family(), 'x');
    const { total } = left(f, [...used])!;
    const draw = (slots: number) =>
      planFamilyBank({
        families: [f],
        slots: Array.from({ length: slots }, (_, i) => ({
          familyKey: 'f',
          variantKey: f.variants[i % f.variants.length].key,
        })),
        seed: 'job',
        mechanicKey: 'closest',
        used,
        freshOnly: true,
      });
    expect(draw(total).unplanned).toEqual([]);
    expect(draw(total + 1).unplanned).toHaveLength(1);
  });
});

describe('familyRoomLeft, a family of verified numbers', () => {
  const gta = sourcedNumberFamilyOf('gta', 'gameplay-numbers', 'closest')!;
  const record = (metric: string, subject_en: string): SourcedNumberRecord => ({
    game: 'GTA Online',
    subject_en,
    metric,
    value: 5,
    sources: [],
    confidence: 'verified',
  });
  const prices = ['Coquette', 'Pariah', 'Zentorno'].map((name) =>
    record('store_price', name),
  );
  const stars = record('max_wanted_stars', 'wanted level');
  const numbers = (
    used: SourcedNumberRecord[],
    variants = [template('vehicle-price'), template('world-measure')],
  ) =>
    familyRoomLeft({
      family: { familyKey: 'gameplay-numbers', variants },
      mechanicKey: 'closest',
      scopeKey: 'gta',
      used: new Set(used.map((row) => sourcedNumberEntityId(gta, row))),
      sourcedRecords: () => [...prices, stars],
    });

  it('counts them by template', () => {
    expect(numbers([])).toEqual({
      total: 4,
      byVariant: { 'vehicle-price': 3, 'world-measure': 1 },
    });
    expect(numbers([prices[0]])).toEqual({
      total: 3,
      byVariant: { 'vehicle-price': 2, 'world-measure': 1 },
    });
  });

  it('leaves out a paused template, and counts a record two templates share once', () => {
    expect(
      numbers(
        [],
        [
          template('vehicle-price'),
          // Not in the dataset's list: it reads the default template's metric.
          template('car-cost'),
          template('world-measure', { status: 'paused' }),
        ],
      ),
    ).toEqual({ total: 3, byVariant: { 'vehicle-price': 3, 'car-cost': 3 } });
  });

  it('has no number when the records cannot be read', () => {
    expect(
      familyRoomLeft({
        family: { familyKey: 'gameplay-numbers', variants: [] },
        mechanicKey: 'closest',
        scopeKey: 'gta',
        used: new Set(),
      }),
    ).toBeNull();
  });

  it('counts what the run can really draw, dataset by dataset', () => {
    const root = resolve(__dirname, '../../../../..');
    for (const source of SOURCED_NUMBER_FAMILIES) {
      const records = usableSourcedRecords(
        JSON.parse(
          readFileSync(resolve(root, source.datasetPath), 'utf8'),
        ) as unknown,
        sourcedDatasetPolicy(source.datasetPath),
      );
      const drawable = Object.fromEntries(
        Object.keys(source.variants).map((variantKey) => {
          const taken = new Set<string>();
          while (
            planSourcedNumberItem({
              family: source,
              variantKey,
              records,
              seed: String(taken.size),
              taken,
            })
          );
          return [variantKey, taken.size];
        }),
      );
      expect(
        familyRoomLeft({
          family: {
            familyKey: source.familyKey,
            variants: Object.keys(source.variants).map((key) => template(key)),
          },
          mechanicKey: source.mechanicKey,
          scopeKey: source.scopeKey,
          used: new Set(),
          sourcedRecords: () => records,
        })?.byVariant,
      ).toEqual(drawable);
    }
  });
});

describe('familyRoomLeft, من أول نغمة', () => {
  const songs = (
    scopeKey: string,
    used: string[] = [],
    mechanicKey = 'first-note',
  ) =>
    familyRoomLeft({
      family: {
        familyKey: 'song-opening',
        variants: [template('icon-artist')],
      },
      mechanicKey,
      scopeKey,
      used: new Set(used),
    });
  const pins = firstNoteSongsOf('zaman-al-tayyibin')!.songs.map(
    (song) => `itunes:track:${song.trackId}`,
  );

  it('is the unasked pins, where pins are all the Scope has', () => {
    expect(songs('zaman-al-tayyibin')).toEqual({ total: pins.length });
    expect(songs('zaman-al-tayyibin', pins.slice(2))).toEqual({ total: 2 });
    expect(songs('zaman-al-tayyibin', pins)).toEqual({ total: 0 });
  });

  it('is not bounded where the store adds songs, or for another challenge', () => {
    expect(songs('iraqi-music')).toBeNull();
    expect(songs('zaman-al-tayyibin', [], 'closest')).toBeNull();
    expect(songs('spacetoon')).toBeNull();
  });
});
