import { ConfigService } from '@nestjs/config';
import {
  QUESTION_MECHANICS,
  RECOGNITION_MECHANICS,
} from '../domain/duplicate-rule';
import {
  DeterministicScreenService,
  type HistoricalContentRecord,
} from './deterministic-screen.service';

/** The owner's duplicate rule (ENGINE-OWNER-FLOW §3, approved 2026-12-16). */
const config = { get: () => undefined } as unknown as ConfigService;
const build = () => new DeterministicScreenService(config);

const bomb = (answer: string, over: Record<string, unknown> = {}) => ({
  prompt: { ar: 'مين هذا الطائر؟' },
  answerPayload: { mode: 'match', acceptedAnswers: [answer] },
  ...over,
});

const ryo = (
  ar: string,
  right: string,
  wrong: string[] = ['ساسكي', 'ساكورا', 'كاكاشي'],
) => ({
  prompt: { ar },
  answerPayload: {
    mode: 'multiple_choice',
    options: [right, ...wrong].map((label, index) => ({
      id: String(index + 1),
      label: { ar: label },
    })),
    correctOptionId: '1',
  },
});

const combo = (ar: string, answer: string) => ({
  prompt: { ar },
  answerPayload: { mode: 'match', acceptedAnswers: [answer] },
});

const oddPiece = (host: string, intruder: string, part: string) => ({
  prompt: { ar: 'وش القطعة الغريبة؟' },
  answerPayload: { mode: 'odd_piece' },
  mechanicPayload: {
    targetVehicleIdentity: host,
    intruderVehicleIdentity: intruder,
    intruderPartIdentity: part,
  },
});

const record = (
  draft: Record<string, unknown>,
  mechanicKey: string | null,
  over: Partial<HistoricalContentRecord> = {},
): HistoricalContentRecord => ({
  id: 'published-1',
  sourceType: 'CANONICAL_READY',
  scopeKey: 's',
  worldKey: 'w',
  draft,
  ...(mechanicKey ? { mechanicKeys: [mechanicKey] } : {}),
  ...over,
});

const repeats = (
  draft: Record<string, unknown>,
  mechanicKey: string,
  historicalRecords: HistoricalContentRecord[],
) =>
  build()
    .screen(draft, null, {
      candidateId: 'new',
      scopeKey: 's',
      worldKey: 'w',
      mechanicKey,
      historicalRecords,
    })
    .findings.filter((finding) => /DUPLICATE|OVERLAP|REPEAT/.test(finding.code))
    .map(({ code, severity }) => ({ code, severity }));

describe('the duplicate rule', () => {
  it('keeps one list of recognition mechanics, apart from the question ones', () => {
    expect([...RECOGNITION_MECHANICS].sort()).toEqual([
      'bomb',
      'ekshifni',
      'eraser',
      'first-note',
      'laqatha',
      'odd-piece',
      'qassa-athar',
      'travel-call',
    ]);
    expect([...QUESTION_MECHANICS].sort()).toEqual([
      'closest',
      'combo',
      'marhala',
      'moving-xo',
      'read-your-opponent',
      'top-5',
    ]);
  });

  it('tells the words of رسمسح apart by the word: they all ask in one line', () => {
    const drawn = (word: string) => ({
      prompt: { ar: 'ارسموا الكلمة' },
      answerPayload: { mode: 'eraser' },
      mechanicPayload: { variant: 'eraser', word, accepted: [] },
    });
    const against = (word: string) =>
      repeats(drawn(word) as never, 'eraser', [
        record(drawn('الفانوس') as never, 'eraser'),
      ]);
    expect(against('خيمة')).toEqual([]);
    expect(against('فانوس')).toHaveLength(1);
  });

  describe('across challenges', () => {
    it('finds nothing, whatever the answer or the wording', () => {
      const naruto = bomb('ناروتو', { prompt: { ar: 'مين هذا؟' } });
      const question = ryo('مين يستخدم الراسينغان؟', 'ناروتو');
      expect(
        repeats(question, 'read-your-opponent', [record(naruto, 'bomb')]),
      ).toEqual([]);
      expect(
        repeats(naruto, 'bomb', [record(question, 'read-your-opponent')]),
      ).toEqual([]);
      // Even word for word: another challenge is another question.
      expect(repeats(naruto, 'bomb', [record(naruto, 'combo')])).toEqual([]);
      expect(
        repeats(naruto, 'bomb', [
          record(naruto, 'combo', { sourceType: 'SETTLED_CANDIDATE' }),
        ]),
      ).toEqual([]);
    });

    it('still compares an item whose challenge cannot be read', () => {
      expect(repeats(bomb('صقر'), 'bomb', [record(bomb('صقر'), null)])).toEqual(
        [{ code: 'DUPLICATE_HISTORICAL_CONTENT', severity: 'blocking' }],
      );
    });

    it('compares an item that serves several challenges, this one included', () => {
      const published = record(bomb('صقر'), null, {
        mechanicKeys: ['combo', 'bomb'],
      });
      expect(repeats(bomb('صقر'), 'bomb', [published])).toHaveLength(1);
    });
  });

  describe('recognition: the same answer subject is dropped', () => {
    it.each([
      ['bomb', 'وش اسم هذا الطير؟'],
      ['bomb', 'مين هذا الطائر؟'],
      ['first-note', 'وش اسم الأغنية؟'],
    ])('%s, asked as «%s»', (mechanic, ar) => {
      expect(
        repeats(bomb('صقر', { prompt: { ar } }), mechanic, [
          record(bomb('صقر'), mechanic),
        ]),
      ).toEqual([
        { code: 'DUPLICATE_HISTORICAL_CONTENT', severity: 'blocking' },
      ]);
    });

    it('odd piece: the same car, whichever part was swapped', () => {
      expect(
        repeats(
          oddPiece('Nissan Patrol', 'Ford Raptor', 'grille'),
          'odd-piece',
          [
            record(
              oddPiece('Nissan Patrol', 'GMC Yukon', 'wheel'),
              'odd-piece',
            ),
          ],
        ),
      ).toEqual([
        { code: 'DUPLICATE_HISTORICAL_CONTENT', severity: 'blocking' },
      ]);
    });

    it('keeps another subject under the same wording', () => {
      expect(
        repeats(bomb('نسر'), 'bomb', [record(bomb('صقر'), 'bomb')]),
      ).toEqual([]);
    });

    it('keeps what the owner ruled different: a close-up and a full photo', () => {
      const shown = (subjectPresentation: string) =>
        bomb('صقر', { mechanicPayload: { subjectPresentation } });
      expect(
        repeats(shown('close-up'), 'bomb', [
          record(shown('full-body'), 'bomb'),
        ]),
      ).toEqual([]);
    });

    describe('another kind of picture (owner, 2026-12-27)', () => {
      const of = (answer: string, familyKey?: string, presentation?: string) =>
        bomb(answer, {
          ...(familyKey ? { metadata: { familyKey } } : {}),
          ...(presentation
            ? { mechanicPayload: { subjectPresentation: presentation } }
            : {}),
        });

      it.each([
        ['whose-shadow', 'character-face'],
        ['whose-eyes', 'character-face'],
        ['young-animal', 'animal-photo-open'],
        ['restaurant-logo', 'food-photo'],
        ['cut-in-half', 'food-photo'],
      ])('lets %s ask for an answer %s already has', (kind, plain) => {
        const both = [of('وودي', kind), of('وودي', plain)];
        expect(repeats(both[0], 'bomb', [record(both[1], 'bomb')])).toEqual([]);
        expect(repeats(both[1], 'bomb', [record(both[0], 'bomb')])).toEqual([]);
      });

      it('tells a skin from a close-up and from a full photo', () => {
        const skin = of('النمر', 'animal-skin', 'close-up');
        for (const other of [
          of('النمر', 'animal-close-up', 'close-up'),
          of('النمر', 'animal-full-photo', 'full-photo'),
        ])
          expect(repeats(skin, 'bomb', [record(other, 'bomb')])).toEqual([]);
      });

      it('still drops the same answer in the same kind of picture', () => {
        for (const family of ['whose-shadow', 'animal-skin', 'character-face'])
          expect(
            repeats(of('وودي', family), 'bomb', [
              record(of('وودي', family), 'bomb'),
            ]),
          ).toHaveLength(1);
      });

      it('still drops the same answer in two ordinary pictures', () => {
        expect(
          repeats(of('وودي', 'character-face'), 'bomb', [
            record(of('وودي', 'iconic-prop'), 'bomb'),
          ]),
        ).toHaveLength(1);
      });
    });

    it('reads a text card by its text: two quotes of one character both stand', () => {
      const quote = (text: string) =>
        bomb('هاري بوتر', {
          prompt: { ar: 'من قال هالمقولة؟' },
          mechanicPayload: { bombTextCard: { text } },
        });
      const published = record(quote('أقسم أني أنوي الشر'), 'bomb');
      expect(repeats(quote('توقع الألم'), 'bomb', [published])).toEqual([]);
      expect(
        repeats(quote('أقسم أني أنوي الشر'), 'bomb', [published]),
      ).toHaveLength(1);
    });

    it('does not read a bare number as a subject', () => {
      const sum = (ar: string) => combo(ar, '12');
      expect(
        repeats(sum('كم ضلع في ثلاث مربعات؟'), 'bomb', [
          record(sum('كم شهر في السنة الميلادية؟'), 'bomb'),
        ]).filter(({ severity }) => severity === 'blocking'),
      ).toEqual([]);
    });
  });

  describe('questions: the same answer is kept, the same meaning is dropped', () => {
    it.each(['read-your-opponent', 'marhala', 'moving-xo'])(
      '%s',
      (mechanic) => {
        const published = record(
          ryo('مين يستخدم الراسينغان ضد خصومه؟', 'ناروتو'),
          mechanic,
        );
        expect(
          repeats(
            ryo('مين صار الهوكاجي السابع لقرية كونوها؟', 'ناروتو'),
            mechanic,
            [published],
          ),
        ).toEqual([]);
        expect(
          repeats(
            ryo('مين اللي يستخدم الراسينغان ضد خصومه؟', 'ناروتو', [
              'غارا',
              'نيجي',
              'لي',
            ]),
            mechanic,
            [published],
          ),
        ).toEqual([
          { code: 'DUPLICATE_HISTORICAL_CONTENT', severity: 'blocking' },
        ]);
      },
    );

    it('combo', () => {
      const published = record(
        combo('وش المدينة اللي فيها برج إيفل؟', 'باريس'),
        'combo',
      );
      expect(
        repeats(combo('وش عاصمة فرنسا؟', 'باريس'), 'combo', [published]),
      ).toEqual([]);
    });
  });

  describe('what never blocks', () => {
    it('a candidate the owner rejected is a soft signal only', () => {
      const rejected = record(bomb('صقر'), 'bomb', {
        sourceType: 'SETTLED_CANDIDATE',
        ownerRejected: true,
      });
      const screened = build().screen(bomb('صقر'), null, {
        scopeKey: 's',
        mechanicKey: 'bomb',
        historicalRecords: [rejected],
      });
      expect(
        screened.findings.find(
          ({ code }) => code === 'REPEAT_OF_UNAPPROVED_CANDIDATE',
        )?.severity,
      ).toBe('warning');
      expect(screened.passed).toBe(true);
    });

    it('a candidate the engine dropped before anyone saw it says nothing', () => {
      expect(
        repeats(bomb('صقر'), 'bomb', [
          record(bomb('صقر'), 'bomb', {
            sourceType: 'SETTLED_CANDIDATE',
            engineDropped: true,
          }),
        ]),
      ).toEqual([]);
    });
  });

  describe('inside one batch', () => {
    const options = (service: DeterministicScreenService, id: string) => ({
      candidateId: id,
      scopeKey: 's',
      worldKey: 'w',
      mechanicKey: 'bomb',
      session: service.createSession({ scopeKey: 's', worldKey: 'w' }),
    });

    it('keeps the first and drops the rest', () => {
      const service = build();
      const { session } = options(service, 'a');
      const screen = (id: string, draft: Record<string, unknown>) =>
        service.screen(draft, null, { ...options(service, id), session });
      expect(screen('a', bomb('صقر')).passed).toBe(true);
      expect(
        screen('b', bomb('صقر', { prompt: { ar: 'وش هذا الطير؟' } })).passed,
      ).toBe(false);
      expect(screen('c', bomb('نسر')).passed).toBe(true);
    });

    it('a dropped candidate holds no place for its subject', () => {
      const service = build();
      const { session } = options(service, 'a');
      const published = record(bomb('صقر', { prompt: { ar: 'صقر' } }), 'bomb');
      const first = service.screen(bomb('بومة', { prompt: { ar: '' } }), null, {
        ...options(service, 'a'),
        session,
        historicalRecords: [published],
      });
      expect(first.passed).toBe(false);
      expect(
        service.screen(bomb('بومة'), null, {
          ...options(service, 'b'),
          session,
        }).passed,
      ).toBe(true);
    });

    it('reads a later candidate against the ones that already stand', () => {
      const service = build();
      const { session } = options(service, 'late');
      service.seedBatch([{ candidateId: 'kept', draft: bomb('صقر') }], {
        scopeKey: 's',
        worldKey: 'w',
        session,
      });
      expect(
        service.screen(bomb('صقر'), null, {
          ...options(service, 'late'),
          session,
        }).passed,
      ).toBe(false);
    });
  });
});

describe('where a record’s challenge comes from', () => {
  const chain = (rows: unknown[]) => {
    const query: Record<string, unknown> = {};
    for (const method of ['sort', 'limit', 'select', 'lean', 'session'])
      query[method] = () => query;
    query.exec = async () => rows;
    return query;
  };

  it('is the item’s challenge types, or the candidate’s job', async () => {
    const service = new DeterministicScreenService(
      config,
      {
        find: () =>
          chain([
            {
              _id: 'item-1',
              status: 'READY',
              ...bomb('صقر'),
              compatibleChallengeTypeIds: ['type-bomb'],
            },
          ]),
      } as never,
      {
        find: (filter: { reviewStatus?: unknown }) =>
          chain(
            typeof filter.reviewStatus === 'object'
              ? [
                  {
                    candidateId: 'c-rejected',
                    jobId: 'job-1',
                    reviewStatus: 'rejected',
                    status: 'awaiting_review',
                    reviewDecision: {
                      reasonCode: 'LOW_QUALITY',
                      explanation: 'ممل',
                      note: 'شفناه كثير',
                    },
                    authoring: { assignedSlot: { familyKey: 'bird-photo' } },
                    draft: bomb('نسر'),
                  },
                  {
                    candidateId: 'c-parked',
                    jobId: 'job-1',
                    reviewStatus: 'pending',
                    status: 'screened_reject',
                    draft: bomb('بومة'),
                  },
                  {
                    candidateId: 'c-unchecked',
                    jobId: 'job-1',
                    reviewStatus: 'pending',
                    status: 'screened_reject',
                    findings: [
                      {
                        code: 'TRAVEL_CALL_SOURCE_CHECK_FAILED',
                        severity: 'blocking',
                      },
                    ],
                    draft: bomb('حدأة'),
                  },
                ]
              : [],
          ),
        aggregate: () => chain([]),
      } as never,
      { find: () => chain([]) } as never,
      {
        find: () => chain([{ _id: 'job-1', mechanicKey: 'combo' }]),
      } as never,
      { find: () => chain([{ _id: 'w-1', slug: 'w' }]) } as never,
      { find: () => chain([{ _id: 's-1', slug: 's' }]) } as never,
      undefined,
      undefined,
      { find: () => chain([{ _id: 'type-bomb', slug: 'bomb' }]) } as never,
    );
    const session = service.createSession({ worldKey: 'w', scopeKey: 's' });
    const loaded = await service.loadHistoricalScope(
      { worldKey: 'w', scopeKey: 's' },
      session,
    );
    expect(loaded.error).toBeUndefined();
    expect(
      session.historicalRecords.map((entry) => ({
        id: entry.id,
        mechanicKeys: entry.mechanicKeys,
        ownerRejected: entry.ownerRejected,
        engineDropped: entry.engineDropped,
        serviceDropped: entry.serviceDropped,
        lesson: entry.ownerRejection?.familyKey,
        note: entry.ownerRejection?.note,
      })),
    ).toEqual([
      { id: 'item-1', mechanicKeys: ['bomb'] },
      {
        id: 'c-rejected',
        mechanicKeys: ['combo'],
        ownerRejected: true,
        lesson: 'bird-photo',
        note: 'شفناه كثير',
      },
      { id: 'c-parked', mechanicKeys: ['combo'], engineDropped: true },
      {
        id: 'c-unchecked',
        mechanicKeys: ['combo'],
        engineDropped: true,
        serviceDropped: true,
      },
    ]);
  });
});
