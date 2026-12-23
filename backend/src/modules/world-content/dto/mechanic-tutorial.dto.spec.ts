import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { TutorialScenarioDto } from './mechanic-tutorial.dto';

describe('TutorialScenarioDto publication compatibility', () => {
  it('accepts Bomb follow-up questions needed by the published renderer', () => {
    const dto = plainToInstance(TutorialScenarioDto, {
      kind: 'bomb',
      version: 1,
      prompt: 'السؤال الأول',
      acceptedAnswer: 'الإجابة الأولى',
      nextPrompt: 'السؤال الثاني',
      nextQuestion: {
        prompt: 'السؤال الثاني',
        acceptedAnswer: 'الإجابة الثانية',
      },
      returnQuestion: {
        prompt: 'سؤال العودة',
        acceptedAnswer: 'إجابة العودة',
      },
      startingTeam: 'team-a',
      correctAtSecondsRemaining: 18,
      opponentExpiresAtSecondsRemaining: 0,
    });

    expect(
      validateSync(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    ).toEqual([]);
  });

  it('accepts the persisted Odd Piece hotspot presentation metadata', () => {
    const image = {
      media: { type: 'image', assets: [{ url: '/tutorial.jpg' }] },
      width: 1000,
      height: 500,
      orientation: 'landscape',
      provenance: {
        assetOrigin: 'ai-edited',
        sourceUrl: 'owner-supplied://local-tutorial',
        editedRegion: 'front wheel',
      },
    };
    const dto = plainToInstance(TutorialScenarioDto, {
      kind: 'odd-piece',
      version: 2,
      prompt: 'أين القطعة الدخيلة؟',
      targetVehicleIdentity: 'target',
      targetVehicleLabel: 'target',
      intruderVehicleIdentity: 'intruder',
      intruderVehicleLabel: 'intruder',
      intruderPartIdentity: 'wheel',
      intruderPartLabel: 'العجلة',
      modifiedImage: image,
      originalImage: image,
      hotspot: {
        polygon: [
          { x: 0.2, y: 0.2 },
          { x: 0.4, y: 0.2 },
          { x: 0.4, y: 0.4 },
        ],
        tolerance: 0.02,
      },
      wrongPoint: { x: 0.8, y: 0.8 },
      correctPoint: { x: 0.3, y: 0.3 },
      tutorialRevealMode: 'hotspot-detail',
      tutorialMediaDisclosure: 'معاينة تعليمية محلية.',
      team1Tap: { x: 0.8, y: 0.8 },
      team2Tap: { x: 0.3, y: 0.3 },
    });

    expect(
      validateSync(dto, {
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    ).toEqual([]);
  });

  it('accepts three-stage and four-stage Combo DTOs and rejects five stages', () => {
    const baseStages = [
      { stage: 1, prompt: 'من قائد قراصنة قبعة القش؟', correctAnswer: 'لوفي', submittedAnswer: 'لوفي' },
      { stage: 2, prompt: 'ما اسم قرية ناروتو؟', correctAnswer: 'كونوها', submittedAnswer: 'كونوها' },
      { stage: 3, prompt: 'من يمتلك العملاق المدرع؟', correctAnswer: 'راينر براون', submittedAnswer: 'راينر براون' },
    ];
    const dto3 = plainToInstance(TutorialScenarioDto, { kind: 'combo', version: 1, stages: baseStages });
    expect(validateSync(dto3, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);

    const dto4 = plainToInstance(TutorialScenarioDto, {
      kind: 'combo',
      version: 1,
      stages: [
        ...baseStages,
        { stage: 4, prompt: 'ما الاسم الحقيقي لشخصية باين في ناروتو؟', correctAnswer: 'ناغاتو', submittedAnswer: 'إيتاتشي' },
      ],
    });
    expect(validateSync(dto4, { whitelist: true, forbidNonWhitelisted: true })).toEqual([]);

    const dto5 = plainToInstance(TutorialScenarioDto, {
      kind: 'combo',
      version: 1,
      stages: [
        ...baseStages,
        { stage: 4, prompt: 'س4', correctAnswer: 'ج4', submittedAnswer: 'ج4' },
        { stage: 4, prompt: 'س5', correctAnswer: 'ج5', submittedAnswer: 'خ5' },
      ],
    });
    expect(validateSync(dto5, { whitelist: true, forbidNonWhitelisted: true }).length).toBeGreaterThan(0);
  });

  it('accepts a qassa-athar scenario without a prompt, and checks each guess', () => {
    const scenario = {
      kind: 'qassa-athar',
      version: 1,
      hiddenAnimalId: 'cheetah',
      guesses: [
        { team: 'team-a', animalId: 'plains-zebra' },
        { team: 'team-b', animalId: 'jaguar' },
        { team: 'team-a', animalId: 'cheetah' },
      ],
      caption: 'كل تخمين يكشف شيئًا',
    };
    const dto = plainToInstance(TutorialScenarioDto, scenario);
    expect(
      validateSync(dto, { whitelist: true, forbidNonWhitelisted: true }),
    ).toEqual([]);

    const badTeam = plainToInstance(TutorialScenarioDto, {
      ...scenario,
      guesses: [{ team: 'team-c', animalId: 'cheetah' }],
    });
    expect(
      validateSync(badTeam, { whitelist: true, forbidNonWhitelisted: true })
        .length,
    ).toBeGreaterThan(0);

    const noHidden = plainToInstance(TutorialScenarioDto, {
      ...scenario,
      hiddenAnimalId: undefined,
    });
    expect(
      validateSync(noHidden, { whitelist: true, forbidNonWhitelisted: true })
        .length,
    ).toBeGreaterThan(0);
  });

  it('accepts a travel-call scenario without a prompt, and refuses a score', () => {
    const scenario = {
      kind: 'travel-call',
      version: 1,
      place: {
        mapKey: 'western-europe',
        name: 'برج إيفل',
        country: 'فرنسا',
        lat: 48.8584,
        lng: 2.2945,
        photoUrl: '/tutorial-media/travel-call/eiffel.svg',
        forbidden: [{ label: 'باريس', forms: ['باريس'] }],
      },
      travellers: [
        {
          team: 'team-a',
          messages: ['شي طويل كله حديد'],
          pin: { lat: 48.4, lng: 2.7 },
        },
        {
          team: 'team-b',
          messages: ['بالليل كله أنوار'],
          blocked: 'أنا في باريس',
          pin: { lat: 50.85, lng: 4.35 },
        },
      ],
    };
    const check = (value: object) =>
      validateSync(plainToInstance(TutorialScenarioDto, value), {
        whitelist: true,
        forbidNonWhitelisted: true,
      }).length;
    expect(check(scenario)).toBe(0);
    expect(check({ ...scenario, outcome: { winnerTeam: 'team-b' } })).toBe(1);
    expect(check({ ...scenario, place: undefined })).toBe(1);
    expect(
      check({
        ...scenario,
        travellers: [{ ...scenario.travellers[0], points: 3 }],
      }),
    ).toBeGreaterThan(0);
  });
});
