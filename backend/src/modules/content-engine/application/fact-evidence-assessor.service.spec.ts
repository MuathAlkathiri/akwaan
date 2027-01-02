import { ConfigService } from '@nestjs/config';
import { RetrievedFactEvidence } from '../domain/fact-verification.types';
import {
  ASSESSMENT_MAX_OUTPUT_TOKENS,
  ASSESSMENT_PROMPT_TOKENS,
  ASSESSMENT_RULES_TOKENS,
  FactEvidenceAssessorService,
  namesTitle,
} from './fact-evidence-assessor.service';

/**
 * Staging job 6b12f977a5c86bd1e5052ac3 sent "Stealth Chopper is a killstreak
 * helicopter in Call of Duty: Modern Warfare 2" to review unchecked. The Call
 * of Duty Wiki's own first line rules it out; this reads it.
 */
describe('FactEvidenceAssessorService', () => {
  const CLAIM =
    'Stealth Chopper is a killstreak helicopter in Call of Duty: Modern Warfare 2.';
  const source = (
    excerpt: string,
    over: Partial<RetrievedFactEvidence> = {},
  ): RetrievedFactEvidence => ({
    sourceId: 'callofduty.fandom.com#0',
    sourceName: 'Stealth Chopper | Call of Duty Wiki | Fandom',
    url: 'https://callofduty.fandom.com/wiki/Stealth_Chopper',
    excerpt,
    retrievedAt: '2026-12-04T00:00:00.000Z',
    relation: 'mentions',
    ...over,
  });
  const WIKI = source(
    'The Stealth Chopper is a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile. It appears in several missions.',
  );
  const REDDIT = source('3-4 max kills if it doesn&#x27;t get taken down.', {
    url: 'https://www.reddit.com/r/CallOfDutyMobile/x',
    sourceName: 'r/CallOfDutyMobile',
  });

  const config = (values: Record<string, string> = {}) =>
    ({
      get: (key: string) =>
        ({ ENGINE_QUALITY_MODEL: 'quality-model', ...values })[key],
    }) as unknown as ConfigService;

  const build = (
    answer: unknown,
    options: {
      values?: Record<string, string>;
      reserve?: jest.Mock;
      provider?: { generateText: jest.Mock } | null;
    } = {},
  ) => {
    const budget = {
      reserve: options.reserve ?? jest.fn(async () => undefined),
      settle: jest.fn(async () => undefined),
    };
    const provider =
      options.provider === undefined
        ? {
            generateText: jest.fn(async () => ({
              text: JSON.stringify(answer),
              usage: { promptTokens: 900, completionTokens: 200 },
            })),
          }
        : options.provider;
    const service = new FactEvidenceAssessorService(
      budget as never,
      config(options.values),
      provider as never,
    );
    return { service, budget, provider };
  };

  const assess = (service: FactEvidenceAssessorService) =>
    service.assess({
      jobId: 'job-1',
      reservationKey: 'cand-1:0:1',
      claim: CLAIM,
      evidence: [WIKI, REDDIT],
    });

  describe('a typical weight (production 2027-01-02, job 6b3845db)', () => {
    const MOOSE = 'وزن الموظ (Moose) البالغ النموذجي حوالي 500 كجم';
    const question = {
      prompt: 'الموظ',
      answers: ['الموظ'],
      everyClaimShown: true,
      typicalWeightKg: 500,
    };
    const read = async (excerpt: string, relation: string) => {
      const { service, provider } = build({
        claimTitle: '',
        claimChanges: false,
        claimIsSide: true,
        sources: [{ index: 1, relation, official: false, quote: excerpt }],
      });
      const [row] = await service.assess({
        jobId: 'job-1',
        reservationKey: 'moose:3:1',
        claim: MOOSE,
        evidence: [source(excerpt, { sourceName: 'Moose' })],
        question,
      });
      return {
        relation: row.relation,
        prompt: (provider!.generateText.mock.calls as never[][])[0][0] as {
          prompt: string;
        },
      };
    };

    it('inside the range of a source is not contradicted by it', async () => {
      expect(
        (await read('Adult moose weigh 380 to 720 kg.', 'contradicts'))
          .relation,
      ).toBe('mentions');
    });

    it('far from what a source gives is still contradicted', async () => {
      expect(
        (await read('Adult moose weigh 50 to 60 kg.', 'contradicts')).relation,
      ).toBe('contradicts');
    });

    it('is read as an approximate value, and no other claim is', async () => {
      expect(
        (await read('Adult moose weigh 380 to 720 kg.', 'supports')).prompt
          .prompt,
      ).toContain('ONE rounded, typical adult weight');
      const { service, provider } = build({ sources: [] });
      await assess(service);
      expect(
        (
          (provider!.generateText.mock.calls as never[][])[0][0] as {
            prompt: string;
          }
        ).prompt,
      ).not.toContain('typical adult weight');
    });
  });

  it('marks a source that names another game for the subject as contradicting, with its own words', async () => {
    const { service, budget, provider } = build({
      sources: [
        {
          index: 1,
          relation: 'contradicts',
          quote:
            'a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile',
        },
        { index: 2, relation: 'mentions', quote: '' },
      ],
    });
    const rows = await assess(service);
    expect(rows.map((row) => row.relation)).toEqual([
      'contradicts',
      'mentions',
    ]);
    expect(budget.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'job-1:fact-assessment:cand-1:0:1',
        stage: 'fact_assessment',
        model: 'quality-model',
        expected: expect.objectContaining({
          maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
        }),
      }),
    );
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      usage: { promptTokens: 900, completionTokens: 200 },
    });
    const request = provider!.generateText.mock.calls[0][0] as {
      prompt: string;
    };
    expect(request.prompt).toContain(`CLAIM: ${CLAIM}`);
    expect(request.prompt).toContain('[1] Stealth Chopper | Call of Duty Wiki');
    // The rules that catch a wrong game and a wrong kind.
    expect(request.prompt).toContain('COMPLETE list of games');
    expect(request.prompt).toContain(
      '"a piece of equipment" for a claimed perk',
    );
  });

  /**
   * Staging job 6b130eeea5c86bd1e505db0b passed "Dragunov is a sniper rifle in
   * Call of Duty: Modern Warfare 2" on pages about Modern Warfare (2019),
   * Call of Duty 4 and Modern Warfare 3. It is in neither Modern Warfare 2.
   */
  describe('a claim that puts its subject in one title', () => {
    const DRAGUNOV =
      'Dragunov is a sniper rifle in Call of Duty: Modern Warfare 2.';
    const WIKI_DRAGUNOV = source(
      'The Dragunov is a semi-automatic sniper rifle featured in Call of Duty 4: Modern Warfare, Call of Duty: Modern Warfare 3 and Call of Duty: Modern Warfare.',
      {
        sourceName: 'Dragunov | Call of Duty Wiki | Fandom',
        url: 'https://callofduty.fandom.com/wiki/Dragunov',
      },
    );
    const BLUEPRINTS = source(
      'Every Dragunov sniper rifle blueprint and how to unlock it.',
      {
        sourceName:
          'Dragunov | Weapon Blueprints in COD Modern Warfare and Warzone',
        url: 'https://example.com/dragunov-blueprints',
      },
    );
    const SUBREDDIT = source(
      'Honestly the Dragunov is the best sniper rifle in Modern Warfare right now.',
      {
        sourceName: 'r/modernwarfare',
        url: 'https://www.reddit.com/r/modernwarfare/x',
      },
    );
    const FAVELA = source(
      'Favela is a multiplayer map in Call of Duty: Modern Warfare 2, set in Rio de Janeiro.',
      {
        sourceName: 'Favela | Call of Duty Wiki | Fandom',
        url: 'https://callofduty.fandom.com/wiki/Favela',
      },
    );

    it('is not supported by sources that name another Modern Warfare', () => {
      const { service } = build({});
      const rows = service.apply(
        [WIKI_DRAGUNOV, BLUEPRINTS, SUBREDDIT],
        JSON.stringify({
          claimTitle: 'Call of Duty: Modern Warfare 2',
          sources: [
            {
              index: 1,
              relation: 'supports',
              quote:
                'The Dragunov is a semi-automatic sniper rifle featured in Call of Duty 4: Modern Warfare',
            },
            {
              index: 2,
              relation: 'supports',
              quote: 'Every Dragunov sniper rifle blueprint',
            },
            {
              index: 3,
              relation: 'supports',
              quote: 'the Dragunov is the best sniper rifle in Modern Warfare',
            },
          ],
        }),
        DRAGUNOV,
      );
      expect(rows.map((row) => row.relation)).toEqual([
        'mentions',
        'mentions',
        'mentions',
      ]);
    });

    it('is supported by a source that names that very title', () => {
      const { service } = build({});
      const rows = service.apply(
        [FAVELA],
        JSON.stringify({
          claimTitle: 'Call of Duty: Modern Warfare 2',
          sources: [
            {
              index: 1,
              relation: 'supports',
              quote:
                'Favela is a multiplayer map in Call of Duty: Modern Warfare 2',
            },
          ],
        }),
        'Favela is a multiplayer map in Call of Duty: Modern Warfare 2.',
      );
      expect(rows[0].relation).toBe('supports');
    });

    it('keeps a contradiction that names another title: Stealth Chopper, Ballistic Knife, Tactical Insertion', () => {
      const { service } = build({});
      const cases: Array<[string, RetrievedFactEvidence, string]> = [
        [
          CLAIM,
          WIKI,
          'a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile',
        ],
        [
          'The Ballistic Knife is a throwing knife equipment item in Call of Duty: Modern Warfare 2.',
          source(
            'The Ballistic Knife is a weapon featured exclusively in Call of Duty: Black Ops and Call of Duty: Black Ops II.',
          ),
          'The Ballistic Knife is a weapon featured exclusively in Call of Duty: Black Ops',
        ],
        [
          'Tactical Insertion is a perk in Call of Duty: Black Ops that spawns the player at a placed beacon.',
          source(
            'The Tactical Insertion is a piece of equipment in Call of Duty: Modern Warfare 2 and Call of Duty: Black Ops.',
          ),
          'The Tactical Insertion is a piece of equipment',
        ],
      ];
      for (const [claim, row, quote] of cases) {
        const title = /in (Call of Duty: [A-Za-z0-9 ]+?)(?: that|\.)/.exec(
          claim,
        )![1];
        const [result] = service.apply(
          [row],
          JSON.stringify({
            claimTitle: title,
            sources: [{ index: 1, relation: 'contradicts', quote }],
          }),
          claim,
        );
        expect(result.relation).toBe('contradicts');
      }
    });

    it('stands no support on a title the claim does not name', () => {
      const { service } = build({});
      const [row] = service.apply(
        [FAVELA],
        JSON.stringify({
          claimTitle: 'Call of Duty: Modern Warfare 3',
          sources: [
            {
              index: 1,
              relation: 'supports',
              quote:
                'Favela is a multiplayer map in Call of Duty: Modern Warfare 2',
            },
          ],
        }),
        'Favela is a multiplayer map in Call of Duty: Modern Warfare 2.',
      );
      expect(row.relation).toBe('mentions');
    });

    it('asks the model for the title and says a series sibling is no support', async () => {
      const { service, provider } = build({ claimTitle: '', sources: [] });
      await service.assess({
        jobId: 'job-1',
        reservationKey: 'k',
        claim: DRAGUNOV,
        evidence: [WIKI_DRAGUNOV],
      });
      const request = provider!.generateText.mock.calls[0][0] as {
        prompt: string;
        responseSchema: { required: string[] };
      };
      expect(request.responseSchema.required).toContain('claimTitle');
      expect(request.prompt).toContain(
        'supported only by a source that names THAT title',
      );
    });

    it.each([
      ['Call of Duty: Modern Warfare 2', 'in Modern Warfare 2.', true],
      [
        'Call of Duty: Modern Warfare 2',
        'Call of Duty: Modern Warfare II (2022)',
        true,
      ],
      ['Call of Duty: Modern Warfare 2', 'COD MWII loadout', true],
      ['Call of Duty: Modern Warfare 2', 'MW2 multiplayer', true],
      [
        'Call of Duty: Modern Warfare 2',
        'Call of Duty: Modern Warfare (2019)',
        false,
      ],
      [
        'Call of Duty: Modern Warfare 2',
        'Call of Duty: Modern Warfare 3',
        false,
      ],
      [
        'Call of Duty: Modern Warfare 2',
        'Call of Duty 4: Modern Warfare',
        false,
      ],
      [
        'Call of Duty: Modern Warfare 2',
        'COD Modern Warfare and Warzone',
        false,
      ],
      ['Call of Duty: Modern Warfare', 'COD Modern Warfare and Warzone', true],
      ['Call of Duty: Modern Warfare', 'Call of Duty 4: Modern Warfare', false],
      ['Call of Duty: Modern Warfare', 'Modern Warfare 2', false],
      ['Call of Duty 4: Modern Warfare', 'Modern Warfare (2019)', false],
      ['Call of Duty 4: Modern Warfare', 'a CoD4 classic', true],
      ['Call of Duty: Black Ops', 'Call of Duty: Black Ops II', false],
      ['Call of Duty: Black Ops 2', 'Call of Duty: Black Ops II', true],
      ['MW2', 'Modern Warfare 2', true],
      ['MW2', 'Modern Warfare 3', false],
      ['MW2', 'Modern Warfare', false],
      ['Grand Theft Auto V', 'GTA V', true],
      ['Grand Theft Auto V', 'Grand Theft Auto IV', false],
      ['Call of Duty: Warzone', "in Call of Duty: Warzone's Buy Station", true],
    ])('names %s in "%s": %s', (title, text, expected) => {
      expect(namesTitle(text, title)).toBe(expected);
    });
  });

  it('keeps a verdict only where its quote is really in that source', async () => {
    const { service } = build({
      sources: [
        // Invented words: not in the excerpt.
        {
          index: 1,
          relation: 'supports',
          quote: 'Stealth Chopper is a killstreak in Modern Warfare 2',
        },
        // Too short to ground anything.
        { index: 2, relation: 'contradicts', quote: 'max kills' },
      ],
    });
    expect((await assess(service)).map((row) => row.relation)).toEqual([
      'mentions',
      'mentions',
    ]);
  });

  it('reads the question, the page’s day and who speaks', async () => {
    const { service, provider } = build({
      claimTitle: '',
      claimChanges: true,
      claimIsSide: true,
      sources: [
        { index: 1, relation: 'mentions', official: true, quote: '' },
        { index: 2, relation: 'mentions', official: false, quote: '' },
      ],
    });
    const rows = await service.assess({
      jobId: 'job-1',
      reservationKey: 'k',
      claim: CLAIM,
      evidence: [{ ...WIKI, publishedAt: '2023-05-01' }, REDDIT],
      question: { prompt: 'وش هالبرنامج؟', answers: ['ماسنجر'] },
    });
    expect(rows[0]).toMatchObject({
      official: true,
      claimChanges: true,
      claimIsSide: true,
    });
    expect(rows[1]).not.toHaveProperty('official');
    const { prompt } = provider!.generateText.mock.calls[0][0] as {
      prompt: string;
    };
    expect(prompt).toContain('QUESTION: وش هالبرنامج؟\nRIGHT ANSWER: ماسنجر');
    expect(prompt).toContain('— 2023-05-01');
    // The reservation holds the rules and five full excerpts.
    expect(prompt.indexOf('CLAIM: ') / 3.6).toBeLessThan(
      ASSESSMENT_RULES_TOKENS,
    );
  });

  it('grounds a quote across the HTML entities a search snippet carries', () => {
    const { service } = build({});
    const rows = service.apply(
      [REDDIT],
      JSON.stringify({
        sources: [
          {
            index: 1,
            relation: 'contradicts',
            quote: "if it doesn't get taken down",
          },
        ],
      }),
    );
    expect(rows[0].relation).toBe('contradicts');
  });

  it('changes nothing on an answer that is not JSON, and grounds nothing on one with no sources', () => {
    const { service } = build({});
    expect(service.apply([WIKI], 'not json')).toEqual([WIKI]);
    expect(
      service
        .apply([{ ...WIKI, relation: 'supports' }], '{}')
        .map((row) => row.relation),
    ).toEqual(['mentions']);
  });

  it('reads nothing when the budget refuses, and changes nothing', async () => {
    const { service, provider } = build(
      {},
      {
        reserve: jest.fn(async () => {
          throw new Error('BUDGET_EXCEEDED');
        }),
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(provider!.generateText).not.toHaveBeenCalled();
  });

  it('settles a failed call and changes nothing', async () => {
    const { service, budget } = build(
      {},
      {
        provider: {
          generateText: jest.fn(async () => {
            throw Object.assign(new Error('timeout'), {});
          }),
        },
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      timedOut: true,
    });
  });

  it('reserves and sends one ceiling with room for a reasoning model to think and answer', async () => {
    const { service, budget, provider } = build({ sources: [] });
    await assess(service);
    // Staging job 6b12f977: 22 assessments used 207-1258 output tokens and
    // 2490-3224 prompt tokens; one ran into the old 1500 ceiling.
    expect(ASSESSMENT_MAX_OUTPUT_TOKENS).toBeGreaterThanOrEqual(2_500);
    expect(ASSESSMENT_PROMPT_TOKENS).toBeGreaterThanOrEqual(3_224);
    expect(budget.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        expected: {
          promptTokens: ASSESSMENT_PROMPT_TOKENS,
          cacheablePromptTokens: ASSESSMENT_RULES_TOKENS,
          maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
        },
      }),
    );
    expect(provider!.generateText).toHaveBeenCalledWith(
      expect.objectContaining({
        maxOutputTokens: ASSESSMENT_MAX_OUTPUT_TOKENS,
      }),
    );
  });

  it('reads nothing into an answer cut off at the ceiling, even one that parses, and settles at its usage', async () => {
    const verdict = {
      sources: [
        {
          index: 1,
          relation: 'contradicts',
          quote:
            'a Scorestreak featured in Call of Duty: Black Ops II and Call of Duty: Mobile',
        },
      ],
    };
    const { service, budget } = build(
      {},
      {
        provider: {
          generateText: jest.fn(async () => ({
            text: JSON.stringify(verdict),
            usage: { promptTokens: 2_985, completionTokens: 3_000 },
            diagnostics: { finishReason: 'length', reasoningTokens: 2_900 },
          })),
        },
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      usage: { promptTokens: 2_985, completionTokens: 3_000 },
      diagnostics: { finishReason: 'length', reasoningTokens: 2_900 },
    });
  });

  it('settles an empty answer that spent the ceiling thinking at its reported usage, not as a timeout', async () => {
    const { service, budget } = build(
      {},
      {
        provider: {
          generateText: jest.fn(async () => {
            throw Object.assign(new Error('OpenRouter returned no content'), {
              outputTokensExhausted: true,
              billableUsage: { promptTokens: 2_985, completionTokens: 3_000 },
            });
          }),
        },
      },
    );
    expect(await assess(service)).toEqual([WIKI, REDDIT]);
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:fact-assessment:cand-1:0:1',
      usage: { promptTokens: 2_985, completionTokens: 3_000 },
    });
  });

  it('prefers its own model, and is unavailable with no model or provider', () => {
    expect(
      build(
        {},
        { values: { ENGINE_FACT_ASSESSMENT_MODEL: 'fact-model' } },
      ).service.isAvailable(),
    ).toBe(true);
    expect(
      build({}, { values: { ENGINE_QUALITY_MODEL: '' } }).service.isAvailable(),
    ).toBe(false);
    expect(build({}, { provider: null }).service.isAvailable()).toBe(false);
  });
});
