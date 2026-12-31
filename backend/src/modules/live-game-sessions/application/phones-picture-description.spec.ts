import { bombPlay } from './bomb-play.fixture';

/**
 * A picture's description is written about the picture, so it can name what
 * the question asks. A TV match keeps it; with no TV, both players hold a
 * phone that would receive it, and neither may (design, 2026-12-30).
 */
const phone = {
  kind: 'participant',
  participantId: 'holder-team-a',
  sessionId: 'session-1',
} as never;

function sent(phonesOnly: boolean): string {
  const play = bombPlay();
  if (phonesOnly) {
    Object.defineProperty(play.session, 'onPhonesOnly', { value: true });
  }
  return JSON.stringify(play.at(4_000).snapshot(phone));
}

describe('what a phone is told about a picture', () => {
  it('is only the picture when there is no TV', () => {
    const view = sent(true);
    expect(view).toContain('سؤال');
    expect(view).not.toContain('وصف');
  });

  it('is unchanged beside a TV', () => {
    expect(sent(false)).toContain('وصف');
  });
});
