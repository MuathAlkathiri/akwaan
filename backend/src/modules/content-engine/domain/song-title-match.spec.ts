import {
  agreedYear,
  closeSongTitle,
  confirmedArabicTitle,
  creditsSeveral,
  foldedTitle,
  parseChartRows,
  sameSongTitle,
  songDropReason,
} from './song-title-match';

/** The examples of `ai/scripts/test_find_chart_songs.py`. */
describe('song titles across scripts', () => {
  it('folds Arabic spelling', () => {
    expect(foldedTitle('أعوف الدنيا')).toBe(foldedTitle('اعوف الدنيا'));
    expect(foldedTitle('شلون بية')).toBe(foldedTitle('شلون بيه'));
  });

  it.each([
    ['El Omr Rah', 'العمر راح'],
    ['Almahzala', 'المهزلة'],
    ['Nsany', 'نساني'],
    ['Haram Aliek', 'حرام عليك'],
    ['El Thorouf', 'الظروف'],
    ['Yeshbahak Galbi', 'يشبهك قلبي'],
  ])('%s is %s', (one, other) => {
    expect(sameSongTitle(one, other)).toBe(true);
    expect(sameSongTitle(other, one)).toBe(true);
  });

  it.each([
    ['Mukhtanak', 'مخنوق'],
    ['Momken', 'Aam Jen'],
    ['ويلي', 'لو'],
    ['Wely', 'وعد مني'],
    ['Haram', 'حرام عليك'],
    ['Bye Bye', 'اعوف الدنيا'],
    ['', ''],
  ])('%s is not %s', (one, other) => {
    expect(sameSongTitle(one, other)).toBe(false);
  });

  it('measures close titles as the script does', () => {
    // Python: ratio 0.857 and 0.0.
    expect(closeSongTitle('Eftany', 'عفتني')).toBe(true);
    expect(closeSongTitle('Bye Bye', 'اعوف الدنيا')).toBe(false);
  });
});

describe('songs never taken', () => {
  it.each([
    'Shaf Rohha (remix Dj Knare )',
    'Mini Mix',
    'Kalby - Live',
    'ترك الروح - بطيئ',
    'نساني مسرع',
    'Taal Sped Up',
    'Jalsat Wanasah',
  ])('%s is another version', (title) => {
    expect(songDropReason(title)).toBe('version');
  });

  it.each([
    'يا وطن طاهر ترابك',
    'لطمية يا حسين',
    'عظيمة يابلادي',
    'مدد يا رسول الله',
    'انا الجندي',
    'تل أبيب',
  ])('%s is a subject we leave', (title) => {
    expect(songDropReason(title)).toBe('subject');
  });

  it('drops long titles and keeps ordinary ones', () => {
    expect(songDropReason('اغنية طويلة جدا ما احد يقدر يكتبها كلها')).toBe(
      'hard',
    );
    for (const title of ['El Omr Rah - Original', 'عفتني', 'Feelings'])
      expect(songDropReason(title)).toBeNull();
  });
});

describe('what the sources say', () => {
  it('reads the chart page', () => {
    const page = `<td class="text mp"><div><a href="../artist/a1.html">A &amp; B</a> - <a href="../track/x9.html">It&#39;s</a></div></td>
<td>1,248</td>
<td>618</td>
<td>3</td><td class="np mini text">(x216)</td>`;
    expect(parseChartRows(page)).toEqual([
      { artist: 'A & B', title: "It's", days: 1248, peak: 3 },
    ]);
  });

  it('confirms a year only where two sources agree', () => {
    expect(agreedYear([2024, 2021], 2021)).toEqual({
      earliest: 2021,
      confirmed: true,
    });
    expect(agreedYear([2024], 2023).confirmed).toBe(true);
    expect(agreedYear([2024], 2015)).toEqual({
      earliest: 2015,
      confirmed: false,
    });
    expect(agreedYear([2024], null).confirmed).toBe(false);
  });

  it('takes an Arabic title from the chart, or a store title that agrees', () => {
    expect(
      confirmedArabicTitle({
        chart: ['Eftny', 'عفتني'],
        storeLatin: 'Eftny',
        storeArabic: 'عفتنى',
      }),
    ).toEqual({ title: 'عفتني', source: 'chart' });
    expect(
      confirmedArabicTitle({
        chart: [],
        storeLatin: 'Eftny',
        storeArabic: 'زعلان',
      }),
    ).toBeNull();
  });

  it('tells a duet from one singer', () => {
    expect(creditsSeveral('Ayed')).toBe(false);
    expect(creditsSeveral('Aseel Hameem & Ayed')).toBe(true);
  });
});
