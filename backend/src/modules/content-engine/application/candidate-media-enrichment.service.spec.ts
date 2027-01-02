import { CandidateMediaSlot } from '../domain/candidate-media-plan';
import { evaluateCandidateMedia } from '../domain/candidate-media-plan';
import {
  DiscoveredMedia,
  MediaDiscoveryResult,
} from '../domain/media-discovery';
import { EngineImageIngestionResult } from '../infrastructure/engine-image-ingestion.service';
import { ContentEngineOrchestratorService } from './content-engine-orchestrator.service';
import { MediaLibraryService, libraryKey } from './media-library.service';
import {
  CandidateMediaEnrichmentService,
  inGamePhrase,
  LOOKS_TOGETHER,
} from './candidate-media-enrichment.service';

const media = (name: string, title?: string): DiscoveredMedia => ({
  provider: 'wikimedia-commons',
  rank: 0,
  matchedPhrase: 'Arsène Wenger',
  title: title ?? `Arsène Wenger ${name}.jpg`,
  downloadUrl: `https://img.example/${name}.jpg`,
  width: 1280,
  height: 960,
  originalUrl: `https://img.example/original/${name}.jpg`,
  pageUrl: `https://commons.example/File:${name}.jpg`,
  originalMimetype: 'image/jpeg',
  licence: { name: 'CC BY-SA 4.0', url: null, attributionRequired: true },
  author: 'Someone',
  credit: null,
});

const stored = (
  name: string,
): Extract<EngineImageIngestionResult, { status: 'resolved' }> => ({
  status: 'resolved',
  asset: {
    url: `/uploads/world-content/content-items/engine-${name}.jpg`,
    mimetype: 'image/jpeg',
    width: 1280,
    height: 960,
    sha256: name.padEnd(64, '0'),
  },
  provenance: {
    acquisition: 'retrieve',
    provider: 'wikimedia-commons',
    sourceUrl: `https://img.example/${name}.jpg`,
    licenceNote: 'CC BY-SA 4.0 — by Someone — via wikimedia-commons',
  },
  rights: { status: 'UNKNOWN', source: 'unrecorded' },
  storage: { objectKey: `k/${name}`, mirrored: true, reusedLocalFile: false },
});

const failed = (failureReason: string): EngineImageIngestionResult => ({
  status: 'failed',
  failureReason,
  detail: failureReason,
});

const planned = (
  over: Partial<CandidateMediaSlot> = {},
): CandidateMediaSlot => ({
  slotKey: 'item-image',
  purpose: 'gameplay',
  required: true,
  status: 'planned',
  failureReason: 'MEDIA_RETRIEVAL_NOT_CONFIGURED',
  ...over,
});

const authoring = {
  concept: 'A manager any follower knows on sight.',
  mediaIntent: {
    slotKey: 'item-image',
    subject: 'Arsène Wenger',
    subjectAr: 'أرسين فينغر',
    kind: 'person',
    mustNotShow: [],
    altText: 'مدرب فرنسي يقف على خط التماس.',
  },
};

const build = (options: {
  found?: DiscoveredMedia[];
  discover?: () => Promise<MediaDiscoveryResult>;
  ingest?: (url: string) => EngineImageIngestionResult;
  available?: boolean;
  web?: DiscoveredMedia[];
  /** The Admin's own picture for the subject, when the library has one. */
  owned?: { url: string } | null;
  /** Several, in the library's own order, with what each records. */
  held?: Array<{ url: string } & Record<string, unknown>>;
  /** Verdict per image title; presence switches the visual check on. */
  looks?: Record<string, 'clear' | 'leaks' | 'unchecked' | 'off-subject'>;
}) => {
  const primary =
    options.discover ??
    (async () => ({
      candidates: options.found ?? [media('a'), media('b'), media('c')],
      reports: [
        {
          provider: 'wikimedia-commons',
          phrase: 'Arsène Wenger',
          status: 'ok' as const,
          returned: 3,
        },
      ],
    }));
  const discover = jest.fn(async (query?: { tier?: string }) =>
    query?.tier === 'fallback'
      ? { candidates: options.web ?? [], reports: [] }
      : primary(),
  );
  const ingestRemote = jest.fn(async (input: { url: string }) =>
    (options.ingest ?? ((url) => stored(url.split('/').pop()!.split('.')[0])))(
      input.url,
    ),
  );
  const check = jest.fn(async (request: { imageUrl: string }) => {
    const name = request.imageUrl.split('/').pop()!.split('.')[0];
    const status = options.looks?.[name] ?? 'clear';
    return status === 'leaks'
      ? { status, evidence: `reads "${name}"` }
      : { status };
  });
  const visual = { isAvailable: () => options.looks !== undefined, check };
  const find = jest.fn(async () =>
    (options.held ?? (options.owned ? [options.owned] : [])).map(
      (entry, at) => ({
        id: `entry-${at + 1}`,
        name: 'Arsène Wenger',
        asset: {
          url: entry.url,
          mimetype: 'image/png',
          width: 600,
          height: 600,
          sha256: 'c'.repeat(64),
        },
        ...entry,
      }),
    ),
  );
  const library = { findAll: find };
  const service = new CandidateMediaEnrichmentService(
    {
      discover,
      isAvailable: () => options.available ?? true,
      hasFallback: () => options.web !== undefined,
    } as never,
    { ingestRemote } as never,
    visual as never,
    library as never,
  );
  const pause = jest.fn(async () => undefined);
  service.pause = pause;
  return { service, discover, ingestRemote, pause, check, find };
};

const lookFor = {
  jobId: 'job-1',
  candidateId: 'cand-1',
  question: 'من هذا المدرب؟',
  acceptedAnswers: ['أرسين فينغر'],
};

const input = (over: Record<string, unknown> = {}) => ({
  mechanicKey: 'bomb',
  scopeKey: 'premier-league',
  authoring,
  mediaPlan: [planned()],
  mediaReviewRevision: null,
  ...over,
});

describe('CandidateMediaEnrichmentService', () => {
  describe('looks at several pictures together', () => {
    const names = ['a', 'b', 'c', 'd', 'e', 'f'];
    const slowLooks = (verdicts: Record<string, string>) => {
      const built = build({
        found: names.map((name) => media(name)),
        looks: {},
      });
      const seen = { most: 0, asked: [] as string[] };
      let now = 0;
      built.check.mockImplementation((async (request: { imageUrl: string }) => {
        const name = request.imageUrl.split('/').pop()!.split('.')[0];
        seen.asked.push(name);
        seen.most = Math.max(seen.most, ++now);
        // The later picture answers first.
        await new Promise((done) =>
          setTimeout(done, 14 - 2 * names.indexOf(name)),
        );
        now -= 1;
        return { status: verdicts[name] ?? 'clear' };
      }) as never);
      return { ...built, seen };
    };

    it('and still attaches the first good one in the order found', async () => {
      const { service, ingestRemote, seen } = slowLooks({ a: 'leaks' });
      const outcome = await service.enrich(input({ check: lookFor }));
      expect(seen.most).toBe(LOOKS_TOGETHER);
      expect(ingestRemote.mock.calls.map(([given]) => given.url)).toEqual([
        media('b').downloadUrl,
      ]);
      const plan = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(plan[0].suggestions?.map((row) => row.downloadUrl)).toEqual(
        names.filter((n) => n !== 'b').map((n) => media(n).downloadUrl),
      );
    });

    it('and pays for each picture once', async () => {
      const { service, seen } = slowLooks({});
      await service.enrich(input({ check: lookFor }));
      expect([...seen.asked].sort()).toEqual(names);
    });

    it('and passes over a file another question of the batch took', async () => {
      const { service, ingestRemote } = slowLooks({});
      const taken = media('a').downloadUrl;
      const outcome = await service.enrich(
        input({
          check: lookFor,
          claimSources: (urls: string[]) => !urls.includes(taken),
          releaseSources: () => undefined,
        }),
      );
      expect(ingestRemote.mock.calls.map(([given]) => given.url)).toEqual([
        media('b').downloadUrl,
      ]);
      expect(outcome.resolved).toEqual(['item-image']);
    });

    it('and gives a file back when it could not be fetched', async () => {
      const built = build({
        found: [media('a'), media('b')],
        ingest: (url) =>
          url === media('a').downloadUrl
            ? { status: 'failed', failureReason: 'FETCH_FAILED', detail: '' }
            : stored('b'),
      });
      const releaseSources = jest.fn();
      await built.service.enrich(
        input({ claimSources: () => true, releaseSources }),
      );
      expect(releaseSources.mock.calls).toEqual([
        [[media('a').downloadUrl, media('a').originalUrl]],
      ]);
    });
  });

  it('leaves an upload-only family image for the reviewer without searching', async () => {
    const { service, discover, ingestRemote, find } = build({});
    const outcome = await service.enrich(
      input({
        authoring: {
          ...authoring,
          assignedSlot: {
            familyModality: 'image',
            imageAcquisition: 'upload',
          },
        },
      }),
    );
    expect(outcome.resolved).toEqual([]);
    expect(discover).not.toHaveBeenCalled();
    expect(ingestRemote).not.toHaveBeenCalled();
    expect(find).not.toHaveBeenCalled();
  });

  it('searches for the subject the candidate named, Arabic name as the fallback', async () => {
    const { service, discover } = build({});
    await service.enrich(input());
    expect(discover).toHaveBeenCalledWith({
      subject: 'Arsène Wenger',
      alternatives: ['أرسين فينغر'],
      kind: 'person',
      limit: 4,
    });
  });

  /**
   * Animals/wild round 2: «Giraffe standing, whole body in frame» found only
   * scanned books on Commons. Its plain head is asked after it, then the
   * catalog's search phrase; a plain name, as above, adds nothing.
   */
  it('also asks for the plain head of a descriptive subject, and the catalog phrase last', async () => {
    const { service, discover } = build({});
    await service.enrich(
      input({
        authoring: {
          ...authoring,
          mediaIntent: {
            ...authoring.mediaIntent,
            subject: 'Plains zebra stripes close-up, filling the frame',
            subjectAr: 'خطوط الحمار الوحشي',
            kind: 'other',
            searchPhrases: ['Plains zebra close-up'],
          },
        },
      }),
    );
    expect(discover).toHaveBeenCalledWith(
      expect.objectContaining({
        subject: 'Plains zebra stripes close-up, filling the frame',
        alternatives: [
          'Plains zebra stripes close-up',
          'خطوط الحمار الوحشي',
          'Plains zebra close-up',
        ],
      }),
    );
  });

  it('tells the vision check what the catalog asks of the picture', async () => {
    const { service, check } = build({ looks: {} });
    const looked = {
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'وش هذا الحيوان؟',
        acceptedAnswers: ['الحمار الوحشي'],
      },
    };
    await service.enrich(
      input({
        ...looked,
        authoring: {
          ...authoring,
          mediaIntent: {
            ...authoring.mediaIntent,
            photographOnly: true,
            partFillsFrame: true,
          },
        },
      }),
    );
    expect(check.mock.calls[0][0]).toMatchObject({
      subject: { photographOnly: true, partFillsFrame: true },
    });
    const plain = build({ looks: {} });
    await plain.service.enrich(input(looked));
    const subject = (
      plain.check.mock.calls[0][0] as unknown as { subject?: object }
    ).subject;
    expect(subject ?? {}).not.toHaveProperty('photographOnly');
    expect(subject ?? {}).not.toHaveProperty('partFillsFrame');
  });

  it('attaches the first image found and keeps the rest as suggestions', async () => {
    const { service, ingestRemote } = build({});
    const outcome = await service.enrich(input());

    expect(outcome.resolved).toEqual(['item-image']);
    expect(ingestRemote).toHaveBeenCalledTimes(1);
    expect(ingestRemote.mock.calls[0][0]).toMatchObject({
      url: 'https://img.example/a.jpg',
      provenance: {
        provider: 'wikimedia-commons',
        licenceNote: expect.stringContaining('CC BY-SA 4.0'),
      },
    });

    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot).toMatchObject({
      slotKey: 'item-image',
      purpose: 'gameplay',
      required: true,
      status: 'resolved',
      asset: { url: '/uploads/world-content/content-items/engine-a.jpg' },
      provenance: { acquisition: 'retrieve', provider: 'wikimedia-commons' },
      failureReason: null,
    });
    expect(slot.suggestions?.map((s) => s.downloadUrl)).toEqual([
      'https://img.example/b.jpg',
      'https://img.example/c.jpg',
    ]);
    expect(slot.suggestions?.[0]).toEqual({
      provider: 'wikimedia-commons',
      title: 'Arsène Wenger b.jpg',
      downloadUrl: 'https://img.example/b.jpg',
      pageUrl: 'https://commons.example/File:b.jpg',
      width: 1280,
      height: 960,
      licenceNote: expect.stringContaining(
        'https://commons.example/File:b.jpg',
      ),
    });
  });

  it('does not attach a file that is not named after the subject', async () => {
    const { service, ingestRemote } = build({
      found: [media('foxes', 'Common foxes in the snow.jpg')],
    });
    const outcome = await service.enrich(input());
    expect(ingestRemote).not.toHaveBeenCalled();
    expect(outcome.resolved).toEqual([]);
    expect(outcome.unresolved).toEqual(['item-image']);
    const slot = (outcome.set.mediaPlan as any[])[0];
    expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH');
    expect(slot.suggestions.map((s: any) => s.title)).toEqual([
      'Common foxes in the snow.jpg',
    ]);
    expect(outcome.set['draft.media']).toBeUndefined();
  });

  it('skips an unrelated first result and attaches the one named after the subject', async () => {
    const { service, ingestRemote } = build({
      found: [
        media('foxes', 'Common foxes in the snow.jpg'),
        media('a', 'Arsene Wenger 2012.jpg'),
      ],
    });
    const outcome = await service.enrich(input());
    expect(ingestRemote).toHaveBeenCalledTimes(1);
    expect(ingestRemote.mock.calls[0][0].url).toBe('https://img.example/a.jpg');
    const slot = (outcome.set.mediaPlan as any[])[0];
    expect(slot.suggestions.map((s: any) => s.title)).toEqual([
      'Common foxes in the snow.jpg',
    ]);
  });

  it("attaches a file its subject's catalogue entry names, whatever it is called", async () => {
    const { service, ingestRemote } = build({
      found: [{ ...media('a', 'IMG 4471.jpg'), subjectVerified: true }],
    });
    const outcome = await service.enrich(input());
    expect(ingestRemote).toHaveBeenCalledTimes(1);
    expect(outcome.resolved).toEqual(['item-image']);
  });

  it('for a club mark, a file merely named after the club is only a suggestion', async () => {
    const { service, ingestRemote } = build({
      found: [media('m', 'Peterborough United v Leicester City.jpg')],
    });
    const outcome = await service.enrich(
      input({
        authoring: {
          mediaIntent: {
            slotKey: 'item-image',
            subject: 'Leicester City F.C.',
            kind: 'club-or-brand-mark',
            mustNotShow: [],
          },
        },
      }),
    );
    expect(ingestRemote).not.toHaveBeenCalled();
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH');
    expect(slot.suggestions).toHaveLength(1);
  });

  /**
   * Owner, 2026-11-30, watching a crest slot die unresolved: most club crests
   * carry the club's name, the leak screen refuses every one that shows it,
   * and searching the plain club name spends the whole limit on pictures that
   * cannot be used. Providers stop once the limit is filled, so what is asked
   * first is the whole of the fix — and it costs nothing: same limit, same
   * vision checks.
   */
  describe('looking for a crest without the club name on it', () => {
    const markIntent = (mustNotShow: string[]) =>
      input({
        authoring: {
          mediaIntent: {
            slotKey: 'item-image',
            subject: 'Leicester City F.C.',
            kind: 'club-or-brand-mark',
            mustNotShow,
          },
        },
      });

    it('leads with phrasings that favour the mark alone', async () => {
      const { service, discover } = build({});
      await service.enrich(markIntent(['Leicester']));
      expect(discover).toHaveBeenCalledWith(
        expect.objectContaining({
          leadPhrases: [
            'Leicester City F.C. crest icon',
            'Leicester City F.C. emblem symbol only',
          ],
          subject: 'Leicester City F.C.',
        }),
      );
    });

    it('does not lead when the question forbids nothing', async () => {
      const { service, discover } = build({});
      await service.enrich(markIntent([]));
      expect(discover).toHaveBeenCalledWith(
        expect.not.objectContaining({ leadPhrases: expect.anything() }),
      );
    });

    it('leaves other kinds of subject alone', async () => {
      const { service, discover } = build({});
      await service.enrich(
        input({
          authoring: {
            mediaIntent: {
              slotKey: 'item-image',
              subject: 'Bukayo Saka',
              kind: 'person',
              mustNotShow: ['Saka'],
            },
          },
        }),
      );
      expect(discover).toHaveBeenCalledWith(
        expect.not.objectContaining({ leadPhrases: expect.anything() }),
      );
    });
  });

  describe('web search as a last resort', () => {
    const web = [
      {
        ...media('w', 'Leicester City logo'),
        provider: 'brave-search',
        previewUrl: 'https://imgs.example/thumb-w.jpg',
      },
    ];

    it('is not asked when a trusted image was found', async () => {
      const { service, discover } = build({ web });
      await service.enrich(input());
      expect(discover).toHaveBeenCalledTimes(1);
    });

    it('adds web results as suggestions, and attaches none of them', async () => {
      const { service, discover, ingestRemote } = build({
        found: [media('foxes', 'Common foxes in the snow.jpg')],
        web,
      });
      const outcome = await service.enrich(input());
      expect(discover).toHaveBeenLastCalledWith({
        subject: 'Arsène Wenger',
        kind: 'person',
        tier: 'fallback',
        limit: 6,
      });
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.resolved).toEqual([]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.suggestions?.map((s) => s.provider)).toEqual([
        'wikimedia-commons',
        'brave-search',
      ]);
      expect(slot.suggestions?.[1].previewUrl).toBe(
        'https://imgs.example/thumb-w.jpg',
      );
    });

    it('offers web results even when the licensed sources found nothing at all', async () => {
      const { service } = build({ found: [], web });
      const outcome = await service.enrich(input());
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH');
      expect(slot.suggestions).toHaveLength(1);
    });
  });

  describe('looking at images for the answer written on them', () => {
    const checked = (over: Record<string, unknown> = {}) =>
      input({
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'من هذا المدرب؟',
          acceptedAnswers: ['أرسين فينغر'],
        },
        ...over,
      });

    // Owner, 2026-11-28: an empty slot is worse than a best guess the reviewer
    // sees beside the question and the answer before approving.
    it('takes its best guess when nothing is tied to the subject, once a model has looked', async () => {
      const { service, ingestRemote } = build({
        found: [
          media('foxes', 'Common foxes in the snow.jpg'),
          media('den', 'A den.jpg'),
        ],
        looks: { foxes: 'leaks' },
      });
      const outcome = await service.enrich(checked());
      expect(ingestRemote).toHaveBeenCalledTimes(1);
      expect(outcome.resolved).toEqual(['item-image']);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.asset?.url).toContain('den');
      // The one that shows the answer stays behind as a flagged suggestion.
      expect(slot.suggestions?.map((s) => s.visualCheck?.status)).toEqual([
        'leaks',
      ]);
    });

    it('does not look when the check is off or the candidate gave no question', async () => {
      const off = build({});
      await off.service.enrich(checked());
      expect(off.check).not.toHaveBeenCalled();

      const noQuestion = build({ looks: {} });
      await noQuestion.service.enrich(input());
      expect(noQuestion.check).not.toHaveBeenCalled();
    });

    it('skips an image that shows the answer and attaches the next one', async () => {
      const { service, ingestRemote, check } = build({ looks: { a: 'leaks' } });
      const outcome = await service.enrich(checked());
      expect(check.mock.calls[0][0]).toMatchObject({
        jobId: 'job-1',
        imageUrl: 'https://img.example/a.jpg',
        question: 'من هذا المدرب؟',
        acceptedAnswers: ['أرسين فينغر'],
        mustNotShow: [],
      });
      // The leaking image was never downloaded.
      expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
        'https://img.example/b.jpg',
      ]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.visualCheck).toEqual({ status: 'clear' });
      expect(
        slot.suggestions?.map((s) => [s.title, s.visualCheck?.status]),
      ).toEqual([
        ['Arsène Wenger a.jpg', 'leaks'],
        ['Arsène Wenger c.jpg', 'clear'],
      ]);
      expect(slot.suggestions?.[0].visualCheck?.evidence).toBe('reads "a"');
    });

    it('attaches nothing when every image shows the answer, and says why', async () => {
      const { service, ingestRemote } = build({
        looks: { a: 'leaks', b: 'leaks', c: 'leaks' },
      });
      const outcome = await service.enrich(checked());
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.resolved).toEqual([]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toBe('MEDIA_ANSWER_VISIBLE_IN_ALL');
      expect(slot.suggestions).toHaveLength(3);
    });

    it('treats an image nobody could look at as attachable, and records that nobody looked', async () => {
      const { service } = build({ looks: { a: 'unchecked' } });
      const outcome = await service.enrich(checked());
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.asset?.url).toContain('engine-a');
      expect(slot.visualCheck).toEqual({ status: 'unchecked' });
    });

    it('uses a different ledger key for each image', async () => {
      const { service, check } = build({ looks: {} });
      await service.enrich(checked());
      const keys = check.mock.calls.map(
        ([call]) => (call as any).reservationKey,
      );
      expect(new Set(keys).size).toBe(keys.length);
      expect(keys[0]).toMatch(/^cand-1:item-image:[0-9a-f]{16}$/);
    });
  });

  describe('a picture from inside a game (pictureSubject realm in-game)', () => {
    // Staging job 6b12e5bea5c86bd1e5fef490, call-of-duty القنبلة: Commons was
    // asked first, its full-text search matched "World at War" in archive
    // captions, and a portrait, a tulip and a seascape were attached because
    // the only look was for written answers.
    const cod = (subject: string) => ({
      concept: 'A Call of Duty sidearm any player knows.',
      mediaIntent: {
        slotKey: 'item-image',
        subject,
        kind: 'object',
        mustNotShow: ['weapon name in the HUD'],
        pictureSubject: { realm: 'in-game', title: 'Call of Duty' },
      },
    });
    const webShot = (name: string, title?: string): DiscoveredMedia => ({
      ...media(name, title ?? `${name} | Call of Duty Wiki`),
      provider: 'brave-search',
      licence: { name: null, url: null, attributionRequired: null },
    });
    const checked = (subject = 'M1911, Call of Duty: World at War') =>
      input({
        scopeKey: 'call-of-duty',
        authoring: cod(subject),
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'وش اسم هذا السلاح؟',
          acceptedAnswers: ['M1911'],
        },
      });
    const commonsPortrait = media(
      'schmidt',
      'Annie M.G. Schmidt, Anefo 1950.jpg',
    );

    // Prod job 6b2471897481bd04a989fe28 (Resident Evil القنبلة, 2026-12-18):
    // the owner's pinned Lightning Hawk was put to the in-game subject check,
    // judged off-subject, dropped, and the web search was asked in its place.
    const pinnedInGame = (subject = 'Lightning Hawk') =>
      input({
        scopeKey: 'resident-evil',
        authoring: {
          ...cod(subject),
          mediaIntent: {
            ...cod(subject).mediaIntent,
            pinned: {
              url: 'https://media.example/lightning-hawk.png',
              pageUrl: 'https://www.evilresource.com/lightning-hawk',
              licence: 'unknown (Capcom game art)',
            },
          },
        },
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'وش اسم هذا السلاح؟',
          acceptedAnswers: ['Lightning Hawk'],
        },
      });

    it("attaches the owner's pinned picture in a game Scope: no search, no subject question", async () => {
      const { service, discover, ingestRemote, check } = build({
        web: [webShot('m1911')],
        looks: {},
      });
      const outcome = await service.enrich(pinnedInGame());
      expect(discover).not.toHaveBeenCalled();
      expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
        'https://media.example/lightning-hawk.png',
      ]);
      expect(check).toHaveBeenCalledTimes(1);
      expect(check.mock.calls[0][0]).not.toHaveProperty('inGameSubject');
      expect(check.mock.calls[0][0]).not.toHaveProperty('subject');
      expect(outcome.resolved).toEqual(['item-image']);
    });

    it('never searches in place of a pinned picture that shows its name', async () => {
      const { service, discover, ingestRemote } = build({
        web: [webShot('m1911')],
        looks: { 'lightning-hawk': 'leaks' },
      });
      const outcome = await service.enrich(pinnedInGame());
      expect(discover).not.toHaveBeenCalled();
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.unresolved).toEqual(['item-image']);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toMatch(/^MEDIA_ANSWER_VISIBLE/);
    });

    it('never asks the catalogued photo sources, only the web search', async () => {
      const { service, discover } = build({
        found: [commonsPortrait],
        web: [webShot('m1911')],
        looks: {},
      });
      await service.enrich(checked());
      expect(discover).toHaveBeenCalledTimes(1);
      expect(discover).toHaveBeenCalledWith({
        subject: 'M1911, Call of Duty: World at War',
        kind: 'object',
        tier: 'fallback',
        limit: 6,
      });
    });

    it('names the game in the search when the author left it out', async () => {
      const { service, discover } = build({ web: [], looks: {} });
      await service.enrich(checked('Pave Low'));
      expect(discover).toHaveBeenCalledWith(
        expect.objectContaining({ subject: 'Pave Low Call of Duty' }),
      );
      expect(inGamePhrase('Pave Low', 'Call of Duty')).toBe(
        'Pave Low Call of Duty',
      );
      expect(
        inGamePhrase('Vinewood, Grand Theft Auto V', 'Grand Theft Auto'),
      ).toBe('Vinewood, Grand Theft Auto V');
    });

    it('asks the look to confirm the subject inside the game', async () => {
      const { service, check } = build({
        web: [webShot('m1911')],
        looks: {},
      });
      await service.enrich(checked());
      expect(check.mock.calls[0][0]).toMatchObject({
        inGameSubject: {
          name: 'M1911, Call of Duty: World at War',
          title: 'Call of Duty',
        },
      });
    });

    it('tells the look what the picture should show, so a perk is not its namesake character', async () => {
      // Staging job 6b12ef8ba5c86bd1e5ff2bb9: "Ghost, Call of Duty: Modern
      // Warfare 2" was a perk; the look, told only the name, passed the
      // character Ghost's wallpaper.
      const { service, check } = build({
        web: [webShot('ghost')],
        looks: {},
      });
      const authoring = cod('Ghost perk, Call of Duty: Modern Warfare 2');
      await service.enrich(
        input({
          ...checked(),
          authoring: {
            ...authoring,
            mediaIntent: {
              ...authoring.mediaIntent,
              altText: 'أيقونة بيرك تخفي اللاعب عن رادار الخصوم داخل اللعبة.',
            },
          },
        }),
      );
      expect(check.mock.calls[0][0]).toMatchObject({
        inGameSubject: {
          name: 'Ghost perk, Call of Duty: Modern Warfare 2',
          description: 'أيقونة بيرك تخفي اللاعب عن رادار الخصوم داخل اللعبة.',
        },
      });
    });

    it('searches and looks for what a listed subject says it shows', async () => {
      const { service, discover, check } = build({
        web: [webShot('cloud')],
        looks: {},
      });
      const authoring = cod('Akatsuki');
      await service.enrich(
        input({
          ...checked(),
          authoring: {
            ...authoring,
            mediaIntent: {
              ...authoring.mediaIntent,
              kind: 'club-or-brand-mark',
              mustShow: 'the red cloud symbol of the Akatsuki',
              webPhrase: 'the red cloud symbol of the Akatsuki',
              pictureSubject: { realm: 'in-anime', title: 'Naruto' },
            },
          },
        }),
      );
      expect(discover).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'the red cloud symbol of the Akatsuki Naruto anime',
        }),
      );
      expect(check.mock.calls[0][0]).toMatchObject({
        inGameSubject: {
          name: 'Akatsuki',
          description: 'the red cloud symbol of the Akatsuki',
          listedKind: 'club-or-brand-mark',
        },
      });
    });

    it('attaches an in-game picture a model confirmed', async () => {
      const { service, ingestRemote } = build({
        web: [webShot('m1911')],
        looks: { m1911: 'clear' },
      });
      const outcome = await service.enrich(checked());
      expect(outcome.resolved).toEqual(['item-image']);
      expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
        'https://img.example/m1911.jpg',
      ]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.visualCheck).toEqual({ status: 'clear' });
    });

    it('refuses a real-world photo, attaches the in-game one after it, and drops the photo from the choices', async () => {
      const { service, ingestRemote } = build({
        web: [webShot('tulip', 'UAV Call of Duty tulip.jpg'), webShot('uav')],
        looks: { tulip: 'off-subject', uav: 'clear' },
      });
      const outcome = await service.enrich(checked('UAV, Call of Duty'));
      expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
        'https://img.example/uav.jpg',
      ]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.asset?.url).toContain('engine-uav');
      expect(slot.suggestions ?? []).toEqual([]);
    });

    it('attaches nothing when every picture is off-subject, and says so', async () => {
      const { service, ingestRemote } = build({
        web: [webShot('man'), webShot('town')],
        looks: { man: 'off-subject', town: 'off-subject' },
      });
      const outcome = await service.enrich(checked());
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.resolved).toEqual([]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.status).toBe('planned');
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH');
      expect(slot.suggestions).toEqual([]);
    });

    it('fails closed when the look came back empty: nothing attached', async () => {
      // An empty or truncated vision answer is `unchecked`.
      const { service, ingestRemote } = build({
        web: [webShot('m1911')],
        looks: { m1911: 'unchecked' },
      });
      const outcome = await service.enrich(checked());
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.resolved).toEqual([]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH');
      // Still offered: nobody judged it wrong, nobody judged it right.
      expect(slot.suggestions?.map((s) => s.visualCheck?.status)).toEqual([
        'unchecked',
      ]);
    });

    it('attaches nothing unseen, even a page titled after the subject, when the check is off', async () => {
      const { service, ingestRemote, check } = build({
        web: [webShot('m1911', 'M1911, Call of Duty: World at War')],
      });
      const outcome = await service.enrich(checked());
      expect(check).not.toHaveBeenCalled();
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.resolved).toEqual([]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.suggestions).toHaveLength(1);
    });

    it('waits with a reason when no web search is configured', async () => {
      const { service, discover } = build({ found: [commonsPortrait] });
      const outcome = await service.enrich(checked());
      expect(discover).not.toHaveBeenCalled();
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_UNAVAILABLE');
    });

    it('keeps the GTA path: the confirmed in-game screenshot is attached first', async () => {
      // GTA step 0 (gta/place-and-map, 2026-12-04) retrieved 5/5 in-game
      // pictures through the web search; that route is unchanged.
      const { service, ingestRemote, discover } = build({
        web: [
          webShot('vinewood-sign', 'Vinewood Sign | GTA Wiki'),
          webShot('vinewood-hills', 'Vinewood Hills | GTA Wiki'),
        ],
        looks: {},
      });
      const outcome = await service.enrich(
        input({
          scopeKey: 'gta',
          authoring: {
            concept: 'A GTA V landmark.',
            mediaIntent: {
              slotKey: 'item-image',
              subject: 'Vinewood Sign, Grand Theft Auto V',
              kind: 'place',
              mustNotShow: [],
              pictureSubject: { realm: 'in-game', title: 'Grand Theft Auto' },
            },
          },
          check: {
            jobId: 'job-1',
            candidateId: 'cand-1',
            question: 'وين هذا المكان؟',
            acceptedAnswers: ['Vinewood'],
          },
        }),
      );
      expect(discover).toHaveBeenCalledWith(
        expect.objectContaining({
          subject: 'Vinewood Sign, Grand Theft Auto V',
          tier: 'fallback',
        }),
      );
      expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
        'https://img.example/vinewood-sign.jpg',
      ]);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.provenance?.provider).toBeDefined();
      expect(slot.suggestions?.map((s) => s.title)).toEqual([
        'Vinewood Hills | GTA Wiki',
      ]);
    });

    it('leaves a real-photo Scope on the catalogued sources, as before', async () => {
      const { service, discover, check } = build({ looks: {} });
      await service.enrich(
        input({
          check: {
            jobId: 'job-1',
            candidateId: 'cand-1',
            question: 'من هذا المدرب؟',
            acceptedAnswers: ['أرسين فينغر'],
          },
        }),
      );
      expect(discover).toHaveBeenCalledWith(
        expect.not.objectContaining({ tier: 'fallback' }),
      );
      expect(check.mock.calls[0][0]).not.toHaveProperty('inGameSubject');
    });
  });

  describe('a picture named after the subject that shows something else', () => {
    const checked = () =>
      input({
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'من هذا المدرب؟',
          acceptedAnswers: ['أرسين فينغر'],
        },
      });

    it('asks whether the picture shows the subject, outside a game Scope', async () => {
      const { service, check } = build({ looks: {} });
      await service.enrich(checked());
      expect(check.mock.calls[0][0]).toMatchObject({
        subject: { name: 'Arsène Wenger', nameAr: 'أرسين فينغر' },
      });
    });

    it('skips it and attaches the next one that shows the subject', async () => {
      const { service, ingestRemote } = build({
        found: [media('a'), media('b')],
        looks: { a: 'off-subject' },
      });
      const outcome = await service.enrich(checked());
      expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
        media('b').downloadUrl,
      ]);
      expect(outcome.resolved).toEqual(['item-image']);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      // A picture of something else is not a choice worth showing.
      expect(slot.suggestions ?? []).toEqual([]);
    });

    it('attaches nothing when every picture shows something else', async () => {
      const { service, ingestRemote } = build({
        found: [media('a'), media('b')],
        looks: { a: 'off-subject', b: 'off-subject' },
      });
      const outcome = await service.enrich(checked());
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.unresolved).toEqual(['item-image']);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH');
    });

    // Food prod 6b2961cc (2026-12-21): a Papa John's banner and a Hardee's
    // sign were attached unseen because their titles named the chain.
    describe('a «which place, which dish?» subject (distinctiveOf)', () => {
      const place = () =>
        input({
          authoring: {
            ...authoring,
            mediaIntent: {
              ...authoring.mediaIntent,
              distinctiveOf: 'Arsène Wenger (أرسين فينغر)',
            },
          },
          check: {
            jobId: 'job-1',
            candidateId: 'cand-1',
            question: 'وش هالمطعم؟',
            acceptedAnswers: ['أرسين فينغر'],
          },
        });

      it('asks the look whether the picture is distinctive of it', async () => {
        const { service, check } = build({ looks: {} });
        await service.enrich(place());
        expect(check.mock.calls[0][0]).toMatchObject({
          subject: { distinctiveOf: 'Arsène Wenger (أرسين فينغر)' },
        });
      });

      it('never attaches a picture nobody found clear, even one titled after it', async () => {
        const { service, ingestRemote } = build({
          found: [media('a'), media('b')],
          looks: { a: 'unchecked', b: 'clear' },
        });
        await service.enrich(place());
        expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
          media('b').downloadUrl,
        ]);
      });

      it('unlike a subject without it, as before', async () => {
        const { service, ingestRemote } = build({
          found: [media('a'), media('b')],
          looks: { a: 'unchecked', b: 'clear' },
        });
        await service.enrich(checked());
        expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
          media('a').downloadUrl,
        ]);
      });
    });

    it("does not put the question to the owner's pinned picture", async () => {
      const { service, check } = build({ looks: {} });
      await service.enrich(
        input({
          authoring: {
            ...authoring,
            mediaIntent: {
              ...authoring.mediaIntent,
              pinned: {
                url: 'https://upload.wikimedia.org/wikipedia/commons/a/ab/pinned.jpg',
                pageUrl: 'https://commons.wikimedia.org/wiki/File:pinned.jpg',
                licence: 'CC BY-SA 4.0',
              },
            },
          },
          check: {
            jobId: 'job-1',
            candidateId: 'cand-1',
            question: 'وش مكوّنات هذا الطبق؟',
            acceptedAnswers: [],
          },
        }),
      );
      expect(check).toHaveBeenCalledTimes(1);
      expect(check.mock.calls[0][0]).not.toHaveProperty('subject');
    });
  });

  describe('a picture pinned to the record', () => {
    const PIN =
      'https://upload.wikimedia.org/wikipedia/commons/a/ab/pinned.jpg';
    const pinnedInput = () =>
      input({
        authoring: {
          ...authoring,
          mediaIntent: {
            ...authoring.mediaIntent,
            pinned: {
              url: PIN,
              pageUrl: 'https://commons.wikimedia.org/wiki/File:pinned.jpg',
              licence: 'CC BY-SA 4.0',
              author: 'Someone',
            },
          },
        },
      });

    it('fetches the pinned file and searches for nothing', async () => {
      const { service, discover, ingestRemote } = build({});
      const outcome = await service.enrich(pinnedInput());
      expect(discover).not.toHaveBeenCalled();
      expect(ingestRemote).toHaveBeenCalledTimes(1);
      expect(ingestRemote.mock.calls[0][0]).toMatchObject({
        url: PIN,
        provenance: { provider: 'owner-pinned' },
      });
      expect(
        (
          ingestRemote.mock.calls[0][0] as unknown as {
            provenance: { licenceNote: string };
          }
        ).provenance.licenceNote,
      ).toContain('CC BY-SA 4.0');
      expect(outcome.resolved).toEqual(['item-image']);
    });

    it.each([true, false])(
      'takes the library’s picture in its place only when not exact (%s)',
      async (exactPicture) => {
        const { service, find } = build({});
        const asked = pinnedInput();
        Object.assign(asked.authoring!.mediaIntent as object, { exactPicture });
        await service.enrich(asked);
        expect(find).toHaveBeenCalledTimes(exactPicture ? 0 : 1);
      },
    );

    it('waits with the reason when the pinned file cannot be fetched, without searching', async () => {
      const { service, discover } = build({
        ingest: () => failed('HTTP_STATUS_404'),
      });
      const outcome = await service.enrich(pinnedInput());
      expect(discover).not.toHaveBeenCalled();
      expect(outcome.unresolved).toEqual(['item-image']);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.failureReason).toBe('MEDIA_RETRIEVAL_FAILED:HTTP_STATUS_404');
    });
  });

  describe("the Admin's own library", () => {
    const LOCAL = '/uploads/world-content/content-items/engine-lib.png';
    const PUBLIC = 'https://media.example/engine-lib.png';
    const checked = () =>
      input({
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'من هذا المدرب؟',
          acceptedAnswers: ['أرسين فينغر'],
        },
      });

    it('uses the library picture without searching or downloading anything', async () => {
      const { service, discover, ingestRemote, find } = build({
        owned: { url: LOCAL },
      });
      const outcome = await service.enrich(input());
      expect(find).toHaveBeenCalledWith(
        ['Arsène Wenger', 'أرسين فينغر'],
        'person',
        expect.objectContaining({
          scopeKey: 'premier-league',
          mechanicKey: 'bomb',
        }),
      );
      expect(discover).not.toHaveBeenCalled();
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.resolved).toEqual(['item-image']);
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot).toMatchObject({
        status: 'resolved',
        asset: { url: LOCAL },
        provenance: { acquisition: 'upload', provider: 'media-library' },
        rights: { status: 'UNKNOWN' },
      });
      expect(outcome.set['draft.media']).toEqual({
        type: 'image',
        assets: [{ url: LOCAL, altText: 'مدرب فرنسي يقف على خط التماس.' }],
      });
    });

    describe('a bank-drawn item (GTA prod 2026-12-13)', () => {
      const GANTON = '/uploads/world-content/content-items/engine-ganton.png';
      // The real library lookup over an in-memory collection, so the match
      // on names (libraryKey, the kind, the order asked) is the service's own.
      const libraryOf = (
        rows: Array<{ name: string; kind: string; url: string }>,
      ) => {
        const docs = rows.map((row) => ({
          _id: row.name,
          name: row.name,
          kind: row.kind,
          keys: [libraryKey(row.name)],
          asset: {
            url: row.url,
            mimetype: 'image/png',
            width: 600,
            height: 600,
            sha256: 'd'.repeat(64),
          },
          createdByEmail: 'admin@example.com',
        }));
        const entries = {
          find: jest.fn((query: { kind: string; keys: { $in: string[] } }) => {
            const value = docs.filter(
              (doc) =>
                doc.kind === query.kind &&
                doc.keys.some((key) => query.keys.$in.includes(key)),
            );
            const chain = {
              limit: () => chain,
              lean: () => chain,
              exec: async () => value,
            };
            return chain;
          }),
        };
        return new MediaLibraryService(
          entries as never,
          {} as never,
          {} as never,
        );
      };
      const serviceWith = (library: MediaLibraryService) => {
        const discover = jest.fn(async () => ({ candidates: [], reports: [] }));
        const service = new CandidateMediaEnrichmentService(
          {
            discover,
            isAvailable: () => true,
            hasFallback: () => false,
          } as never,
          { ingestRemote: jest.fn() } as never,
          { isAvailable: () => false, check: jest.fn() } as never,
          library,
        );
        service.pause = jest.fn(async () => undefined);
        return { service, discover };
      };
      const district = (
        extra: Record<string, unknown> = {},
        subject = 'Ganton locator map GTA San Andreas',
      ) =>
        input({
          scopeKey: 'gta',
          authoring: {
            concept: 'The locator map of Ganton.',
            familyBankEntry: 'ganton',
            mediaIntent: {
              slotKey: 'item-image',
              subject,
              kind: 'place',
              mustNotShow: ['Ganton'],
              ...extra,
            },
          },
        });

      it("attaches the library's «Ganton» map though the model's subject is longer", async () => {
        const { service, discover } = serviceWith(
          libraryOf([{ name: 'Ganton', kind: 'place', url: GANTON }]),
        );
        const outcome = await service.enrich(
          district({
            libraryNames: ['Ganton'],
            libraryAliases: ['غانتون', 'قانتون', 'جانتون'],
          }),
        );
        expect(discover).not.toHaveBeenCalled();
        expect(outcome.resolved).toEqual(['item-image']);
        const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
        expect(slot).toMatchObject({
          status: 'resolved',
          asset: { url: GANTON },
          provenance: { acquisition: 'upload', provider: 'media-library' },
        });
      });

      it('without the bank names, the long subject misses as before', async () => {
        const { service, discover } = serviceWith(
          libraryOf([{ name: 'Ganton', kind: 'place', url: GANTON }]),
        );
        const outcome = await service.enrich(district());
        expect(discover).toHaveBeenCalled();
        expect(outcome.resolved).toEqual([]);
      });

      it('matches only a row of the same kind', async () => {
        const { service } = serviceWith(
          libraryOf([{ name: 'Ganton', kind: 'person', url: GANTON }]),
        );
        const outcome = await service.enrich(
          district({ libraryNames: ['Ganton'] }),
        );
        expect(outcome.resolved).toEqual([]);
      });

      it("prefers the entry's main name over a short accepted alias", async () => {
        const ISLAND = '/uploads/world-content/content-items/engine-island.png';
        const OTHER = '/uploads/world-content/content-items/engine-other.png';
        const { service } = serviceWith(
          libraryOf([
            { name: 'Starfish', kind: 'place', url: OTHER },
            { name: 'Starfish Island', kind: 'place', url: ISLAND },
          ]),
        );
        const outcome = await service.enrich(
          district(
            {
              libraryNames: ['Starfish Island'],
              libraryAliases: ['Starfish', 'ستارفش ايلاند'],
            },
            'Starfish Island locator map GTA Vice City',
          ),
        );
        const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
        expect(slot.asset?.url).toBe(ISLAND);
      });

      it('asks the library with the bank names first, then the model, then the aliases', async () => {
        const { service, find } = build({ owned: null });
        await service.enrich(
          district({
            subjectAr: 'خريطة غانتون',
            libraryNames: ['Ganton'],
            libraryAliases: ['غانتون'],
          }),
        );
        expect(find).toHaveBeenCalledWith(
          [
            'Ganton',
            'Ganton locator map GTA San Andreas',
            'خريطة غانتون',
            'غانتون',
          ],
          'place',
          expect.anything(),
        );
      });
    });

    it('still looks at a public library picture, and searches instead when it shows the answer', async () => {
      const leaking = build({
        owned: { url: PUBLIC },
        looks: { 'engine-lib': 'leaks' },
      });
      const outcome = await leaking.service.enrich(checked());
      expect(leaking.check).toHaveBeenCalledWith(
        expect.objectContaining({ imageUrl: PUBLIC }),
      );
      // Fell back to discovery and attached a found image instead.
      expect(leaking.discover).toHaveBeenCalled();
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.asset?.url).not.toBe(PUBLIC);

      const clear = build({ owned: { url: PUBLIC }, looks: {} });
      const kept = await clear.service.enrich(checked());
      const [used] = kept.set.mediaPlan as CandidateMediaSlot[];
      expect(used.asset?.url).toBe(PUBLIC);
      expect(used.visualCheck).toEqual({ status: 'clear' });
    });

    describe('pictures kept from approved questions', () => {
      const context = {
        purpose: 'gameplay',
        realm: null,
        framing: null,
        photographOnly: false,
      };
      const kept = (name: string, over: Record<string, unknown> = {}) => ({
        id: name,
        url: `https://media.example/${name}.jpg`,
        provenance: {
          provider: 'brave-search',
          sourceUrl: `https://site.example/${name}.jpg`,
        },
        visualCheck: { status: 'clear' },
        approval: { context },
        ...over,
      });
      const slotOf = (outcome: { set: Record<string, unknown> }) =>
        (outcome.set.mediaPlan as CandidateMediaSlot[])[0];

      it('reuses the clean look already paid for: no search and no vision call', async () => {
        const { service, check, discover } = build({
          held: [kept('one')],
          looks: {},
        });
        const outcome = await service.enrich(checked());
        expect(check).not.toHaveBeenCalled();
        expect(discover).not.toHaveBeenCalled();
        expect(slotOf(outcome)).toMatchObject({
          asset: { url: 'https://media.example/one.jpg' },
          provenance: {
            provider: 'media-library',
            libraryEntryId: 'one',
            sourceUrl: 'https://site.example/one.jpg',
          },
          visualCheck: { status: 'clear' },
          review: null,
        });
      });

      it('still looks when the entry has no verdict', async () => {
        const { service, check } = build({
          held: [kept('one', { visualCheck: undefined })],
          looks: {},
        });
        await service.enrich(checked());
        expect(check).toHaveBeenCalledTimes(1);
      });

      it('still looks when the question measures a colour', async () => {
        const { service, check } = build({ held: [kept('one')], looks: {} });
        await service.enrich({
          ...checked(),
          authoring: { ...authoring, colourTargetPart: 'jacket' },
        });
        expect(check).toHaveBeenCalledWith(
          expect.objectContaining({
            imageUrl: 'https://media.example/one.jpg',
            colourTargetPart: 'jacket',
          }),
        );
      });

      it('holds a kept picture to a real-photo family’s size', async () => {
        const { service, check } = build({
          held: [kept('one')],
          looks: {},
          found: [],
        });
        await service.enrich({
          ...checked(),
          authoring: {
            ...authoring,
            mediaIntent: { ...authoring.mediaIntent, photographOnly: true },
          },
        });
        // 600×600 is under TV size for a real-photo family: not even looked at.
        expect(check).not.toHaveBeenCalled();
      });

      it('tries the next picture when the look rejects one, then searches', async () => {
        const unseen = { visualCheck: undefined };
        const second = build({
          held: [kept('one', unseen), kept('two', unseen)],
          looks: { one: 'leaks' },
        });
        expect(slotOf(await second.service.enrich(checked())).asset?.url).toBe(
          'https://media.example/two.jpg',
        );
        expect(second.discover).not.toHaveBeenCalled();

        const none = build({
          held: [kept('one', unseen), kept('two', unseen)],
          looks: { one: 'leaks', two: 'off-subject' },
        });
        const outcome = await none.service.enrich(checked());
        expect(none.discover).toHaveBeenCalled();
        expect(slotOf(outcome).provenance?.provider).toBe('wikimedia-commons');
      });

      it('searches when the library has nothing left to offer', async () => {
        const { service, discover } = build({ held: [], looks: {} });
        await service.enrich(checked());
        expect(discover).toHaveBeenCalled();
      });

      it('gives two questions of one batch different pictures', async () => {
        const { service } = build({
          held: [kept('one'), kept('two')],
          looks: {},
        });
        const ask = (candidateId: string) =>
          service.enrich({
            ...checked(),
            check: {
              jobId: 'job-1',
              candidateId,
              question: 'من هذا؟',
              acceptedAnswers: [],
            },
          });
        const both = await Promise.all([ask('cand-1'), ask('cand-2')]);
        expect(both.map((outcome) => slotOf(outcome).asset?.url)).toEqual([
          'https://media.example/one.jpg',
          'https://media.example/two.jpg',
        ]);
      });

      it('does not pay to look again at what the first try refused', async () => {
        const { service, check } = build({
          held: [kept('one', { visualCheck: undefined })],
          looks: { one: 'leaks' },
          found: [],
        });
        const first = await service.enrich(checked());
        expect(first.tried).toContain('https://media.example/one.jpg');
        check.mockClear();
        await service.enrich({ ...checked(), retryAfter: first.tried });
        expect(check).not.toHaveBeenCalled();
      });
    });

    it('does not show a local address to a model, and records that nobody looked', async () => {
      const { service, check } = build({ owned: { url: LOCAL }, looks: {} });
      const outcome = await service.enrich(checked());
      expect(check).not.toHaveBeenCalled();
      const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
      expect(slot.visualCheck).toBeUndefined();
    });
  });

  it('writes the image into the draft in the canonical asset shape', async () => {
    const { service } = build({});
    const outcome = await service.enrich(input());
    expect(outcome.set['draft.media']).toEqual({
      type: 'image',
      assets: [
        {
          url: '/uploads/world-content/content-items/engine-a.jpg',
          altText: 'مدرب فرنسي يقف على خط التماس.',
        },
      ],
    });
    expect(outcome.set.mediaReviewRevision).toBe(1);
  });

  it('decides nothing: the found image is unreviewed and its rights unknown', async () => {
    const { service } = build({});
    const outcome = await service.enrich(input());
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.review).toBeNull();
    expect(slot.rightsAcknowledgement).toBeNull();
    expect(slot.rights).toEqual({ status: 'UNKNOWN', source: 'unrecorded' });

    // And the canonical gate agrees: still blocked, now on a person.
    const evaluation = evaluateCandidateMedia({
      mechanicKey: 'bomb',
      scopeKey: 'premier-league',
      mediaPlan: outcome.set.mediaPlan as CandidateMediaSlot[],
      mediaReviewRevision: outcome.set.mediaReviewRevision as number,
      draft: { media: outcome.set['draft.media'] },
    } as never);
    expect(evaluation.ready).toBe(false);
    const codes = evaluation.blockers.map((finding) => finding.code);
    expect(codes).toContain('MEDIA_REVIEW_REQUIRED');
    expect(codes).not.toContain('MEDIA_REQUIRED_SLOT_UNRESOLVED');
  });

  it('moves to the next image when one cannot be downloaded, pausing between', async () => {
    const { service, ingestRemote, pause } = build({
      ingest: (url) =>
        url.endsWith('a.jpg') ? failed('HTTP_STATUS_NOT_OK') : stored('b'),
    });
    const outcome = await service.enrich(input());
    expect(ingestRemote).toHaveBeenCalledTimes(2);
    expect(pause).toHaveBeenCalledTimes(1);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.asset?.url).toBe(
      '/uploads/world-content/content-items/engine-b.jpg',
    );
    // The one that failed is still offered; the one attached is not.
    expect(slot.suggestions?.map((s) => s.title)).toEqual([
      'Arsène Wenger a.jpg',
      'Arsène Wenger c.jpg',
    ]);
  });

  describe('leaves the slot waiting, with the reason, and never throws', () => {
    const waiting = async (
      options: Parameters<typeof build>[0],
      over: Record<string, unknown> = {},
    ) => {
      const { service, ingestRemote } = build(options);
      const outcome = await service.enrich(input(over));
      const plan = (outcome.set.mediaPlan ?? [
        planned(),
      ]) as CandidateMediaSlot[];
      return { outcome, slot: plan[0], ingestRemote };
    };

    it('when the candidate does not say what the picture shows', async () => {
      const { outcome, slot, ingestRemote } = await waiting(
        {},
        { authoring: { concept: 'x' } },
      );
      expect(outcome.resolved).toEqual([]);
      expect(outcome.unresolved).toEqual(['item-image']);
      expect(slot).toMatchObject({
        status: 'planned',
        failureReason: 'MEDIA_INTENT_MISSING',
      });
      expect(ingestRemote).not.toHaveBeenCalled();
      expect(outcome.set).not.toHaveProperty('draft.media');
    });

    it('when nothing was found', async () => {
      const { slot } = await waiting({
        discover: async () => ({
          candidates: [],
          reports: [{ provider: 'p', phrase: 'x', status: 'ok', returned: 0 }],
        }),
      });
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_RESULT');
    });

    it('when nobody could be asked — which is not the same as nothing existing', async () => {
      const { slot } = await waiting({
        discover: async () => ({
          candidates: [],
          reports: [
            {
              provider: 'p',
              phrase: 'x',
              status: 'failed',
              returned: 0,
              code: 'DISCOVERY_TIMEOUT',
            },
          ],
        }),
      });
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_UNAVAILABLE');
    });

    it('when discovery itself throws', async () => {
      const { slot } = await waiting({
        discover: async () => {
          throw new Error('boom');
        },
      });
      expect(slot.failureReason).toBe('MEDIA_DISCOVERY_UNAVAILABLE');
    });

    it('when every image is refused', async () => {
      const { slot, ingestRemote } = await waiting({
        ingest: () => failed('RESPONSE_TOO_LARGE'),
      });
      expect(ingestRemote).toHaveBeenCalledTimes(3);
      expect(slot).toMatchObject({
        status: 'planned',
        failureReason: 'MEDIA_RETRIEVAL_FAILED:RESPONSE_TOO_LARGE',
      });
    });

    it('and stops at once when storage is the problem, not the image', async () => {
      const { slot, ingestRemote } = await waiting({
        ingest: () => failed('STORAGE_NOT_DURABLE'),
      });
      expect(ingestRemote).toHaveBeenCalledTimes(1);
      expect(slot.failureReason).toBe(
        'MEDIA_RETRIEVAL_FAILED:STORAGE_NOT_DURABLE',
      );
    });
  });

  it('never replaces an image, a decision or an acknowledgment already there', async () => {
    const settled = planned({
      status: 'resolved',
      failureReason: null,
      asset: { url: '/uploads/world-content/content-items/admin-upload.jpg' },
    });
    const { service, discover } = build({});
    const outcome = await service.enrich(input({ mediaPlan: [settled] }));
    expect(discover).not.toHaveBeenCalled();
    expect(outcome).toMatchObject({ set: {}, resolved: [], unresolved: [] });
  });

  it('does nothing for a mechanic with no retrievable image slot', async () => {
    const { service, discover } = build({});
    expect(
      await service.enrich(
        input({ mechanicKey: 'read-your-opponent', mediaPlan: [] }),
      ),
    ).toMatchObject({ set: {}, resolved: [], unresolved: [] });
    expect(discover).not.toHaveBeenCalled();
  });

  it('writes nothing when a waiting slot already carries the same reason', async () => {
    const { service } = build({ found: [] });
    const outcome = await service.enrich(
      input({
        mediaPlan: [planned({ failureReason: 'MEDIA_DISCOVERY_NO_RESULT' })],
      }),
    );
    expect(outcome.set).toEqual({});
    expect(outcome.unresolved).toEqual(['item-image']);
  });

  it('writes the measured pixel hue into draft.answerPayload.correctValue for colour-hue candidates', async () => {
    const { service, check } = build({ looks: { a: 'clear' } });
    (check as jest.Mock).mockResolvedValueOnce({
      status: 'clear',
      extractedHue: 29,
      extractedHex: '#ff7a00',
    });
    const outcome = await service.enrich(
      input({
        mechanicKey: 'closest',
        scopeKey: 'naruto',
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'ما درجة لون سترة ناروتو أوزوماكي؟',
          acceptedAnswers: [],
        },
        authoring: {
          ...authoring,
          assignedSlot: {
            familyModality: 'image',
            closestSliderMode: 'colour-hue',
          },
          colourTargetPart: 'orange jumpsuit jacket',
          mediaIntent: {
            slotKey: 'item-image',
            subject: 'Naruto Uzumaki',
            subjectAr: 'ناروتو أوزوماكي',
            kind: 'person',
            mustNotShow: [],
          },
        },
      }),
    );
    expect(check).toHaveBeenCalledWith(
      expect.objectContaining({ colourTargetPart: 'orange jumpsuit jacket' }),
    );
    expect(outcome.resolved).toEqual(['item-image']);
    expect(outcome.set['draft.answerPayload.correctValue']).toBe(29);
  });

  it('does not attach a colour-hue image when vision does not extract a chromatic hue', async () => {
    const { service, check } = build({
      found: [media('a')],
      looks: { a: 'clear' },
    });
    check.mockResolvedValueOnce({ status: 'clear' });
    const outcome = await service.enrich(
      input({
        mechanicKey: 'closest',
        scopeKey: 'naruto',
        check: {
          jobId: 'job-1',
          candidateId: 'cand-2',
          question: 'ما درجة لون سترة ناروتو أوزوماكي؟',
          acceptedAnswers: [],
        },
        authoring: {
          ...authoring,
          assignedSlot: {
            familyModality: 'image',
            closestSliderMode: 'colour-hue',
          },
          colourTargetPart: 'orange jumpsuit jacket',
        },
      }),
    );
    expect(outcome.resolved).toEqual([]);
    expect(outcome.unresolved).toEqual(['item-image']);
    expect(outcome.set['draft.answerPayload.correctValue']).toBeUndefined();
  });
});

/**
 * Animals prod-1 (2026-12-12): the whale full photo was left empty while
 * three Commons suggestions on it were marked `clear`; the rhino and the
 * goat were attached `unchecked`; a 600×400 dolphin and a 500 px Pexels
 * search page were attached; stock sites were used where Commons had a
 * passing picture.
 */
describe('a real-photo animal picture (photographOnly)', () => {
  const whale = (over: Record<string, unknown> = {}) =>
    input({
      scopeKey: 'marine',
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'وش هذا الحيوان؟',
        acceptedAnswers: ['الحوت', 'Whale'],
      },
      authoring: {
        concept: 'A humpback whale breaching.',
        mediaIntent: {
          slotKey: 'item-image',
          subject: 'Humpback whale breaching',
          subjectAr: 'حوت أحدب يقفز',
          kind: 'other',
          mustNotShow: [],
          altText: 'حوت يقفز فوق الماي والجسم كله داخل الإطار',
          photographOnly: true,
          species: 'Humpback whale',
          searchPhrases: ['Humpback whale'],
          ...over,
        },
      },
    });
  const commons = (name: string, title: string, size = [1280, 853]) => ({
    ...media(name, title),
    width: size[0],
    height: size[1],
  });
  const web = (name: string, host: string, size = [1600, 1067]) => ({
    ...media(name, `${name} whale`),
    provider: 'brave-search',
    downloadUrl: `https://${host}/${name}.jpg`,
    originalUrl: `https://${host}/${name}.jpg`,
    pageUrl: `https://${host}/page-${name}`,
    width: size[0],
    height: size[1],
  });

  it('tells the vision check the species, the file title and the close-up part', async () => {
    const { service, check } = build({
      found: [commons('a', 'Humpback whale breaching.jpg')],
      looks: {},
    });
    await service.enrich(
      whale({
        closeUp: true,
        requiredPart: 'the tail fluke raised above the water',
      }),
    );
    expect(check.mock.calls[0][0]).toMatchObject({
      sourceTitle: 'Humpback whale breaching.jpg',
      subject: {
        photographOnly: true,
        closeUp: true,
        species: 'Humpback whale',
        requiredPart: 'the tail fluke raised above the water',
      },
    });
  });

  // عالم الدول (2026-12-24): the live-animal rules refuse every building, so a
  // photo its list describes is asked what a place's photo is asked.
  it('asks none of the animal questions of a photo its list describes', async () => {
    const { service, check, ingestRemote } = build({
      found: [commons('tower', 'Some tower.jpg')],
      looks: {},
    });
    await service.enrich(
      whale({
        subject: 'Leaning Tower of Pisa',
        subjectAr: 'برج بيزا',
        kind: 'place',
        mustShow: 'the leaning white tower',
        mustNotShow: ['a sign that names the country'],
        species: undefined,
        searchPhrases: undefined,
      }),
    );
    const [asked] = check.mock.calls[0] as unknown as [
      { subject: Record<string, unknown>; mustNotShow: string[] },
    ];
    expect(asked.subject).toEqual({
      name: 'Leaning Tower of Pisa',
      nameAr: 'برج بيزا',
      description: 'the leaning white tower',
      realPhoto: true,
      writingByList: true,
    });
    expect(asked.mustNotShow).toEqual(['a sign that names the country']);
    expect(ingestRemote).toHaveBeenCalledTimes(1);
  });

  it('searches with a size floor for TV and more results to choose from', async () => {
    const { service, discover } = build({ found: [], looks: {} });
    await service.enrich(whale());
    expect(discover.mock.calls[0][0]).toMatchObject({
      minShortSide: 720,
      limit: 6,
    });
  });

  it('never attaches a picture nobody looked at, even one its catalogue entry names', async () => {
    const { service, ingestRemote } = build({
      found: [
        { ...commons('a', 'Humpback whale.jpg'), subjectVerified: true },
        commons('b', 'Humpback whale 2.jpg'),
      ],
      looks: { a: 'unchecked', b: 'unchecked' },
    });
    const outcome = await service.enrich(whale());
    expect(ingestRemote).not.toHaveBeenCalled();
    expect(outcome.unresolved).toEqual(['item-image']);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('MEDIA_DISCOVERY_NO_CONFIDENT_MATCH');
  });

  it('attaches nothing at all when the vision check is off', async () => {
    const { service, ingestRemote } = build({
      found: [{ ...commons('a', 'Humpback whale.jpg'), subjectVerified: true }],
    });
    const outcome = await service.enrich(whale());
    expect(ingestRemote).not.toHaveBeenCalled();
    expect(outcome.resolved).toEqual([]);
  });

  it('uses a clear Commons picture when the ones named after the subject are refused (the whale)', async () => {
    const { service, ingestRemote } = build({
      found: [
        commons('named', 'Humpback whale breaching.jpg'),
        commons('faxafloi', 'Faxaflói Bay, Iceland, 5616.jpg'),
      ],
      web: [web('stock', 'images.unsplash.com')],
      looks: { named: 'off-subject', faxafloi: 'clear', stock: 'clear' },
    });
    const outcome = await service.enrich(whale());
    expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
      'https://img.example/faxafloi.jpg',
    ]);
    expect(outcome.resolved).toEqual(['item-image']);
  });

  it('refuses a picture too small for a TV, and takes the next', async () => {
    const { service, ingestRemote } = build({
      found: [],
      web: [
        web('small', 'dolphins-world.com', [600, 400]),
        web('pexels', 'images.pexels.com', [500, 889]),
        web('big', 'ocean.example.org'),
      ],
      looks: {},
    });
    const outcome = await service.enrich(whale());
    expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
      'https://ocean.example.org/big.jpg',
    ]);
    expect(outcome.resolved).toEqual(['item-image']);
  });

  it('refuses a downloaded file whose real size is under the floor', async () => {
    const { service, ingestRemote } = build({
      found: [
        commons('tiny', 'Humpback whale tiny.jpg'),
        commons('fine', 'Humpback whale fine.jpg'),
      ],
      ingest: (url) => {
        const name = url.split('/').pop()!.split('.')[0];
        const result = stored(name);
        return name === 'tiny'
          ? { ...result, asset: { ...result.asset, width: 640, height: 427 } }
          : result;
      },
      looks: {},
    });
    const outcome = await service.enrich(whale());
    expect(ingestRemote).toHaveBeenCalledTimes(2);
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.asset?.url).toContain('engine-fine');
  });

  it('lets a Commons 1280 px rendition stand at 720 px tall, but not another site', async () => {
    const { service, ingestRemote } = build({
      found: [],
      web: [
        web('wide', 'news.example.com', [1280, 720]),
        { ...commons('hd', 'Humpback whale HD.jpg', [1280, 720]) },
      ],
      looks: {},
    });
    await service.enrich(whale());
    expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
      'https://img.example/hd.jpg',
    ]);
  });

  it('tries stock and shop sites only after every other web result', async () => {
    const { service, ingestRemote } = build({
      found: [],
      web: [
        web('unsplash', 'images.unsplash.com'),
        web('canvas', 'www.greatbigcanvas.com'),
        web('museum', 'ocean.si.edu'),
      ],
      looks: { museum: 'off-subject' },
    });
    await service.enrich(whale());
    expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
      'https://images.unsplash.com/unsplash.jpg',
    ]);
    const ordered = build({
      found: [],
      web: [
        web('unsplash', 'images.unsplash.com'),
        web('museum', 'ocean.si.edu'),
      ],
      looks: {},
    });
    await ordered.service.enrich(whale());
    expect(ordered.ingestRemote.mock.calls[0][0].url).toBe(
      'https://ocean.si.edu/museum.jpg',
    );
  });

  it('never attaches a file another question in the batch already holds', async () => {
    const { service, ingestRemote } = build({
      found: [
        commons('peacock', 'Indian peafowl head.png'),
        commons('other', 'Indian peafowl feather.jpg'),
      ],
      looks: {},
    });
    await service.enrich({
      ...whale(),
      excludeSourceUrls: ['https://img.example/peacock.jpg'],
    });
    expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
      'https://img.example/other.jpg',
    ]);
  });

  it('does not search for a close-up whose catalog part is unknown: nothing could confirm it', async () => {
    const { service, discover, ingestRemote } = build({ looks: {} });
    const outcome = await service.enrich(whale({ closeUp: true }));
    expect(discover).not.toHaveBeenCalled();
    expect(ingestRemote).not.toHaveBeenCalled();
    const [slot] = outcome.set.mediaPlan as CandidateMediaSlot[];
    expect(slot.failureReason).toBe('MEDIA_CLOSE_UP_PART_UNKNOWN');
  });
});

/**
 * Outside the animal catalogs the found-but-refused path now falls back the
 * same way (owner, 2026-11-28: the engine takes its best guess a model has
 * looked at and found clear, rather than leaving the slot empty).
 */
describe('after every file named after the subject is refused', () => {
  it('attaches another found picture a model looked at and found clear', async () => {
    const { service, ingestRemote } = build({
      found: [media('a'), media('other', 'Highbury touchline 1998.jpg')],
      looks: { a: 'off-subject', other: 'clear' },
    });
    const outcome = await service.enrich(
      input({
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'من هذا المدرب؟',
          acceptedAnswers: ['أرسين فينغر'],
        },
      }),
    );
    expect(ingestRemote.mock.calls.map(([call]) => call.url)).toEqual([
      'https://img.example/other.jpg',
    ]);
    expect(outcome.resolved).toEqual(['item-image']);
  });

  it('still attaches none of them unseen', async () => {
    const { service, ingestRemote } = build({
      found: [media('a'), media('other', 'Highbury touchline 1998.jpg')],
      looks: { a: 'off-subject', other: 'unchecked' },
    });
    await service.enrich(
      input({
        check: {
          jobId: 'job-1',
          candidateId: 'cand-1',
          question: 'من هذا المدرب؟',
          acceptedAnswers: ['أرسين فينغر'],
        },
      }),
    );
    expect(ingestRemote).not.toHaveBeenCalled();
  });
});

/**
 * The stage, not the service: that the orchestrator calls enrichment where
 * §30.22 puts it — on survivors, behind the enrichment switch — and writes
 * what it returns in the same lease-fenced update as the plan.
 */
describe('media stage with enrichment', () => {
  const orchestrator = (
    rows: Record<string, unknown>[],
    env: Record<string, string>,
    enrichment: unknown,
  ) => {
    const updateOne: jest.Mock = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const renew: jest.Mock = jest.fn(async () => true);
    const service = new ContentEngineOrchestratorService(
      {
        find: () => ({
          sort: () => ({ lean: () => ({ exec: async () => rows }) }),
        }),
        updateOne,
      } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        holdsLease: async () => true,
        renew,
      } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      undefined as never,
      { get: (key: string) => env[key] } as never,
      enrichment as never,
    );
    const planMedia = () =>
      (
        service as unknown as { planMedia: (j: unknown) => Promise<void> }
      ).planMedia({
        jobId: 'job-1',
        leaseEpoch: 1,
        mechanicKey: 'bomb',
        worldKey: 'football',
        scopeKey: 'premier-league',
      });
    return { planMedia, updateOne, renew };
  };

  const on = {
    CONTENT_ENGINE_ENABLED: 'true',
    ENGINE_MEDIA_ENRICHMENT_ENABLED: 'true',
  };
  const survivor = { _id: 'c1', status: 'awaiting_review', authoring };

  it('plans the slot and fills it in one write', async () => {
    const { service } = build({});
    const { planMedia, updateOne, renew } = orchestrator(
      [survivor],
      on,
      service,
    );
    await planMedia();

    expect(updateOne).toHaveBeenCalledTimes(1);
    const set = updateOne.mock.calls[0][1].$set;
    expect(set.mediaPlan[0]).toMatchObject({
      slotKey: 'item-image',
      status: 'resolved',
    });
    expect(set['draft.media'].assets[0].url).toBe(
      '/uploads/world-content/content-items/engine-a.jpg',
    );
    expect(set.mediaReviewRevision).toBe(1);
    // A search and a download take seconds; the lease is extended first.
    expect(renew).toHaveBeenCalledWith({ jobId: 'job-1', leaseEpoch: 1 });
  });

  it('only plans when the enrichment switch is down', async () => {
    const { service, discover } = build({});
    const { planMedia, updateOne } = orchestrator(
      [survivor],
      { CONTENT_ENGINE_ENABLED: 'true' },
      service,
    );
    await planMedia();
    expect(discover).not.toHaveBeenCalled();
    expect(updateOne.mock.calls[0][1].$set.mediaPlan[0]).toMatchObject({
      status: 'planned',
      failureReason: 'MEDIA_ENRICHMENT_DISABLED',
    });
  });

  it('only plans when no discovery provider is switched on', async () => {
    const { service, discover } = build({ available: false });
    const { planMedia, updateOne } = orchestrator([survivor], on, service);
    await planMedia();
    expect(discover).not.toHaveBeenCalled();
    expect(updateOne.mock.calls[0][1].$set.mediaPlan[0].status).toBe('planned');
  });

  it('never searches for a candidate the earlier stages rejected', async () => {
    const { service, discover } = build({});
    const { planMedia, updateOne } = orchestrator(
      [{ ...survivor, status: 'screened_reject' }],
      on,
      service,
    );
    await planMedia();
    expect(discover).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });

  it('leaves a text mechanic’s candidate untouched', async () => {
    const { service, discover } = build({});
    const updateOne: jest.Mock = jest.fn(() => ({
      exec: async () => ({ matchedCount: 1 }),
    }));
    const text = new ContentEngineOrchestratorService(
      {
        find: () => ({
          sort: () => ({
            lean: () => ({ exec: async () => [survivor] }),
          }),
        }),
        updateOne,
      } as never,
      {
        checkpoint: jest.fn(async () => undefined),
        holdsLease: async () => true,
        renew: jest.fn(async () => true),
      } as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      undefined as never,
      { get: (key: string) => (on as Record<string, string>)[key] } as never,
      service as never,
    );
    await (
      text as unknown as { planMedia: (j: unknown) => Promise<void> }
    ).planMedia({
      jobId: 'job-1',
      leaseEpoch: 1,
      mechanicKey: 'combo',
      worldKey: 'anime',
      scopeKey: 'naruto',
    });
    expect(discover).not.toHaveBeenCalled();
    expect(updateOne).not.toHaveBeenCalled();
  });
});

/**
 * رسالة من المسافر (owner, 2026-12-23): a real photo of the place from our
 * library or an open source, with a stated licence; no paid search and
 * nothing cleaned.
 */
describe('a place photo (placePhoto)', () => {
  const trip = (over: Record<string, unknown> = {}) =>
    input({
      mechanicKey: 'travel-call',
      scopeKey: 'east-asia',
      mediaPlan: [planned({ slotKey: 'place-photo' })],
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'وين هذا المكان؟',
        acceptedAnswers: ['جبل فوجي', 'Mount Fuji', 'Japan'],
      },
      authoring: {
        mediaIntent: {
          slotKey: 'place-photo',
          subject: 'Mount Fuji',
          subjectAr: 'جبل فوجي',
          kind: 'place',
          mustNotShow: [],
          altText: 'صورة المكان',
          placePhoto: true,
          placeArticle: 'https://en.wikipedia.org/wiki/Mount_Fuji',
        },
      },
      ...over,
    });
  const fuji = (name: string, over: Partial<DiscoveredMedia> = {}) => ({
    ...media(name, `Mount Fuji ${name}.jpg`),
    ...over,
  });
  const slotOf = (outcome: { set: Record<string, unknown> }) =>
    (outcome.set.mediaPlan as CandidateMediaSlot[])[0];

  it('attaches a licensed photo a model looked at, and asks for a real photograph', async () => {
    const { service, check, discover } = build({
      found: [fuji('a')],
      web: [fuji('web')],
      looks: {},
    });
    const outcome = await service.enrich(trip());
    expect(outcome.resolved).toEqual(['place-photo']);
    expect(check.mock.calls[0][0]).toMatchObject({
      subject: { name: 'Mount Fuji', realPhoto: true },
      acceptedAnswers: ['جبل فوجي', 'Mount Fuji', 'Japan'],
    });
    expect(discover.mock.calls[0][0]).toMatchObject({
      minShortSide: 720,
      article: 'https://en.wikipedia.org/wiki/Mount_Fuji',
    });
    expect(slotOf(outcome).provenance?.licenceNote).toContain('by Someone');
  });

  // A country's photo is of a sight in it, named by the list with what the
  // picture is wanted for and what must not be in it.
  it('looks at a photo for what its record wants shown and not shown', async () => {
    const { service, check, discover } = build({
      found: [media('sight', 'Test Sight at noon.jpg')],
      looks: {},
    });
    const authoring = {
      mediaIntent: {
        slotKey: 'place-photo',
        subject: 'Test Sight',
        subjectAr: 'معلم الاختبار',
        kind: 'place',
        mustShow: 'the whole sight from the front',
        mustNotShow: ['a board with its name'],
        altText: 'صورة المكان',
        placePhoto: true,
        placeArticle: 'https://en.wikipedia.org/wiki/Test_Sight',
      },
    };
    const outcome = await service.enrich(trip({ authoring }));
    expect(discover.mock.calls[0][0]).toMatchObject({
      subject: 'Test Sight',
      article: 'https://en.wikipedia.org/wiki/Test_Sight',
    });
    expect(check.mock.calls[0][0]).toMatchObject({
      mustNotShow: ['a board with its name'],
      subject: {
        name: 'Test Sight',
        nameAr: 'معلم الاختبار',
        description: 'the whole sight from the front',
      },
    });
    // Players can read a photo's description, so it still says nothing.
    expect(JSON.stringify(outcome.set)).not.toContain('whole sight');
    expect(outcome.set['draft.media']).toMatchObject({
      assets: [{ altText: 'صورة المكان' }],
    });
  });

  it('goes on to the next photo when the place is small in the first', async () => {
    const { service, ingestRemote } = build({
      found: [fuji('wide'), fuji('close')],
      looks: { wide: 'off-subject' },
    });
    const outcome = await service.enrich(trip());
    expect(outcome.resolved).toEqual(['place-photo']);
    expect(ingestRemote).toHaveBeenCalledTimes(1);
    expect(ingestRemote.mock.calls[0][0].url).toContain('close');
  });

  it('takes no photo whose licence or photographer is not stated', async () => {
    const { service, ingestRemote, check } = build({
      found: [
        fuji('none', {
          licence: { name: null, url: null, attributionRequired: null },
        }),
        fuji('anon', { author: null }),
      ],
      looks: {},
    });
    const outcome = await service.enrich(trip());
    expect(ingestRemote).not.toHaveBeenCalled();
    expect(check).not.toHaveBeenCalled();
    expect(slotOf(outcome).failureReason).toBe('MEDIA_LICENCE_NOT_STATED');
  });

  it('takes a public-domain photo with no photographer named', async () => {
    const { service } = build({
      found: [
        fuji('pd', {
          author: null,
          licence: {
            name: 'Public domain',
            url: null,
            attributionRequired: false,
          },
        }),
      ],
      looks: {},
    });
    expect((await service.enrich(trip())).resolved).toEqual(['place-photo']);
  });

  it.each([
    ['nothing is found', [] as DiscoveredMedia[], {}],
    ['every photo shows writing', [fuji('a')], { a: 'leaks' as const }],
    ['only another place is found', [media('x', 'Some lake.jpg')], {}],
    ['nobody could look', [fuji('a')], { a: 'unchecked' as const }],
  ])('never asks the paid search when %s', async (_name, found, looks) => {
    const { service, discover, ingestRemote } = build({
      found,
      web: [fuji('web')],
      looks,
    });
    const outcome = await service.enrich(trip());
    expect(outcome.resolved).toEqual([]);
    expect(ingestRemote).not.toHaveBeenCalled();
    expect(
      discover.mock.calls.filter(([query]) => query?.tier === 'fallback'),
    ).toEqual([]);
  });

  it('takes a library photo only with its licence, and looks at it again', async () => {
    const url = 'https://cdn.example/fuji.jpg';
    const asset = {
      url,
      mimetype: 'image/jpeg',
      width: 1600,
      height: 1000,
      sha256: 'd'.repeat(64),
    };
    const unlicensed = build({
      held: [{ url, asset }],
      found: [],
      looks: {},
    });
    expect((await unlicensed.service.enrich(trip())).resolved).toEqual([]);
    const licensed = build({
      held: [
        {
          url,
          asset,
          provenance: {
            provider: 'wikimedia-commons',
            licenceNote: 'CC BY 4.0 — by Someone — via wikimedia-commons',
          },
        },
      ],
      found: [],
      looks: {},
    });
    expect((await licensed.service.enrich(trip())).resolved).toEqual([
      'place-photo',
    ]);
    expect(licensed.check).toHaveBeenCalledTimes(1);
  });
});

/** «كشكول»: a logo, an icon, a product or a device (realPicture). */
describe('a real thing with one true look (realPicture)', () => {
  const real = (over: Record<string, unknown> = {}) =>
    input({
      check: {
        jobId: 'job-1',
        candidateId: 'cand-1',
        question: 'شعار مين؟',
        acceptedAnswers: ['تويتر'],
      },
      authoring: {
        ...authoring,
        mediaIntent: { ...authoring.mediaIntent, realPicture: true, ...over },
      },
    });

  it('asks whether the picture is the real one', async () => {
    const { service, check } = build({ looks: {} });
    await service.enrich(real({ pictureRule: 'One charger head.' }));
    expect(check.mock.calls[0][0]).toMatchObject({
      subject: { realPicture: true, pictureRule: 'One charger head.' },
      sourceTitle: expect.any(String),
    });
  });

  it('shows the look what the page says too («…Sand Dune», on Mars)', async () => {
    const dune = {
      ...media('dune'),
      title: 'PIA21268 - Sand Dune.jpg',
      description: "From NASA's Curiosity Mars rover",
    };
    const { service, check } = build({ found: [dune], looks: {} });
    await service.enrich(real());
    expect(check.mock.calls[0][0]).toMatchObject({
      sourceTitle:
        "PIA21268 - Sand Dune.jpg — From NASA's Curiosity Mars rover",
    });
  });

  it('attaches nothing nobody looked at, however the file is named', async () => {
    const unseen = build({
      looks: { a: 'unchecked', b: 'unchecked', c: 'unchecked' },
    });
    expect((await unseen.service.enrich(real())).resolved).toEqual([]);
    expect(unseen.ingestRemote).not.toHaveBeenCalled();
    const off = build({});
    expect((await off.service.enrich(real())).resolved).toEqual([]);
    expect(off.ingestRemote).not.toHaveBeenCalled();
  });

  it('asks it of a picture kept from another question, not of the owner’s', async () => {
    const url = 'https://media.example/one.jpg';
    const context = {
      purpose: 'gameplay',
      realm: null,
      framing: null,
      photographOnly: false,
    };
    const kept = build({
      held: [{ url, visualCheck: { status: 'clear' }, approval: { context } }],
      found: [],
      looks: { one: 'off-subject' },
    });
    expect((await kept.service.enrich(real())).resolved).toEqual([]);
    expect(kept.check.mock.calls[0][0]).toMatchObject({
      imageUrl: url,
      subject: { realPicture: true },
    });

    const owned = build({ owned: { url }, looks: {} });
    expect((await owned.service.enrich(real())).resolved).toEqual([
      'item-image',
    ]);
    expect(owned.check.mock.calls[0][0]).not.toHaveProperty('subject');
  });
});
