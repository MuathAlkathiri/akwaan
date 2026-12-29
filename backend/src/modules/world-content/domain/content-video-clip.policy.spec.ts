import { ContentItemCompatibilityPolicy } from './content-item-compatibility.policy';
import { ContentMediaType, MOVING_XO_SLUG } from './world-content.constants';
import { challengeType, contentItem, scope } from './world-content.fixtures';

const CLIP_URL =
  '/uploads/world-content/content-items/video/content-item-video-1.mp4';

describe('a video clip on a question', () => {
  const policy = new ContentItemCompatibilityPolicy();

  const codes = (
    asset: { url: string; durationMs?: number },
    slugs: string[] = ['read-your-opponent'],
    assets = [asset],
  ) => {
    const types = slugs.map((slug) =>
      challengeType({ id: `challenge-${slug}`, slug }),
    );
    return policy
      .evaluate({
        item: contentItem({
          compatibleChallengeTypeIds: types.map((type) => type.id),
          media: { type: ContentMediaType.VIDEO, assets },
        }),
        scope: scope(),
        challengeTypes: new Map(types.map((type) => [type.id, type])),
      })
      .blockers.map((blocker) => blocker.code);
  };

  it('is ready for اقرأ خصمك once uploaded, with its length', () => {
    expect(codes({ url: CLIP_URL, durationMs: 8_000 })).toEqual([]);
  });

  it.each([undefined, 0, -5, 15_001, Number.NaN])(
    'is refused without a usable length (%s): the room would not know when it ends',
    (durationMs) => {
      expect(codes({ url: CLIP_URL, durationMs })).toContain(
        'RYO_CLIP_DURATION_INVALID',
      );
    },
  );

  it.each([
    'https://example.com/clip.mp4',
    '/uploads/world-content/content-items/clip.mp4',
    '/uploads/world-content/content-items/video/../clip.mp4',
  ])('is refused when it did not come from the clip upload (%s)', (url) => {
    expect(codes({ url, durationMs: 8_000 })).toContain(
      'RYO_CLIP_UPLOAD_REQUIRED',
    );
  });

  it('is one clip, not several', () => {
    const asset = { url: CLIP_URL, durationMs: 8_000 };
    expect(codes(asset, ['read-your-opponent'], [asset, asset])).toContain(
      'RYO_CLIP_UPLOAD_REQUIRED',
    );
  });

  it('is refused for a challenge that would show the question without it', () => {
    expect(
      codes({ url: CLIP_URL, durationMs: 8_000 }, [
        'read-your-opponent',
        'closest',
      ]),
    ).toContain('CONTENT_VIDEO_CHALLENGE_UNSUPPORTED');
  });

  it('leaves إكس أو المتحرك as it was', () => {
    expect(
      codes({ url: 'https://example.com/puzzle.mp4' }, [MOVING_XO_SLUG]),
    ).not.toEqual(
      expect.arrayContaining([
        expect.stringMatching(/RYO_CLIP|VIDEO_CHALLENGE/),
      ]),
    );
  });
});
