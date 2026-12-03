import {
  discoveryPhrases,
  markPhrasesWithoutText,
  titleNamesSubject,
} from './media-discovery';

describe('titleNamesSubject', () => {
  it.each([
    ["N'Golo Kanté 2018.jpg", "N'Golo Kanté"],
    ['Bukayo_Saka_(cropped).jpg', 'Bukayo Saka'],
    ['Stamford Bridge - West Stand.jpg', 'Stamford Bridge (stadium)'],
    ['Leicester City FC stadium.jpg', 'Leicester City F.C.'],
    ['تييري هنري 2010.jpg', 'Thierry Henri'],
  ])('%s names %s', (title, subject) => {
    expect(titleNamesSubject(title, [subject, 'تييري هنري'])).toBe(true);
  });

  it.each([
    ['Common foxes in the snow.jpg', 'Leicester City F.C.'],
    ['Leicester Museum painting.jpg', 'Leicester City F.C.'],
    ['Chelsea v Arsenal 2019.jpg', "N'Golo Kanté"],
  ])('%s does not name %s', (title, subject) => {
    expect(titleNamesSubject(title, [subject, undefined])).toBe(false);
  });

  it('never matches an empty subject', () => {
    expect(titleNamesSubject('anything.jpg', ['', 'F.C.'])).toBe(false);
  });
});

/**
 * Most club crests carry the club's name, the leak screen refuses every one
 * that shows it, and the slot dies unresolved — which is what the owner was
 * looking at on 2026-11-30. Providers stop once the limit is filled, so what
 * is asked *first* decides what comes back.
 */
describe('searching for a mark without its owner name on it', () => {
  it('asks the lead phrases before the subject', () => {
    expect(
      discoveryPhrases({
        subject: 'Ajax',
        alternatives: ['أياكس'],
        leadPhrases: markPhrasesWithoutText('Ajax'),
        kind: 'club-or-brand-mark',
      } as never),
    ).toEqual(['Ajax crest icon', 'Ajax emblem symbol only', 'Ajax', 'أياكس']);
  });

  it('keeps the plain subject reachable as the fallback', () => {
    const phrases = discoveryPhrases({
      subject: 'Al Hilal',
      leadPhrases: markPhrasesWithoutText('Al Hilal'),
      kind: 'club-or-brand-mark',
    } as never);
    expect(phrases).toContain('Al Hilal');
    // Few on purpose: a long list would push the subject out of reach.
    expect(phrases.length).toBeLessThanOrEqual(4);
  });

  it('changes nothing when no lead phrases are given', () => {
    expect(
      discoveryPhrases({ subject: 'Ajax', kind: 'person' } as never),
    ).toEqual(['Ajax']);
  });

  it('drops a blank subject rather than searching for a suffix', () => {
    expect(markPhrasesWithoutText('   ')).toEqual([]);
  });
});
