import { isVoiceClipIntent } from './candidate-media-intent';

const base = { subject: 'Baldur', cue: 'x', sourceContext: 'y' };

describe('isVoiceClipIntent', () => {
  it('is true for an English voice cue', () => {
    expect(
      isVoiceClipIntent({
        ...base,
        youtubeSearch: true,
        cue: 'Baldur voice line',
      }),
    ).toBe(true);
  });

  it('is true for an Arabic voice subject', () => {
    expect(
      isVoiceClipIntent({
        ...base,
        youtubeSearch: true,
        subjectAr: 'صوت ألتمت سكارليت ويتش',
      }),
    ).toBe(true);
  });

  it('is false for a music cue', () => {
    expect(
      isVoiceClipIntent({
        ...base,
        youtubeSearch: true,
        cue: 'boss theme music',
      }),
    ).toBe(false);
  });

  it('is false for a song preview', () => {
    expect(
      isVoiceClipIntent({
        ...base,
        youtubeSearch: true,
        songPreview: true,
        cue: 'voice line',
      }),
    ).toBe(false);
  });

  it('is false without youtubeSearch', () => {
    expect(isVoiceClipIntent({ ...base, cue: 'voice line' })).toBe(false);
  });

  it('is false when a clip is pinned', () => {
    expect(
      isVoiceClipIntent({
        ...base,
        youtubeSearch: true,
        cue: 'voice line',
        pinnedClip: { url: 'u' } as never,
      }),
    ).toBe(false);
  });
});
