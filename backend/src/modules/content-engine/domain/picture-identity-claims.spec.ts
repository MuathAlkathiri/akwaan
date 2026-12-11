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
    'الحيوان الظاهر في الصورة ذئب',
    'هالصورة لذئب رمادي',
    'الذئب كامل في الإطار',
    'هذه اللقطة لعين تمساح النيل',
    'الحيوان المصوَّر ذئب',
    // Finding 3: the same without diacritics.
    'الحيوان المصور ذئب',
    'والصورة تظهر ذئبا واحدا كاملا',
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
    // Finding 2: «في إطار» is "within", not a picture frame.
    'جاء الهدف في إطار بطولة كأس العالم 2014',
    'وقّع العقد داخل إطار القانون',
    'أقيمت المباراة في الإطار الزمني المحدد',
    // «الصورة» as a title, not the picture shown.
    'أغنية الصورة من ألحان كمال الطويل',
    'غنّى عبد الحليم حافظ الصورة عام 1966',
    // Finding 3: «المصور» is also "the photographer".
    'المصور الذي التقط الصورة الشهيرة هو ستيف ماكوري',
    'فاز المصور بجائزة بوليتزر',
  ])('reads the Arabic «%s» as a fact to check', (claim) => {
    expect(isPictureIdentityClaim(claim)).toBe(false);
  });

  it('sends the animal half of a mixed claim to the web and settles the picture half (round 3 wolf)', () => {
    const row = pictureRow([
      'الذئب الرمادي حيوان معروف يعوي، والصورة تُظهر ذئبًا واحدًا كاملًا.',
    ]);
    expect(splitPictureIdentityClaims(row, { worldKey: 'animals' })).toEqual({
      web: ['الذئب الرمادي حيوان معروف يعوي'],
      settled: ['والصورة تُظهر ذئبًا واحدًا كاملًا.'],
    });
  });

  // Finding 1: outside animals a mixed claim is settled whole, as on staging.
  it.each([['cars'], ['movies'], [undefined]])(
    'settles a mixed claim whole in World %s (no clause splitting)',
    (worldKey) => {
      const claim = 'The pictured car, the Chiron, makes 1,500 hp';
      expect(
        splitPictureIdentityClaims(pictureRow([claim]), { worldKey }),
      ).toEqual({ web: [], settled: [claim] });
    },
  );

  it('never cuts a number with separators when it splits (animals)', () => {
    const claim = 'The pictured car, the Chiron, makes 1,500 hp';
    expect(
      splitPictureIdentityClaims(pictureRow([claim]), { worldKey: 'animals' }),
    ).toEqual({
      web: ['the Chiron, makes 1,500 hp'],
      settled: ['The pictured car'],
    });
  });

  it('never cuts a decimal or an abbreviation when it splits (animals)', () => {
    const claim =
      'The pictured animal is an African elephant. It weighs about 3.5 t, e.g. a bull at the U.S. National Zoo.';
    expect(
      splitPictureIdentityClaims(pictureRow([claim]), { worldKey: 'animals' }),
    ).toEqual({
      web: ['It weighs about 3.5 t, e.g. a bull at the U.S. National Zoo.'],
      settled: ['The pictured animal is an African elephant'],
    });
  });

  it('does not take «في إطار» ("within") as the picture: the claim goes to the web', () => {
    const claim = 'جاء الهدف في إطار بطولة…';
    expect(isPictureIdentityClaim(claim)).toBe(false);
    expect(
      splitPictureIdentityClaims(pictureRow([claim]), { worldKey: 'sports' }),
    ).toEqual({ web: [claim], settled: [] });
  });

  it('keeps a claim whole when every clause is about the picture', () => {
    const claim = 'The animal pictured is a kangaroo, shown whole in frame.';
    expect(
      splitPictureIdentityClaims(pictureRow([claim]), { worldKey: 'animals' }),
    ).toEqual({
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
