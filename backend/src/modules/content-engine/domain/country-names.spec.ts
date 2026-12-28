import { countriesIn, countryName, countryOf } from './country-names';

describe('the country a page names', () => {
  it.each([
    ['سويدية', 'se'],
    ['السويد', 'se'],
    ['a Swedish multinational', 'se'],
    ['شركة أمريكية', 'us'],
    ['الولايات المتحدة', 'us'],
    ['U.S.', 'us'],
    ['South Korea', 'kr'],
    ['والإيطالية', 'it'],
    ['جنوب أفريقيا', 'za'],
  ])('«%s» is %s', (text, iso2) => {
    expect(countryOf(text)).toBe(iso2);
    expect(countryName(iso2)).toBeTruthy();
  });

  it('is not guessed: none, or two', () => {
    expect(countryOf('Atlantis')).toBeNull();
    expect(countryOf('British-Dutch')).toBeNull();
    expect(countriesIn('British-Dutch').sort()).toEqual(['gb', 'nl']);
  });

  it('does not read a country inside another word', () => {
    expect(countriesIn('التركيز على الجودة')).toEqual([]);
  });
});
