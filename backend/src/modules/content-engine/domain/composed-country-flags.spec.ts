import { createHash } from 'crypto';
import { readdirSync } from 'fs';
import { join } from 'path';
import { SvgRasterizer, isPng } from '../infrastructure/svg-rasterizer';
import { composeBomb } from './composed-bomb';
import {
  composeCountryFlag,
  countryFlagEntityId,
  countryFlagsLeft,
} from './composed-country-flags';
import { COUNTRY_FLAG_CARDS } from './country-flag-cards.data';
import { findFlagDirectory } from './country-flags';

const SCOPES = [...new Set(COUNTRY_FLAG_CARDS.map((card) => card.scope))];
const flagsOf = (scopeKey: string) =>
  COUNTRY_FLAG_CARDS.filter((card) => card.scope === scopeKey);
/** One batch over a Scope's flags, a slot for each. */
const batch = (
  scopeKey: string,
  usedEntityIds: string[] = [],
  slots = flagsOf(scopeKey).length,
) =>
  Array.from({ length: slots }, (_, ordinal) =>
    composeCountryFlag(`job:${ordinal}`, scopeKey, undefined, {
      seed: 'job',
      ordinal,
      usedEntityIds,
    })!,
  );

/**
 * «علم الدولة» (عالم الدول, 2026-12-24): one whole flag, and its country is
 * the answer. The flags and their names come from the owner's reviewed list.
 */
describe('علم الدولة, drawn from the flag files', () => {
  it('draws every flag of every Scope', async () => {
    const drawn = SCOPES.flatMap((scope) => batch(scope));
    expect(drawn).toHaveLength(83);
    expect(new Set(drawn.map((item) => item.answerKey)).size).toBe(83);

    const rasterizer = new SvgRasterizer();
    const pictures = new Set<string>();
    for (const item of drawn) {
      expect(item.svg).toMatch(/<rect [^>]*data-part="border"/);
      // Its ids are its own, and each one it points at is there.
      const ids = [...item.svg.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
      const used = [...item.svg.matchAll(/(?:url\(#|href="#)([^)"]+)/g)].map(
        ([, id]) => id,
      );
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.filter((id) => !id.startsWith(`${item.answerKey}-`))).toEqual(
        [],
      );
      expect(used.filter((id) => !ids.includes(id))).toEqual([]);
      // Nothing else in the file is touched: `marker-mid="url(#…)"` ends in
      // `id="` too, and the American flag lost its stars to that.
      const touched = item.svg.split(`${item.answerKey}-`).slice(0, -1);
      expect(
        touched.filter((before) => !/( id="|url\(#|href="#)$/.test(before)),
      ).toEqual([]);
      const png = await rasterizer.toPng(item.svg);
      expect(isPng(png)).toBe(true);
      pictures.add(createHash('sha256').update(png).digest('hex'));
    }
    // No two alike, so none came out empty.
    expect(pictures.size).toBe(83);
  }, 120_000);

  it('writes nothing on the picture, and names no country beside it', () => {
    for (const item of SCOPES.flatMap((scope) => batch(scope))) {
      expect(item.svg).not.toMatch(/<(text|title|desc)\b/);
      expect(item.altText).toBe('علم دولة');
      expect(item.prompt).toBe('علم أي دولة؟');
    }
  });

  it('never offers a banned flag', () => {
    const banned = 'sa iq ir bn af va bi si mz py bo td ro ni sv'.split(' ');
    const files = readdirSync(join(findFlagDirectory()!, '4x3'))
      .filter((name) => name.endsWith('.svg'))
      .map((name) => name.replace('.svg', ''));
    const cards = COUNTRY_FLAG_CARDS.map((card) => card.iso2);
    expect(cards.filter((code) => banned.includes(code))).toEqual([]);
    // Only the flags in use are kept, so no other can ever be drawn.
    expect(files.sort()).toEqual([...cards].sort());
  });

  it('asks a flag once in a batch', () => {
    const drawn = batch('arab-countries');
    expect(drawn).toHaveLength(17);
    expect(new Set(drawn.map((item) => item.answerKey)).size).toBe(17);
  });

  it('asks first what the library does not hold', () => {
    const held = flagsOf('north-america').slice(0, 4).map(countryFlagEntityId);
    const left = flagsOf('north-america')
      .slice(4)
      .map((card) => `flag-${card.iso2}`);
    expect(countryFlagsLeft('north-america', new Set(held))).toBe(2);
    expect(
      batch('north-america', held, 2)
        .map((item) => item.answerKey)
        .sort(),
    ).toEqual(left.sort());
    // Past the last one a flag comes again, for the duplicate check to refuse.
    expect(batch('north-america', held, 3)[2]).not.toBeNull();
  });

  it('declines in a Scope with no flags', () => {
    expect(composeCountryFlag('seed', 'saudi-league')).toBeNull();
    expect(composeCountryFlag('seed')).toBeNull();
    expect(() =>
      composeBomb('country-flag', 'seed', 'whole-flag', {
        scopeKey: 'saudi-league',
      }),
    ).toThrow(/country-flag has no flag/);
  });

  it('accepts موناكو for إندونيسيا', () => {
    const indonesia = batch('east-asia').find(
      (item) => item.answerKey === 'flag-id',
    )!;
    expect(indonesia.acceptedAnswers).toEqual(
      expect.arrayContaining(['إندونيسيا', 'موناكو']),
    );
    expect(indonesia.factualClaim).toBe('هذا علم إندونيسيا');
  });
});
