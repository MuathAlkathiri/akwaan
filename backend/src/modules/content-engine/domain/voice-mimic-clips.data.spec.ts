import {
  pinnedVoiceMimicClipsForScope,
  pinnedVoiceMimicEntityId,
  planPinnedVoiceMimicClips,
  validatePinnedVoiceMimicClips,
  VOICE_MIMIC_CLIPS,
  type PinnedVoiceMimicClip,
} from './voice-mimic-clips.data';

/** A test clip; its source ids are placeholders, not real recordings. */
const clip = (
  over: Partial<PinnedVoiceMimicClip> = {},
): PinnedVoiceMimicClip => ({
  key: 'saudi-music-test-aah',
  scopeKey: 'saudi-music',
  promptAr: 'قلّد الآهة هذي!',
  characterOrSource: 'فنان تجريبي',
  clipKind: 'sound-effect',
  referenceTranscript: 'آآآه',
  maxRecordSeconds: 6,
  source: { youtubeVideoId: 'AAAAAAAAAAA' },
  startSeconds: 12.5,
  durationSeconds: 3,
  ...over,
});

describe('the pinned «تقليد الصوت» registry', () => {
  it('ships the owner’s lists valid across Music, Anime, Movies and Animals Scopes', () => {
    expect(validatePinnedVoiceMimicClips(VOICE_MIMIC_CLIPS)).toEqual([]);
    // 38 Music clips, 24 Anime clips, 18 Movies clips, and 28 Animals clips.
    expect(VOICE_MIMIC_CLIPS).toHaveLength(108);
    const perScope = (scope: string) =>
      pinnedVoiceMimicClipsForScope(scope).length;
    expect({
      'saudi-music': perScope('saudi-music'),
      'gulf-music': perScope('gulf-music'),
      'iraqi-music': perScope('iraqi-music'),
      'egyptian-music': perScope('egyptian-music'),
      'maghreb-music': perScope('maghreb-music'),
      spacetoon: perScope('spacetoon'),
      'international-music': perScope('international-music'),
      'levantine-music': perScope('levantine-music'),
      sheilat: perScope('sheilat'),
      'zaman-al-tayyibin': perScope('zaman-al-tayyibin'),
      'attack-on-titan': perScope('attack-on-titan'),
      naruto: perScope('naruto'),
      'one-piece': perScope('one-piece'),
      'dragon-ball': perScope('dragon-ball'),
      'jujutsu-kaisen': perScope('jujutsu-kaisen'),
      'demon-slayer': perScope('demon-slayer'),
      bleach: perScope('bleach'),
      superheroes: perScope('superheroes'),
      fantasy: perScope('fantasy'),
      'disney-pixar': perScope('disney-pixar'),
      'movies-mix': perScope('movies-mix'),
      wild: perScope('wild'),
      marine: perScope('marine'),
      birds: perScope('birds'),
      desert: perScope('desert'),
    }).toEqual({
      'saudi-music': 4,
      'gulf-music': 4,
      'iraqi-music': 4,
      'egyptian-music': 4,
      'maghreb-music': 4,
      spacetoon: 11,
      'international-music': 3,
      'levantine-music': 2,
      sheilat: 2,
      // No clip yet: its voice-mimic slots stay the model's.
      'zaman-al-tayyibin': 0,
      'attack-on-titan': 3,
      naruto: 4,
      'one-piece': 5,
      'dragon-ball': 2,
      'jujutsu-kaisen': 4,
      'demon-slayer': 3,
      bleach: 3,
      superheroes: 4,
      fantasy: 4,
      'disney-pixar': 5,
      'movies-mix': 5,
      wild: 8,
      marine: 5,
      // The rooster alone; the others wait for clearer clips (2026-12-26).
      birds: 2,
      desert: 4,
    });
    for (const entry of VOICE_MIMIC_CLIPS) {
      if (['wild', 'marine', 'birds', 'desert'].includes(entry.scopeKey)) {
        expect(entry.source.directAudioUrl).toMatch(/^https:\/\//);
        expect(entry.durationSeconds).toBeGreaterThanOrEqual(2);
        expect(entry.durationSeconds).toBeLessThanOrEqual(4);
      } else {
        expect([entry.key, Object.keys(entry.source)]).toEqual([
          entry.key,
          ['youtubeVideoId'],
        ]);
      }
    }
  });

  it('accepts a 2–4 second moment from YouTube, the store, or both', () => {
    expect(
      validatePinnedVoiceMimicClips([
        clip({ durationSeconds: 2 }),
        clip({
          key: 'b',
          durationSeconds: 4,
          source: { itunesTrackId: 841088461 },
          startSeconds: 0,
        }),
        clip({
          key: 'c',
          source: { youtubeVideoId: 'AAAAAAAAAAA', itunesTrackId: 1 },
        }),
      ]),
    ).toEqual([]);
  });

  it.each([
    [
      'a clip longer than 4 seconds',
      { durationSeconds: 4.5 },
      'durationSeconds',
    ],
    [
      'a clip shorter than 2 seconds',
      { durationSeconds: 1.5 },
      'durationSeconds',
    ],
    [
      'no source id at all',
      { source: {} },
      'needs a youtubeVideoId, an itunesTrackId, or a directAudioUrl',
    ],
    [
      'a malformed YouTube id',
      { source: { youtubeVideoId: 'short' } },
      'youtubeVideoId',
    ],
    [
      'a non-integer store id',
      { source: { itunesTrackId: 1.5 } },
      'itunesTrackId',
    ],
    ['a negative start', { startSeconds: -1 }, 'startSeconds'],
    [
      'a recording window under 4 seconds',
      { maxRecordSeconds: 3 },
      'maxRecordSeconds',
    ],
    [
      'a recording window over 8 seconds',
      { maxRecordSeconds: 9 },
      'maxRecordSeconds',
    ],
    ['an unsupported Scope', { scopeKey: 'unknown-scope' }, 'scopeKey'],
    [
      'an empty transcript',
      { referenceTranscript: ' ' },
      'referenceTranscript',
    ],
    ['an unknown clip kind', { clipKind: 'song' as never }, 'clipKind'],
    ['a key that is not kebab-case', { key: 'Saudi Aah' }, 'kebab-case'],
  ])('refuses %s', (_label, change, message) => {
    const errors = validatePinnedVoiceMimicClips([clip(change)]);
    expect(errors.join('\n')).toContain(message);
  });

  it('refuses a key used twice, and then uses none of the list', () => {
    const list = [clip(), clip()];
    expect(validatePinnedVoiceMimicClips(list)).toEqual([
      'saudi-music-test-aah: key is not unique',
    ]);
    expect(pinnedVoiceMimicClipsForScope('saudi-music', list)).toEqual([]);
  });

  it('lists a Scope’s own clips only', () => {
    const list = [
      clip(),
      clip({ key: 'gulf-one', scopeKey: 'gulf-music' }),
      clip({ key: 'saudi-two' }),
    ];
    expect(
      pinnedVoiceMimicClipsForScope('saudi-music', list).map((c) => c.key),
    ).toEqual(['saudi-music-test-aah', 'saudi-two']);
    expect(pinnedVoiceMimicClipsForScope('spacetoon', list)).toEqual([]);
  });
});

describe('planPinnedVoiceMimicClips', () => {
  const clips = ['a', 'b', 'c'].map((key) => clip({ key }));

  it('gives each slot a different clip, the same way for the same job', () => {
    const first = planPinnedVoiceMimicClips({
      clips,
      ordinals: [0, 2],
      seed: 'job-1',
    });
    const again = planPinnedVoiceMimicClips({
      clips,
      ordinals: [0, 2],
      seed: 'job-1',
    });
    expect([...first.plans.keys()]).toEqual([0, 2]);
    expect(new Set([...first.plans.values()].map((c) => c.key)).size).toBe(2);
    expect([...again.plans.values()]).toEqual([...first.plans.values()]);
    expect(first.unplanned).toEqual([]);
  });

  it('never draws a clip the library already holds, and leaves the rest to the model', () => {
    const plan = planPinnedVoiceMimicClips({
      clips,
      ordinals: [0, 1, 2],
      seed: 'job-2',
      usedEntityIds: [
        pinnedVoiceMimicEntityId('a'),
        pinnedVoiceMimicEntityId('c'),
      ],
    });
    expect([...plan.plans.values()].map((c) => c.key)).toEqual(['b']);
    expect(plan.unplanned).toHaveLength(2);
  });
});
