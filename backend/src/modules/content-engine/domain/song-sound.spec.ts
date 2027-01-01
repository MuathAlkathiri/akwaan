import {
  bySinger,
  leastPlayed,
  SONG_SOUND_FAMILIES,
  SONG_SOUND_FAMILY_KEYS,
  SONG_SOUND_GAP_SECONDS,
  SONG_SOUND_MAX_SECONDS,
  answerPlaces,
  fillOthers,
  isSongSoundSlot,
  openSubjects,
  othersFit,
  pickPrompt,
  readPicks,
  songPhraseIssues,
  songSetKey,
  songSoundEntityId,
  songSoundQuestion,
  songSoundTags,
  songsFor,
  titleKeysOf,
  viewSlider,
  type PoolSong,
  type SingerSpread,
  type SongUses,
  type SongPhraseCount,
  type SongSoundFamilyKey,
  type SongSoundPlan,
} from './song-sound';
import { SONG_SOUND_ENTITY_PREFIX } from './content-identity.policy';
import { SONG_PHRASE_COUNTS } from './song-phrase-counts.data';

const song = (n: number, over: Partial<PoolSong> = {}): PoolSong => ({
  id: String(n),
  trackId: n,
  artistId: 100 + n,
  title: `أغنية ${n}`,
  titleKeys: titleKeysOf([`أغنية ${n}`]),
  singer: `فنان ${n}`,
  year: 1990 + n,
  yearSource: 'ويكيبيديا (https://ar.wikipedia.org/wiki/x)',
  flags: {
    openingGivesTitle: false,
    coverOrRemake: false,
    moreThanOneSinger: false,
  },
  openingHeard: true,
  startsAtTheStart: true,
  kind: 'song',
  source: 'library',
  ...over,
});
const cover = (
  n: number,
  original: string,
  over: Partial<NonNullable<PoolSong['cover']>> = {},
) =>
  song(n, {
    singer: original,
    artistId: 7,
    source: 'cover',
    cover: {
      voice: 'صوت',
      source: { name: 'صفحة', url: `https://example.org/${n}` },
      ...over,
    },
  });
const flagged = (n: number, flag: keyof PoolSong['flags']) =>
  song(n, { flags: { ...song(n).flags, [flag]: true } });
const range = (from: number, to: number) =>
  Array.from({ length: to - from + 1 }, (_, at) => song(from + at));
const open = (
  familyKey: SongSoundFamilyKey,
  pool: PoolSong[],
  used: string[] = [],
  phrases?: SongPhraseCount[],
) =>
  openSubjects(familyKey, pool, {
    used: new Set(used),
    seed: 's',
    thisYear: 2026,
    phrases,
  });
const plan = (
  familyKey: SongSoundFamilyKey,
  over: Partial<SongSoundPlan> = {},
): SongSoundPlan => {
  const subject = over.subject ?? [song(1)];
  return {
    familyKey,
    entityId: songSoundEntityId(familyKey, subject),
    subject,
    others: [song(2), song(3), song(4)],
    answerPlace: 2,
    chosenBy: 'engine',
    ...over,
  };
};
const heard = (one: SongSoundPlan) =>
  songSoundQuestion(one).sound.parts.map(({ id }) => id);

describe('what each family asks', () => {
  it('«وين الأغنية؟» plays four openings and hides the named one', () => {
    const question = songSoundQuestion(plan('where-is-the-song'));
    expect(question.promptAr).toBe('أي مقطع مقدمة أغنية 1؟');
    expect(question.options!.map(({ label }) => label)).toEqual([
      'المقطع الأول',
      'المقطع الثاني',
      'المقطع الثالث',
      'المقطع الرابع',
    ]);
    expect(question.correctOptionId).toBe('c');
    expect(question.sound.recipe).toBe('sequence');
    expect(question.sound.parts[2].id).toBe('1');
    expect(new Set(heard(plan('where-is-the-song'))).size).toBe(4);
  });

  it('calls the clips openings only when every one of them is', () => {
    const inside = plan('where-is-the-song', {
      others: [song(2), song(3), song(4, { startsAtTheStart: false })],
    });
    expect(songSoundQuestion(inside).promptAr).toBe('أي مقطع من أغنية 1؟');
  });

  it('«الأغاني المخلوطة» plays the three wrong names and never the answer', () => {
    const question = songSoundQuestion(plan('mixed-songs'));
    expect(question.promptAr).toBe('ثلاث أغاني مخلوطة، أي وحدة ما اشتغلت؟');
    expect(question.sound.recipe).toBe('overlay');
    expect(heard(plan('mixed-songs')).sort()).toEqual(['2', '3', '4']);
    expect(question.options![2].label).toBe('أغنية 1');
    expect(question.correctOptionId).toBe('c');
  });

  it('«بالمقلوب» plays only the answer, backwards', () => {
    const question = songSoundQuestion(plan('song-in-reverse'));
    expect(question.promptAr).toBe('وش هالأغنية بالمقلوب؟');
    expect(question.sound).toMatchObject({ recipe: 'reverse' });
    expect(heard(plan('song-in-reverse'))).toEqual(['1']);
    expect(question.options![2].label).toBe('أغنية 1');
  });

  it('«أي وحدة الأقدم؟» states the year of all four for the reviewer', () => {
    const question = songSoundQuestion(plan('oldest-by-ear'));
    expect(question.promptAr).toBe('أي وحدة الأقدم؟');
    expect(question.sound.parts[2].id).toBe('1');
    expect(question.claims).toHaveLength(4);
    expect(question.claims.join()).toContain('1991');
  });

  it('«الدخيل» answers with the song of another, and names all four', () => {
    const question = songSoundQuestion(
      plan('odd-singer-out', {
        subject: [1, 2, 3].map((n) => cover(n, 'عبده')),
        others: [cover(9, 'طلال', { startSeconds: 4, check: 'اسمع البداية' })],
      }),
    );
    expect(question.promptAr).toBe('أي أغنية أصلها لفنان ثاني؟');
    expect(question.correctOptionId).toBe('c');
    expect(question.sound.parts[2]).toMatchObject({
      id: '9',
      singer: 'طلال، بصوت صوت',
      startSeconds: 4,
    });
    expect(question.revealNotes).toHaveLength(4);
    expect(question.revealNotes![2]).toBe('المقطع الثالث: أغنية 9 — طلال');
    expect(question.claims[2]).toContain('https://example.org/9');
    expect(question.answerNote).toContain('اسمع البداية');
    // Neither the question nor its choices say whose song is whose.
    const seen = question.options!.map(({ label }) => label).join();
    expect(question.promptAr + seen).not.toMatch(/عبده|طلال|صوت/);
  });

  it('«متى نزلت؟» puts the year on a calendar with no unit', () => {
    expect(
      songSoundQuestion(
        plan('release-year', { others: [], year: { min: 1980, max: 2026 } }),
      ),
    ).toMatchObject({
      promptAr: 'بأي سنة نزلت؟',
      correctValue: 1991,
      slider: { min: 1980, max: 2026, step: 1, displayFormat: 'calendar-year' },
    });
  });

  it('«كم مشاهدة؟» shows the day the number was read', () => {
    const question = songSoundQuestion(
      plan('view-count', {
        others: [],
        views: {
          videoId: 'abcdefghijk',
          videoTitle: 'الرسمي',
          channel: 'c',
          views: 73_400_000,
          readOn: '2026-12-29',
        },
      }),
    );
    expect(question.promptAr).toBe(
      'كم مليون مشاهدة على يوتيوب، بتاريخ 29 ديسمبر 2026؟',
    );
    expect(question.correctValue).toBe(73);
    expect(question.slider).toMatchObject({ min: 0, max: 200, unit: 'مليون' });
  });

  it('«كم مرة قالها؟» quotes a few words and their source', () => {
    const phrase: SongPhraseCount = {
      scopeKey: 'x',
      trackId: 1,
      phrase: 'يا ليل',
      count: 14,
      source: { name: 'صفحة', url: 'https://example.com/a' },
      checkedBy: 'المالك',
      checkedOn: '2026-12-29',
    };
    expect(
      songSoundQuestion(plan('phrase-count', { others: [], phrase })),
    ).toMatchObject({
      promptAr: 'كم مرة يتكرر «يا ليل» في الأغنية؟',
      correctValue: 14,
      slider: { max: 20, unit: 'مرة' },
    });
    expect(songPhraseIssues(phrase)).toEqual([]);
    expect(
      songPhraseIssues({ ...phrase, phrase: 'سطر كامل من كلمات الأغنية هنا' }),
    ).not.toEqual([]);
    expect(
      songPhraseIssues({ ...phrase, source: { name: '', url: '' } }),
    ).not.toEqual([]);
    expect(open('phrase-count', [song(1), song(2)], [], [phrase])).toHaveLength(
      1,
    );
    expect(open('phrase-count', [song(1)], [], [])).toEqual([]);
    expect(SONG_PHRASE_COUNTS.flatMap(songPhraseIssues)).toEqual([]);
  });

  it('calls a theme a theme and a sheila a sheila', () => {
    const of = (kind: PoolSong['kind']) =>
      plan('mixed-songs', {
        subject: [song(1, { kind })],
        others: [2, 3, 4].map((n) => song(n, { kind })),
      });
    expect(songSoundQuestion(of('theme')).promptAr).toBe(
      'ثلاث شارات مخلوطة، أي وحدة ما اشتغلت؟',
    );
    expect(songSoundQuestion(of('sheila')).promptAr).toBe(
      'ثلاث شيلات مخلوطة، أي وحدة ما اشتغلت؟',
    );
  });

  it('never plays longer than fifteen seconds', () => {
    for (const { recipe, partSeconds } of Object.values(SONG_SOUND_FAMILIES)) {
      const seconds =
        recipe === 'sequence'
          ? partSeconds * 4 + SONG_SOUND_GAP_SECONDS * 3
          : partSeconds;
      expect(seconds).toBeLessThanOrEqual(SONG_SOUND_MAX_SECONDS);
    }
  });
});

describe('where the answer stands', () => {
  it('is spread evenly over every four questions', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const places = answerPlaces(seed, 40);
      for (let at = 0; at < 40; at += 4)
        expect(places.slice(at, at + 4).sort()).toEqual([0, 1, 2, 3]);
    }
  });

  it('is the place its option and its clip have, wherever it is', () => {
    for (const answerPlace of [0, 1, 2, 3]) {
      const question = songSoundQuestion(
        plan('oldest-by-ear', { answerPlace }),
      );
      expect(question.sound.parts[answerPlace].id).toBe('1');
      expect(question.correctOptionId).toBe('abcd'[answerPlace]);
      expect(question.options![answerPlace].why).toBeUndefined();
      expect(question.options!.filter(({ why }) => why)).toHaveLength(3);
    }
  });

  it('is not told by the tags', () => {
    expect(
      songSoundTags(plan('oldest-by-ear', { subject: [song(9)] })),
    ).toEqual(['song:2', 'song:3', 'song:4', 'song:9']);
  });
});

describe('no song comes again while another has not been played', () => {
  const uses = new Map([
    ['1', 2],
    ['2', 1],
  ]);
  const first = (familyKey: SongSoundFamilyKey, pool: PoolSong[]) =>
    openSubjects(familyKey, pool, {
      used: new Set(),
      seed: 's',
      thisYear: 2026,
      uses,
    }).map(([subject]) => subject.id);

  it('asks the unplayed first, the best known of them before the rest', () => {
    const pool = [
      song(1),
      song(2),
      song(3, { fame: 0.1 }),
      song(4, { fame: 0.9 }),
      song(5, { fame: 0.5 }),
    ];
    expect(first('mixed-songs', pool)).toEqual(['4', '5', '3', '2', '1']);
  });

  it('asks «وين الأغنية؟» of an opening a person heard, when it can', () => {
    const pool = [
      song(1),
      song(3, { openingHeard: false }),
      song(4, { fame: 0.1 }),
      song(5, { fame: 0.2 }),
    ];
    expect(first('where-is-the-song', pool)).toEqual(['5', '4', '3', '1']);
  });

  it('puts the least played beside the answer', () => {
    const others = fillOthers('mixed-songs', [song(9)], range(1, 5), 's', uses);
    expect(others?.map(({ id }) => id).sort()).toEqual(['3', '4', '5']);
  });

  it('offers whole rounds of the least played, never fewer than asked', () => {
    const ids = (enough: number) =>
      leastPlayed(range(1, 5), uses, enough)
        .map(({ id }) => id)
        .sort();
    expect(ids(2)).toEqual(['3', '4', '5']);
    expect(ids(4)).toEqual(['2', '3', '4', '5']);
    expect(ids(9)).toEqual(['1', '2', '3', '4', '5']);
  });
});

describe('which songs may be asked', () => {
  const ids = (familyKey: SongSoundFamilyKey, pool: PoolSong[]) =>
    songsFor(familyKey, pool, { thisYear: 2026 }).map(({ id }) => id);

  it('leaves out an opening that sings the title', () => {
    expect(
      ids('where-is-the-song', [
        song(1),
        flagged(2, 'openingGivesTitle'),
        song(3, { openingHeard: false }),
      ]),
    ).toEqual(['1', '3']);
  });

  it('takes «الدخيل» from the covers alone, and covers out of the years', () => {
    const pool = [
      song(1),
      flagged(2, 'coverOrRemake'),
      flagged(3, 'moreThanOneSinger'),
      song(4, { artistId: null }),
      song(5, { year: null }),
    ];
    expect(ids('odd-singer-out', pool)).toEqual([]);
    expect(
      songsFor('odd-singer-out', pool, {
        thisYear: 2026,
        covers: [cover(8, 'عبده')],
      }).map(({ id }) => id),
    ).toEqual(['8']);
    expect(ids('oldest-by-ear', pool)).toEqual(['1', '3', '4']);
  });

  it('needs four confirmed years and no tie for the oldest', () => {
    expect(open('oldest-by-ear', range(1, 3))).toEqual([]);
    expect(open('oldest-by-ear', range(1, 4)).map(([{ id }]) => id)).toEqual([
      '1',
    ]);
    const tied = [song(1), song(2, { year: 1991 }), song(3), song(4)];
    expect(open('oldest-by-ear', tied)).toEqual([]);
    expect(
      othersFit(
        'oldest-by-ear',
        [song(1)],
        [song(2, { year: 1991 }), song(3), song(4)],
      ),
    ).toBe(false);
  });

  describe('the threes of «الدخيل»', () => {
    const trios = (
      covers: PoolSong[],
      over: { used?: string[]; uses?: SongUses } = {},
    ) =>
      openSubjects('odd-singer-out', [], {
        used: new Set(over.used),
        uses: over.uses,
        seed: 'seed',
        thisYear: 2026,
        covers,
      }).map((trio) => trio.map(({ id }) => id));
    const own = [1, 2, 3, 4, 5, 6].map((n) => cover(n, 'عبده'));

    it('need a song of another original singer', () => {
      expect(trios(own)).toEqual([]);
      expect(trios([...own.slice(0, 2), cover(9, 'طلال')])).toEqual([]);
      expect(trios([...own, cover(9, 'طلال')]).length).toBeGreaterThan(0);
    });

    it('use a song again, but never two songs together twice', () => {
      const all = trios([...own, cover(9, 'طلال')]);
      // Six songs make more threes than two apart would.
      expect(all.length).toBeGreaterThanOrEqual(2);
      const pairs = all.flatMap(([a, b, c]) =>
        [
          [a, b],
          [a, c],
          [b, c],
        ].map((pair) => pair.sort().join()),
      );
      expect(new Set(pairs).size).toBe(pairs.length);
    });

    it('leave out what was asked, and start with the least played', () => {
      const covers = [...own, cover(9, 'طلال')];
      const [first] = trios(covers);
      const spent = `${SONG_SOUND_ENTITY_PREFIX}odd-singer-out:${first.join('+')}`;
      for (const trio of trios(covers, { used: [spent] }))
        expect(trio.filter((id) => first.includes(id)).length).toBeLessThan(2);
      const uses: SongUses = new Map([1, 2, 3].map((n) => [String(n), 1]));
      expect(trios(covers, { uses })[0].sort()).toEqual(['4', '5', '6']);
    });

    it('stay in one voice', () => {
      const other = cover(9, 'طلال');
      const elsewhere = {
        ...other,
        cover: { ...other.cover!, voice: 'صوت ثاني' },
      };
      expect(othersFit('odd-singer-out', own.slice(0, 3), [other])).toBe(true);
      expect(othersFit('odd-singer-out', own.slice(0, 3), [elsewhere])).toBe(
        false,
      );
      expect(othersFit('odd-singer-out', own.slice(0, 3), [own[3]])).toBe(
        false,
      );
    });
  });

  it('never puts two songs of one name in a question', () => {
    const twin = song(9, { titleKeys: song(1).titleKeys });
    expect(othersFit('mixed-songs', [song(1)], [twin, song(3), song(4)])).toBe(
      false,
    );
    expect(open('mixed-songs', [song(1), twin, song(3), song(4)])).toHaveLength(
      0,
    );
  });

  it('asks a year once, heard or read, and never an untouched middle', () => {
    const pool = range(1, 5);
    expect(songSoundEntityId('release-year', [song(1)])).toBe(
      'family-bank:release-year:song-1',
    );
    expect(
      open('release-year', pool, ['family-bank:release-year:song-1']),
    ).toHaveLength(4);
    // 1980 to 2026 rests on 2003.
    expect(open('release-year', [...pool, song(13)])).toHaveLength(5);
  });

  it('leaves out a view count nobody can feel or place', () => {
    expect(viewSlider(900_000)).toBeNull();
    expect(viewSlider(25_200_000)).toBeNull();
    expect(viewSlider(24_000_000)).toMatchObject({ max: 50, value: 24 });
    expect(viewSlider(1_730_000_000)).toMatchObject({ max: 5000, value: 1740 });
    for (const views of [5e6, 44e6, 46e6, 179e6, 199e6, 901e6, 4.6e9]) {
      const slider = viewSlider(views)!;
      expect(slider.value % slider.step).toBe(0);
      expect(slider.value).toBeLessThan(slider.max);
    }
  });

  it('spreads the wrong options over the songs', () => {
    const pool = range(1, 20);
    const times = new Map<string, number>();
    for (const [subject] of open('mixed-songs', pool)) {
      const others = fillOthers('mixed-songs', [subject], pool, 's', times)!;
      others.forEach(({ id }) => times.set(id, (times.get(id) ?? 0) + 1));
    }
    expect(Math.max(...times.values())).toBeLessThanOrEqual(5);
  });
});

describe('what the model may choose', () => {
  const pool = range(1, 8);
  const requests = [
    {
      familyKey: 'mixed-songs' as const,
      subject: [pool[0]],
      among: pool.slice(1),
    },
    {
      familyKey: 'song-in-reverse' as const,
      subject: [pool[1]],
      among: pool.filter(({ id }) => id !== '2'),
    },
  ];
  const { list, prompt } = pickPrompt(requests, 's');
  const at = (id: string) => list.findIndex((one) => one.id === id);
  const read = (
    songs: unknown[],
    second: unknown[] = [at('3'), at('4'), at('5')],
  ) =>
    readPicks(
      {
        questions: [
          { question: 0, songs },
          { question: 1, songs: second },
        ],
      },
      requests,
      list,
    );

  it('is shown a numbered list of the real songs and nothing of the answer', () => {
    expect(list).toHaveLength(8);
    expect(prompt).toContain(`${at('3')}. أغنية 3 — فنان 3`);
    expect(prompt).toContain(`0. Song ${at('1')}`);
  });

  it('keeps a good choice', () => {
    expect(read([at('3'), at('4'), at('5')])[0]!.map(({ id }) => id)).toEqual([
      '3',
      '4',
      '5',
    ]);
  });

  it.each([
    ['a number not on the list', [99, 0, 1]],
    ['a name instead of a number', ['أغنية من الذاكرة', at('3'), at('4')]],
    ['one song twice', [at('3'), at('3'), at('4')]],
    ['the answer itself', [at('1'), at('3'), at('4')]],
    ['too few songs', [at('3'), at('4')]],
    ['too many songs', [at('3'), at('4'), at('5'), at('6')]],
  ])('refuses %s, and only that question', (_, songs) => {
    const [first, second] = read(songs);
    expect(first).toBeNull();
    expect(second).not.toBeNull();
  });

  it('refuses a question answered twice, or an answer that is no list', () => {
    expect(readPicks(null, requests, list)).toEqual([null, null]);
    expect(
      readPicks(
        {
          questions: [
            { question: 0, songs: [2, 3, 4] },
            { question: 0, songs: [2, 3, 4] },
          ],
        },
        requests,
        list,
      ),
    ).toEqual([null, null]);
  });
});

it('only a sound slot of its own challenge is ours', () => {
  expect(SONG_SOUND_FAMILY_KEYS).toHaveLength(8);
  const slot = { familyKey: 'release-year', evidenceType: 'audio' };
  expect(isSongSoundSlot('closest', slot)).toBe(true);
  expect(isSongSoundSlot('closest', { ...slot, evidenceType: 'none' })).toBe(
    false,
  );
  expect(isSongSoundSlot('read-your-opponent', slot)).toBe(false);
});

describe('singers spread evenly (owner, 2027-01-01)', () => {
  /** Singer by singer, `songsEach` songs; ids 10, 11 … are singer 1's. */
  const bank = (singers: number, songsEach: number) =>
    Array.from({ length: singers * songsEach }, (_, at) => {
      const singer = 1 + Math.floor(at / songsEach);
      return song(singer * 10 + (at % songsEach), { singer: `فنان ${singer}` });
    });
  const spread = (uses: Record<string, number> = {}): SingerSpread => ({
    of: ({ singer }) => [singer],
    uses: new Map(Object.entries(uses)),
  });

  it('takes the least heard singer first, then a second song of each', () => {
    const order = bySinger(bank(3, 2), spread({ 'فنان 1': 1 }));
    expect(order.map(({ id }) => id)).toEqual([
      '20',
      '30',
      '10',
      '21',
      '31',
      '11',
    ]);
    expect(bySinger(bank(2, 2), undefined)).toEqual(bank(2, 2));
  });

  it('holds back a singer’s only song once it is three questions ahead', () => {
    const only = song(99, { singer: 'وحيد' });
    const pool = [only, ...bank(2, 2)];
    const first = (played: number) =>
      bySinger(pool, {
        ...spread({ 'فنان 1': 5, 'فنان 2': 5 }),
        songs: new Map([
          ['99', played],
          ...bank(2, 2).map(({ id }): [string, number] => [id, 1]),
        ]),
      })[0].id;
    expect(first(3)).toBe('99');
    expect(first(4)).not.toBe('99');
  });

  it('plays every song once before any again, whoever sings it', () => {
    const pool = [song(99, { singer: 'وحيد' }), ...bank(1, 2)];
    const order = bySinger(pool, {
      ...spread({ 'فنان 1': 9, وحيد: 1 }),
      songs: new Map([['99', 1]]),
    });
    expect(order.map(({ id }) => id)).toEqual(['10', '11', '99']);
  });

  it('asks about a new singer before an unplayed song of one heard', () => {
    const subjects = openSubjects('mixed-songs', bank(5, 3), {
      used: new Set(),
      seed: 's',
      thisYear: 2026,
      singers: spread({ 'فنان 1': 2, 'فنان 2': 2, 'فنان 3': 1, 'فنان 4': 1 }),
    });
    expect(subjects[0][0].singer).toBe('فنان 5');
  });

  it('puts four different singers in a question while there are four', () => {
    for (const seed of ['a', 'b', 'c', 'd', 'e']) {
      const pool = bank(4, 5);
      const others = fillOthers(
        'mixed-songs',
        [pool[0]],
        pool,
        seed,
        new Map(),
        {
          spread: spread(),
        },
      )!;
      expect(new Set([pool[0], ...others].map((s) => s.singer)).size).toBe(4);
    }
    // With two singers only, one comes again rather than no question at all.
    const two = bank(2, 4);
    expect(
      fillOthers('mixed-songs', [two[0]], two, 's', new Map(), {
        spread: spread(),
      }),
    ).toHaveLength(3);
  });

  it('never puts a refused set together again', () => {
    const pool = range(1, 5);
    const first = fillOthers('mixed-songs', [pool[0]], pool, 's')!;
    const key = songSetKey([pool[0], ...first].map(({ id }) => id));
    const again = fillOthers('mixed-songs', [pool[0]], pool, 's', new Map(), {
      refused: new Set([key]),
    })!;
    expect(songSetKey([pool[0], ...again].map(({ id }) => id))).not.toBe(key);
    const four = range(1, 4);
    expect(
      fillOthers('mixed-songs', [four[0]], four, 's', new Map(), {
        refused: new Set([songSetKey(['4', '3', '2', '1'])]),
      }),
    ).toBeNull();
  });
});
