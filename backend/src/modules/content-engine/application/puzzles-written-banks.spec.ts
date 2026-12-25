import { existsSync, readFileSync } from 'fs';
import { resolve } from 'path';
import { normalizeAnswer } from '../../../common/utils/answer-normalization.util';
import { parseFamilyBlock } from '../domain/canonical-families';
import { FamilyBankEntry, isRyoBankDirectEntry } from '../domain/family-bank';

/**
 * The written questions of اقرأ خصمك in «الكلمات والحروف» (owner,
 * 2026-12-25): fixed in the catalog, so no model words them and a batch of
 * them costs nothing.
 */
const KNOWLEDGE = resolve(
  __dirname,
  '../../../../../ai/.opencode/skills/worlds/puzzles/scopes/wordplay-letters/KNOWLEDGE.md',
);
const describeIf = existsSync(KNOWLEDGE) ? describe : describe.skip;

const FAMILIES: Array<[string, number, RegExp]> = [
  ['antonym', 47, /^وش عكس «.+»؟$/],
  ['classic-riddle', 60, /^وش الشي اللي .+؟$/],
  ['proverb-completion', 60, /^كمّل المثل: «.+…»$/],
];

describeIf('the written banks of wordplay-letters', () => {
  const families = existsSync(KNOWLEDGE)
    ? (parseFamilyBlock(readFileSync(KNOWLEDGE, 'utf8'), 'KNOWLEDGE.md', {
        worldKey: 'puzzles',
        scopeKey: 'wordplay-letters',
      }) as unknown as Array<{
        familyKey: string;
        evidenceType?: string;
        capacity?: number;
        variants: Array<{ key: string; capacity?: number }>;
        bank?: FamilyBankEntry[];
      }>)
    : [];

  it.each(FAMILIES)('%s: %i or more, one short sentence', (key, least, ask) => {
    const family = families.find(({ familyKey }) => familyKey === key)!;
    const bank = family.bank!;
    expect(family.evidenceType).toBe('none');
    expect(bank.length).toBeGreaterThanOrEqual(least);
    expect(family.capacity).toBe(bank.length);
    for (const variant of family.variants)
      expect(
        bank.filter((entry) => entry.variant === variant.key),
      ).toHaveLength(variant.capacity!);
    expect(
      new Set(bank.map(({ prompt }) => normalizeAnswer(prompt!))).size,
    ).toBe(bank.length);
    for (const entry of bank) {
      expect(isRyoBankDirectEntry(entry)).toBe(true);
      expect(entry.prompt).toMatch(ask);
      expect(entry.prompt!.split(' ').length).toBeLessThanOrEqual(9);
      expect(entry.prompt).not.toMatch(/[٠-٩]/);
      // The question does not hold its own answer.
      expect(
        ` ${normalizeAnswer(entry.prompt!)} `.includes(
          ` ${normalizeAnswer(entry.options![0])} `,
        ),
      ).toBe(false);
    }
  });
});
