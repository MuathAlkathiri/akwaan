import {
  composeGenerationPromptParts,
  type GenerateInput,
} from './candidate-generator.service';
import { engineRun, TEXT_SLOT } from './engine-run.fixture';

const TASTE = {
  notes: ['ذوق كل العوالم', 'ذوق الأكل'],
  favourites: [{ familyKey: 'general', question: 'وش الطبق اللي أعجبه؟' }],
  approvals: [],
  otherRejections: [],
};
const run = (over: object = {}) => {
  const taste = {
    forBatch: jest.fn(async () => ({ taste: TASTE, avoid: ['منسف', 'كبسة'] })),
  };
  return {
    taste,
    job: engineRun({
      answers: [['كبسة', 'هريس']],
      slots: [TEXT_SLOT, { ...TEXT_SLOT, familyKey: 'dishes' }],
      taste,
      ...over,
    }),
  };
};
const inputs = (job: ReturnType<typeof engineRun>) =>
  job.generate.mock.calls.map(([input]) => input as unknown as GenerateInput);

describe('a batch and the owner’s taste', () => {
  it('is told what the owner loves and may not copy it', async () => {
    const { job, taste } = run();
    await job.run();
    expect(taste.forBatch).toHaveBeenCalledWith({
      worldKey: 'food',
      mechanicKey: 'bomb',
      familyKeys: ['general', 'dishes'],
    });
    const [input] = inputs(job);
    expect(input.ownerTaste).toEqual(TASTE);
    expect(input.existingPrompts).toEqual(['منسف', 'كبسة']);
    const { prompt } = composeGenerationPromptParts(
      { ...input.context, global: '', world: '', scope: '', knowledge: '' },
      2,
      'match',
      input,
    );
    for (const line of ['ذوق الأكل', 'وش الطبق اللي أعجبه؟', '  - منسف'])
      expect(prompt).toContain(line);
  });

  it('is told once, and again in the round that replaces a dropped one', async () => {
    const { job, taste } = run({
      answers: [['كبسة', 'هريس'], ['جريش']],
      slots: undefined,
      noPicture: ['هريس'],
    });
    await job.run();
    expect(taste.forBatch).toHaveBeenCalledTimes(1);
    const [, round] = inputs(job);
    expect(round.ownerTaste).toEqual(TASTE);
    // Last, so the list's limit never cuts an example off.
    expect(round.existingPrompts).toEqual(['هريس', 'منسف', 'كبسة']);
  });

  it('is told what was approved with its price, not what changed since', async () => {
    const approved = {
      taste: { ...TASTE, notes: ['الملاحظة وقت الاعتماد'] },
      avoid: ['مندي'],
    };
    const { job, taste } = run({ approvedTaste: approved });
    await job.run();
    expect(taste.forBatch).not.toHaveBeenCalled();
    const [input] = inputs(job);
    expect(input.ownerTaste).toEqual(approved.taste);
    expect(input.existingPrompts).toEqual(['مندي']);
  });

  it('is written without a taste service too', async () => {
    const { job } = run({ taste: undefined });
    await job.run();
    expect(inputs(job)[0]).not.toHaveProperty('ownerTaste');
    expect(inputs(job)[0].existingPrompts).toEqual([]);
  });
});
