import {
  bombClipLocatePrompt,
  chooseBombClipWindow,
  clipIsClearOfAnswers,
} from './bomb-clip';

describe('chooseBombClipWindow — name it from three seconds', () => {
  const choose = (heard: Record<string, unknown> | null, seconds = 15) =>
    chooseBombClipWindow(heard, 'recognise', seconds);
  const most = (startSeconds: number) => ({
    startSeconds,
    recognisedBy: 'most',
  });

  it('takes the most recognisable three seconds with no answer in them', () => {
    expect(
      choose({ windows: [most(4), most(9)], answerSpans: [[5, 6]] }),
    ).toEqual({ status: 'located', startSeconds: 9, seconds: 3 });
  });

  it('keeps half a second clear of a sung answer', () => {
    expect(choose({ windows: [most(4)], answerSpans: [[7.3, 8]] })).toEqual({
      status: 'refused',
      reason: 'BOMB_CLIP_ANSWER_HEARD',
    });
    expect(choose({ windows: [most(4)], answerSpans: [[7.6, 8]] }).status).toBe(
      'located',
    );
  });

  it('refuses a song only its fans would name, and a window past the end', () => {
    const refused = { status: 'refused', reason: 'BOMB_CLIP_NOT_RECOGNISABLE' };
    expect(
      choose({
        windows: [
          { startSeconds: 1, recognisedBy: 'fans' },
          { startSeconds: 2, recognisedBy: 'few' },
        ],
        answerSpans: [],
      }),
    ).toEqual(refused);
    expect(choose({ windows: [most(13)], answerSpans: [] })).toEqual(refused);
    expect(choose({ windows: [], answerSpans: [] })).toEqual(refused);
  });

  it('refuses what was not heard, or a reply that does not say where the answer is', () => {
    const unchecked = { status: 'refused', reason: 'BOMB_CLIP_UNCHECKED' };
    expect(choose(null)).toEqual(unchecked);
    expect(choose({ windows: [most(1)] })).toEqual(unchecked);
    expect(choose({ windows: [most(1)], answerSpans: [['x', 2]] })).toEqual(
      unchecked,
    );
  });
});

describe('chooseBombClipWindow — stop just before the last word', () => {
  const choose = (over: Record<string, unknown>) =>
    chooseBombClipWindow(
      {
        lineFound: true,
        lineStartSeconds: 4,
        wordStartSeconds: 6.5,
        answerSpans: [[6.5, 7]],
        ...over,
      },
      'before-word',
      15,
    );

  it('plays the line and ends before the word', () => {
    expect(choose({})).toEqual({
      status: 'located',
      startSeconds: 4,
      seconds: 2.35,
    });
  });

  it('never lasts more than three seconds: a long line loses its start', () => {
    expect(choose({ lineStartSeconds: 1 })).toEqual({
      status: 'located',
      startSeconds: 3.35,
      seconds: 3,
    });
  });

  it('refuses a missing line, a line too short, and a word sung earlier in it', () => {
    expect(choose({ lineFound: false })).toMatchObject({
      reason: 'BOMB_CLIP_LINE_NOT_FOUND',
    });
    expect(choose({ lineStartSeconds: 6 })).toMatchObject({
      reason: 'BOMB_CLIP_LINE_NOT_FOUND',
    });
    expect(choose({ answerSpans: [[4.5, 5]] })).toMatchObject({
      reason: 'BOMB_CLIP_ANSWER_HEARD',
    });
    expect(choose({ wordStartSeconds: null })).toMatchObject({
      reason: 'BOMB_CLIP_UNCHECKED',
    });
  });
});

describe('clipIsClearOfAnswers — the finished clip is heard again', () => {
  it('trusts the words it wrote over its own verdict', () => {
    expect(
      clipIsClearOfAnswers({ words: 'يا قناص تقدم', answerHeard: false }, [
        'القناص',
      ]),
    ).toBe(false);
    expect(
      clipIsClearOfAnswers({ words: 'لا لا لا', answerHeard: true }, ['x']),
    ).toBe(false);
  });

  it('is clear only when both say so, and unknown when unread', () => {
    expect(
      clipIsClearOfAnswers({ words: 'هيا نمضي', answerHeard: false }, [
        'القناص',
      ]),
    ).toBe(true);
    expect(clipIsClearOfAnswers(null, ['القناص'])).toBeNull();
    expect(clipIsClearOfAnswers({ answerHeard: false }, ['ق'])).toBeNull();
  });
});

it('asks for the line with its word hidden', () => {
  expect(
    bombClipLocatePrompt({
      mode: 'before-word',
      subject: 'شارة سلام دانك',
      answers: ['مستحيل'],
      line: 'فليس هنالك ____',
      sourceSeconds: 15,
    }),
  ).toContain('«فليس هنالك ____»');
});
