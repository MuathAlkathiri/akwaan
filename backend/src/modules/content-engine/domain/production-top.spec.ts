import { askable } from './production-top';

describe('askable', () => {
  it.each([
    ['nothing in the way', {}, 20],
    ['five wait', { awaitingReview: 5 }, 15],
    ['the waiting ones cover it', { awaitingReview: 25 }, 0],
    ['paused', { paused: true }, 0],
    ['being made', { latestJob: { phase: 'running' } }, 0],
    ['the last batch failed', { latestJob: { phase: 'failed' } }, 20],
  ])('%s', (_name, over, expected) => {
    expect(
      askable(
        { paused: false, awaitingReview: 0, latestJob: null, ...over },
        20,
      ),
    ).toBe(expected);
  });
});
