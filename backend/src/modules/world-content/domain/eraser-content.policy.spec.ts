import { validateEraserPayload } from './eraser-content.policy';

const good = {
  variant: 'eraser' as const,
  word: 'طيّارة',
  accepted: ['طائرة'],
  difficulty: 'easy' as const,
};
const codes = (payload: unknown, prompt = 'ارسموا الكلمة') =>
  validateEraserPayload(payload as never, { ar: prompt }).map(
    ({ code }) => code,
  );

describe('a word of «رسمسح»', () => {
  it('takes a word with or without other names', () => {
    expect(codes(good)).toEqual([]);
    expect(codes({ ...good, accepted: [] })).toEqual([]);
  });

  it.each([
    ['no payload', undefined],
    ['another mechanic', { ...good, variant: 'travel-call' }],
    ['no word', { ...good, word: ' ' }],
    ['a word nobody can type in Arabic', { ...good, word: 'Nike' }],
    ['a word too long for the screens', { ...good, word: 'ا'.repeat(31) }],
    ['digits, which nobody may draw', { ...good, word: 'رقم 7' }],
    ['an empty other name', { ...good, accepted: ['طائرة', ' '] }],
    ['other names that are not a list', { ...good, accepted: 'طائرة' }],
    ['no difficulty', { ...good, difficulty: 'impossible' }],
  ])('refuses %s', (_, payload) => {
    expect(codes(payload)).not.toEqual([]);
  });

  it('refuses a prompt that says the word, in any of its spellings', () => {
    expect(codes(good, 'ارسموا الطيارة')).toEqual(['ERASER_PROMPT_SAYS_WORD']);
    expect(codes(good, 'ارسموا طائره')).toEqual(['ERASER_PROMPT_SAYS_WORD']);
  });

  it('refuses what no World may mention', () => {
    expect(codes({ ...good, word: 'إسرائيل' })).toContain('MENTIONS_ISRAEL');
  });
});
