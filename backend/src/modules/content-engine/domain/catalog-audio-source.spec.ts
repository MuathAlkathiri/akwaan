import { readFileSync } from 'fs';
import { join } from 'path';
import {
  parseAudioSource,
  resolveCanonicalFamilies,
} from './canonical-families';
import { interpretSongPart } from '../application/media-audio-check.service';
import { GenerationPlannerService } from '../application/generation-planner.service';

const block = (extra: string) =>
  '```akwaan-families\n' +
  `{"version":1,"scope":"music.saudi-music",${extra}"families":[{"familyKey":"voice-mimic","name":"تقليد الصوت","description":"d","modality":"audio","evidenceType":"audio","closestSliderMode":"voice-mimic","mechanicFit":{"closest":"EXCELLENT"},"answerModes":["closest"],"variants":[{"key":"hook","name":"البارت","brief":"b","closestSliderMode":"voice-mimic"}]}]}` +
  '\n```';

const context = { worldKey: 'music', scopeKey: 'saudi-music' };

describe('catalog audioSource', () => {
  it('reads song-preview onto the catalog, outside the digest', () => {
    const withSource = resolveCanonicalFamilies(
      [{ slot: 'knowledge', source: 'k', text: block('"audioSource":"song-preview",') }],
      context,
    );
    const without = resolveCanonicalFamilies(
      [{ slot: 'knowledge', source: 'k', text: block('') }],
      context,
    );
    expect(withSource.audioSource).toBe('song-preview');
    expect(without.audioSource).toBeUndefined();
    expect(withSource.digest).toBe(without.digest);
  });

  it('refuses a misspelt source instead of silently ignoring it', () => {
    expect(() => parseAudioSource(block('"audioSource":"youtube",'), 'k')).toThrow(
      /INVALID_AUDIO_SOURCE/,
    );
  });

  it('declares song-preview in every Music Scope', () => {
    for (const scope of [
      'saudi-music',
      'gulf-music',
      'egyptian-music',
      'international-music',
      'levantine-music',
      'iraqi-music',
      'sheilat',
      'maghreb-music',
      'zaman-al-tayyibin',
    ]) {
      const path = join(
        __dirname,
        '../../../../../ai/.opencode/skills/worlds/music/scopes',
        scope,
        'KNOWLEDGE.md',
      );
      const catalog = resolveCanonicalFamilies(
        [{ slot: 'knowledge', source: path, text: readFileSync(path, 'utf8') }],
        { worldKey: 'music', scopeKey: scope },
      );
      expect(catalog.audioSource).toBe('song-preview');
      expect(catalog.families.map((f) => f.familyKey)).toContain('voice-mimic');
    }
  });
});

describe('interpretSongPart', () => {
  const reply = (over: Record<string, unknown>) =>
    JSON.stringify({
      heard: 'chorus',
      isRequestedSong: true,
      containsPart: true,
      startSeconds: 10,
      endSeconds: 16,
      ...over,
    });

  it('locates a window inside the clip', () => {
    expect(interpretSongPart(reply({}), 30)).toEqual(
      expect.objectContaining({ status: 'located', startSeconds: 10, durationSeconds: 6 }),
    );
  });

  it('holds a long window to 8 seconds and widens a short one to 3', () => {
    expect(interpretSongPart(reply({ endSeconds: 25 }), 30).durationSeconds).toBe(8);
    expect(interpretSongPart(reply({ endSeconds: 11 }), 30).durationSeconds).toBe(3);
  });

  it('rejects the wrong song, a missing part, or a window past the clip', () => {
    expect(interpretSongPart(reply({ isRequestedSong: false }), 30).status).toBe('rejected');
    expect(interpretSongPart(reply({ containsPart: false }), 30).status).toBe('rejected');
    expect(interpretSongPart(reply({ startSeconds: 31, endSeconds: 35 }), 30).status).toBe('rejected');
    expect(interpretSongPart(reply({ startSeconds: 28.5, endSeconds: 29 }), 30).status).toBe('rejected');
  });

  it('treats an unreadable reply as unheard', () => {
    expect(interpretSongPart('not json', 30).status).toBe('unchecked');
  });
});

describe('song-preview generator instruction', () => {
  const plan = {
    count: 1,
    mechanicKey: 'closest',
    scopeKey: 'saudi-music',
    worldKey: 'music',
    digest: 'd',
    difficulty: 'mixed',
    difficultyQuotas: {},
    archetypes: [],
    decisionLoopGuidelines: [],
    antiPatterns: [],
    correctnessRequirements: [],
    mediaIntent: { gameplayMediaRequired: true, displayArtworkPolicy: 'x', allowedAspectRatios: [] },
    slots: [
      {
        slotIndex: 0,
        mode: 'closest',
        familyNameAr: 'تقليد الصوت',
        familyKey: 'voice-mimic',
        difficulty: 'easy',
        cognitiveTask: 't',
        creativeAngle: 'SLIDER: voice-mimic',
        evidenceType: 'audio',
      },
    ],
  };
  const planner = new GenerationPlannerService(undefined as never);

  it('tells the generator the clip is a real song only when the Scope says so', () => {
    const song = planner.formatPlanForPrompt(plan as never, { audioSource: 'song-preview' });
    const plain = planner.formatPlanForPrompt(plan as never);
    expect(song).toContain('REAL SONG');
    expect(plain).not.toContain('REAL SONG');
  });
});
