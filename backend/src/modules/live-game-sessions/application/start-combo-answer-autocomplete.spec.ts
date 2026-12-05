import { ContentItemStatus } from '../../world-content/domain/world-content.constants';
import {
  ComboCandidateItem,
  buildComboQuestionPlan,
} from '../../world-content/domain/combo-content.policy';
import { AnswerLibraryEntry } from '../../world-content/domain/answer-autocomplete.policy';
import { withAnswerAutocomplete } from './start-combo-gameplay.use-case';

const WORLD = 'world-1';
const SCOPE = 'scope-naruto';

const names = [
  ['ايتاتشي', 'إيتاتشي', 'Itachi'],
  ['ساسكي', 'ساسكي', 'Sasuke'],
  ['ناروتو', 'ناروتو', 'Naruto'],
  ['كاكاشي', 'كاكاشي'],
  ['مادارا', 'مادارا'],
  ['جيرايا', 'جيرايا'],
  ['ساكورا', 'ساكورا'],
  ['اوبيتو', 'أوبيتو'],
];
const library: AnswerLibraryEntry[] = names.map(([canonicalKey, ...forms]) => ({
  canonicalKey,
  forms,
  kind: 'character',
  scopeIds: [SCOPE],
}));

function item(
  index: number,
  answers: string[],
  payload: Record<string, unknown> = {},
): ComboCandidateItem {
  return {
    id: `item-${index}`,
    status: ContentItemStatus.READY,
    worldId: WORLD,
    scopeId: SCOPE,
    prompt: { text: `سؤال ${index}` },
    acceptedAnswers: answers,
    mechanicPayload: { comboStage: (index % 4) + 1, ...payload },
  };
}

const candidates = [
  // Unkeyed, linked automatically through its authored answer.
  item(0, ['إيتاتشي أوتشيها', 'Itachi']),
  // Explicit key.
  item(1, ['ساسكي'], { answerKey: 'ساسكي', answerKind: 'character' }),
  // Not a library name: free text.
  item(2, ['شارينغان']),
  // Ambiguous: matches two names, so free text.
  item(3, ['Naruto', 'Kakashi', 'كاكاشي']),
  item(4, ['مادارا']),
  item(5, ['جيرايا']),
  // Explicit key the library does not hold: free text.
  item(6, ['ساكورا'], { answerKey: 'missing' }),
  item(7, ['أوبيتو']),
];

describe('withAnswerAutocomplete', () => {
  const plan = buildComboQuestionPlan(candidates, { worldId: WORLD });
  const flat = (p: ReturnType<typeof withAnswerAutocomplete>) =>
    Object.fromEntries(p.flat().map((q) => [q.contentItemId, q.autocomplete]));

  it('links unkeyed and keyed items and leaves the rest on free text', () => {
    const result = flat(withAnswerAutocomplete(plan, candidates, library));
    expect(result['item-0']?.answerKey).toBe('ايتاتشي');
    expect(result['item-0']?.choices).toHaveLength(8);
    expect(result['item-1']?.answerKey).toBe('ساسكي');
    expect(result['item-2']).toBeUndefined();
    expect(result['item-3']).toBeUndefined();
    expect(result['item-6']).toBeUndefined();
  });

  it('keeps the whole plan on free text without a library or with a small one', () => {
    expect(withAnswerAutocomplete(plan, candidates, undefined)).toBe(plan);
    const small = flat(
      withAnswerAutocomplete(plan, candidates, library.slice(0, 7)),
    );
    expect(Object.values(small).every((value) => value === undefined)).toBe(
      true,
    );
  });
});
