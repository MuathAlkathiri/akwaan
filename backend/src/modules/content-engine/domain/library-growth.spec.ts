import type { CandidateMediaSlot } from './candidate-media-plan';
import { approvedPicturesOf, LibrarySkipReason } from './library-growth';
import { libraryKey } from './library-key';

const SHA = 'a'.repeat(64);
const slot = (over: Record<string, unknown> = {}): CandidateMediaSlot =>
  ({
    slotKey: 'item-image',
    purpose: 'gameplay',
    required: true,
    status: 'resolved',
    asset: {
      url: `https://cdn.example/engine-${SHA}.jpg`,
      mimetype: 'image/jpeg',
      width: 1280,
      height: 960,
      sha256: SHA,
    },
    provenance: {
      acquisition: 'retrieve',
      provider: 'brave-search',
      sourceUrl: 'https://site.example/naruto.jpg',
      licenceNote: 'licence not stated — via brave-search',
    },
    rights: { status: 'UNKNOWN', source: 'unrecorded' },
    review: { status: 'approved' },
    visualCheck: { status: 'clear' },
    ...over,
  }) as unknown as CandidateMediaSlot;

const question = (
  over: {
    slot?: Record<string, unknown>;
    intent?: Record<string, unknown>;
    answers?: string[];
    mechanicKey?: string;
    authoring?: Record<string, unknown>;
  } = {},
) => ({
  candidateId: 'cand-1',
  worldKey: 'anime',
  scopeKey: 'naruto',
  mechanicKey: over.mechanicKey ?? 'bomb',
  draft: {
    answerPayload: { acceptedAnswers: over.answers ?? ['ناروتو', 'Naruto'] },
  },
  authoring: {
    mediaIntent: {
      slotKey: 'item-image',
      subject: 'Naruto Uzumaki',
      subjectAr: 'ناروتو أوزوماكي',
      kind: 'person',
      mustNotShow: [],
      ...over.intent,
    },
    ...over.authoring,
  },
  mediaPlan: [slot(over.slot)],
});

const pictureOf = (input: ReturnType<typeof question>) => {
  const [decision] = approvedPicturesOf(input);
  if (decision?.status !== 'eligible')
    throw new Error(`skipped: ${decision?.reason}`);
  return decision.picture;
};

describe('what an approved question adds to the library', () => {
  it('keeps the stored file with its names, kind, rights, source and look', () => {
    const picture = pictureOf(
      question({
        intent: { libraryNames: ['Naruto'], libraryAliases: ['نارتو'] },
      }),
    );
    expect(picture).toMatchObject({
      kind: 'person',
      nameAr: 'ناروتو أوزوماكي',
      aliases: ['Naruto', 'نارتو', 'ناروتو'],
      asset: { url: `https://cdn.example/engine-${SHA}.jpg`, sha256: SHA },
      provenance: {
        provider: 'brave-search',
        sourceUrl: 'https://site.example/naruto.jpg',
      },
      rights: { status: 'UNKNOWN' },
      visualCheck: { status: 'clear' },
      approval: {
        subject: 'Naruto Uzumaki',
        worldKey: 'anime',
        scopeKey: 'naruto',
        candidateId: 'cand-1',
      },
    });
    expect(picture.keys).toEqual(
      expect.arrayContaining([
        libraryKey('Naruto Uzumaki'),
        libraryKey('ناروتو'),
      ]),
    );
  });

  it.each([
    'brave-search',
    'serper-search',
    'wikimedia-commons',
    'wikidata',
    'admin-upload',
  ])('keeps a picture from %s', (provider) => {
    expect(
      pictureOf(question({ slot: { provenance: { provider } } })).provenance,
    ).toEqual({ provider });
  });

  it.each<[string, LibrarySkipReason, Parameters<typeof question>[0]]>([
    [
      'the engine’s own drawing',
      'PROVIDER_NOT_KEPT',
      { slot: { provenance: { provider: 'akwaan-composer' } } },
    ],
    [
      'a picture that came from the library',
      'PROVIDER_NOT_KEPT',
      { slot: { provenance: { provider: 'media-library' } } },
    ],
    [
      'an edited picture',
      'PROVIDER_NOT_KEPT',
      { slot: { provenance: { provider: 'gemini-image-clean' } } },
    ],
    ['a car photo', 'VEHICLE_PHOTO', { intent: { kind: 'vehicle' } }],
    [
      'a picture with blocked rights',
      'RIGHTS_BLOCKED',
      { slot: { rights: { status: 'BLOCKED', source: 'media-rights' } } },
    ],
    [
      'a picture that shows the answer',
      'SHOWS_ANSWER_OR_OFF_SUBJECT',
      { slot: { visualCheck: { status: 'leaks' } } },
    ],
    [
      'a picture of something else',
      'SHOWS_ANSWER_OR_OFF_SUBJECT',
      { slot: { visualCheck: { status: 'off-subject' } } },
    ],
    [
      'a rejected picture',
      'MEDIA_REJECTED',
      { slot: { review: { status: 'rejected' } } },
    ],
    [
      'a composite of several pictures',
      'COMPOSITE_PICTURE',
      { intent: { parts: ['a', 'b'] } },
    ],
    [
      'a question that names no subject',
      'NO_NAMED_SUBJECT',
      { authoring: { mediaIntent: null } },
    ],
    ['an empty slot', 'NOT_RESOLVED', { slot: { asset: null } }],
  ])('does not keep %s', (_label, reason, over) => {
    expect(approvedPicturesOf(question(over))).toEqual([
      expect.objectContaining({ status: 'skipped', reason }),
    ]);
  });

  it('keeps no odd-piece picture, the original or the edit', () => {
    const input = {
      ...question({ mechanicKey: 'odd-piece' }),
      mediaPlan: [
        slot({ slotKey: 'original-image' }),
        slot({ slotKey: 'modified-image' }),
      ],
    };
    const decisions = approvedPicturesOf(input);
    expect(decisions).toHaveLength(2);
    expect(
      decisions.every(
        (d) => d.status === 'skipped' && d.reason === 'ODD_PIECE',
      ),
    ).toBe(true);
  });

  it('never files a picture under what is only true of its subject', () => {
    const picture = pictureOf(
      question({ intent: { answerNotSubject: true }, answers: ['أصفر'] }),
    );
    expect(picture.keys).toContain(libraryKey('Naruto Uzumaki'));
    expect(picture.keys).not.toContain(libraryKey('أصفر'));
  });

  it('files a picture under the answer only when the answer is its subject', () => {
    const asked = (answers: string[]) =>
      pictureOf(
        question({
          mechanicKey: 'read-your-opponent',
          authoring: { assignedSlot: { familyModality: 'image' } },
          intent: {
            subject: 'Camp Nou',
            subjectAr: 'كامب نو',
            kind: 'place',
            libraryNames: ['Camp Nou', 'برشلونة'],
          },
          answers,
        }),
      ).keys;
    // «ملعب مين هذا؟»: the stadium must not answer to the city's name.
    expect(asked(['برشلونة'])).not.toContain(libraryKey('برشلونة'));
    expect(asked(['كامب نو', 'الكامب نو'])).toContain(libraryKey('الكامب نو'));
  });

  it('keeps a picture nobody looked at, without a verdict', () => {
    expect(
      pictureOf(question({ slot: { visualCheck: { status: 'unchecked' } } }))
        .visualCheck,
    ).toBeNull();
  });

  it('reads the hash from the file name when the slot did not record it', () => {
    const { asset } = slot();
    expect(
      pictureOf(question({ slot: { asset: { ...asset, sha256: undefined } } }))
        .asset.sha256,
    ).toBe(SHA);
  });
});
