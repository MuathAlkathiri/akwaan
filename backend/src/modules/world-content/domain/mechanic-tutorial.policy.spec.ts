import { ContentMediaType } from './world-content.constants';
import { RyoPayoffMatrixRule } from '../../scoring/application/ryo-payoff-matrix.rule';
import {
  deriveTutorialOutcome,
  deriveClosestTutorialOutcome,
  deriveBombTutorialOutcome,
  findTutorialOverlap,
  TUTORIAL_CONTENT_ITEM_ID,
  RyoTutorialScenarioInput,
  validateTutorialScenario,
  validateMechanicTutorialScenario,
  validateTop5TutorialScenario,
  deriveTop5TutorialOutcome,
  Top5TutorialScenarioInput,
  deriveComboTutorialOutcome,
  validateComboTutorialScenario,
  ComboTutorialScenarioInput,
  deriveMarhalaTutorialOutcome,
  validateMarhalaTutorialScenario,
  MarhalaTutorialScenarioInput,
  LaqathaTutorialScenarioInput,
  deriveLaqathaTutorialOutcome,
  validateLaqathaTutorialScenario,
  FirstNoteTutorialScenarioInput,
  deriveFirstNoteTutorialOutcome,
  validateFirstNoteTutorialScenario,
  OddPieceV2TutorialScenarioInput,
  deriveOddPieceTutorialOutcome,
  isRetiredTutorialScenario,
  validateOddPieceTutorialScenario,
  deriveOneClueTutorialOutcome,
  validateOneClueTutorialScenario,
  OneClueTutorialScenarioInput,
  EkshifniTutorialScenarioInput,
  deriveEkshifniTutorialOutcome,
  validateEkshifniTutorialScenario,
  QassaAtharTutorialScenarioInput,
  deriveQassaAtharTutorial,
  validateQassaAtharTutorialScenario,
} from './mechanic-tutorial.policy';
import {
  computeQassaAtharFeedback,
  summarizeQassaAtharClues,
} from '../../live-game-sessions/domain/qassa-athar-clues';
import { QASSA_ATHAR_FIXTURE_DATASET as QASSA_ATHAR_DATASET } from '../../live-game-sessions/domain/qassa-athar.fixture';

const qassaAtharScenario = (
  animalIds: string[] = ['plains-zebra', 'tiger', 'cheetah'],
): QassaAtharTutorialScenarioInput => ({
  kind: 'qassa-athar',
  version: 1,
  hiddenAnimalId: 'cheetah',
  guesses: animalIds.map((animalId, index) => ({
    team: index % 2 === 0 ? 'team-a' : 'team-b',
    animalId,
  })),
});

const qassaAtharCodes = (input: QassaAtharTutorialScenarioInput) =>
  validateQassaAtharTutorialScenario(input, QASSA_ATHAR_DATASET).map((issue) => issue.code);

describe('qassa-athar tutorial contract', () => {
  it('validates a three-guess find and derives the table from the live list', () => {
    const input = qassaAtharScenario();
    expect(validateQassaAtharTutorialScenario(input, QASSA_ATHAR_DATASET)).toEqual([]);
    expect(validateMechanicTutorialScenario('qassa-athar', input, {
        qassaAtharDataset: QASSA_ATHAR_DATASET,
      })).toEqual([]);

    const derived = deriveQassaAtharTutorial(input, QASSA_ATHAR_DATASET);
    expect(derived.hiddenAnimalNameAr).toBe('الفهد');
    expect(derived.columns).toEqual(
      QASSA_ATHAR_DATASET.columns.map(({ key, labelAr, kind }) => ({
        key,
        labelAr,
        kind,
      })),
    );
    expect(derived.rows.map((row) => row.guessNumber)).toEqual([1, 2, 3]);
    expect(derived.rows.map((row) => row.team)).toEqual([
      'team-a',
      'team-b',
      'team-a',
    ]);
    expect(derived.rows.map((row) => row.correct)).toEqual([
      false,
      false,
      true,
    ]);
    expect(derived.rows[0]).toEqual({
      kind: 'guess',
      guessNumber: 1,
      team: 'team-a',
      animalId: 'plains-zebra',
      nameAr: 'الحمار الوحشي',
      correct: false,
      cells: computeQassaAtharFeedback(
        QASSA_ATHAR_DATASET,
        'plains-zebra',
        'cheetah',
      ),
    });
    // A zebra outweighs a cheetah: the hidden animal is lighter.
    expect(
      derived.rows[0].cells.find((cell) => cell.column === 'weightKg')?.verdict,
    ).toBe('lower');
    expect(
      derived.rows[2].cells.every((cell) => cell.verdict === 'match'),
    ).toBe(true);
    // The clues are what the room had before the winning guess.
    expect(derived.clues).toEqual(
      summarizeQassaAtharClues(QASSA_ATHAR_DATASET, derived.rows.slice(0, 2)),
    );
    expect(derived.clues).not.toEqual(
      summarizeQassaAtharClues(QASSA_ATHAR_DATASET, derived.rows),
    );
    expect(derived.outcome).toEqual({
      winnerTeam: 'team-a',
      guessNumber: 3,
      points: 3,
      matchPointDelta: 3,
      reason: 'qassa-athar.found',
    });
  });

  it('pays two for a find on the fifth guess', () => {
    const input = qassaAtharScenario([
      'plains-zebra',
      'tiger',
      'gray-wolf',
      'spotted-hyena',
      'cheetah',
    ]);
    expect(validateQassaAtharTutorialScenario(input, QASSA_ATHAR_DATASET)).toEqual([]);
    expect(deriveQassaAtharTutorial(input, QASSA_ATHAR_DATASET).outcome).toEqual({
      winnerTeam: 'team-a',
      guessNumber: 5,
      points: 2,
      matchPointDelta: 2,
      reason: 'qassa-athar.found',
    });
  });

  it('refuses a scenario when the published list cannot be read', () => {
    expect(
      validateQassaAtharTutorialScenario(qassaAtharScenario(), undefined).map(
        (issue) => issue.code,
      ),
    ).toEqual(['TUTORIAL_QASSA_ATHAR_LIST_UNAVAILABLE']);
  });

  it('refuses an unsupported version', () => {
    const input = { ...qassaAtharScenario(), version: 2 as 1 };
    expect(qassaAtharCodes(input)).toEqual(['TUTORIAL_VERSION_UNSUPPORTED']);
  });

  it('refuses a hidden animal or a guess that is not on the list', () => {
    expect(
      qassaAtharCodes({ ...qassaAtharScenario(), hiddenAnimalId: 'dragon' }),
    ).toContain('TUTORIAL_QASSA_ATHAR_HIDDEN_ANIMAL_UNKNOWN');
    expect(
      qassaAtharCodes(
        qassaAtharScenario(['plains-zebra', 'dragon', 'cheetah']),
      ),
    ).toEqual(['TUTORIAL_QASSA_ATHAR_GUESS_ANIMAL_UNKNOWN']);
  });

  it('needs three to eight guesses', () => {
    expect(qassaAtharCodes(qassaAtharScenario(['tiger', 'cheetah']))).toEqual([
      'TUTORIAL_QASSA_ATHAR_GUESS_COUNT',
    ]);
    const nine = QASSA_ATHAR_DATASET.animals
      .map((animal) => animal.id)
      .filter((id) => id !== 'cheetah')
      .slice(0, 8);
    expect(qassaAtharCodes(qassaAtharScenario([...nine, 'cheetah']))).toEqual([
      'TUTORIAL_QASSA_ATHAR_GUESS_COUNT',
    ]);
    expect(
      qassaAtharCodes(qassaAtharScenario([...nine.slice(0, 7), 'cheetah'])),
    ).toEqual([]);
  });

  it('needs the teams to alternate, team-a first', () => {
    const input = qassaAtharScenario();
    input.guesses = input.guesses.map((guess) => ({
      ...guess,
      team: guess.team === 'team-a' ? 'team-b' : 'team-a',
    }));
    expect(qassaAtharCodes(input)).toEqual(['TUTORIAL_QASSA_ATHAR_TEAM_ORDER']);
    const twice = qassaAtharScenario();
    twice.guesses[1].team = 'team-a';
    expect(qassaAtharCodes(twice)).toEqual(['TUTORIAL_QASSA_ATHAR_TEAM_ORDER']);
  });

  it('refuses an animal guessed twice', () => {
    expect(
      qassaAtharCodes(
        qassaAtharScenario([
          'plains-zebra',
          'tiger',
          'plains-zebra',
          'cheetah',
        ]),
      ),
    ).toEqual(['TUTORIAL_QASSA_ATHAR_GUESS_DUPLICATED']);
  });

  it('ends with the hidden animal found, and only then', () => {
    expect(
      qassaAtharCodes(
        qassaAtharScenario(['plains-zebra', 'tiger', 'gray-wolf']),
      ),
    ).toEqual(['TUTORIAL_QASSA_ATHAR_LAST_GUESS_NOT_HIDDEN']);
    expect(
      qassaAtharCodes(
        qassaAtharScenario(['plains-zebra', 'cheetah', 'tiger', 'gray-wolf']),
      ),
    ).toEqual([
      'TUTORIAL_QASSA_ATHAR_LAST_GUESS_NOT_HIDDEN',
      'TUTORIAL_QASSA_ATHAR_HIDDEN_GUESSED_EARLY',
    ]);
  });

  it('refuses a qassa-athar scenario under another mechanic, and the reverse', () => {
    expect(
      validateMechanicTutorialScenario('marhala', qassaAtharScenario()).map(
        (issue) => issue.code,
      ),
    ).toEqual(['TUTORIAL_MECHANIC_KIND_MISMATCH']);
    expect(
      validateMechanicTutorialScenario('qassa-athar', ekshifniScenario()).map(
        (issue) => issue.code,
      ),
    ).toEqual(['TUTORIAL_MECHANIC_KIND_MISMATCH']);
  });
});

const ekshifniScenario = (): EkshifniTutorialScenarioInput => ({
  kind: 'ekshifni',
  version: 1,
  prompt: 'مين هذي؟',
  celebrityIdentity: 'رضوى الشربيني',
  image: {
    url: '/tutorial-media/ekshifni-v1/radwa-el-sherbiny.jpg',
    altText: 'صورة الكشف النهائي',
    sha256: '2c6c2e377eb19fcbc580569acb9059a011c52adea82132c76c5e54f98464b695',
    provenanceNote: 'أصل محلي مؤرشف؛ الحقوق الخارجية غير مثبتة.',
  },
  regions: [1, 2, 3, 4, 5, 6].map((number) => ({
    id: `r${number}`,
    number: number as 1 | 2 | 3 | 4 | 5 | 6,
    shape: { x: 0.05 * number, y: 0.05, width: 0.1, height: 0.1 },
  })),
  wrongSubmittedAnswer: 'لجين عمران',
  correctSubmittedAnswer: 'رضوى الشربيني',
});

describe('ekshifni tutorial contract', () => {
  it('validates six windows and derives the three-image open-race result', () => {
    expect(validateEkshifniTutorialScenario(ekshifniScenario())).toEqual([]);
    expect(deriveEkshifniTutorialOutcome(ekshifniScenario())).toMatchObject({
      resolvedValue: 2,
      initiativeAfterWrong: 'team-b',
      eligibilityRestoredBy: 'opponent-reveal',
      finalTotals: { 'team-a': 6, 'team-b': 8 },
      winnerTeam: 'team-b',
      matchPointDelta: 1,
    });
    expect(
      validateMechanicTutorialScenario('ekshifni', ekshifniScenario()),
    ).toEqual([]);
  });

  it('rejects image leakage contract errors and malformed windows', () => {
    const input = ekshifniScenario();
    input.image.sha256 = 'bad';
    input.regions.pop();
    input.wrongSubmittedAnswer = input.celebrityIdentity;
    const codes = validateEkshifniTutorialScenario(input).map(
      (issue) => issue.code,
    );
    expect(codes).toEqual(
      expect.arrayContaining([
        'TUTORIAL_EKSHIFNI_HASH_INVALID',
        'TUTORIAL_EKSHIFNI_REGION_COUNT',
        'TUTORIAL_EKSHIFNI_WRONG_ANSWER_INVALID',
      ]),
    );
  });
});

const oneClueScenario = (): OneClueTutorialScenarioInput => ({
  kind: 'one-clue',
  version: 1,
  prompt: 'ما المدينة المقصودة؟',
  clues: [
    { order: 1, value: 5, text: 'مدينة عربية ساحلية' },
    { order: 2, value: 4, text: 'واجهة بحرية طويلة' },
    { order: 3, value: 3, text: 'فيها نافورة الملك فهد' },
    { order: 4, value: 2, text: 'عروس البحر الأحمر' },
    { order: 5, value: 1, text: 'تبدأ بحرف الجيم' },
  ],
  acceptedAnswer: 'جدة',
  firstSubmittedAnswer: 'الدمام',
  secondSubmittedAnswer: 'جدة',
});

describe('one-clue tutorial contract', () => {
  it('validates five ordered clues and derives the canonical walkthrough', () => {
    expect(validateOneClueTutorialScenario(oneClueScenario())).toEqual([]);
    expect(deriveOneClueTutorialOutcome(oneClueScenario())).toMatchObject({
      itemCount: 3,
      firstLockedValue: 4,
      eliminatedTeam: 'team-a',
      correctTeam: 'team-b',
      correctValue: 3,
      finalTotals: { 'team-a': 5, 'team-b': 7 },
      winnerTeam: 'team-b',
      matchPointDelta: 1,
    });
  });

  it('rejects malformed clue progression and a first answer that is correct', () => {
    const input = oneClueScenario();
    input.clues[2].value = 4;
    input.firstSubmittedAnswer = 'جدة';
    const codes = validateOneClueTutorialScenario(input).map(
      (issue) => issue.code,
    );
    expect(codes).toContain('TUTORIAL_ONE_CLUE_CLUES_INVALID');
    expect(codes).toContain('TUTORIAL_ONE_CLUE_FIRST_ANSWER_MUST_BE_WRONG');
  });
});

const scenario = (
  overrides: Partial<RyoTutorialScenarioInput> = {},
): RyoTutorialScenarioInput => ({
  prompt: 'كم لونًا في قوس قزح؟',
  options: [
    { id: 'a', label: 'سبعة' },
    { id: 'b', label: 'خمسة' },
    { id: 'c', label: 'ستة' },
    { id: 'd', label: 'ثمانية' },
  ],
  correctOptionId: 'a',
  answeringSelectionOptionId: 'a',
  opposingDecision: 'STEAL',
  ...overrides,
});

describe('tutorial scenario validation', () => {
  it('accepts a well-formed scenario', () => {
    expect(validateTutorialScenario(scenario())).toEqual([]);
  });

  it('requires a prompt', () => {
    const issues = validateTutorialScenario(scenario({ prompt: '   ' }));
    expect(issues.map((issue) => issue.code)).toContain(
      'TUTORIAL_PROMPT_REQUIRED',
    );
  });

  it('requires exactly four options', () => {
    const issues = validateTutorialScenario(
      scenario({ options: scenario().options.slice(0, 3) }),
    );
    expect(issues.map((issue) => issue.code)).toContain(
      'TUTORIAL_OPTION_COUNT',
    );
  });

  it('rejects duplicated option ids', () => {
    const options = scenario().options;
    options[1] = { id: 'a', label: 'خمسة' };
    expect(
      validateTutorialScenario(scenario({ options })).map((i) => i.code),
    ).toContain('TUTORIAL_OPTION_IDS_DUPLICATED');
  });

  it('rejects two options that read as the same answer', () => {
    // Same word, different diacritics and punctuation: a human reads one option
    // twice, so the demonstrated "read" would be nonsense.
    const options = scenario().options;
    options[1] = { id: 'b', label: 'سَبعة.' };
    expect(
      validateTutorialScenario(scenario({ options })).map((i) => i.code),
    ).toContain('TUTORIAL_OPTION_LABELS_DUPLICATED');
  });

  it('rejects a correct answer that is not one of the options', () => {
    expect(
      validateTutorialScenario(scenario({ correctOptionId: 'z' })).map(
        (i) => i.code,
      ),
    ).toContain('TUTORIAL_CORRECT_OPTION_UNKNOWN');
  });

  it('rejects a simulated selection that is not one of the options', () => {
    expect(
      validateTutorialScenario(
        scenario({ answeringSelectionOptionId: 'z' }),
      ).map((i) => i.code),
    ).toContain('TUTORIAL_SELECTION_UNKNOWN');
  });

  it('rejects an invalid opposing decision', () => {
    expect(
      validateTutorialScenario(
        scenario({ opposingDecision: 'MAYBE' as never }),
      ).map((i) => i.code),
    ).toContain('TUTORIAL_DECISION_INVALID');
  });

  it('reports every problem at once rather than the first', () => {
    const issues = validateTutorialScenario(
      scenario({ prompt: '', correctOptionId: 'z', options: [] }),
    );
    expect(issues.length).toBeGreaterThan(2);
  });
});

describe('tutorial outcome derivation', () => {
  const rule = new RyoPayoffMatrixRule();

  /** Every combination, scored by the real rule and by the tutorial path. */
  const cases = [
    { decision: 'TRUST' as const, correct: true },
    { decision: 'TRUST' as const, correct: false },
    { decision: 'STEAL' as const, correct: true },
    { decision: 'STEAL' as const, correct: false },
  ];

  it.each(cases)(
    'matches RyoPayoffMatrixRule for $decision / correct=$correct',
    ({ decision, correct }) => {
      const outcome = deriveTutorialOutcome({
        correctOptionId: 'a',
        answeringSelectionOptionId: correct ? 'a' : 'b',
        opposingDecision: decision,
      });

      const [expected] = rule.calculate({
        answeringTeamId: 'answering',
        opposingTeamId: 'opposing',
        contentItemId: TUTORIAL_CONTENT_ITEM_ID,
        itemIndex: 0,
        selectedAnswer: correct ? 'a' : 'b',
        correctAnswer: 'a',
        decision,
        correct,
      });

      expect(outcome.delta).toBe(expected.delta);
      expect(outcome.reason).toBe(expected.reason);
      expect(outcome.teamRole).toBe(
        expected.teamId === 'answering' ? 'answering' : 'opposing',
      );
      expect(outcome.correct).toBe(correct);
    },
  );

  it('pays the read, and charges it just the same when it misses', () => {
    // The point of the tutorial is to teach the rule the Match actually plays,
    // and that rule asks one question: was the read right? Doubting a team that
    // turned out to know costs exactly what a failed steal costs. It used to be
    // free, which is what made doubting the move a counting player could press
    // every round without ever risking anything.
    const reads = [
      { answeringSelectionOptionId: 'a', opposingDecision: 'STEAL' as const },
      { answeringSelectionOptionId: 'b', opposingDecision: 'TRUST' as const },
    ];
    for (const read of reads) {
      expect(
        deriveTutorialOutcome({ correctOptionId: 'a', ...read }).delta,
      ).toBe(1);
    }

    const misreads = [
      {
        read: {
          answeringSelectionOptionId: 'b',
          opposingDecision: 'STEAL' as const,
        },
        reason: 'ryo.steal.failed',
      },
      {
        read: {
          answeringSelectionOptionId: 'a',
          opposingDecision: 'TRUST' as const,
        },
        reason: 'ryo.trust.wrong',
      },
    ];
    for (const { read, reason } of misreads) {
      expect(
        deriveTutorialOutcome({ correctOptionId: 'a', ...read }),
      ).toMatchObject({ delta: -1, reason });
    }
  });

  it('never names a competitive ContentItem', () => {
    // The sentinel is what the rule is handed; nothing from the catalog is read
    // to produce a tutorial outcome.
    expect(TUTORIAL_CONTENT_ITEM_ID).toBe('tutorial');
  });
});

describe('tutorial / competitive overlap guard', () => {
  const competitive = [
    {
      contentItemId: '6a725e414c19c862fcb4c0a7',
      prompt: 'من توّج بلقب كأس العالم 2014 بعد فوزه على الأرجنتين في النهائي؟',
    },
    {
      contentItemId: 'anime-1',
      prompt: 'من هو الهوكاجي الرابع الملقب بالبرق الأصفر؟',
    },
  ];

  it('blocks the exact competitive question', () => {
    const matches = findTutorialOverlap(competitive[0].prompt, competitive);
    expect(matches[0]).toMatchObject({
      contentItemId: '6a725e414c19c862fcb4c0a7',
      similarity: 1,
    });
  });

  it('blocks a materially equivalent rewording', () => {
    // Same question, re-punctuated and with the alef/taa-marbuta variants a
    // different author would type.
    const matches = findTutorialOverlap(
      'من توج بلقب كاس العالم ٢٠١٤ بعد فوزه علي الارجنتين في النهائي',
      competitive,
    );
    expect(matches.length).toBeGreaterThan(0);
    expect(matches[0].similarity).toBeGreaterThanOrEqual(0.72);
  });

  it('clears a genuinely different question', () => {
    expect(findTutorialOverlap('كم لونًا في قوس قزح؟', competitive)).toEqual(
      [],
    );
  });

  it('clears an empty prompt rather than matching everything', () => {
    expect(findTutorialOverlap('   ', competitive)).toEqual([]);
  });
});

describe('generalized mechanic tutorial policy', () => {
  const closest = {
    kind: 'closest' as const,
    version: 1 as const,
    prompt: 'كم يبلغ ارتفاع هذا المبنى التقريبي؟',
    teamAEstimate: 110,
    teamBEstimate: 145,
    correctValue: 120,
    unit: 'متر',
  };

  it('accepts legacy RYO without a discriminator', () => {
    expect(
      validateMechanicTutorialScenario('read-your-opponent', scenario()),
    ).toEqual([]);
  });

  it('rejects a scenario kind owned by another mechanic', () => {
    expect(
      validateMechanicTutorialScenario('read-your-opponent', closest).map(
        (issue) => issue.code,
      ),
    ).toContain('TUTORIAL_MECHANIC_KIND_MISMATCH');
  });

  it('derives the Closest winner and distances with the live grader', () => {
    expect(deriveClosestTutorialOutcome(closest)).toEqual({
      teamADistance: 10,
      teamBDistance: 25,
      winnerTeam: 'team-a',
      tie: false,
      mechanicTallyDelta: 1,
      matchPointDelta: 0,
      reason: 'closest.absolute-distance',
    });
  });

  it('preserves the canonical equal-distance tie', () => {
    expect(
      deriveClosestTutorialOutcome({
        teamAEstimate: 110,
        teamBEstimate: 130,
        correctValue: 120,
      }),
    ).toMatchObject({ winnerTeam: null, tie: true, mechanicTallyDelta: 0 });
  });

  it('rejects non-finite Closest values', () => {
    expect(
      validateMechanicTutorialScenario('closest', {
        ...closest,
        teamBEstimate: Number.NaN,
      }).map((issue) => issue.code),
    ).toContain('TUTORIAL_CLOSEST_VALUE_INVALID');
  });

  const top5 = (): Top5TutorialScenarioInput => ({
    kind: 'top-5',
    version: 1,
    prompt: 'من أكثر خمسة هدافين؟',
    title: 'أفضل 5 هدافين',
    rankingBasis: 'أهداف الدوري',
    sourceLabel: 'مصدر تجريبي',
    startingTeam: 'team-a',
    entries: [
      { id: 'a', label: 'أ', rank: 1 },
      { id: 'b', label: 'ب', rank: 2 },
      { id: 'c', label: 'ج', rank: 3 },
      { id: 'd', label: 'د', rank: 4 },
      { id: 'e', label: 'هـ', rank: 5 },
      { id: 'f', label: 'و', rank: null },
      { id: 'g', label: 'ز', rank: null },
      { id: 'h', label: 'ح', rank: null },
      { id: 'i', label: 'ط', rank: null },
      { id: 'j', label: 'ي', rank: null },
    ],
    decisions: Array.from({ length: 10 }, (_, index) => ({
      action: index % 2 === 0 ? 'keep' : 'give',
    })),
  });

  it('validates a complete Top 5 tutorial contract', () => {
    expect(validateTop5TutorialScenario(top5())).toEqual([]);
  });

  it('derives ownership and the single Match point from keep-or-give decisions', () => {
    const outcome = deriveTop5TutorialOutcome(top5());
    expect(outcome.ownership).toHaveLength(10);
    expect(outcome.top5Counts['team-a'] + outcome.top5Counts['team-b']).toBe(5);
    expect(outcome.matchPointDelta).toBe(1);
    expect(outcome.reason).toBe('top-5.win');
  });

  it('gives each Top 5 team five places, whatever the saved decisions say', () => {
    // keep, give, keep, give…: every decision points at team A. It is full
    // after five, so the last five land with team B without a decision.
    const outcome = deriveTop5TutorialOutcome(top5());
    expect(outcome.ownership.map((record) => record.ownerTeam)).toEqual([
      ...Array<string>(5).fill('team-a'),
      ...Array<string>(5).fill('team-b'),
    ]);
    expect(outcome.ownership[5]).toMatchObject({
      actingTeam: 'team-b',
      action: 'keep',
      resolutionReason: 'auto-placed',
    });
    expect(outcome.ownership[4]).not.toHaveProperty('resolutionReason');
  });

  it('rejects malformed Top 5 card and decision contracts', () => {
    const input = top5();
    input.entries = input.entries.slice(0, 9);
    input.decisions = [{ action: 'keep' }];
    expect(
      validateTop5TutorialScenario(input).map((issue) => issue.code),
    ).toEqual(
      expect.arrayContaining([
        'TUTORIAL_TOP5_ENTRY_COUNT',
        'TUTORIAL_TOP5_DECISION_COUNT',
      ]),
    );
  });

  const combo = (): ComboTutorialScenarioInput => ({
    kind: 'combo',
    version: 1,
    stages: [
      {
        stage: 1,
        prompt: 'ما اسم القرية التي ينتمي إليها ناروتو؟',
        correctAnswer: 'كونوها',
        submittedAnswer: 'كونوها',
      },
      {
        stage: 2,
        prompt: 'ما اسم أخ نيزوكو الأكبر؟',
        correctAnswer: 'تانجيرو كامادو',
        submittedAnswer: 'تانجيرو كامادو',
      },
      {
        stage: 3,
        prompt: 'ما اسم الشخصية الرئيسية في ون بيس؟',
        correctAnswer: 'مونكي دي لوفي',
        submittedAnswer: 'ناروتو',
      },
    ],
  });

  const marhala = (): MarhalaTutorialScenarioInput => ({
    kind: 'marhala',
    version: 1,
    prompt: 'أي لعبة ترتبط بشخصية كريتوس؟',
    correctAnswer: 'غود أوف وور',
    submittedAnswer: 'غود أوف وور',
    teamAPosition: 4,
    teamBPosition: 9,
    activeTeam: 'team-a',
    difficulty: 'hard',
    movement: 6,
    baseLanding: 10,
    tile: 'boost',
    finalLanding: 17,
  });

  it('accepts and derives the canonical Marhala movement and boost path', () => {
    expect(validateMarhalaTutorialScenario(marhala())).toEqual([]);
    expect(deriveMarhalaTutorialOutcome(marhala())).toMatchObject({
      teamAPosition: 17,
      teamBPosition: 9,
      baseLanding: 10,
      tile: 'boost',
      finalLanding: 17,
      matchPointDelta: 0,
      reason: 'marhala.tutorial-turn',
    });
  });

  it('derives a slide and an overshoot to the finish on the 21-station board', () => {
    const slide: MarhalaTutorialScenarioInput = {
      ...marhala(),
      activeTeam: 'team-b',
      difficulty: 'medium',
      movement: 3,
      baseLanding: 12,
      tile: 'trap',
      finalLanding: 5,
    };
    expect(validateMarhalaTutorialScenario(slide)).toEqual([]);
    expect(deriveMarhalaTutorialOutcome(slide)).toMatchObject({
      teamAPosition: 4,
      teamBPosition: 5,
      tile: 'trap',
    });
    const finish: MarhalaTutorialScenarioInput = {
      ...marhala(),
      teamAPosition: 19,
      baseLanding: 21,
      tile: 'finish',
      finalLanding: 21,
    };
    expect(validateMarhalaTutorialScenario(finish)).toEqual([]);
    const outOfBoard = { ...marhala(), teamBPosition: 22 };
    expect(
      validateMarhalaTutorialScenario(outOfBoard).find(
        (issue) => issue.code === 'TUTORIAL_MARHALA_POSITION_INVALID',
      )?.message,
    ).toContain('21');
  });

  it('rejects a Marhala movement outside the selected difficulty band', () => {
    const input = marhala();
    input.movement = 2;
    expect(
      validateMarhalaTutorialScenario(input).map((issue) => issue.code),
    ).toContain('TUTORIAL_MARHALA_MOVEMENT_INVALID');
  });

  it('keeps Marhala scenarios on the Marhala mechanic only', () => {
    expect(
      validateMechanicTutorialScenario('combo', marhala()).map(
        (issue) => issue.code,
      ),
    ).toContain('TUTORIAL_MECHANIC_KIND_MISMATCH');
    expect(validateMechanicTutorialScenario('marhala', marhala())).toEqual([]);
  });

  it('accepts and derives the canonical Combo break path', () => {
    expect(validateComboTutorialScenario(combo())).toEqual([]);
    expect(deriveComboTutorialOutcome(combo())).toEqual({
      decision: 'continue-combo',
      breakArmedAtStage: 2,
      forcedQuestionStage: 3,
      correctStagesBeforeBreak: 2,
      unbankedPointsBeforeForcedQuestion: 2,
      forcedQuestionEarned: 0,
      bankedPoints: 0,
      endedBy: 'combo-break',
      reason: 'combo.push-your-luck',
    });
  });

  it('rejects a Combo path that contradicts the forced-question consequence', () => {
    const input = combo();
    input.stages[1].submittedAnswer = 'خطأ';
    input.stages[2].submittedAnswer = input.stages[2].correctAnswer;
    expect(
      validateComboTutorialScenario(input).map((issue) => issue.code),
    ).toEqual(
      expect.arrayContaining([
        'TUTORIAL_COMBO_DECISION_PATH_INVALID',
        'TUTORIAL_COMBO_FORCED_OUTCOME_INVALID',
      ]),
    );
    expect(() => deriveComboTutorialOutcome(input)).toThrow(
      'Combo tutorial path does not match the approved sequence',
    );
  });

  const laqatha = (): LaqathaTutorialScenarioInput => ({
    kind: 'laqatha',
    version: 1,
    prompt: 'تعرّفوا على الفيلم من أدلة متدرجة.',
    title: 'حديقة الديناصورات',
    clues: [
      { order: 1, value: 5, text: 'زيارة جزيرة نائية تسبق افتتاح متنزه جديد.' },
      {
        order: 2,
        value: 4,
        text: 'عالِم حفريات يقود مشروعًا يعتمد على الحمض النووي القديم.',
      },
      { order: 3, value: 3, text: 'تعود حيوانات منقرضة إلى الحياة.' },
      { order: 4, value: 2, text: 'طفلان يختبئان قرب سياج كهربائي.' },
      { order: 5, value: 1, text: 'تي-ريكس يطارد الناجين.' },
    ],
    acceptedAnswers: ['حديقة الديناصورات', 'Jurassic Park'],
    firstSubmittedAnswer: 'حديقة الوحوش',
    secondSubmittedAnswer: 'حديقة الديناصورات',
  });

  it('accepts and derives the canonical القطها claim race', () => {
    expect(validateLaqathaTutorialScenario(laqatha())).toEqual([]);
    expect(deriveLaqathaTutorialOutcome(laqatha())).toEqual({
      questionCount: 3,
      firstClaimTeam: 'team-a',
      firstClaimAtClue: 2,
      firstClaimReward: 4,
      firstClaimFailed: true,
      secondClaimTeam: 'team-b',
      secondClaimAtClue: 3,
      secondClaimReward: 3,
      winnerTeam: 'team-b',
      points: { 'team-a': 0, 'team-b': 3 },
      reason: 'laqatha.claim-race',
    });
  });

  it('rejects malformed clue order and an incorrect opponent answer', () => {
    const input = laqatha();
    input.clues[1].value = 5;
    input.secondSubmittedAnswer = 'فيلم آخر';
    expect(
      validateLaqathaTutorialScenario(input).map((issue) => issue.code),
    ).toEqual(
      expect.arrayContaining([
        'TUTORIAL_LAQATHA_CLUE_ORDER',
        'TUTORIAL_LAQATHA_SECOND_CLAIM_CORRECT',
      ]),
    );
  });

  it('keeps القطها scenarios on the القطها mechanic only', () => {
    expect(
      validateMechanicTutorialScenario('marhala', laqatha()).map(
        (issue) => issue.code,
      ),
    ).toContain('TUTORIAL_MECHANIC_KIND_MISMATCH');
    expect(validateMechanicTutorialScenario('laqatha', laqatha())).toEqual([]);
  });

  it('keeps Combo scenarios on the Combo mechanic only', () => {
    expect(
      validateMechanicTutorialScenario('closest', combo()).map(
        (issue) => issue.code,
      ),
    ).toContain('TUTORIAL_MECHANIC_KIND_MISMATCH');
    expect(validateMechanicTutorialScenario('combo', combo())).toEqual([]);
  });

  const firstNote = (): FirstNoteTutorialScenarioInput => ({
    kind: 'first-note',
    version: 1,
    prompt: 'تعرّفوا على الأغنية من مزاد ثوانٍ قصير.',
    title: 'على بالي',
    clueLabel: 'السياق',
    contextualClue: 'أغنية عربية معاصرة بصوت نسائي من ألبوم واسع الانتشار.',
    bids: [
      { team: 'team-a', seconds: 8 },
      { team: 'team-b', seconds: 5 },
      { team: 'team-a', seconds: 3 },
    ],
    acceptedAnswers: ['على بالي'],
    firstSubmittedAnswer: 'ليلة صيف',
    stealSubmittedAnswer: 'على بالي',
  });

  it('accepts and derives the canonical First Note auction and steal', () => {
    expect(validateFirstNoteTutorialScenario(firstNote())).toEqual([]);
    expect(deriveFirstNoteTutorialOutcome(firstNote())).toMatchObject({
      songCount: 3,
      finalBidSeconds: 3,
      auctionWinner: 'team-a',
      stolen: true,
      firstCorrectReward: 13,
      stealReward: 11,
      points: { 'team-a': 0, 'team-b': 11 },
    });
    expect(validateMechanicTutorialScenario('first-note', firstNote())).toEqual(
      [],
    );
  });

  it('accepts bundled tutorial audio and rejects external URLs', () => {
    const input = firstNote();
    input.audioUrl = '/tutorial-media/first-note/ala-baly-intro-15s.m4a';
    expect(validateFirstNoteTutorialScenario(input)).toEqual([]);
    input.audioUrl = 'https://example.com/song.m4a';
    expect(validateFirstNoteTutorialScenario(input)).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'TUTORIAL_FIRST_NOTE_AUDIO_INVALID' }),
      ]),
    );
  });

  it('rejects non-descending, leaking, or incorrectly answered First Note paths', () => {
    const input = firstNote();
    input.contextualClue = 'أغنية على بالي من ألبوم شهير.';
    input.bids[1].seconds = 9;
    input.firstSubmittedAnswer = 'على بالي';
    expect(
      validateFirstNoteTutorialScenario(input).map((issue) => issue.code),
    ).toEqual(
      expect.arrayContaining([
        'TUTORIAL_FIRST_NOTE_CLUE_LEAKS_TITLE',
        'TUTORIAL_FIRST_NOTE_BID_DESCENDING',
        'TUTORIAL_FIRST_NOTE_FIRST_ANSWER_WRONG',
      ]),
    );
  });

  const oddPieceV2 = (): OddPieceV2TutorialScenarioInput => ({
    kind: 'odd-piece',
    version: 2,
    prompt: 'أين القطعة الدخيلة؟',
    targetVehicleIdentity: 'BMW M4 G82',
    targetVehicleLabel: 'BMW M4 Competition Coupe (G82)',
    intruderVehicleIdentity: 'Mercedes-AMG C63 W206',
    intruderVehicleLabel: 'Mercedes-AMG C63 (W206)',
    intruderPartIdentity: 'mirror-right',
    intruderPartLabel: 'مرآة جانبية',
    modifiedImage: {
      width: 1200,
      height: 800,
      orientation: 'landscape',
      media: {
        type: ContentMediaType.IMAGE,
        assets: [{ url: '/modified.jpg' }],
      },
      provenance: {
        assetOrigin: 'ai-edited',
        sourceUrl: 'https://akwaan.test/car-modified.jpg',
      },
    },
    originalImage: {
      width: 1200,
      height: 800,
      orientation: 'landscape',
      media: {
        type: ContentMediaType.IMAGE,
        assets: [{ url: '/original.jpg' }],
      },
      provenance: {
        assetOrigin: 'authentic',
        sourceUrl: 'https://akwaan.test/car-original.jpg',
      },
    },
    hotspot: {
      polygon: [
        { x: 0.5, y: 0.3 },
        { x: 0.6, y: 0.3 },
        { x: 0.6, y: 0.4 },
        { x: 0.5, y: 0.4 },
      ],
      tolerance: 0.02,
    },
    wrongPoint: { x: 0.2, y: 0.6 },
    correctPoint: { x: 0.55, y: 0.35 },
  });

  it('accepts and derives the Odd Piece V2 single-image hotspot tutorial', () => {
    expect(validateOddPieceTutorialScenario(oddPieceV2())).toEqual([]);
    expect(deriveOddPieceTutorialOutcome(oddPieceV2())).toMatchObject({
      firstClaimTeam: 'team-a',
      firstClaimCorrect: false,
      handoffTeam: 'team-b',
      winnerTeam: 'team-b',
      points: { 'team-a': 0, 'team-b': 1 },
      matchPointDelta: 1,
      puzzleCount: 3,
      reason: 'odd-piece.claim-handoff',
    });
    expect(validateMechanicTutorialScenario('odd-piece', oddPieceV2())).toEqual(
      [],
    );
  });

  it('refuses a scenario written for the retired four-piece contract', () => {
    const retired = { ...oddPieceV2(), version: 1 } as unknown as Parameters<
      typeof validateOddPieceTutorialScenario
    >[0];
    expect(
      validateOddPieceTutorialScenario(retired).map((issue) => issue.code),
    ).toEqual(['TUTORIAL_VERSION_UNSUPPORTED']);
    expect(isRetiredTutorialScenario(retired)).toBe(true);
    expect(isRetiredTutorialScenario(oddPieceV2())).toBe(false);
    // Other mechanics still use version 1 and are not retired by this.
    expect(isRetiredTutorialScenario({ kind: 'ryo', version: 1 })).toBe(false);
  });

  it('rejects an invalid hotspot or inverted taps in V2', () => {
    const input = oddPieceV2();
    input.wrongPoint = { x: 0.55, y: 0.35 }; // inside hotspot!
    input.correctPoint = { x: 0.1, y: 0.1 }; // outside hotspot!
    expect(
      validateOddPieceTutorialScenario(input).map((issue) => issue.code),
    ).toEqual(
      expect.arrayContaining([
        'TUTORIAL_ODD_PIECE_WRONG_SELECTION_INVALID',
        'TUTORIAL_ODD_PIECE_CORRECT_SELECTION_INVALID',
      ]),
    );
  });

  it('derives the approved multi-pass Bomb outcome without resetting time', () => {
    expect(deriveBombTutorialOutcome({ startingTeam: 'team-a' })).toEqual({
      passedToTeam: 'team-a',
      expiredTeam: 'team-a',
      winnerTeam: 'team-b',
      correctAnswerPassesTurn: true,
      timerResetsOnPass: false,
      matchPointDelta: 1,
      reason: 'bomb.clock-expired',
    });
  });

  it('validates a mechanic-native Bomb scenario when all three questions include image media', () => {
    expect(
      validateMechanicTutorialScenario('bomb', {
        kind: 'bomb',
        version: 1,
        prompt: 'من اللاعب؟',
        acceptedAnswer: 'ميسي',
        media: {
          type: 'image',
          url: '/uploads/question-assets/images/football_laliga_lionel_messi.webp',
          altText: 'صورة اللاعب',
        },
        nextPrompt: 'ما اسم الملعب؟',
        nextQuestion: {
          prompt: 'ما اسم الملعب؟',
          acceptedAnswer: 'أنفيلد',
          media: {
            type: 'image',
            url: '/tutorial-media/bomb/football/anfield.jpg',
            altText: 'صورة الملعب',
          },
        },
        returnQuestion: {
          prompt: 'من اللاعب؟',
          acceptedAnswer: 'رونالدو',
          media: {
            type: 'image',
            url: '/uploads/question-assets/images/football_laliga_cristiano_ronaldo.webp',
            altText: 'صورة اللاعب الثالث',
          },
        },
        startingTeam: 'team-a',
        correctAtSecondsRemaining: 18,
        opponentExpiresAtSecondsRemaining: 0,
      }),
    ).toEqual([]);
  });

  it('rejects Bomb scenarios missing image media on any of the three questions', () => {
    const issues = validateMechanicTutorialScenario('bomb', {
      kind: 'bomb',
      version: 1,
      prompt: 'وش هذا؟',
      acceptedAnswer: 'المريخ',
      nextPrompt: 'وش التالي؟',
      nextQuestion: {
        prompt: 'وش التالي؟',
        acceptedAnswer: 'زحل',
      },
      startingTeam: 'team-a',
      correctAtSecondsRemaining: 18,
      opponentExpiresAtSecondsRemaining: 0,
    });

    expect(issues.map((item) => item.code)).toEqual([
      'TUTORIAL_BOMB_INITIAL_MEDIA_REQUIRED',
      'TUTORIAL_BOMB_MEDIA_REQUIRED',
      'TUTORIAL_BOMB_FOLLOW_UP_REQUIRED',
    ]);
  });
});
