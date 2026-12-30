import {
  computeMatchTitles,
  MATCH_TITLE_RULES,
  MatchTitlesResultInput,
  MatchTitlesRoster,
} from './match-titles';

const T = (second: number) =>
  `2026-12-18T10:00:${String(second).padStart(2, '0')}.000Z`;

const roster: MatchTitlesRoster = {
  participants: [
    { id: 'host', displayName: 'المضيف' },
    { id: 'a1', displayName: 'سارة', avatarKey: 'cat', teamId: 'A' },
    { id: 'a2', displayName: 'فهد', avatarKey: null, teamId: 'A' },
    { id: 'a3', displayName: 'نورة', teamId: 'A' },
    { id: 'b1', displayName: 'خالد', avatarKey: 'owl', teamId: 'B' },
    { id: 'b2', displayName: 'ريم', teamId: 'B' },
    { id: 'b3', displayName: 'محمد', teamId: 'B' },
  ],
  teams: [
    { id: 'A', name: 'معذه' },
    { id: 'B', name: 'الفريق الثاني' },
  ],
};

const stats = (entries: Record<string, number | [number, string]>) =>
  Object.fromEntries(
    Object.entries(entries).map(([id, value]) => [
      id,
      Array.isArray(value)
        ? { correct: value[0], lastCorrectAt: value[1] }
        : { correct: value },
    ]),
  );

const result = (
  challengeKey: string,
  details: Record<string, unknown>,
  completedAt = T(59),
): MatchTitlesResultInput => ({ challengeKey, details, completedAt });

/** The MVP lives elsewhere, so a title test reads only its own title. */
const mvpElsewhere = result('one-clue', { playerStats: stats({ b3: 50 }) });

const titles = (
  results: MatchTitlesResultInput[],
  options: {
    roster?: MatchTitlesRoster;
    winner?: string | null;
    playerMoves?: Parameters<typeof computeMatchTitles>[0]['playerMoves'];
  } = {},
) =>
  computeMatchTitles({
    results,
    roster: options.roster ?? roster,
    matchWinnerTeamId: options.winner === undefined ? 'A' : options.winner,
    playerMoves: options.playerMoves,
  });

describe('computeMatchTitles', () => {
  describe('a player the host moved to the other team', () => {
    const captained: MatchTitlesRoster = {
      ...roster,
      teams: [
        { id: 'A', name: 'معذه', captainParticipantId: 'a1' },
        { id: 'B', name: 'الفريق الثاني', captainParticipantId: 'b1' },
      ],
      participants: roster.participants.map((person) =>
        person.id === 'a2' ? { ...person, teamId: 'B' } : person,
      ),
    };
    const playerMoves = [
      { participantId: 'a2', fromTeamId: 'A', resultsBefore: 1 },
    ];

    it('leaves a captained team what they won for it', () => {
      const played = [
        result('read-your-opponent', {
          playerStats: {},
          teamCaptains: { A: 'a1', B: 'b1' },
          titleStat: { a2: 3 },
        }),
        mvpElsewhere,
      ];
      expect(
        titles(played, { roster: captained, playerMoves })?.awarded[0]?.holder,
      ).toMatchObject({ kind: 'team', teamId: 'A' });
    });

    it('names the player, not the new team, as the best of the Match', () => {
      expect(
        titles([result('closest', { playerStats: stats({ a2: 9 }) })], {
          roster: captained,
          playerMoves,
        })?.mvp?.holder,
      ).toMatchObject({ kind: 'player', participantId: 'a2' });
    });
  });

  describe('an old Match', () => {
    it('has no titles when no result carries player data, and does not throw', () => {
      expect(
        titles([
          result('bomb', { endedBy: 'clock-expired', items: [] }),
          result('read-your-opponent', {}),
          { challengeKey: 'closest', details: undefined },
        ]),
      ).toBeNull();
      expect(titles([])).toBeNull();
    });

    it('ignores unreadable player data rather than failing', () => {
      const out = titles([
        result('bomb', {
          playerStats: { a1: 'nonsense', b1: { correct: 2 } },
          titleStat: { a1: 'x', b1: 2 },
          teamCaptains: { A: 7 },
        }),
      ]);
      expect(out?.mvp?.holder).toMatchObject({ participantId: 'b1' });
      expect(out?.awarded).toEqual([]);
    });
  });

  describe('MVP', () => {
    it('is the player with the most correct answers across the Match', () => {
      const out = titles([
        result('bomb', { playerStats: stats({ a1: 6, b1: 2 }) }),
        result('closest', { playerStats: stats({ a1: 8, b1: 3 }) }),
      ]);
      expect(out?.mvp).toEqual({
        holder: {
          kind: 'player',
          participantId: 'a1',
          name: 'سارة',
          avatarKey: 'cat',
          teamId: 'A',
        },
        correct: 14,
        statAr: '14 جواب صح في المباراة',
      });
    });

    it('is null when nobody answered right', () => {
      expect(
        titles([result('bomb', { playerStats: stats({ a1: 0 }) })])?.mvp,
      ).toBeNull();
    });

    it('goes, on a tie between two players, to the one whose team won the Match', () => {
      const tied = [
        result('bomb', {
          playerStats: stats({ a1: [5, T(1)], b1: [5, T(9)] }),
        }),
      ];
      expect(titles(tied, { winner: 'B' })?.mvp?.holder).toMatchObject({
        participantId: 'b1',
      });
      expect(titles(tied, { winner: 'A' })?.mvp?.holder).toMatchObject({
        participantId: 'a1',
      });
    });

    it('goes, on a tie in one team or a tied Match, to whoever reached the count first', () => {
      const sameTeam = [
        result('bomb', {
          playerStats: stats({ a1: [4, T(30)], a2: [4, T(10)] }),
        }),
      ];
      expect(titles(sameTeam, { winner: 'A' })?.mvp?.holder).toMatchObject({
        participantId: 'a2',
      });
      const tiedMatch = [
        result('bomb', { playerStats: stats({ a1: [3, T(5)] }) }, T(20)),
        // No instant on these answers: the challenge's end stands in.
        result('closest', { playerStats: stats({ b1: 3 }) }, T(15)),
      ];
      expect(titles(tiedMatch, { winner: null })?.mvp?.holder).toMatchObject({
        participantId: 'a1',
      });
    });

    it("is the team when the MVP player's team has a captain at the end", () => {
      const out = titles([result('bomb', { playerStats: stats({ b1: 9 }) })], {
        roster: {
          ...roster,
          teams: [
            roster.teams[0],
            { ...roster.teams[1], captainParticipantId: 'b1' },
          ],
        },
      });
      expect(out?.mvp?.holder).toEqual({
        kind: 'team',
        teamId: 'B',
        name: 'الفريق الثاني',
      });
    });
  });

  describe('which titles', () => {
    it('come only from challenges played, one per mechanic, in the order first played', () => {
      const out = titles([
        mvpElsewhere,
        result('closest', { playerStats: {}, titleStat: { a1: 2 } }),
        result('bomb', { playerStats: {}, titleStat: { a2: 3 } }),
        result('closest', { playerStats: {}, titleStat: { a1: 1, b1: 2 } }),
        // A mechanic with no title of its own never yields one.
        result('ekshifni', { playerStats: {}, titleStat: { b2: 9 } }),
      ]);
      expect(out?.awarded.map((title) => [title.key, title.holder])).toEqual([
        ['closest-mm', expect.objectContaining({ participantId: 'a1' })],
        ['bomb-fridge', expect.objectContaining({ participantId: 'a2' })],
      ]);
      // Two plays of one mechanic combine: 2 + 1 for a1.
      expect(out?.awarded[0].value).toBe(3);
    });

    it('drop a mechanic nobody scored in', () => {
      const out = titles([
        mvpElsewhere,
        result('bomb', { playerStats: {}, titleStat: { a1: 0 } }),
        result('moving-xo', { playerStats: {}, titleStat: {} }),
      ]);
      expect(out?.awarded).toEqual([]);
    });
  });

  describe('distribution', () => {
    it('never gives the MVP a title: it goes to the next best player', () => {
      const out = titles([
        result('bomb', {
          playerStats: stats({ a1: 10, b1: 1 }),
          titleStat: { a1: 10, b1: 4 },
        }),
      ]);
      expect(out?.mvp?.holder).toMatchObject({ participantId: 'a1' });
      expect(out?.awarded).toHaveLength(1);
      expect(out?.awarded[0]).toMatchObject({
        holder: { participantId: 'b1' },
        value: 4,
        statAr: '4 أجوبة والقنبلة باليد',
      });
    });

    it('gives each player one title, kept where their lead is biggest', () => {
      const out = titles([
        mvpElsewhere,
        // a2 tops all three: leads bomb by 1 and closest by 3, and is alone
        // in marhala — an unbeatable lead, so a2 keeps marhala and the other
        // two go to the next best players.
        result('bomb', { playerStats: {}, titleStat: { a2: 5, b1: 4 } }),
        result('closest', { playerStats: {}, titleStat: { a2: 4, b2: 1 } }),
        result('marhala', { playerStats: {}, titleStat: { a2: 2 } }),
      ]);
      const byKey = Object.fromEntries(
        (out?.awarded ?? []).map((title) => [
          title.key,
          title.holder.kind === 'player' ? title.holder.participantId : '',
        ]),
      );
      expect(byKey).toEqual({
        'bomb-fridge': 'b1',
        'closest-mm': 'b2',
        'marhala-elevator': 'a2',
      });
      const holders = Object.values(byKey);
      expect(new Set(holders).size).toBe(holders.length);
    });

    it('drops a title when everyone who could hold it already holds one', () => {
      const out = titles([
        mvpElsewhere,
        result('bomb', { playerStats: {}, titleStat: { a2: 9 } }),
        result('closest', { playerStats: {}, titleStat: { a2: 1 } }),
      ]);
      expect(out?.awarded.map((title) => title.key)).toEqual(['bomb-fridge']);
    });

    it('breaks a tie inside one title by roster order', () => {
      const out = titles([
        mvpElsewhere,
        result('bomb', { playerStats: {}, titleStat: { b1: 3, a2: 3 } }),
      ]);
      expect(out?.awarded[0].holder).toMatchObject({ participantId: 'a2' });
    });
  });

  describe('a team with a captain', () => {
    it("takes that challenge's title as a team, and may take several", () => {
      const captained = { teamCaptains: { B: 'b1' } };
      const out = titles([
        result('one-clue', { playerStats: stats({ a1: 14 }) }),
        result('read-your-opponent', {
          playerStats: {},
          titleStat: { a2: 5, b1: 2 },
        }),
        result('bomb', {
          ...captained,
          playerStats: {},
          titleStat: { b1: 9, a3: 2 },
        }),
        result('closest', {
          ...captained,
          playerStats: {},
          titleStat: { b1: 3, b2: 1 },
        }),
        result('marhala', {
          ...captained,
          playerStats: {},
          titleStat: { b1: 11 },
        }),
      ]);
      expect(out?.mvp?.holder).toMatchObject({ participantId: 'a1' });
      expect(
        out?.awarded.map((title) => [title.key, title.holder, title.statAr]),
      ).toEqual([
        [
          'ryo-camera',
          expect.objectContaining({ kind: 'player', participantId: 'a2' }),
          'قراءة صح للخصم 5 مرات',
        ],
        [
          'bomb-fridge',
          { kind: 'team', teamId: 'B', name: 'الفريق الثاني' },
          '9 أجوبة والقنبلة باليد',
        ],
        [
          'closest-mm',
          { kind: 'team', teamId: 'B', name: 'الفريق الثاني' },
          // b1 + b2 under the captain: the team's own count.
          'الأقرب 4 مرات',
        ],
        [
          'marhala-elevator',
          { kind: 'team', teamId: 'B', name: 'الفريق الثاني' },
          '11 خطوة لفوق للفريق',
        ],
      ]);
    });

    it('is a team only for challenges where it had a captain', () => {
      const out = titles([
        mvpElsewhere,
        result('bomb', { playerStats: {}, titleStat: { b1: 9 } }),
      ]);
      expect(out?.awarded[0].holder).toMatchObject({
        kind: 'player',
        participantId: 'b1',
      });
    });
  });

  describe('one rule per title', () => {
    const cases: Array<{
      mode: string;
      key: string;
      titleAr: string;
      stat: Record<string, number>;
      winner: string;
      value: number;
      statAr: string;
    }> = [
      {
        mode: 'read-your-opponent',
        key: 'ryo-camera',
        titleAr: 'كاميرا مراقبة',
        stat: { a2: 5, b1: 2 },
        winner: 'a2',
        value: 5,
        statAr: 'قراءة صح للخصم 5 مرات',
      },
      {
        mode: 'bomb',
        key: 'bomb-fridge',
        titleAr: 'الثلاجة',
        stat: { a2: 1, b1: 9 },
        winner: 'b1',
        value: 9,
        statAr: '9 أجوبة والقنبلة باليد',
      },
      {
        mode: 'closest',
        key: 'closest-mm',
        titleAr: 'بالمليمتر',
        stat: { a3: 4, b1: 2 },
        winner: 'a3',
        value: 4,
        statAr: 'الأقرب 4 مرات',
      },
      {
        mode: 'top-5',
        key: 'top5-illusion',
        titleAr: 'بياع الوهم',
        stat: { a2: 1, b2: 2 },
        winner: 'b2',
        value: 2,
        statAr: 'بطاقتين خربانة مدسوسة',
      },
      {
        mode: 'combo',
        key: 'combo-nobrakes',
        titleAr: 'بدون فرامل',
        stat: { a2: 4, b1: 2 },
        winner: 'a2',
        value: 4,
        statAr: 'أطول سلسلة: 4 أجوبة صح',
      },
      {
        mode: 'marhala',
        key: 'marhala-elevator',
        titleAr: 'الأصنصير',
        stat: { b2: 11, a2: 6 },
        winner: 'b2',
        value: 11,
        statAr: '11 خطوة لفوق للفريق',
      },
      {
        mode: 'moving-xo',
        key: 'xo-brain',
        titleAr: 'مخ ومخيخ',
        stat: { b3: 1 },
        winner: 'b3',
        value: 1,
        statAr: 'العلامة اللي حسمت اللعبة',
      },
      // Fewest wins from here on.
      {
        mode: 'laqatha',
        key: 'laqatha-lighthand',
        titleAr: 'يد خفيفة',
        stat: { a2: 3, b1: 2 },
        winner: 'b1',
        value: 2,
        statAr: 'لقطة صح من دليلين',
      },
      {
        mode: 'first-note',
        key: 'firstnote-radio',
        titleAr: 'راديو السيارة',
        stat: { a1: 5, b2: 3 },
        winner: 'b2',
        value: 3,
        statAr: 'أغنية من 3 ثواني',
      },
      {
        mode: 'qassa-athar',
        key: 'qassa-detective',
        titleAr: 'محقق الحارة',
        stat: { a2: 2, b1: 6 },
        winner: 'a2',
        value: 2,
        statAr: 'الجواب من تخمينين',
      },
      {
        mode: 'la-tahriqha',
        key: 'latahriqha-chef',
        titleAr: 'شيف العزايم',
        stat: { a2: 12, b1: 9 },
        winner: 'a2',
        value: 12,
        statAr: '12 نقطة من الأطباق',
      },
      {
        mode: 'odd-piece',
        key: 'oddpiece-sixsix',
        titleAr: 'ستة على ستة',
        stat: { a2: 3, b1: 5 },
        winner: 'b1',
        value: 5,
        statAr: '5 قطع دخيلة انكشفت',
      },
      {
        mode: 'travel-call',
        key: 'travel-guide',
        titleAr: 'المرشد السياحي',
        stat: { a2: 6, b1: 4 },
        winner: 'a2',
        value: 6,
        statAr: '6 نقاط من الرحلات',
      },
      {
        mode: 'eraser',
        key: 'eraser-artist',
        titleAr: 'فنان الجلسة',
        stat: { a2: 5, b1: 3 },
        winner: 'a2',
        value: 5,
        statAr: '5 نقاط من الرسم والمسح',
      },
    ];

    it('covers every title', () => {
      expect(Object.keys(MATCH_TITLE_RULES).sort()).toEqual(
        cases.map((entry) => entry.mode).sort(),
      );
    });

    it.each(cases)(
      '$mode → $key',
      ({ mode, key, titleAr, stat, winner, value, statAr }) => {
        const out = titles([
          result('one-clue', { playerStats: stats({ b3: 50, a1: 49 }) }),
          result(mode, { playerStats: {}, titleStat: stat }),
        ]);
        // b3 is the MVP; for xo-brain only b3 placed the deciding mark, so
        // nobody else can hold it and the title is dropped.
        if (winner === 'b3') {
          expect(out?.awarded).toEqual([]);
          const withoutMvp = titles([
            result('one-clue', { playerStats: stats({ a1: 50 }) }),
            result(mode, { playerStats: {}, titleStat: stat }),
          ]);
          expect(withoutMvp?.awarded[0]).toMatchObject({
            key,
            modeKey: mode,
            titleAr,
            holder: { kind: 'player', participantId: winner },
            value,
            statAr,
          });
          return;
        }
        expect(out?.awarded).toEqual([
          {
            key,
            modeKey: mode,
            titleAr,
            holder: expect.objectContaining({
              kind: 'player',
              participantId: winner,
            }),
            value,
            statAr,
          },
        ]);
      },
    );

    it('uses the same neutral wording for a team holder', () => {
      const team = (mode: string) =>
        titles([
          mvpElsewhere,
          result(mode, {
            playerStats: {},
            teamCaptains: { A: 'a1' },
            titleStat: { a2: mode === 'first-note' ? 4 : 2 },
          }),
        ])?.awarded[0]?.statAr;
      expect(team('read-your-opponent')).toBe('قراءة صح للخصم مرتين');
      expect(team('laqatha')).toBe('لقطة صح من دليلين');
      expect(team('first-note')).toBe('أغنية من 4 ثواني');
      expect(team('moving-xo')).toBe('العلامة اللي حسمت اللعبة');
      expect(team('odd-piece')).toBe('قطعتين دخيلتين انكشفت');
    });
  });
});
