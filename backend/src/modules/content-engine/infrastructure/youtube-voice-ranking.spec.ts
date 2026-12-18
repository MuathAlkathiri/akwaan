import { rankVoiceVideos, YoutubeVideo } from './youtube-song-search.provider';

const video = (
  id: string,
  title: string,
  seconds: number | null,
): YoutubeVideo => ({ id, title, channel: 'ch', seconds });

describe('rankVoiceVideos', () => {
  it('puts voice-line uploads before gameplay and full-game uploads', () => {
    const ranked = rankVoiceVideos([
      video('aaaaaaaaaaa', 'God of War full game walkthrough', 36000),
      video('bbbbbbbbbbb', 'Kratos all voice lines', 600),
    ]);
    expect(ranked.map((v) => v.id)).toEqual(['bbbbbbbbbbb', 'aaaaaaaaaaa']);
  });

  it('keeps input order for equal scores', () => {
    const ranked = rankVoiceVideos([
      video('aaaaaaaaaaa', 'One', 300),
      video('bbbbbbbbbbb', 'Two', 300),
    ]);
    expect(ranked.map((v) => v.id)).toEqual(['aaaaaaaaaaa', 'bbbbbbbbbbb']);
  });

  it('gives no duration points to a video with unknown length', () => {
    const ranked = rankVoiceVideos([
      video('aaaaaaaaaaa', 'Unknown', null),
      video('bbbbbbbbbbb', 'Short', 300),
    ]);
    expect(ranked.map((v) => v.id)).toEqual(['bbbbbbbbbbb', 'aaaaaaaaaaa']);
  });

  it('rewards Arabic voice titles and penalises long uploads', () => {
    const ranked = rankVoiceVideos([
      video('aaaaaaaaaaa', 'something', 2000),
      video('bbbbbbbbbbb', 'صوت الشخصية', 2000),
    ]);
    expect(ranked[0].id).toBe('bbbbbbbbbbb');
  });
});
