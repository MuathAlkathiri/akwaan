import {
  ISRAEL_MENTION_CODE,
  ISRAEL_MENTION_REASON,
  mentionsIsrael,
} from '../../world-content/domain/banned-mentions.policy';

/**
 * Questions the owner has ruled out, in one Scope or in all of them, enforced
 * on every candidate whatever family or mechanic it came from. The catalog leaves
 * such families out; this is the check that a model cannot write one anyway.
 */
export interface ScopeQuestionBan {
  code: string;
  reason: string;
  /** True when the candidate asks the banned kind of question. */
  asks(input: {
    prompt: string;
    mechanicKey?: string;
    /** Every text of the candidate a player can read, the prompt included. */
    texts: readonly string[];
  }): boolean;
}

/** A prompt with its quoted song titles taken out: «أنت عمري» is not about age. */
function withoutQuotedTitles(prompt: string): string {
  return prompt
    .replace(/«[^»]*»/g, ' ')
    .replace(/"[^"]*"/g, ' ')
    .replace(/“[^”]*”/g, ' ');
}

const DEATH_OR_AGE =
  /توف[ىيا]|توفي|وفات|الوفا[ةه]|رحيل|رحل عن|رحلت عن|(?:^|[\s،.؟?])مات(?:$|[\s،.؟?])|ماتت|موته|موتها|كم كان عمر|كم عمر|عمره|عمرها|بعمر|سن الوفا|\bage\b|\bdied\b|\bdeath\b|\bpassed away\b/i;

const BOMB_NAME_PROMPTS = new Set(['مين هذا الفنان؟', 'مين هذي الفنانة؟']);

/** Bans that hold in every World and Scope, including ones not built yet. */
export const EVERY_SCOPE_BANS: readonly ScopeQuestionBan[] = [
  {
    code: ISRAEL_MENTION_CODE,
    reason: ISRAEL_MENTION_REASON,
    asks: ({ texts }) => texts.some(mentionsIsrael),
  },
];

export const SCOPE_QUESTION_BANS: Readonly<
  Record<string, readonly ScopeQuestionBan[]>
> = {
  // Owner, Gate 1 2026-12-10: angle 10 (age/career) and angle 8 (Bomb
  // «من أي دولة؟») cancelled.
  'zaman-al-tayyibin': [
    {
      code: 'SCOPE_BANS_DEATH_OR_AGE',
      reason:
        'زمن الطيبين never asks when an artist died, their age at death or their age (owner, 2026-12-10)',
      asks: ({ prompt }) => DEATH_OR_AGE.test(withoutQuotedTitles(prompt)),
    },
    {
      code: 'SCOPE_BOMB_NAME_ONLY',
      reason:
        'القنبلة in زمن الطيبين is a photograph asked «مين هذا الفنان؟» only; no country question (owner, 2026-12-10)',
      asks: ({ prompt, mechanicKey }) =>
        mechanicKey === 'bomb' && !BOMB_NAME_PROMPTS.has(prompt.trim()),
    },
  ],
};

export function scopeQuestionBansOf(
  scopeKey: string | undefined,
): readonly ScopeQuestionBan[] {
  return [
    ...EVERY_SCOPE_BANS,
    ...((scopeKey && SCOPE_QUESTION_BANS[scopeKey]) || []),
  ];
}
