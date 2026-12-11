import {
  isPictureIdentityClaim,
  SETTLED_BY_PICTURE_CHECK,
  splitPictureIdentityClaims,
  withPictureSettledClaims,
} from './picture-identity-claims';

const pictureRow = (claims: string[], over: Record<string, unknown> = {}) => ({
  draft: { answerPayload: { mode: 'match', acceptedAnswers: ['كنغر'] } },
  authoring: {
    assignedSlot: { evidenceType: 'image', imageAcquisition: 'retrieve' },
  },
  factualClaims: claims,
  ...over,
});

describe('picture identity claims', () => {
  it.each([
    'The animal pictured is a kangaroo, shown whole in frame.',
    'The animal pictured is a grey wolf, shown whole in frame.',
    'The picture shows an African lion.',
    'The animal in the photo is a giraffe.',
  ])('reads «%s» as a claim about the picture', (claim) => {
    expect(isPictureIdentityClaim(claim)).toBe(true);
  });

  it.each([
    'The rhinoceros horn is made of keratin, not bone, and sits on the snout.',
    'Each plains zebra has a unique stripe pattern on its body and neck.',
    'Red kangaroo gestation lasts about 33 days.',
  ])('reads «%s» as a fact to check', (claim) => {
    expect(isPictureIdentityClaim(claim)).toBe(false);
  });

  it('keeps a retrieved picture’s identity claim from the web check (round 2 kangaroo)', () => {
    const row = pictureRow([
      'The animal pictured is a kangaroo, shown whole in frame.',
      'Kangaroo joeys are born about the size of a cherry.',
    ]);
    expect(splitPictureIdentityClaims(row)).toEqual({
      web: ['Kangaroo joeys are born about the size of a cherry.'],
      settled: ['The animal pictured is a kangaroo, shown whole in frame.'],
    });
  });

  it.each([
    'والصورة تُظهر ذئبًا واحدًا كاملًا',
    'الحيوان في الصورة هو الزرافة',
    'هالصورة لذئب رمادي',
    'الذئب كامل في الإطار',
    'اللقطة لعين تمساح النيل',
    'الحيوان المصوَّر ذئب',
  ])(
    'reads the Arabic «%s» as a claim about the picture (round 3)',
    (claim) => {
      expect(isPictureIdentityClaim(claim)).toBe(true);
    },
  );

  it.each([
    'الذئب الرمادي حيوان معروف يعوي',
    'يعيش الذئب بصورة جماعية في قطيع',
    'تتغير صورة القطيع مع المواسم',
    'قرن وحيد القرن الأبيض مكوّن من الكيراتين',
  ])('reads the Arabic «%s» as a fact to check', (claim) => {
    expect(isPictureIdentityClaim(claim)).toBe(false);
  });

  it('sends the animal half of a mixed claim to the web and settles the picture half (round 3 wolf)', () => {
    const row = pictureRow([
      'الذئب الرمادي حيوان معروف يعوي، والصورة تُظهر ذئبًا واحدًا كاملًا.',
    ]);
    expect(splitPictureIdentityClaims(row)).toEqual({
      web: ['الذئب الرمادي حيوان معروف يعوي'],
      settled: ['والصورة تُظهر ذئبًا واحدًا كاملًا.'],
    });
  });

  it('keeps a claim whole when every clause is about the picture', () => {
    const claim = 'The animal pictured is a kangaroo, shown whole in frame.';
    expect(splitPictureIdentityClaims(pictureRow([claim]))).toEqual({
      web: [],
      settled: [claim],
    });
  });

  it.each([
    [
      'a multiple-choice item',
      { draft: { answerPayload: { mode: 'multiple_choice' } } },
    ],
    [
      'an uploaded picture',
      {
        authoring: {
          assignedSlot: { evidenceType: 'image', imageAcquisition: 'upload' },
        },
      },
    ],
    ['a text item', { authoring: { assignedSlot: { evidenceType: 'none' } } }],
    ['an item with no slot', { authoring: {} }],
  ])('sends every claim of %s to the web, as before', (_label, over) => {
    const claims = ['The animal pictured is a kangaroo.'];
    expect(splitPictureIdentityClaims(pictureRow(claims, over))).toEqual({
      web: claims,
      settled: [],
    });
  });

  it('records the settled claims and never contradicts with them', () => {
    const settled = ['The animal pictured is a kangaroo.'];
    expect(
      withPictureSettledClaims(
        { state: 'UNRESOLVED', claims: [], automaticAdvance: false },
        settled,
        0,
      ),
    ).toEqual({
      state: 'UNRESOLVED',
      automaticAdvance: false,
      claims: [
        {
          claim: settled[0],
          state: 'UNRESOLVED',
          evidence: [],
          attempts: 0,
          reason: SETTLED_BY_PICTURE_CHECK,
        },
      ],
    });
    const web = {
      state: 'SUPPORTED' as const,
      automaticAdvance: true,
      claims: [
        {
          claim: 'fact',
          state: 'SUPPORTED' as const,
          evidence: [],
          attempts: 1,
          reason: 'OK',
        },
      ],
    };
    const merged = withPictureSettledClaims(web, settled, 1);
    expect(merged.state).toBe('SUPPORTED');
    expect(merged.claims).toHaveLength(2);
    expect(withPictureSettledClaims(web, [], 1)).toBe(web);
  });
});
