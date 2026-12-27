import {
  parseFamilyBlock,
  computeFamilyCatalogDigest,
} from './canonical-families';
import {
  allocateCreativeSlots,
  familyCapacity,
} from './creative-slot-allocator';
import { CanonicalFamilyCatalog } from './canonical-family.types';
import {
  familyModalityOf,
  familyImageAcquisitionOf,
  mediaRequirementsDigest,
  resolveMediaRequirements,
  canAuthorFamilyEvidence,
} from './media-requirements';
import { planCandidateMedia } from './candidate-media-planning';

const family = {
  familyKey: 'mixed-evidence',
  name: 'دليل مختلف',
  description:
    'A reusable family with separately specified evidence and interaction.',
  modality: 'visual-reasoning',
  evidenceType: 'image',
  mechanicFit: { closest: 'EXCELLENT' },
  answerModes: ['closest'],
  variants: [
    {
      key: 'picture',
      name: 'صورة',
      brief: 'Estimate a quantity from one image.',
      closestSliderMode: 'numeric-range',
    },
    {
      key: 'sound',
      name: 'صوت',
      brief: 'Estimate a quantity from an audio clip.',
      evidenceType: 'audio',
      status: 'paused',
      pausedReason: 'The original clip and rights have not been reviewed.',
    },
  ],
} as const;

const parse = (value: object) =>
  parseFamilyBlock(
    `\`\`\`akwaan-families\n${JSON.stringify({ version: 1, scope: 'test.world', families: [value] })}\n\`\`\``,
    'test/KNOWLEDGE.md',
    { worldKey: 'test', scopeKey: 'world' },
  );

describe('family execution contract across worlds', () => {
  it('permits an audio family only where the generator identifies a specific clip', () => {
    expect(canAuthorFamilyEvidence('audio', 'marhala')).toBe(true);
    // A Music Bomb sound question names the approved clip it is cut from.
    expect(canAuthorFamilyEvidence('audio', 'bomb')).toBe(true);
    expect(canAuthorFamilyEvidence('audio', 'closest')).toBe(false);
  });

  it('plans a Marhala audio family as a required original clip', () => {
    const catalog: CanonicalFamilyCatalog = {
      version: 1,
      worldKey: 'test',
      scopeKey: 'world',
      digest: 'audio-test',
      structuredSources: ['test/KNOWLEDGE.md'],
      families: parse({
        familyKey: 'recognize-sound',
        name: 'اعرف الصوت',
        description: 'Recognize an exact clip.',
        evidenceType: 'audio',
        mechanicFit: { marhala: 'EXCELLENT' },
        answerModes: ['match'],
      }),
    };
    const result = allocateCreativeSlots({
      worldKey: 'test',
      scopeKey: 'world',
      mechanicKey: 'marhala',
      count: 1,
      difficultyQuotas: { easy: 1 },
      catalog,
      seed: 'audio-test',
    });
    expect(result.slots[0].evidenceType).toBe('audio');
    expect(
      resolveMediaRequirements({
        mechanicKey: 'marhala',
        familyModality: 'audio',
      }),
    ).toMatchObject([
      { slotKey: 'item-audio', mediaType: 'audio', acquisition: ['upload'] },
    ]);
  });
  it('parses independent evidence, slider and per-variant pause fields', () => {
    const [parsed] = parse(family);
    expect(parsed.evidenceType).toBe('image');
    expect(parsed.variants?.[0].closestSliderMode).toBe('numeric-range');
    expect(parsed.variants?.[1]).toMatchObject({
      evidenceType: 'audio',
      status: 'paused',
    });
    expect(computeFamilyCatalogDigest(parse(family))).not.toBe(
      computeFamilyCatalogDigest(parse({ ...family, evidenceType: 'none' })),
    );
    expect(
      parse({ ...family, closestSliderMode: 'between-anchors' })[0]
        .closestSliderMode,
    ).toBe('between-anchors');
    expect(
      parse({ ...family, closestSliderMode: 'numeric-references' })[0]
        .closestSliderMode,
    ).toBe('numeric-references');
  });
  it('pins a fixed authentic image part count in the family and slot', () => {
    const source = parse({
      ...family,
      imageAcquisition: 'upload',
      imagePartCount: 2,
    });
    expect(source[0].imagePartCount).toBe(2);
    expect(() =>
      parse({ ...family, imageAcquisition: 'retrieve', imagePartCount: 2 }),
    ).toThrow('INVALID_FAMILY_IMAGE_PART_COUNT');
    expect(() =>
      parse({
        ...family,
        evidenceType: 'audio',
        imageAcquisition: 'upload',
        imagePartCount: 2,
      }),
    ).toThrow('INVALID_FAMILY_IMAGE_PART_COUNT');
    expect(() =>
      parse({
        ...family,
        variants: [
          {
            ...family.variants[1],
            imageAcquisition: 'upload',
            imagePartCount: 2,
          },
        ],
      }),
    ).toThrow('INVALID_FAMILY_VARIANTS');
    const catalog: CanonicalFamilyCatalog = {
      version: 1,
      worldKey: 'test',
      scopeKey: 'world',
      digest: 'parts',
      structuredSources: ['test/KNOWLEDGE.md'],
      families: source,
    };
    const result = allocateCreativeSlots({
      worldKey: 'test',
      scopeKey: 'world',
      mechanicKey: 'closest',
      count: 1,
      difficultyQuotas: { medium: 1 },
      catalog,
      seed: 'parts',
    });
    expect(result.slots[0].imagePartCount).toBe(2);
  });

  it('lets an image variant override the family part count', () => {
    const source = parse({
      ...family,
      imageAcquisition: 'upload',
      imagePartCount: 2,
      variants: [
        {
          ...family.variants[0],
          imagePartCount: 3,
        },
      ],
    });
    const catalog: CanonicalFamilyCatalog = {
      version: 1,
      worldKey: 'test',
      scopeKey: 'world',
      digest: 'variant-parts',
      structuredSources: ['test/KNOWLEDGE.md'],
      families: source,
    };
    const result = allocateCreativeSlots({
      worldKey: 'test',
      scopeKey: 'world',
      mechanicKey: 'closest',
      count: 1,
      difficultyQuotas: { medium: 1 },
      catalog,
      seed: 'variant-parts',
    });
    expect(source[0].variants?.[0].imagePartCount).toBe(3);
    expect(result.slots[0].imagePartCount).toBe(3);
  });

  it.each([
    [{ ...family, evidenceType: 'video' }, 'INVALID_FAMILY_EVIDENCE_TYPE'],
    [
      { ...family, closestSliderMode: 'invented' },
      'INVALID_FAMILY_SLIDER_MODE',
    ],
    [
      { ...family, imageAcquisition: 'invented' },
      'INVALID_FAMILY_IMAGE_ACQUISITION',
    ],
    [
      {
        ...family,
        variants: [{ ...family.variants[0], evidenceType: 'video' }],
      },
      'INVALID_FAMILY_VARIANTS',
    ],
    [
      {
        ...family,
        variants: [{ ...family.variants[0], closestSliderMode: 'invented' }],
      },
      'INVALID_FAMILY_VARIANTS',
    ],
  ])('rejects invalid execution metadata', (value, code) => {
    expect(() => parse(value)).toThrow(code);
  });

  it('selects only active templates and carries their evidence separately from interaction', () => {
    const catalog: CanonicalFamilyCatalog = {
      version: 1,
      worldKey: 'test',
      scopeKey: 'world',
      digest: 'test-digest',
      structuredSources: ['test/KNOWLEDGE.md'],
      families: parse(family),
    };
    const result = allocateCreativeSlots({
      worldKey: 'test',
      scopeKey: 'world',
      mechanicKey: 'closest',
      count: 2,
      difficultyQuotas: { medium: 2 },
      catalog,
      seed: 'execution-contract',
    });
    expect(result.slots).toHaveLength(2);
    for (const slot of result.slots) {
      expect(slot.variantKey).toBe('picture');
      expect(slot.evidenceType).toBe('image');
      expect(slot.closestSliderMode).toBe('numeric-range');
      expect(slot.familyModality).toBe('visual-reasoning');
      expect(familyModalityOf({ assignedSlot: slot })).toBe('image');
    }
    expect(
      familyModalityOf({
        assignedSlot: { familyModality: 'image', evidenceType: 'none' },
      }),
    ).toBe('none');
    expect(
      familyCapacity(
        catalog.families[0],
        {
          familyCapacityPerVariant: 6,
        },
        'closest',
      ),
    ).toBe(6);
  });

  it('preserves the slot shape of an older image catalog from another world', () => {
    const legacy = parse({
      ...family,
      modality: 'image',
      evidenceType: undefined,
      variants: undefined,
    });
    const slot = allocateCreativeSlots({
      worldKey: 'test',
      scopeKey: 'world',
      mechanicKey: 'closest',
      count: 1,
      difficultyQuotas: { medium: 1 },
      catalog: {
        version: 1,
        worldKey: 'test',
        scopeKey: 'world',
        digest: 'legacy-digest',
        structuredSources: ['test/KNOWLEDGE.md'],
        families: legacy,
      },
      seed: 'legacy-evidence',
    }).slots[0];
    expect(slot.familyModality).toBe('image');
    expect(slot).not.toHaveProperty('evidenceType');
    expect(familyModalityOf({ assignedSlot: slot })).toBe('image');
  });

  it('requires audio evidence instead of silently accepting a text-only card', () => {
    expect(
      resolveMediaRequirements({
        mechanicKey: 'marhala',
        familyModality: 'audio',
      }),
    ).toMatchObject([{ mediaType: 'audio', required: true }]);
    expect(() =>
      resolveMediaRequirements({
        mechanicKey: 'travel-call',
        familyModality: 'audio',
      }),
    ).toThrow('MEDIA_REQUIREMENTS_CONFLICT');
    expect(
      resolveMediaRequirements({
        mechanicKey: 'first-note',
        familyModality: 'audio',
      }),
    ).toHaveLength(1);
    expect(() =>
      resolveMediaRequirements({
        mechanicKey: 'first-note',
        familyModality: 'image',
      }),
    ).toThrow('MEDIA_REQUIREMENTS_CONFLICT');
  });

  it('does not allocate an audio template before automated audio authoring exists', () => {
    const audioVariant = { ...family.variants[1], status: 'active' };
    const parsed = parse({
      ...family,
      variants: [family.variants[0], audioVariant],
    });
    const catalog: CanonicalFamilyCatalog = {
      version: 1,
      worldKey: 'test',
      scopeKey: 'world',
      digest: 'audio-capability-test',
      structuredSources: ['test/KNOWLEDGE.md'],
      families: parsed,
    };
    const input = {
      worldKey: 'test',
      scopeKey: 'world',
      mechanicKey: 'closest',
      count: 3,
      difficultyQuotas: { medium: 3 },
      catalog,
      seed: 'audio-capability-test',
    };
    expect(
      allocateCreativeSlots(input).slots.every(
        (slot) => slot.variantKey === 'picture',
      ),
    ).toBe(true);
    expect(() =>
      allocateCreativeSlots({
        ...input,
        catalog: {
          ...catalog,
          families: parse({ ...family, variants: [audioVariant] }),
        },
      }),
    ).toThrow('NO_COMPATIBLE_FAMILIES_FOR_MECHANIC');
  });

  it('carries an upload-only image contract from family to awaited media slot', () => {
    const families = parse({ ...family, imageAcquisition: 'upload' });
    const slot = allocateCreativeSlots({
      worldKey: 'test',
      scopeKey: 'world',
      mechanicKey: 'closest',
      count: 1,
      difficultyQuotas: { medium: 1 },
      catalog: {
        version: 1,
        worldKey: 'test',
        scopeKey: 'world',
        digest: 'upload-contract',
        structuredSources: ['test/KNOWLEDGE.md'],
        families,
      },
      seed: 'upload-contract',
    }).slots[0];
    expect(slot.imageAcquisition).toBe('upload');
    const authoring = { assignedSlot: slot };
    expect(familyImageAcquisitionOf(authoring)).toBe('upload');
    const target = {
      mechanicKey: 'closest',
      familyModality: familyModalityOf(authoring),
      imageAcquisition: familyImageAcquisitionOf(authoring),
    };
    expect(resolveMediaRequirements(target)).toMatchObject([
      { mediaType: 'image', acquisition: ['upload'], required: true },
    ]);
    const planned = planCandidateMedia({
      ...target,
      flags: {
        enrichment: true,
        imageGeneration: false,
        wigoloDiscovery: false,
      },
    });
    expect(planned.mediaPlan).toMatchObject([
      { status: 'planned', failureReason: 'MEDIA_UPLOAD_REQUIRED' },
    ]);
    expect(
      resolveMediaRequirements({ ...target, imageAcquisition: undefined }),
    ).toMatchObject([{ acquisition: ['retrieve', 'upload'] }]);
    expect(mediaRequirementsDigest(resolveMediaRequirements(target))).not.toBe(
      mediaRequirementsDigest(
        resolveMediaRequirements({ ...target, imageAcquisition: undefined }),
      ),
    );
  });

  it('allows audio on closest only for voice-mimic and plans colour-hue and voice-mimic slots', () => {
    expect(canAuthorFamilyEvidence('audio', 'closest', 'voice-mimic')).toBe(
      true,
    );
    expect(canAuthorFamilyEvidence('audio', 'closest', 'numeric-range')).toBe(
      false,
    );

    const colourFamily = parse({
      familyKey: 'character-colour-recall',
      name: 'تذكّر اللون',
      description: 'Recall a signature chromatic colour from a real frame.',
      evidenceType: 'image',
      closestSliderMode: 'colour-hue',
      mechanicFit: { closest: 'EXCELLENT' },
      answerModes: ['closest'],
    });
    const voiceFamily = parse({
      familyKey: 'voice-mimic',
      name: 'تقليد الصوت',
      description: 'Mimic an iconic anime line or battle cry.',
      evidenceType: 'audio',
      closestSliderMode: 'voice-mimic',
      mechanicFit: { closest: 'EXCELLENT' },
      answerModes: ['closest'],
    });

    const colourSlot = allocateCreativeSlots({
      worldKey: 'anime',
      scopeKey: 'naruto',
      mechanicKey: 'closest',
      count: 1,
      difficultyQuotas: { medium: 1 },
      catalog: {
        version: 1,
        worldKey: 'anime',
        scopeKey: 'naruto',
        digest: 'colour-hue-contract',
        structuredSources: ['test/KNOWLEDGE.md'],
        families: colourFamily,
      },
      seed: 'colour-hue-contract',
    }).slots[0];
    expect(colourSlot.closestSliderMode).toBe('colour-hue');
    expect(colourSlot.creativeAngle).toContain('SLIDER: colour-hue.');
    expect(
      resolveMediaRequirements({
        mechanicKey: 'closest',
        familyModality: familyModalityOf({ assignedSlot: colourSlot }),
      }),
    ).toMatchObject([{ slotKey: 'item-image', mediaType: 'image', required: true }]);

    const voiceSlot = allocateCreativeSlots({
      worldKey: 'anime',
      scopeKey: 'naruto',
      mechanicKey: 'closest',
      count: 1,
      difficultyQuotas: { medium: 1 },
      catalog: {
        version: 1,
        worldKey: 'anime',
        scopeKey: 'naruto',
        digest: 'voice-mimic-contract',
        structuredSources: ['test/KNOWLEDGE.md'],
        families: voiceFamily,
      },
      seed: 'voice-mimic-contract',
    }).slots[0];
    expect(voiceSlot.closestSliderMode).toBe('voice-mimic');
    expect(voiceSlot.creativeAngle).toContain('SLIDER: voice-mimic.');
    expect(
      resolveMediaRequirements({
        mechanicKey: 'closest',
        familyModality: familyModalityOf({ assignedSlot: voiceSlot }),
      }),
    ).toMatchObject([
      {
        slotKey: 'item-audio',
        mediaType: 'audio',
        required: true,
        acquisition: ['upload'],
      },
    ]);
  });
});
