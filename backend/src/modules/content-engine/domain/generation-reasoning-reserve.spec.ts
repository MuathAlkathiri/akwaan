import {
  GENERATION_REASONING_RESERVE_TOKENS,
  generationMaxOutputTokens,
} from './generation-specification';

describe('generationMaxOutputTokens', () => {
  it('adds a fixed thinking reserve when the model reasons', () => {
    // 3 questions at 1500 used to leave 4500, and low reasoning alone spent
    // ~3600 of it, so the JSON was cut off.
    expect(generationMaxOutputTokens(3, 1500, 'low')).toBe(
      4500 + GENERATION_REASONING_RESERVE_TOKENS,
    );
  });

  it('adds nothing when reasoning is off', () => {
    expect(generationMaxOutputTokens(3, 1500, null)).toBe(4500);
    expect(generationMaxOutputTokens(5, 800, undefined)).toBe(4000);
  });
});
