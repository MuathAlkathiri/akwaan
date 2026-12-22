import { ConfigService } from '@nestjs/config';
import { DeterministicScreenService } from '../application/deterministic-screen.service';

const CODE = 'MENTIONS_ISRAEL';

describe('the ban on mentioning Israel, in every Scope', () => {
  const service = new DeterministicScreenService({
    get: () => undefined,
  } as unknown as ConfigService);
  beforeEach(() => service.beginBatch());

  const draft = (overrides: Record<string, unknown> = {}) => ({
    prompt: { ar: 'أي منتخب فاز بالبطولة؟' },
    answerPayload: {
      mode: 'multiple_choice',
      options: [
        { id: 'a', label: { ar: 'اليابان' } },
        { id: 'b', label: { ar: 'قطر' } },
      ],
      correctOptionId: 'a',
    },
    ...overrides,
  });
  const refusal = (
    item: Record<string, unknown>,
    authoring?: Record<string, unknown>,
    options?: Record<string, unknown>,
  ) => {
    const result = service.screen(item, authoring, options as never);
    const found = result.findings.find(({ code }) => code === CODE);
    if (found) {
      expect(found.severity).toBe('blocking');
      expect(result.passed).toBe(false);
    }
    return Boolean(found);
  };

  it('passes an item that does not mention it', () => {
    expect(refusal(draft())).toBe(false);
  });

  it.each([undefined, 'premier-league', 'zaman-al-tayyibin', 'a-new-scope'])(
    'refuses a prompt that mentions it in Scope %s',
    (scopeKey) => {
      expect(
        refusal(
          draft({ prompt: { ar: 'كم مرة لعبت إسرائيل في كأس آسيا؟' } }),
          undefined,
          { scopeKey },
        ),
      ).toBe(true);
    },
  );

  it('refuses a mention that is only in a wrong option', () => {
    expect(
      refusal(
        draft({
          answerPayload: {
            mode: 'multiple_choice',
            options: [
              { id: 'a', label: { ar: 'اليابان' } },
              { id: 'b', label: { ar: 'إسرائيل' } },
            ],
            correctOptionId: 'a',
          },
        }),
      ),
    ).toBe(true);
  });

  it('refuses a mention that is only in an accepted spelling', () => {
    expect(
      refusal(
        draft({
          answerPayload: { mode: 'match', acceptedAnswers: ['X', 'Israel'] },
        }),
      ),
    ).toBe(true);
  });

  it.each(['laqatha', 'qassa-athar', 'bomb', 'closest'])(
    'refuses a mention that is only in a clue, in %s',
    (mechanicKey) => {
      expect(
        refusal(
          draft({ mechanicPayload: { clues: [{ ar: 'لاعب إسرائيلي' }] } }),
          undefined,
          { mechanicKey },
        ),
      ).toBe(true);
    },
  );

  it.each(['subject', 'subjectAr', 'altText'])(
    'refuses a mention that is only in the planned picture %s',
    (field) => {
      expect(
        refusal(draft(), {
          mediaIntent: {
            slotKey: 'item-image',
            kind: 'other',
            subject: 'flag',
            mustNotShow: [],
            [field]: 'Israel',
          },
        }),
      ).toBe(true);
    },
  );

  it('does not refuse a picture for the address it came from', () => {
    expect(
      refusal(draft(), {
        mediaIntent: {
          slotKey: 'item-image',
          kind: 'other',
          subject: 'manakish',
          mustNotShow: [],
          pinned: { url: 'https://x.org/Israeli_zaatar_manakeesh.jpg' },
        },
      }),
    ).toBe(false);
  });
});
