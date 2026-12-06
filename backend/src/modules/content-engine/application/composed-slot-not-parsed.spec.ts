import { ConfigService } from '@nestjs/config';
import { CandidateGeneratorService } from './candidate-generator.service';

/**
 * A slot the engine draws is not held to its mechanic's contract.
 *
 * A القنبلة batch of six for أبطال أوروبا failed outright with
 * `BOMB_IMAGE_SUBJECT_REQUIRED` (owner, 2026-12-01). Slot #3 was «خمّن النادي
 * من جنسيات لاعبيه» — a board the engine draws. The model was never told
 * that, so it named no picture for it; the parser refused the batch, and five
 * good candidates went out with it along with the money they cost.
 *
 * The model is still asked for every slot — the reply has to line up with the
 * plan — but what it writes for a composed one is discarded a few lines
 * later, so nothing in it has to be valid.
 */
describe('parsing a batch that holds a composed slot', () => {
  const service = () =>
    new CandidateGeneratorService(
      {} as never,
      {} as never,
      {} as never,
      { get: () => undefined } as unknown as ConfigService,
    );

  const parse = (
    items: unknown[],
    composedOrdinals?: ReadonlySet<number>,
  ) =>
    (
      service() as unknown as {
        parse: (
          raw: string,
          count: number,
          mode: string,
          options?: {
            mechanicKey?: string;
            composedOrdinals?: ReadonlySet<number>;
          },
        ) => { draft: Record<string, unknown>; factualClaims: string[] }[];
      }
    ).parse(JSON.stringify({ candidates: items }), items.length, 'match', {
      mechanicKey: 'bomb',
      ...(composedOrdinals ? { composedOrdinals } : {}),
    });

  const bombItem = (over: Record<string, unknown> = {}) => ({
    concept: 'A face a follower knows',
    angle: 'identify',
    timeAnchor: '',
    imageSubject: 'Kaká',
    imageSubjectAr: 'كاكا',
    imageKind: 'person',
    imageMustNotShow: [],
    imageAltText: 'لاعب',
    prompt: 'مين هذا اللاعب؟',
    acceptedAnswers: ['كاكا'],
    factualClaims: ['Kaká played for Milan.'],
    ...over,
  });

  /** What a model writes for a slot it was told nothing about. */
  const forComposedSlot = { prompt: 'شيء ما', acceptedAnswers: ['شيء'] };

  it('refuses the batch when a real Bomb slot names no picture', () => {
    // The rule itself is untouched: an authored Bomb item with no subject is
    // a Bomb item that can never be finished.
    expect(() => parse([bombItem({ imageSubject: '' })])).toThrow(
      /BOMB_IMAGE_SUBJECT_REQUIRED/,
    );
  });

  it('keeps the batch when the slot with no picture is one the engine draws', () => {
    const parsed = parse(
      [bombItem(), forComposedSlot, bombItem()],
      new Set([1]),
    );
    expect(parsed).toHaveLength(3);
    // The composed one is a blank the composer fills; the others are intact.
    expect(parsed[1].draft).toEqual({});
    expect(parsed[1].factualClaims).toEqual([]);
    expect(parsed[0].factualClaims).toEqual(['Kaká played for Milan.']);
    expect(parsed[2].factualClaims).toEqual(['Kaká played for Milan.']);
  });

  it('still refuses a real slot that is broken in the same batch', () => {
    expect(() =>
      parse([bombItem({ imageSubject: '' }), forComposedSlot], new Set([1])),
    ).toThrow(/BOMB_IMAGE_SUBJECT_REQUIRED/);
  });
});
