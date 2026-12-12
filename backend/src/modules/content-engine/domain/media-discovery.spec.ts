import {
  discoveryPhrases,
  markPhrasesWithoutText,
  plainSubjectPhrases,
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

  it.each([
    ['Grand Theft Auto IV cover.jpg', 'Grand Theft Auto V'],
    ['Grand Theft Auto logo.svg', 'GTA V'],
    ['Grand Theft Auto 3 box.jpg', 'Grand Theft Auto 4'],
  ])('%s does not name the sequel %s', (title, subject) => {
    expect(titleNamesSubject(title, [subject])).toBe(false);
  });

  it.each([
    ['Grand Theft Auto V logo.svg', 'Grand Theft Auto V'],
    ['قراند ٣.jpg', 'قراند 3'],
    // A person's initial is not asked of the file's name.
    ['Virgil van Dijk 2019.jpg', 'V. van Dijk'],
    ['Smith at Wembley.jpg', 'J. Smith'],
  ])('%s still names %s', (title, subject) => {
    expect(titleNamesSubject(title, [subject])).toBe(true);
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

/**
 * Animals/wild round 2: Commons and Wikidata found nothing because the
 * subject was a framed description («Giraffe standing, whole body in frame»)
 * that only matched the OCR text of scanned books. The plain head of the
 * description is searched as well.
 */
describe('plainSubjectPhrases', () => {
  it.each([
    [
      'Grey wolf howling in snow, whole body in frame',
      ['Grey wolf howling in snow', 'Grey wolf howling'],
    ],
    ['Giraffe standing, whole body in frame', ['Giraffe standing']],
    ['Giant panda eye patch close-up', []],
    [
      'Red kangaroo jumping on grass - full body',
      ['Red kangaroo jumping on grass', 'Red kangaroo jumping'],
    ],
    [
      'Plains zebra stripes filling the frame; daylight',
      ['Plains zebra stripes'],
    ],
    ['Lion full body in frame', ['Lion']],
  ])('reads «%s» as %j', (subject, phrases) => {
    expect(plainSubjectPhrases(subject)).toEqual(phrases);
  });

  it('adds nothing for a plain name, so other Worlds search as before', () => {
    for (const subject of ['Hippopotamus', 'Leicester City crest', 'Kratos'])
      expect(plainSubjectPhrases(subject)).toEqual([]);
  });
});
