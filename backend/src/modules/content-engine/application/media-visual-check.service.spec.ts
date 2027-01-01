import { BudgetExceededError } from '../domain/content-engine.constants';
import {
  MediaVisualCheckService,
  VISION_HIGH_DETAIL_PROMPT_TOKENS,
  VISION_MAX_OUTPUT_TOKENS,
  hexToChromaticHue,
} from './media-visual-check.service';
import { OpenRouterEmptyCompletionError } from '../infrastructure/openrouter-ai.provider';

const config = (values: Record<string, string>) => ({
  get: (key: string) => values[key],
});

const ON = {
  CONTENT_ENGINE_ENABLED: 'true',
  ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
  ENGINE_MEDIA_VISION_CHECK_ENABLED: 'true',
  ENGINE_PROVIDER_NAME: 'openrouter',
  ENGINE_QUALITY_MODEL: 'openai/gpt-4o-mini',
};

const request = {
  jobId: 'job-1',
  reservationKey: 'cand-1:item-image:abc',
  imageUrl: 'https://img.example/crest.png',
  question: 'وش اسم هذا النادي؟',
  acceptedAnswers: ['كريستال بالاس', 'Crystal Palace'],
  mustNotShow: ['club name spelled out in the badge'],
};

const build = (
  options: {
    values?: Record<string, string>;
    reply?: unknown;
    fail?: Error & { definitelyNotBilled?: boolean };
    reserveFails?: boolean;
    downloader?: { fetchImage: jest.Mock };
  } = {},
) => {
  const budget = {
    reserve: jest.fn(async () => {
      if (options.reserveFails) throw new Error('BATCH_CAP_EXCEEDED');
    }),
    settle: jest.fn(async () => undefined),
  };
  const provider = {
    generateText: jest.fn(async () => {
      if (options.fail) throw options.fail;
      return {
        text:
          typeof options.reply === 'string'
            ? options.reply
            : JSON.stringify(
                options.reply ?? {
                  readableText: '',
                  leaks: false,
                  reason: 'no text',
                },
              ),
        usage: { promptTokens: 2900, completionTokens: 30 },
      };
    }),
  };
    const service = new MediaVisualCheckService(
      budget as never,
      config(options.values ?? ON) as never,
      provider as never,
      options.downloader as never,
    );
    return { service, budget, provider };
};

describe('MediaVisualCheckService', () => {
  it('is off unless enrichment and its own switch are both on', () => {
    expect(build().service.isAvailable()).toBe(true);
    expect(
      build({
        values: { ...ON, ENGINE_MEDIA_VISION_CHECK_ENABLED: 'false' },
      }).service.isAvailable(),
    ).toBe(false);
    expect(
      build({
        values: { ...ON, ENGINE_MEDIA_ENRICHMENT_ENABLED: 'false' },
      }).service.isAvailable(),
    ).toBe(false);
  });

  it('makes no call and reserves nothing while off', async () => {
    const { service, budget, provider } = build({
      values: { ...ON, ENGINE_MEDIA_VISION_CHECK_ENABLED: '' },
    });
    expect(await service.check(request)).toEqual({ status: 'unchecked' });
    expect(budget.reserve).not.toHaveBeenCalled();
    expect(provider.generateText).not.toHaveBeenCalled();
  });

  it('shows the model the image, the question, the answers and what must not appear', async () => {
    const { service, provider, budget } = build();
    expect(await service.check(request)).toEqual({ status: 'clear' });
    const [sent] = provider.generateText.mock.calls[0] as unknown as [
      Record<string, any>,
    ];
    expect(sent.model).toBe('openai/gpt-4o-mini');
    expect(sent.images).toEqual(['https://img.example/crest.png']);
    expect(sent.imageDetail).toBe('low');
    expect(sent.prompt).toContain('وش اسم هذا النادي؟');
    expect(sent.prompt).toContain('Crystal Palace');
    expect(sent.prompt).toContain('club name spelled out in the badge');
    expect(budget.reserve).toHaveBeenCalledWith(
      expect.objectContaining({
        reservationId: 'job-1:media-vision:cand-1:item-image:abc',
        stage: 'media_vision',
        model: 'openai/gpt-4o-mini',
      }),
    );
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:media-vision:cand-1:item-image:abc',
      usage: { promptTokens: 2900, completionTokens: 30 },
    });
  });

  it('reports a leak with what was read', async () => {
    const { service } = build({
      reply: {
        readableText: 'CRYSTAL PALACE F.C.',
        leaks: true,
        reason: 'The ribbon spells the club name.',
      },
    });
    expect(await service.check(request)).toEqual({
      status: 'leaks',
      evidence: 'CRYSTAL PALACE F.C. — The ribbon spells the club name.',
      hasReadableText: true,
    });
  });

  it('says when a leak has no writing to remove, and when it is not the subject', async () => {
    // What the Gemini text-clean reads before it is paid for anything.
    const shown = build({
      reply: {
        readableText: '',
        leaks: true,
        reason: 'The forbidden trophy itself is in the picture.',
      },
    });
    expect(await shown.service.check(request)).toEqual({
      status: 'leaks',
      evidence: 'The forbidden trophy itself is in the picture.',
      hasReadableText: false,
    });
    const elsewhere = build({
      reply: {
        readableText: 'TWIX',
        leaks: true,
        depictsSubject: false,
        reason: 'A different bar, labelled.',
      },
    });
    expect(await elsewhere.service.check(request)).toMatchObject({
      status: 'leaks',
      hasReadableText: true,
      depictsSubject: false,
    });
  });

  it.each([
    ['an unparseable reply', { reply: 'not json' }],
    ['a reply with no verdict', { reply: { readableText: 'x' } }],
    ['a provider failure', { fail: new Error('timeout') }],
    ['a refused budget reservation', { reserveFails: true }],
  ])('answers unchecked, never clear, on %s', async (_name, options) => {
    const { service } = build(options);
    expect(await service.check(request)).toEqual({ status: 'unchecked' });
  });

  it('settles a failed call so the reservation is not left open', async () => {
    const rejected = Object.assign(new Error('400'), {
      definitelyNotBilled: true,
    });
    const { service, budget } = build({ fail: rejected });
    await service.check(request);
    expect(budget.settle).toHaveBeenCalledWith({
      reservationId: 'job-1:media-vision:cand-1:item-image:abc',
      providerRejected: true,
    });
  });

  it('prefers a dedicated vision model when one is configured', async () => {
    const { service, provider } = build({
      values: { ...ON, ENGINE_MEDIA_VISION_MODEL: 'google/gemini-flash' },
    });
    await service.check(request);
    expect(
      (provider.generateText.mock.calls[0] as unknown as [{ model: string }])[0]
        .model,
    ).toBe('google/gemini-flash');
  });
  describe('a picture from inside a game', () => {
    const inGame = {
      ...request,
      imageUrl: 'https://img.example/m1911.jpg',
      question: 'وش اسم هذا السلاح؟',
      acceptedAnswers: ['M1911'],
      mustNotShow: ['weapon name in the HUD'],
      inGameSubject: {
        name: 'M1911, Call of Duty: World at War',
        title: 'Call of Duty',
      },
    };

    it('asks whether the picture shows the subject inside the game', async () => {
      const { service, provider } = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: true,
          inGame: true,
          reason: 'An in-game view of the pistol.',
        },
      });
      expect(await service.check(inGame)).toEqual({ status: 'clear' });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.responseSchema.required).toEqual(
        expect.arrayContaining(['depictsSubject', 'inGame']),
      );
      expect(sent.prompt).toContain('INSIDE the video game Call of Duty');
      expect(sent.prompt).toContain('M1911, Call of Duty: World at War');
      expect(sent.prompt).toMatch(/real-world photograph/);
    });

    it("counts the game's own icons and clean renders as in-game", async () => {
      // Owner, 2026-12-04: the Call of Duty catalog's killstreak and visual
      // families are built on icons; a weapon render cut out on a plain
      // background is the game's too. Staging job 6b12ef8ba5c86bd1e5ff2bb9
      // refused the Black Ops Python render and the MW2 Stealth Bomber art
      // as "realistic, no game UI".
      const { service, provider } = build();
      await service.check(inGame);
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.prompt).toMatch(/killstreak, equipment or item icon/);
      expect(sent.prompt).toMatch(/render cut out on a plain background/);
      expect(sent.prompt).toMatch(/do not mark it false only because it looks realistic/);
      // Real-world photographs and replicas stay out.
      expect(sent.prompt).toMatch(/clearly NOT the game's graphics: a real-world photograph/);
      expect(sent.prompt).toMatch(/physical replica, toy, model or merchandise/);
    });

    it("carries the author's description so a namesake does not pass as the subject", async () => {
      const { service, provider } = build();
      await service.check({
        ...inGame,
        inGameSubject: {
          name: 'Ghost perk, Call of Duty: Modern Warfare 2',
          title: 'Call of Duty',
          description: 'أيقونة بيرك تخفي اللاعب عن رادار الخصوم',
        },
      });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.prompt).toContain(
        'as its author described the picture: أيقونة بيرك تخفي اللاعب عن رادار الخصوم',
      );
      expect(sent.prompt).toMatch(
        /a character when the question is about a perk, killstreak or item of that name/,
      );
    });

    it('says nothing of a description that was not given', async () => {
      const { service, provider } = build();
      await service.check(inGame);
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.prompt).not.toContain('as its author described');
    });

    it('refuses a real-world photograph, however clean of text', async () => {
      // Staging 2026-12-04: a 1950s portrait from the Dutch national archive
      // was attached as this pistol because it carried no writing.
      const { service } = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: false,
          inGame: false,
          reason: 'A black-and-white photo of an elderly woman.',
        },
      });
      const verdict = await service.check(inGame);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('not from inside Call of Duty');
    });

    it('refuses the real object photographed, even when it is the subject', async () => {
      const { service } = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: true,
          inGame: false,
          reason: 'A museum photo of a real M1911.',
        },
      });
      expect((await service.check(inGame)).status).toBe('off-subject');
    });

    it('refuses another thing from the same game', async () => {
      const { service } = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: false,
          inGame: true,
          reason: 'A different weapon.',
        },
      });
      const verdict = await service.check(inGame);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('does not show');
    });

    it('still reports a leak first', async () => {
      const { service } = build({
        reply: {
          readableText: 'M1911',
          leaks: true,
          depictsSubject: true,
          inGame: true,
          reason: 'The HUD names it.',
        },
      });
      expect((await service.check(inGame)).status).toBe('leaks');
    });

    it('answers unchecked, never clear, when the subject question went unanswered', async () => {
      const { service } = build({
        reply: { readableText: '', leaks: false, reason: 'no text' },
      });
      expect(await service.check(inGame)).toEqual({ status: 'unchecked' });
    });
  });

  describe('a picture that must show a named subject, outside a game', () => {
    const mars = {
      ...request,
      question: 'وش اسم هالشوكولاتة؟',
      acceptedAnswers: ['مارس', 'Mars'],
      mustNotShow: [],
      subject: { name: 'Mars', nameAr: 'مارس', description: 'صورة شوكولاتة مارس' },
    };
    /** A clean reply to the plain-subject schema. */
    const plain = {
      readableText: '',
      leaks: false,
      depictsSubject: true,
      overlaidText: false,
      claimedFraming: 'unstated',
      shownFraming: 'whole',
    };

    it('asks whether the picture shows it, and names what it is', async () => {
      const { service, provider } = build({
        reply: { ...plain, reason: 'a chocolate bar' },
      });
      await expect(service.check(mars)).resolves.toEqual({ status: 'clear' });
      const [call] = provider.generateText.mock.calls[0] as unknown as [
        { prompt: string; responseSchema: { required: string[] } },
      ];
      expect(call.prompt).toContain('The picture is meant to show: Mars (مارس)');
      expect(call.prompt).toContain('صورة شوكولاتة مارس');
      expect(call.responseSchema.required).toContain('depictsSubject');
      expect(call.responseSchema.required).not.toContain('inGame');
    });

    it('is off-subject when the picture shows something else of that name', async () => {
      const { service } = build({
        reply: { ...plain, depictsSubject: false, reason: 'the planet Mars' },
      });
      await expect(service.check(mars)).resolves.toEqual({
        status: 'off-subject',
        evidence: 'does not show Mars — the planet Mars',
      });
    });

    it('still reports a leak first', async () => {
      const { service } = build({
        reply: { readableText: 'MARS', leaks: true, depictsSubject: true, reason: 'wrapper' },
      });
      await expect(service.check(mars)).resolves.toMatchObject({ status: 'leaks' });
    });

    it('is unchecked, never clear, when the question was not answered', async () => {
      const { service } = build({
        reply: { readableText: '', leaks: false, reason: 'no text' },
      });
      await expect(service.check(mars)).resolves.toEqual({ status: 'unchecked' });
    });

    it('does not ask when no subject is given', async () => {
      const { service, provider } = build();
      await service.check(request);
      const [call] = provider.generateText.mock.calls[0] as unknown as [
        { prompt: string; responseSchema: { required: string[] } },
      ];
      expect(call.prompt).not.toContain('depictsSubject');
      expect(call.responseSchema.required).not.toContain('depictsSubject');
      expect(call.responseSchema.required).not.toContain('overlaidText');
    });

    it('asks for stamped-on text and both framings', async () => {
      const { service, provider } = build({ reply: plain });
      await service.check(mars);
      const [call] = provider.generateText.mock.calls[0] as unknown as [
        { prompt: string; responseSchema: { required: string[] } },
      ];
      expect(call.responseSchema.required).toEqual(
        expect.arrayContaining([
          'overlaidText',
          'claimedFraming',
          'shownFraming',
        ]),
      );
      expect(call.prompt).toContain('dreamstime');
      expect(call.prompt).toContain('photographer credit');
    });

    const hyena = {
      ...request,
      question: 'وش هذا الحيوان؟',
      acceptedAnswers: ['الضبع المرقط', 'الضبع', 'Hyena'],
      mustNotShow: [],
      subject: {
        name: 'Spotted hyena',
        nameAr: 'الضبع المرقط',
        description: 'صورة لحيوان مرقط يتحرك في السافانا، جسمه كله واضح',
      },
    };

    it('is off-subject when a watermark or credit strip is stamped on, even naming no answer', async () => {
      const { service } = build({
        reply: {
          ...plain,
          readableText: 'gettyimages Credit: Tosca Korver / 500px 2222496546',
          overlaidText: true,
          claimedFraming: 'whole',
          shownFraming: 'part',
          reason: 'agency strip',
        },
      });
      const verdict = await service.check(hyena);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('stamped on the photograph');
      expect(verdict.evidence).toContain('gettyimages');
    });

    it('is off-subject when the description claims the whole body and the picture is a portrait', async () => {
      const { service } = build({
        reply: {
          ...plain,
          claimedFraming: 'whole',
          shownFraming: 'part',
          reason: 'head and shoulders',
        },
      });
      const verdict = await service.check(hyena);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('whole Spotted hyena is in frame');
    });

    it('is off-subject when the description claims a close-up and the picture is the whole animal', async () => {
      const { service } = build({
        reply: {
          ...plain,
          claimedFraming: 'part',
          shownFraming: 'whole',
          reason: 'whole giraffe',
        },
      });
      await expect(service.check(hyena)).resolves.toMatchObject({
        status: 'off-subject',
      });
    });

    it('is clear when the framing matches, or the description states none', async () => {
      for (const [claimedFraming, shownFraming] of [
        ['whole', 'whole'],
        ['part', 'part'],
        ['unstated', 'part'],
        ['unstated', 'whole'],
      ]) {
        const { service } = build({
          reply: { ...plain, claimedFraming, shownFraming, reason: 'ok' },
        });
        await expect(service.check(hyena)).resolves.toEqual({
          status: 'clear',
        });
      }
    });

    it('is unchecked, never clear, when the overlay or framing answers are missing or unknown', async () => {
      for (const reply of [
        { readableText: '', leaks: false, depictsSubject: true, reason: 'x' },
        { ...plain, shownFraming: 'half' },
        { ...plain, claimedFraming: undefined },
      ]) {
        const { service } = build({ reply });
        await expect(service.check(hyena)).resolves.toEqual({
          status: 'unchecked',
        });
      }
    });
  });

  /**
   * Animals/wild round 2: a giraffe that was very likely generated passed as
   * clear, and a zebra head portrait passed as "neck stripes filling the
   * frame". Both questions are asked only when the catalog opts in.
   */
  describe('a family that takes real photographs, and a part that must fill the frame', () => {
    const plain = {
      readableText: '',
      leaks: false,
      depictsSubject: true,
      overlaidText: false,
      claimedFraming: 'part',
      shownFraming: 'detail',
      namedPart: 'neck stripes',
      namedPartVisible: true,
      // Asked of every photographOnly picture since animals prod-1.
      sceneProblems: [],
      descriptionMatches: true,
    };
    const zebra = {
      ...request,
      question: 'وش هذا الحيوان؟',
      acceptedAnswers: ['الحمار الوحشي', 'Zebra'],
      mustNotShow: [],
      subject: {
        name: 'Plains zebra stripes close-up',
        nameAr: 'خطوط الحمار الوحشي',
        description: 'خطوط رقبة الحمار الوحشي تملأ الإطار',
        photographOnly: true,
        partFillsFrame: true,
      },
    };
    const call = (provider: { generateText: jest.Mock }) =>
      (
        provider.generateText.mock.calls[0] as unknown as [
          {
            prompt: string;
            responseSchema: {
              required: string[];
              properties: Record<string, { enum?: string[] }>;
            };
          },
        ]
      )[0];

    it('asks for the medium and the finer framing only when the catalog says so', async () => {
      const asked = build({
        reply: { ...plain, medium: 'photograph', reason: 'ok' },
      });
      await asked.service.check(zebra);
      const strict = call(asked.provider);
      expect(strict.responseSchema.required).toContain('medium');
      expect(strict.responseSchema.properties.shownFraming.enum).toEqual([
        'whole',
        'head',
        'detail',
      ]);
      expect(strict.prompt).toContain('"ai-generated"');

      const before = build({
        reply: { ...plain, shownFraming: 'part', reason: 'ok' },
      });
      await before.service.check({
        ...zebra,
        subject: { name: 'Mars', nameAr: 'مارس' },
      });
      const old = call(before.provider);
      expect(old.responseSchema.required).not.toContain('medium');
      expect(old.responseSchema.properties.shownFraming.enum).toEqual([
        'whole',
        'part',
      ]);
      expect(old.prompt).not.toContain('"ai-generated"');
    });

    it('is clear for a real photograph of one detail', async () => {
      const { service } = build({
        reply: { ...plain, medium: 'photograph', reason: 'stripes fill it' },
      });
      await expect(service.check(zebra)).resolves.toEqual({ status: 'clear' });
    });

    it.each(['ai-generated', 'illustration', 'render'])(
      'is off-subject for a picture that is %s',
      async (medium) => {
        const { service } = build({
          reply: { ...plain, medium, reason: 'hooves do not match' },
        });
        const verdict = await service.check(zebra);
        expect(verdict.status).toBe('off-subject');
        expect(verdict.evidence).toContain(`not a real photograph (${medium})`);
      },
    );

    it('is off-subject for a head portrait where one part must fill the frame', async () => {
      const { service } = build({
        reply: {
          ...plain,
          medium: 'photograph',
          shownFraming: 'head',
          reason: 'zebra head with ears and muzzle',
        },
      });
      const verdict = await service.check(zebra);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('whole head or face');
    });

    it('is off-subject for the whole animal there too', async () => {
      const { service } = build({
        reply: {
          ...plain,
          medium: 'photograph',
          shownFraming: 'whole',
          reason: 'x',
        },
      });
      await expect(service.check(zebra)).resolves.toMatchObject({
        status: 'off-subject',
      });
    });

    it('lets a head portrait stand where the template does not ask for a detail', async () => {
      const { service } = build({
        reply: {
          ...plain,
          medium: 'photograph',
          shownFraming: 'head',
          reason: 'x',
        },
      });
      await expect(
        service.check({
          ...zebra,
          subject: { ...zebra.subject, partFillsFrame: false },
        }),
      ).resolves.toEqual({ status: 'unchecked' });
      const face = build({
        reply: {
          ...plain,
          medium: 'photograph',
          shownFraming: 'part',
          reason: 'x',
        },
      });
      await expect(
        face.service.check({
          ...zebra,
          subject: { ...zebra.subject, partFillsFrame: false },
        }),
      ).resolves.toEqual({ status: 'clear' });
    });

    describe('the part the description and the catalog name (round 3 rhino)', () => {
      const rhino = {
        ...zebra,
        acceptedAnswers: ['وحيد القرن', 'Rhino'],
        subject: {
          name: 'White rhinoceros horn close-up',
          nameAr: 'قرن وحيد القرن الأبيض',
          description:
            'لقطة مقرّبة لقرن على خطم حيوان ضخم، والجلد يظهر حول القرن.',
          photographOnly: true,
          partFillsFrame: true,
          requiredPart: 'the horn on the snout',
        },
      };
      // What the round 3 picture was: an eye and muddy wrinkled skin.
      const eyeAndSkin = {
        ...plain,
        medium: 'photograph',
        namedPart: 'horn',
        namedPartVisible: false,
        requiredPartVisible: false,
        reason: 'an eye with lashes in wrinkled, muddy skin; no horn',
      };

      it('asks which part is named, whether it is there, and for the catalog part', async () => {
        const asked = build({
          reply: {
            ...eyeAndSkin,
            namedPartVisible: true,
            requiredPartVisible: true,
          },
        });
        await asked.service.check(rhino);
        const sent = call(asked.provider);
        expect(sent.responseSchema.required).toEqual(
          expect.arrayContaining([
            'namedPart',
            'namedPartVisible',
            'requiredPartVisible',
          ]),
        );
        expect(sent.prompt).toContain('the horn on the snout');
        expect(sent.prompt).toContain('is NOT a horn');

        const noCatalog = build({ reply: { ...plain, medium: 'photograph' } });
        await noCatalog.service.check(zebra);
        expect(call(noCatalog.provider).responseSchema.required).not.toContain(
          'requiredPartVisible',
        );
      });

      it('refuses the eye-and-skin picture the round 3 check passed as clear', async () => {
        const { service } = build({ reply: eyeAndSkin });
        const verdict = await service.check(rhino);
        expect(verdict.status).toBe('off-subject');
        expect(verdict.evidence).toContain('the horn on the snout');
      });

      it('refuses a picture without the part the description names, with no catalog part', async () => {
        const { service } = build({ reply: eyeAndSkin });
        const verdict = await service.check({
          ...rhino,
          subject: { ...rhino.subject, requiredPart: undefined },
        });
        expect(verdict.status).toBe('off-subject');
        expect(verdict.evidence).toContain('names the horn');
      });

      it('is clear when the horn is there', async () => {
        const { service } = build({
          reply: {
            ...eyeAndSkin,
            namedPartVisible: true,
            requiredPartVisible: true,
            reason: 'horn on the snout fills the frame',
          },
        });
        await expect(service.check(rhino)).resolves.toEqual({
          status: 'clear',
        });
      });

      it('is unchecked, never clear, when the part answers are missing', async () => {
        for (const missing of [
          'namedPart',
          'namedPartVisible',
          'requiredPartVisible',
        ]) {
          const reply: Record<string, unknown> = {
            ...eyeAndSkin,
            namedPartVisible: true,
            requiredPartVisible: true,
          };
          delete reply[missing];
          const { service } = build({ reply });
          await expect(service.check(rhino)).resolves.toEqual({
            status: 'unchecked',
          });
        }
      });

      it('asks nothing about parts where no detail is required', async () => {
        const { service, provider } = build({
          reply: { ...plain, shownFraming: 'part', medium: 'photograph' },
        });
        await expect(
          service.check({
            ...rhino,
            subject: { ...rhino.subject, partFillsFrame: false },
          }),
        ).resolves.toEqual({ status: 'clear' });
        expect(call(provider).responseSchema.required).not.toContain(
          'namedPart',
        );
      });
    });

    it('is unchecked, never clear, when the medium is missing or unknown', async () => {
      for (const medium of [undefined, 'photo']) {
        const { service } = build({ reply: { ...plain, medium, reason: 'x' } });
        await expect(service.check(zebra)).resolves.toEqual({
          status: 'unchecked',
        });
      }
    });
  });

  /**
   * Food prod 6b2961cc / 6b29657a (2026-12-21): a plain scoop passed as
   * `clear` for Baskin-Robbins and a plain glazed doughnut for Krispy Kreme.
   * A «which place?» picture must show something distinctive of the place.
   */
  describe('a «which place, which dish?» picture (food 2026-12-21)', () => {
    const passing = {
      readableText: '',
      leaks: false,
      depictsSubject: true,
      overlaidText: false,
      claimedFraming: 'unstated',
      shownFraming: 'whole',
      showsDistinctive: true,
      reason: 'the pink-and-brown cup and the store counter',
    };
    const baskin = {
      ...request,
      question: 'وش هالمحل؟',
      acceptedAnswers: ['باسكن روبنز', 'Baskin-Robbins'],
      mustNotShow: ['Baskin-Robbins', 'باسكن روبنز'],
      subject: {
        name: 'Baskin-Robbins',
        nameAr: 'باسكن روبنز',
        distinctiveOf: 'Baskin-Robbins (باسكن روبنز)',
      },
    };
    const sent = (provider: { generateText: jest.Mock }) =>
      (
        provider.generateText.mock.calls[0] as unknown as [
          { prompt: string; responseSchema: { required: string[] } },
        ]
      )[0];

    it('asks, in the same look, whether the picture is distinctive of the place', async () => {
      const { service, provider } = build({ reply: passing });
      await expect(service.check(baskin)).resolves.toEqual({
        status: 'clear',
      });
      expect(provider.generateText).toHaveBeenCalledTimes(1);
      const call = sent(provider);
      expect(call.responseSchema.required).toContain('showsDistinctive');
      expect(call.prompt).toContain('Baskin-Robbins (باسكن روبنز)');
      expect(call.prompt).toContain('a bare logo');
      // Not the animal questions.
      expect(call.responseSchema.required).not.toContain('sceneProblems');
    });

    it('is off-subject for a generic item any shop could serve', async () => {
      const { service } = build({
        reply: {
          ...passing,
          showsDistinctive: false,
          reason: 'a plain scoop of vanilla ice cream',
        },
      });
      const verdict = await service.check(baskin);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('distinctive of Baskin-Robbins');
    });

    it('is unchecked, never clear, when the question is not answered', async () => {
      const { service } = build({
        reply: { ...passing, showsDistinctive: undefined },
      });
      await expect(service.check(baskin)).resolves.toEqual({
        status: 'unchecked',
      });
    });

    it('does not ask it of any other subject', async () => {
      const { service, provider } = build({ reply: passing });
      await service.check({
        ...baskin,
        subject: { name: 'Baskin-Robbins', nameAr: 'باسكن روبنز' },
      });
      expect(JSON.stringify(sent(provider).responseSchema)).not.toContain(
        'showsDistinctive',
      );
    });
  });

  /**
   * Animals prod-1 (2026-12-12): 33 of 48 picture questions rejected, most
   * of them passed as `clear` by this check: zoo fences and cage mesh, a
   * drone, a two-panel composite, a canvas-print mockup, a 1913 book plate, a
   * raw octopus arm, a bleeding rhino, an American sidewinder for the horned
   * viper, a land tortoise for the sea turtle, a whole woodpecker as a
   * close-up, a peacock head for "a tail-feather eye", and birds standing
   * under alt text that said "flying".
   */
  describe('a real-photo animal family (animals prod-1)', () => {
    const passing = {
      readableText: '',
      leaks: false,
      depictsSubject: true,
      overlaidText: false,
      claimedFraming: 'part',
      shownFraming: 'part',
      medium: 'photograph',
      sceneProblems: [],
      descriptionMatches: true,
      showsSpecies: true,
      requiredPartVisible: true,
      reason: 'ok',
    };
    const viper = {
      ...request,
      question: 'وش هذا الحيوان؟',
      acceptedAnswers: ['الأفعى', 'حية'],
      mustNotShow: [],
      subject: {
        name: 'Cerastes cerastes head close-up',
        nameAr: 'راس الأفعى القرناء',
        description: 'لقطة مقرّبة لراس زاحف بقرنين صغيرين فوق العينين',
        photographOnly: true,
        closeUp: true,
        species: 'Cerastes cerastes',
        requiredPart: 'the head with the two horns above the eyes',
      },
    };
    const sent = (provider: { generateText: jest.Mock }) =>
      (
        provider.generateText.mock.calls[0] as unknown as [
          {
            prompt: string;
            responseSchema: {
              required: string[];
              properties: Record<
                string,
                { enum?: string[]; items?: { enum?: string[] } }
              >;
            };
          },
        ]
      )[0];

    it('is clear for a live animal of the catalog species, part shown, nothing wrong', async () => {
      const { service } = build({ reply: passing });
      await expect(service.check(viper)).resolves.toEqual({ status: 'clear' });
    });

    it('asks for scene problems, the species, the description and the catalog part', async () => {
      const { service, provider } = build({ reply: passing });
      await service.check({
        ...viper,
        sourceTitle: 'Sidewinder head close up.jpg',
      });
      const call = sent(provider);
      expect(call.responseSchema.required).toEqual(
        expect.arrayContaining([
          'sceneProblems',
          'showsSpecies',
          'descriptionMatches',
          'requiredPartVisible',
        ]),
      );
      expect(call.responseSchema.properties.sceneProblems.items?.enum).toEqual(
        expect.arrayContaining([
          'enclosure',
          'human-made-object',
          'composite',
          'product-mockup',
          'black-and-white-or-old-print',
          'dead-or-handled',
          'blood-or-injury',
        ]),
      );
      expect(call.prompt).toContain('Cerastes cerastes');
      expect(call.prompt).toContain('Sidewinder head close up.jpg');
      expect(call.prompt).toContain('the head with the two horns above the eyes');
    });

    it.each([
      'enclosure',
      'human-made-object',
      'composite',
      'product-mockup',
      'black-and-white-or-old-print',
      'edited-colours',
      'dead-or-handled',
      'blood-or-injury',
      'several-animals',
    ])('is off-subject for a picture with %s', async (problem) => {
      const { service } = build({
        reply: { ...passing, sceneProblems: [problem], reason: 'seen' },
      });
      const verdict = await service.check(viper);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain(problem);
    });

    it('is off-subject for another species (the American sidewinder)', async () => {
      const { service } = build({
        reply: {
          ...passing,
          showsSpecies: false,
          reason: 'Crotalus cerastes, a rattlesnake',
        },
      });
      const verdict = await service.check(viper);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('Cerastes cerastes');
    });

    it('is off-subject when the description is contradicted (flying, but standing)', async () => {
      const { service } = build({
        reply: {
          ...passing,
          claimedFraming: 'unstated',
          shownFraming: 'whole',
          descriptionMatches: false,
          reason: 'the bird stands on a post',
        },
      });
      const verdict = await service.check({
        ...viper,
        subject: {
          name: 'Barn owl',
          description: 'بومة تحلق والجسم كله داخل الإطار',
          photographOnly: true,
          species: 'Barn owl',
        },
      });
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('description');
    });

    it('refuses the whole animal for a close-up even when the alt text claims nothing', async () => {
      const { service } = build({
        reply: {
          ...passing,
          claimedFraming: 'unstated',
          shownFraming: 'whole',
          reason: 'a whole woodpecker on a trunk',
        },
      });
      const verdict = await service.check(viper);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('close-up');
    });

    it('refuses a close-up without the catalog part, whatever the template (peacock head)', async () => {
      const { service } = build({
        reply: {
          ...passing,
          requiredPartVisible: false,
          reason: 'a peacock head with its crest',
        },
      });
      const verdict = await service.check(viper);
      expect(verdict.status).toBe('off-subject');
      expect(verdict.evidence).toContain('must show');
    });

    it('is unchecked, never clear, when any of the new answers is missing', async () => {
      for (const missing of [
        'sceneProblems',
        'showsSpecies',
        'descriptionMatches',
        'requiredPartVisible',
      ]) {
        const reply: Record<string, unknown> = { ...passing };
        delete reply[missing];
        const { service } = build({ reply });
        await expect(service.check(viper)).resolves.toEqual({
          status: 'unchecked',
        });
      }
      const { service } = build({
        reply: { ...passing, sceneProblems: ['a fence'] },
      });
      await expect(service.check(viper)).resolves.toEqual({
        status: 'unchecked',
      });
    });

    it('asks none of it of a family that did not opt in', async () => {
      const { service, provider } = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: true,
          overlaidText: false,
          claimedFraming: 'unstated',
          shownFraming: 'whole',
          reason: 'ok',
        },
      });
      await expect(
        service.check({
          ...viper,
          subject: { name: 'Mars', nameAr: 'مارس', description: 'شوكولاتة' },
        }),
      ).resolves.toEqual({ status: 'clear' });
      const call = sent(provider);
      for (const field of [
        'sceneProblems',
        'showsSpecies',
        'descriptionMatches',
        'requiredPartVisible',
      ])
        expect(call.responseSchema.required).not.toContain(field);
    });
  });

  describe('an empty or cut-off answer is a look that did not happen', () => {
    it.each([
      ['an empty reply', ''],
      ['a whitespace reply', '   '],
      ['a reply cut off mid-object', '{"readableText":"","leaks":fal'],
    ])('answers unchecked on %s', async (_name, reply) => {
      const { service } = build({ reply });
      expect(await service.check(request)).toEqual({ status: 'unchecked' });
    });

    it('answers unchecked when a reasoning model spent every token thinking, and settles what was billed', async () => {
      // Staging 2026-12-04 16:15:25 UTC: finish_reason length, 200 completion
      // tokens, all reasoning, no content.
      const exhausted = new OpenRouterEmptyCompletionError({
        finishReason: 'length',
        promptTokens: 3100,
        completionTokens: 200,
        reasoningTokens: 200,
      });
      const { service, budget } = build({ fail: exhausted });
      expect(await service.check(request)).toEqual({ status: 'unchecked' });
      expect(budget.settle).toHaveBeenCalledWith({
        reservationId: 'job-1:media-vision:cand-1:item-image:abc',
        usage: { promptTokens: 3100, completionTokens: 200 },
      });
    });

    it('leaves a reasoning model room to think before it answers', async () => {
      const { service, provider, budget } = build();
      await service.check(request);
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(VISION_MAX_OUTPUT_TOKENS).toBeGreaterThanOrEqual(1_000);
      expect(sent.maxOutputTokens).toBe(VISION_MAX_OUTPUT_TOKENS);
      // The reservation and the ceiling sent are the same number.
      expect(budget.reserve).toHaveBeenCalledWith(
        expect.objectContaining({
          expected: expect.objectContaining({
            maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
          }),
        }),
      );
    });

    it('fetches Referer-blocked Fandom CDN images server-side as inline data URIs for vision', async () => {
      const fetchImage = jest.fn(async () => ({
        bytes: Buffer.from([0x89, 0x50, 0x4e, 0x47]),
        image: { mimetype: 'image/png', format: 'png', width: 800, height: 600 },
      }));
      const { service, provider, budget } = build({
        downloader: { fetchImage },
      });
      const result = await service.check({
        ...request,
        imageUrl:
          'https://static.wikia.nocookie.net/naruto/images/1/1f/Minato_Namikaze.PNG/revision/latest?cb=20150924051028',
      });

      expect(result).toEqual({ status: 'clear' });
      expect(fetchImage).toHaveBeenCalledTimes(1);
      expect(budget.reserve).toHaveBeenCalledTimes(1);
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        { images: string[] },
      ];
      expect(sent.images[0]).toMatch(/^data:image\/(jpeg|png);base64,/);
    });

    it('returns unchecked without reserving vision budget when a Fandom CDN inline fetch fails', async () => {
      const fetchImage = jest.fn(async () => {
        throw new Error('HTTP_STATUS_NOT_OK');
      });
      const { service, provider, budget } = build({
        downloader: { fetchImage },
      });
      const result = await service.check({
        ...request,
        imageUrl:
          'https://static.wikia.nocookie.net/naruto/images/1/1f/Minato_Namikaze.PNG/revision/latest?cb=20150924051028',
      });

      expect(result).toEqual({ status: 'unchecked' });
      expect(budget.reserve).not.toHaveBeenCalled();
      expect(provider.generateText).not.toHaveBeenCalled();
    });
  });

  describe('a listed anime subject that is not a character', () => {
    const promptFor = async (listedKind?: 'club-or-brand-mark' | 'person') => {
      const { service, provider } = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: true,
          inGame: true,
          reason: 'ok',
        },
      });
      await service.check({
        ...request,
        inGameSubject: {
          realm: 'in-anime',
          name: 'Akatsuki',
          title: 'Naruto',
          ...(listedKind ? { listedKind } : {}),
        },
      });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        { prompt: string },
      ];
      return sent.prompt;
    };

    it('takes an emblem alone, which a character’s picture never is', async () => {
      const mark = await promptFor('club-or-brand-mark');
      expect(mark).toContain('exact emblem of Akatsuki');
      expect(mark).not.toContain('a kanji/symbol alone');
      for (const kind of ['person', undefined] as const)
        expect(await promptFor(kind)).toContain('a kanji/symbol alone');
    });
  });

  describe('colour-hue extraction (colourTargetPart)', () => {
    it('converts vivid hex colours to 0..359 hue and rejects achromatic values', () => {
      expect(hexToChromaticHue('#FF0000')).toEqual({ hue: 0, hex: '#ff0000' });
      expect(hexToChromaticHue('#FF8000')).toEqual({ hue: 30, hex: '#ff8000' });
      expect(hexToChromaticHue('#00FF00')).toEqual({ hue: 120, hex: '#00ff00' });
      expect(hexToChromaticHue('#0000FF')).toEqual({ hue: 240, hex: '#0000ff' });
      expect(hexToChromaticHue('#000000')).toBeUndefined();
      expect(hexToChromaticHue('#FFFFFF')).toBeUndefined();
      expect(hexToChromaticHue('#808080')).toBeUndefined();
      expect(hexToChromaticHue('#1A1918')).toBeUndefined();
      expect(hexToChromaticHue('not-a-hex')).toBeUndefined();
    });

    it('returns extractedHue and extractedHex when the target part is visible and chromatic', async () => {
      const { service, provider } = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: true,
          inGame: true,
          targetColourHex: '#FF7A00',
          reason: 'Orange jacket clearly visible on Naruto.',
        },
      });
      const result = await service.check({
        ...request,
        inGameSubject: {
          realm: 'in-anime',
          name: 'Naruto Uzumaki',
          title: 'Naruto',
        },
        colourTargetPart: 'orange jumpsuit jacket',
      });
      expect(result).toEqual({
        status: 'clear',
        extractedHue: 29,
        extractedHex: '#ff7a00',
      });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        { prompt: string },
      ];
      expect(sent.prompt).toContain('orange jumpsuit jacket');
    });

    it('still extracts hue and returns clear for colourTargetPart even when text leaks is true', async () => {
      const { service } = build({
        reply: {
          readableText: 'Naruto',
          leaks: true,
          depictsSubject: true,
          inGame: true,
          targetColourHex: '#FF7A00',
          reason: 'Anime logo visible in corner, orange jacket clearly visible',
        },
      });
      const result = await service.check({
        ...request,
        inGameSubject: {
          realm: 'in-anime',
          name: 'Naruto Uzumaki',
          title: 'Naruto',
        },
        colourTargetPart: 'orange jumpsuit jacket',
      });
      expect(result).toEqual({
        status: 'clear',
        extractedHue: 29,
        extractedHex: '#ff7a00',
      });
    });

    it('returns off-subject when the target part is achromatic or not visible', async () => {
      const achromatic = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: true,
          inGame: true,
          targetColourHex: '#222222',
          reason: 'Jacket appears dark grey/black in shadow.',
        },
      });
      expect(
        await achromatic.service.check({
          ...request,
          inGameSubject: {
            realm: 'in-anime',
            name: 'Naruto Uzumaki',
            title: 'Naruto',
          },
          colourTargetPart: 'orange jumpsuit jacket',
        }),
      ).toMatchObject({ status: 'off-subject' });

      const hidden = build({
        reply: {
          readableText: '',
          leaks: false,
          depictsSubject: true,
          inGame: true,
          targetColourHex: '',
          reason: 'Close-up face shot; jacket is out of frame.',
        },
      });
      expect(
        await hidden.service.check({
          ...request,
          inGameSubject: {
            realm: 'in-anime',
            name: 'Naruto Uzumaki',
            title: 'Naruto',
          },
          colourTargetPart: 'orange jumpsuit jacket',
        }),
      ).toMatchObject({ status: 'off-subject' });
    });
  });

  describe('checkOddPieceOriginal', () => {
    const oddPieceInput = {
      jobId: 'job-1',
      reservationKey: 'cand-1:original-image:0',
      imageBytes: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      imageMimetype: 'image/png',
      targetVehicleIdentity: 'chevrolet-camaro-ss-2016',
      targetVehicleLabel: '2016 Chevrolet Camaro SS',
      viewType: 'exterior-rear' as const,
      intruderPartIdentity: 'rear-taillights',
      partDescription: 'rear taillights',
    };

    const passingReply = {
      showsTargetVehicle: true,
      generationMatches: true,
      viewMatches: true,
      partVisible: true,
      partFrameShare: 0.09,
      targetIsMainSubject: true,
      revealingText: false,
      partBoxes: [
        { x: 0.2, y: 0.4, width: 0.15, height: 0.08 },
        { x: 0.65, y: 0.4, width: 0.15, height: 0.08 },
        { x: 0.9, y: 0.95, width: 0.3, height: 0.3 },
        { x: 0.5, y: 0.5, width: 0, height: 0.1 },
      ],
      badgeBoxes: [{ x: 0.45, y: 0.42, width: 0.08, height: 0.05 }],
      reason:
        'Rear view of a sixth-gen Camaro SS with taillights clearly visible; spectators in background.',
    };

    it('accepts a passing photo (including background spectators/cars when target is main subject), sends high-detail inline image with strict schema, and settles budget', async () => {
      const { service, provider, budget } = build({ reply: passingReply });

      const result = await service.checkOddPieceOriginal(oddPieceInput);

      expect(result).toEqual({
        status: 'clear',
        evidence: passingReply.reason,
        oddPieceCheck: {
          showsTargetVehicle: true,
          generationMatches: true,
          viewMatches: true,
          partVisible: true,
          partFrameShare: 0.09,
          // Boxes are clipped to the frame; empty ones are dropped.
          partBoxes: [
            { x: 0.2, y: 0.4, width: 0.15, height: 0.08 },
            { x: 0.65, y: 0.4, width: 0.15, height: 0.08 },
            { x: 0.9, y: 0.95, width: expect.closeTo(0.1), height: expect.closeTo(0.05) },
          ],
          badgeBoxes: [{ x: 0.45, y: 0.42, width: 0.08, height: 0.05 }],
          targetIsMainSubject: true,
          revealingText: false,
        },
      });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.imageDetail).toBe('high');
      expect(sent.images[0]).toMatch(/^data:image\/(jpeg|png);base64,/);
      expect(sent.prompt).toContain('2016 Chevrolet Camaro SS');
      expect(sent.prompt).toContain('exterior-rear');
      expect(sent.prompt).toContain('rear-taillights');
      expect(sent.prompt).toContain('targetIsMainSubject');
      expect(sent.prompt).toContain('badgeBoxes');
      expect(sent.prompt).toContain('between or above the taillights');
      expect(sent.responseSchema.properties.badgeBoxes.maxItems).toBe(4);
      expect(sent.prompt).toContain('in the background are acceptable');
      expect(sent.responseSchema.required).toEqual([
        'showsTargetVehicle',
        'generationMatches',
        'viewMatches',
        'partVisible',
        'partFrameShare',
        'targetIsMainSubject',
        'revealingText',
        'partBoxes',
        'badgeBoxes',
        'reason',
      ]);
      expect(budget.reserve).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId: 'job-1:media-vision:cand-1:original-image:0',
          stage: 'media_vision',
          expected: expect.objectContaining({
            promptTokens: VISION_HIGH_DETAIL_PROMPT_TOKENS,
          }),
        }),
      );
      expect(budget.settle).toHaveBeenCalledWith({
        reservationId: 'job-1:media-vision:cand-1:original-image:0',
        usage: { promptTokens: 2900, completionTokens: 30 },
      });
    });

    it('accepts generationMatches === "unsure" when all other checks pass', async () => {
      const { service } = build({
        reply: { ...passingReply, generationMatches: 'unsure' },
      });
      const result = await service.checkOddPieceOriginal(oddPieceInput);
      expect(result.status).toBe('clear');
      expect(result.oddPieceCheck?.generationMatches).toBe('unsure');
    });

    it('asks for the rim face only on wheel-rim checks', async () => {
      const promptFor = async (intruderPartIdentity: string) => {
        const { service, provider } = build({ reply: passingReply });
        await service.checkOddPieceOriginal({
          ...oddPieceInput,
          intruderPartIdentity,
        });
        return (
          provider.generateText.mock.calls[0] as unknown as [
            { prompt: string },
          ]
        )[0].prompt;
      };

      expect(await promptFor('wheel-rim')).toMatch(
        /straight-on front or rear shot where the wheels show mostly as tyre edges is false/,
      );
      expect(await promptFor('front-grille')).not.toMatch(/rim face/);
    });

    it('accepts three-quarter views for exterior-front, exterior-rear, and exterior-side while keeping interior-cockpit strict', async () => {
      const promptFor = async (
        viewType:
          | 'exterior-front'
          | 'exterior-rear'
          | 'exterior-side'
          | 'interior-cockpit',
      ): Promise<string> => {
        const { service, provider } = build({ reply: passingReply });
        await service.checkOddPieceOriginal({ ...oddPieceInput, viewType });
        return (
          provider.generateText.mock.calls[0] as unknown as [
            { prompt: string },
          ]
        )[0].prompt;
      };

      const frontPrompt = await promptFor('exterior-front');
      expect(frontPrompt).toMatch(/front or front three-quarter/i);
      expect(frontPrompt).toMatch(/clearly visible/i);

      const rearPrompt = await promptFor('exterior-rear');
      expect(rearPrompt).toMatch(/rear or rear three-quarter/i);
      expect(rearPrompt).toMatch(/clearly visible/i);

      const sidePrompt = await promptFor('exterior-side');
      expect(sidePrompt).toMatch(
        /side profile, front three-quarter, or rear three-quarter/i,
      );
      expect(sidePrompt).toMatch(/clearly visible/i);

      const interiorPrompt = await promptFor('interior-cockpit');
      expect(interiorPrompt).toMatch(/strictly inside the cabin/i);
      expect(interiorPrompt).not.toMatch(/three-quarter/i);
    });

    it.each([
      ['wrong vehicle', { showsTargetVehicle: false }, 'off-subject', 'wrong vehicle'],
      ['wrong generation', { generationMatches: false }, 'off-subject', 'wrong generation'],
      ['wrong view', { viewMatches: false }, 'off-subject', 'wrong view'],
      ['part hidden', { partVisible: false }, 'off-subject', 'part not visible'],
      ['part too small (<0.02)', { partFrameShare: 0.015 }, 'off-subject', 'part too small'],
      ['competing vehicle / not main subject', { targetIsMainSubject: false }, 'off-subject', 'target not main subject'],
      ['revealing text overlay', { revealingText: true }, 'leaks', 'revealing text'],
    ])(
      'rejects when %s',
      async (_label, patch, expectedStatus, expectedReason) => {
        const { service } = build({ reply: { ...passingReply, ...patch } });
        const result = await service.checkOddPieceOriginal(oddPieceInput);
        expect(result.status).toBe(expectedStatus);
        expect(result.evidence).toContain(expectedReason);
      },
    );

    it('returns unchecked without reserving when disabled or on malformed/provider error', async () => {
      const off = build({
        values: { ...ON, ENGINE_MEDIA_VISION_CHECK_ENABLED: 'false' },
      });
      expect(await off.service.checkOddPieceOriginal(oddPieceInput)).toEqual({
        status: 'unchecked',
      });
      expect(off.budget.reserve).not.toHaveBeenCalled();

      const badJson = build({ reply: { showsTargetVehicle: true } });
      expect(
        await badJson.service.checkOddPieceOriginal(oddPieceInput),
      ).toEqual({ status: 'unchecked' });

      const failed = build({ fail: new Error('network error') });
      expect(
        await failed.service.checkOddPieceOriginal(oddPieceInput),
      ).toEqual({ status: 'unchecked' });
      expect(failed.budget.settle).toHaveBeenCalled();
    });
  });

  describe('checkOddPieceEdit', () => {
    const editInput = {
      jobId: 'job-1',
      reservationKey: 'cand-1:modified-image:check',
      originalBytes: Buffer.from([0xff, 0xd8, 0xff, 0x01]),
      editedBytes: Buffer.from([0xff, 0xd8, 0xff, 0x02]),
      mimetype: 'image/jpeg',
      targetVehicleLabel: '2016 Chevrolet Camaro SS',
      intruderVehicleLabel: '2018 Ford Mustang GT',
      intruderPartIdentity: 'front-grille',
    };
    const goodReply = {
      originalDesign: 'seven vertical slots with honeycomb mesh',
      editedDesign: 'wide trapezoid with horizontal bars',
      originalBadges: 'bowtie in the middle of the grille',
      editedBadges: 'bowtie in the middle of the grille',
      partShapeChanged: true,
      onlyLightingChanged: false,
      addedLogoOrText: false,
      damageOutsidePart: false,
      visiblePatchOrSeam: false,
      reason: 'The grille has a new hexagonal mesh.',
    };

    it('clears a clean edit and sends both images', async () => {
      const { service, provider, budget } = build({ reply: goodReply });
      expect(await service.checkOddPieceEdit(editInput)).toEqual({
        status: 'clear',
        issues: [],
        reason: goodReply.reason,
      });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.images).toHaveLength(2);
      expect(sent.prompt).toContain('originalBadges');
      expect(sent.prompt).toContain('merged with another brand');
      expect(sent.responseSchema.required).toEqual(
        expect.arrayContaining(['originalBadges', 'editedBadges']),
      );
      expect(budget.settle).toHaveBeenCalled();
    });

    it.each([
      ['a logo was added', { addedLogoOrText: true }, 'added logo or text'],
      ['only lighting changed', { onlyLightingChanged: true }, 'only the lighting changed'],
      ['the shape did not change', { partShapeChanged: false }, 'part shape not changed'],
      ['the area around was damaged', { damageOutsidePart: true }, 'damage around the part'],
      ['a patch or seam shows', { visiblePatchOrSeam: true }, 'visible patch or seam on the part'],
    ])('rejects when %s', async (_label, patch, issue) => {
      const { service } = build({ reply: { ...goodReply, ...patch } });
      const result = await service.checkOddPieceEdit(editInput);
      expect(result.status).toBe('rejected');
      expect(result.issues).toContain(issue);
    });

    it('never blocks: unchecked when off, malformed or failing', async () => {
      const off = build({
        values: { ...ON, ENGINE_MEDIA_VISION_CHECK_ENABLED: 'false' },
      });
      expect((await off.service.checkOddPieceEdit(editInput)).status).toBe(
        'unchecked',
      );
      expect(off.budget.reserve).not.toHaveBeenCalled();
      const bad = build({ reply: { partShapeChanged: true } });
      expect((await bad.service.checkOddPieceEdit(editInput)).status).toBe(
        'unchecked',
      );
      const failed = build({ fail: new Error('network error') });
      expect((await failed.service.checkOddPieceEdit(editInput)).status).toBe(
        'unchecked',
      );
    });
  });

  describe('tagVehiclePhoto', () => {
    const sampleBytes = Buffer.from([0xff, 0xd8, 0xff, 0xd9]);
    const scope = {
      jobId: 'media-library-import:batch-1',
      reservationKey: 'vehicle-tag:0:abcdef123456',
    };
    const passingTagReply = {
      make: 'Chevrolet',
      model: 'Corvette',
      generation: 'C7',
      yearFrom: 2014,
      yearTo: 2019,
      view: 'exterior-front',
      visibleParts: ['front-grille', 'headlights-pair', 'not-a-real-part'],
      isSingleCarMainSubject: true,
      revealingText: false,
      reason: 'Clear front three-quarter photograph of a C7 Corvette.',
    };

    it('reserves and settles budget with high-detail vision and maps tagged metadata', async () => {
      const { service, budget, provider } = build({ reply: passingTagReply });
      const result = await service.tagVehiclePhoto(
        sampleBytes,
        'image/jpeg',
        scope,
      );

      expect(budget.reserve).toHaveBeenCalledWith(
        expect.objectContaining({
          reservationId:
            'media-library-import:batch-1:media-vision:vehicle-tag:0:abcdef123456',
          jobId: 'media-library-import:batch-1',
          stage: 'media_vision',
          expected: {
            promptTokens: VISION_HIGH_DETAIL_PROMPT_TOKENS,
            maxOutputTokens: VISION_MAX_OUTPUT_TOKENS,
          },
        }),
      );
      expect(budget.settle).toHaveBeenCalledWith({
        reservationId:
          'media-library-import:batch-1:media-vision:vehicle-tag:0:abcdef123456',
        usage: { promptTokens: 2900, completionTokens: 30 },
      });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, unknown>,
      ];
      expect(sent.imageDetail).toBe('high');
      expect(result).toEqual({
        status: 'tagged',
        make: 'Chevrolet',
        model: 'Corvette',
        generation: 'C7',
        yearFrom: 2014,
        yearTo: 2019,
        identityKey: 'chevrolet-corvette-c7',
        view: 'exterior-front',
        visibleParts: ['front-grille', 'headlights-pair'],
        isSingleCarMainSubject: true,
        revealingText: false,
        reason: 'Clear front three-quarter photograph of a C7 Corvette.',
      });
    });

    it.each([
      [
        'not a single car main subject',
        { isSingleCarMainSubject: false },
        'not a single car main subject',
      ],
      [
        'revealing text overlay',
        { revealingText: true },
        'revealing text or watermark',
      ],
      [
        'unidentified vehicle',
        { make: '', model: '' },
        'car could not be identified',
      ],
      [
        'unclassified camera view',
        { view: null },
        'camera view could not be classified',
      ],
    ])('rejects when %s', async (_label, patch, expectedReason) => {
      const { service } = build({ reply: { ...passingTagReply, ...patch } });
      const result = await service.tagVehiclePhoto(
        sampleBytes,
        'image/jpeg',
        scope,
      );
      expect(result.status).toBe('rejected');
      expect(result.reason).toContain(expectedReason);
    });

    it('flags budgetExceeded when EngineBudgetService refuses reservation', async () => {
      const { service, budget, provider } = build({ reply: passingTagReply });
      budget.reserve.mockRejectedValueOnce(
        new BudgetExceededError('batch', 10_000, 0),
      );
      const result = await service.tagVehiclePhoto(
        sampleBytes,
        'image/jpeg',
        scope,
      );
      expect(result.status).toBe('unavailable');
      expect(result.budgetExceeded).toBe(true);
      expect(provider.generateText).not.toHaveBeenCalled();
    });
  });
});

describe('a real photograph of a place (realPhoto)', () => {
  const place = {
    ...request,
    question: 'وين هذا المكان؟',
    acceptedAnswers: ['جبل فوجي', 'Japan'],
    mustNotShow: [],
    subject: { name: 'Mount Fuji', realPhoto: true },
  };
  const verdict = (over: Record<string, unknown> = {}) => ({
    readableText: '',
    leaks: false,
    depictsSubject: true,
    overlaidText: false,
    claimedFraming: 'unstated',
    shownFraming: 'whole',
    medium: 'photograph',
    placeInFrame: 'main',
    reason: 'a snowy mountain',
    ...over,
  });

  it('asks what kind of picture it is, and nothing about animals', async () => {
    const { service, provider } = build({ reply: verdict() });
    expect(await service.check(place)).toEqual({ status: 'clear' });
    const [sent] = provider.generateText.mock.calls[0] as unknown as [
      Record<string, any>,
    ];
    expect(sent.responseSchema.required).toContain('medium');
    expect(sent.responseSchema.required).not.toContain('sceneProblems');
    expect(sent.prompt).not.toContain('live animal');
    expect(sent.prompt).toContain('a map');
  });

  it.each(['ai-generated', 'illustration', 'render'])(
    'refuses a picture that is %s',
    async (medium) => {
      const { service } = build({ reply: verdict({ medium }) });
      expect((await service.check(place)).status).toBe('off-subject');
    },
  );

  it('does not pass a look that never said what kind of picture it is', async () => {
    const { service } = build({ reply: verdict({ medium: undefined }) });
    expect((await service.check(place)).status).toBe('unchecked');
  });

  it('asks how large the place is in the photo', async () => {
    const { service, provider } = build({ reply: verdict() });
    await service.check(place);
    const [sent] = provider.generateText.mock.calls[0] as unknown as [
      Record<string, any>,
    ];
    expect(sent.responseSchema.required).toContain('placeInFrame');
    expect(sent.prompt).toContain('phone');
  });

  // The first real batch: a wide view of Kuwait City with the towers tiny in
  // it was attached, because the look only asked whether they were there.
  it.each(['small', 'hard-to-see'])(
    'refuses a photo whose place is %s, so the next one is tried',
    async (placeInFrame) => {
      const { service } = build({ reply: verdict({ placeInFrame }) });
      const result = await service.check(place);
      expect(result.status).toBe('off-subject');
      expect(result.evidence).toContain('Mount Fuji');
    },
  );

  // «the tall carved front of the Treasury»: one side of Petra, and all there
  // is to photograph. How large it is in the photo is asked above.
  it('keeps a photo of the side its author described', async () => {
    const { service } = build({
      reply: verdict({ claimedFraming: 'part', shownFraming: 'whole' }),
    });
    expect((await service.check(place)).status).toBe('clear');
  });

  it('refuses half of what its author wants whole', async () => {
    const { service } = build({
      reply: verdict({ claimedFraming: 'whole', shownFraming: 'part' }),
    });
    expect((await service.check(place)).status).toBe('off-subject');
  });

  it('does not pass a look that never said how large the place is', async () => {
    const { service } = build({ reply: verdict({ placeInFrame: undefined }) });
    expect((await service.check(place)).status).toBe('unchecked');
  });

  it('keeps harmless writing it read, so the reviewer is told', async () => {
    const { service } = build({ reply: verdict({ readableText: ' BUS 12 ' }) });
    expect(await service.check(place)).toEqual({
      status: 'clear',
      readableText: 'BUS 12',
    });
  });

  it('refuses a photo with writing that names Israel', async () => {
    const { service } = build({ reply: verdict({ readableText: 'ISRAEL' }) });
    expect((await service.check(place)).status).toBe('leaks');
  });
});

// عالم الدول (2026-12-24): a list says what each photo must show and must not.
describe('a photo its list describes (realPhoto)', () => {
  const sent = (provider: { generateText: jest.Mock }) =>
    (provider.generateText.mock.calls[0] as [{ prompt: string }])[0].prompt;
  const sign = {
    ...request,
    question: 'لوحة هوليوود في أي مدينة؟',
    acceptedAnswers: [],
    mustNotShow: ['any writing other than the sign itself'],
    subject: { name: 'Hollywood Sign', realPhoto: true },
  };
  const OWN_NAME = 'any writing in the picture names the place';

  it('lets the list say which writing gives the answer away', async () => {
    const listed = build({ reply: {} });
    await listed.service.check({
      ...sign,
      subject: { ...sign.subject, writingByList: true },
    });
    expect(sent(listed.provider)).toContain(sign.mustNotShow[0]);
    expect(sent(listed.provider)).not.toContain(OWN_NAME);

    // A place the players have to name keeps its name out of the photo.
    const place = build({ reply: {} });
    await place.service.check(sign);
    expect(sent(place.provider)).toContain(OWN_NAME);
  });

  it.each([
    [{ name: 'Lisbon tram', realPhoto: true }, 'leaks'],
    // An animal's or a character's colour is asked as it always was.
    [{ name: 'flamingo', photographOnly: true }, 'clear'],
  ])(
    'holds the colour of %o to what its list keeps out: %s',
    async (subject, status) => {
      const { service } = build({
        reply: {
          readableText: '',
          leaks: true,
          targetColourHex: '#ff7a00',
          reason: 'a face fills half of it',
        },
      });
      const seen = await service.check({
        ...request,
        acceptedAnswers: [],
        mustNotShow: ['a face as the subject'],
        subject,
        colourTargetPart: 'the painted side',
      });
      expect(seen.status).toBe(status);
    },
  );
});

it('never asks another kind of picture how large the place is', async () => {
  const { service, provider } = build({ reply: {} });
  await service.check({
    ...request,
    subject: { name: 'lion', photographOnly: true },
  });
  const [sent] = provider.generateText.mock.calls[0] as unknown as [
    Record<string, any>,
  ];
  expect(sent.responseSchema.required).not.toContain('placeInFrame');
  expect(sent.prompt).not.toContain('placeInFrame');
});

/**
 * «كشكول», owner 2026-12-27: a logo, an icon, a product or a device is always
 * the real picture, never a generated or redrawn one.
 */
describe('a real thing with one true look (realPicture)', () => {
  const good = {
    readableText: '',
    leaks: false,
    depictsSubject: true,
    overlaidText: false,
    claimedFraming: 'unstated',
    shownFraming: 'whole',
    medium: 'official-picture',
    identity: 'confirmed',
    rivalName: '',
    subjectView: 'clear',
    recognisableWithoutName: true,
    severalSubjects: false,
    placeNameShown: '',
    recallsDisaster: false,
    followsPictureRule: true,
    reason: 'the bird logo',
  };
  const logo = {
    ...request,
    question: 'شعار مين؟',
    acceptedAnswers: ['تويتر', 'Twitter'],
    mustNotShow: [],
    subject: { name: 'Twitter bird logo', realPicture: true },
  };
  const colour = { ...logo, colourTargetPart: 'the bird' };
  const seen = async (input: typeof logo, reply: object) =>
    (await build({ reply }).service.check(input)).status;

  it.each([
    ['official-picture', 'clear'],
    ['photograph', 'clear'],
    ['ai-generated', 'off-subject'],
    ['redrawn', 'off-subject'],
    [undefined, 'unchecked'],
    ['illustration', 'unchecked'],
  ])('%s is %s, for a colour question too', async (medium, status) => {
    expect(await seen(logo, { ...good, medium })).toBe(status);
    expect(
      await seen(colour, { ...good, medium, targetColourHex: '#1da1f2' }),
    ).toBe(status);
  });

  it('refuses the colour of another brand’s logo', async () => {
    expect(
      await seen(colour, {
        ...good,
        depictsSubject: false,
        targetColourHex: '#1da1f2',
      }),
    ).toBe('off-subject');
  });

  it('refuses a picture whose writing names Israel', async () => {
    expect(await seen(logo, { ...good, readableText: 'Israel' })).toBe('leaks');
  });

  // The real pictures the check called clear in the kashkool trial of
  // 2026-12-29. The model's answer is what a look at each one says; what is
  // proven here is what each answer now leads to.
  describe('the pictures the 2026-12-29 trial let through', () => {
    const bag = {
      ...logo,
      question: 'كيس أي ماركة؟',
      acceptedAnswers: ['شانيل', 'Chanel'],
      subject: {
        name: 'Chanel shopping bag',
        realPicture: true,
        pictureRule: 'One shopping bag of one brand.',
      },
    };
    const seenAs = (over: object, input: typeof bag = bag) =>
      seen(input, { ...good, ...over });

    it('refuses a HERMES bag for the answer Chanel', async () => {
      const { service } = build({
        reply: { ...good, readableText: 'HERMES PARIS', rivalName: 'HERMES' },
      });
      expect(await service.check(bag)).toMatchObject({
        status: 'off-subject',
        evidence: expect.stringContaining('HERMES'),
      });
      // Its orange alone says so, with no name readable.
      expect(await seenAs({ identity: 'different' })).toBe('off-subject');
      expect(await seenAs({ identity: 'cannot-tell' })).toBe('off-subject');
      expect(await seenAs({})).toBe('clear');
    });

    // kk1230-brands-bomb (2026-12-30): seven paid edits, none usable.
    describe('says whether a paid edit of its name could save it', () => {
      const tiffany = {
        ...bag,
        acceptedAnswers: ['تيفاني', 'Tiffany'],
        subject: { ...bag.subject, name: 'Tiffany shopping bag' },
      };
      const leak = (over: object) =>
        build({
          reply: {
            ...good,
            leaks: true,
            readableText: 'TIFFANY & CO.',
            ...over,
          },
        }).service.check(tiffany);

      it('yes for the right bag with only its own name on it', async () => {
        expect(await leak({})).toMatchObject({
          status: 'leaks',
          hasReadableText: true,
          cleanable: true,
        });
      });

      it.each([
        [
          'a HERMÈS bag',
          { readableText: 'HERMÈS', rivalName: 'HERMÈS' },
          'HERMÈS',
        ],
        [
          'another brand by its colour',
          { identity: 'different' },
          'other than',
        ],
        ['nothing confirmed', { identity: 'cannot-tell' }, 'confirms'],
        ['a covered bag', { subjectView: 'blocked' }, 'covered'],
        ['a row of brands', { severalSubjects: true }, 'several'],
        ['not the family’s kind', { followsPictureRule: false }, 'family'],
        ['a watermark', { overlaidText: true }, 'watermark'],
        [
          'a plain beige box (Louboutin)',
          { recognisableWithoutName: false },
          'name is gone',
        ],
        ['no answer', { recognisableWithoutName: undefined }, 'name is gone'],
      ])('no for %s', async (_case, over, why) => {
        const verdict = await leak(over);
        expect(verdict).toMatchObject({ status: 'leaks', cleanable: false });
        expect(verdict.otherProblem?.toLowerCase()).toContain(
          why.toLowerCase(),
        );
      });
    });

    it.each([
      [
        'an advert render or a painted toy for an X-ray',
        { followsPictureRule: false },
      ],
      ['the phone for its charger', { followsPictureRule: false }],
      ['a sheet of three symbols', { severalSubjects: true }],
      ['a half covered blue screen', { subjectView: 'blocked' }],
      ['a view lost in haze', { subjectView: 'unclear' }],
    ])('refuses %s', async (_case, over) => {
      expect(await seenAs(over)).toBe('off-subject');
    });

    it.each([
      ['identity', undefined],
      ['rivalName', undefined],
      ['subjectView', 'fine'],
      ['severalSubjects', undefined],
      ['followsPictureRule', undefined],
    ])('takes an answer without a usable %s as no look', async (key, value) => {
      expect(await seenAs({ [key]: value })).toBe('unchecked');
    });

    it('sends the family’s own rule and the page’s title, and asks to compare with the answer', async () => {
      const { service, provider } = build({ reply: good });
      await service.check({ ...bag, sourceTitle: 'Hermes orange paper bag' });
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.responseSchema.required).toEqual(
        expect.arrayContaining([
          'identity',
          'rivalName',
          'subjectView',
          'severalSubjects',
          'followsPictureRule',
        ]),
      );
      expect(sent.prompt).toContain('One shopping bag of one brand.');
      expect(sent.prompt).toContain('Hermes orange paper bag');
      expect(sent.prompt).not.toContain('You are not asked to prove identity');
    });

    it('asks for no rule where the family has none', async () => {
      const { service, provider } = build({ reply: good });
      await service.check(logo);
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.responseSchema.required).not.toContain('followsPictureRule');
    });
  });

  // The third paid trial, kk1230c (2026-12-30).
  describe('places', () => {
    const place = (name: string, answer: string) => ({
      ...logo,
      question: 'وش هالمطار؟',
      acceptedAnswers: [answer],
      subject: { name, realPicture: true, pictureRule: 'A real photo.' },
    });
    const klia = place('Kuala Lumpur International Airport', 'كوالالمبور');
    const newYork = place('New York City from the air', 'نيويورك');

    it('refuses the old World Trade Center towers, and never as a picture to clean', async () => {
      for (const over of [{}, { leaks: true, readableText: 'NEW YORK' }]) {
        const { service } = build({
          reply: {
            ...good,
            ...over,
            recallsDisaster: true,
            reason: 'the twin towers',
          },
        });
        const verdict = await service.check(newYork);
        expect(verdict).toMatchObject({
          status: 'off-subject',
          evidence: expect.stringContaining('twin towers'),
        });
        expect(verdict.cleanable).toBeUndefined();
      }
      expect(await seen(newYork, good)).toBe('clear');
    });

    it('asks it of a colour question too, and takes silence as no look', async () => {
      const reply = { ...good, targetColourHex: '#1da1f2' };
      expect(await seen(colour, { ...reply, recallsDisaster: true })).toBe(
        'off-subject',
      );
      for (const input of [colour, newYork])
        expect(
          await seen(input, { ...reply, recallsDisaster: undefined }),
        ).toBe('unchecked');
    });

    it('refuses «DELICACIES OF MALAYSIA» for the answer كوالالمبور, with no paid edit', async () => {
      for (const leaks of [false, true]) {
        const { service } = build({
          reply: {
            ...good,
            leaks,
            readableText: 'DELICACIES OF MALAYSIA',
            placeNameShown: 'MALAYSIA',
          },
        });
        expect(await service.check(klia)).toMatchObject({
          status: 'leaks',
          evidence: expect.stringContaining('MALAYSIA'),
          cleanable: false,
        });
      }
      expect(await seen(klia, { ...good, placeNameShown: undefined })).toBe(
        'unchecked',
      );
      expect(await seen(klia, good)).toBe('clear');
    });

    it('puts both questions in the one look', async () => {
      const { service, provider } = build({ reply: good });
      await service.check(klia);
      expect(provider.generateText).toHaveBeenCalledTimes(1);
      const [sent] = provider.generateText.mock.calls[0] as unknown as [
        Record<string, any>,
      ];
      expect(sent.responseSchema.required).toEqual(
        expect.arrayContaining(['placeNameShown', 'recallsDisaster']),
      );
      expect(sent.prompt).toContain('its national airline');
      expect(sent.prompt).toContain(
        'New York or any other city as it is today',
      );
    });
  });

  it('asks nobody else', async () => {
    const { service, provider } = build({ reply: good });
    await service.check({ ...logo, subject: { name: 'Twitter bird logo' } });
    const [sent] = provider.generateText.mock.calls[0] as unknown as [
      Record<string, any>,
    ];
    expect(sent.responseSchema.required).not.toContain('medium');
    expect(sent.prompt).not.toContain('official-picture');
    expect(sent.responseSchema.required).not.toContain('identity');
    expect(sent.prompt).toContain('You are not asked to prove identity');
  });
});
