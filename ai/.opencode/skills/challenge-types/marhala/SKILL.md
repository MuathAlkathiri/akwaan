# Mechanic Profile: Marhala (المرحلة)

## Identity & Player Experience
Co-op traversal with risk choice. Players choose difficulty (Easy, Medium, Hard) before seeing the question.

## Gameplay / Authoring Contract
Questions are independent. They can be text, image, or audio.

The team answers by **choosing one of exactly four options** (D-123) — never by typing. One option is correct; the other three are distractors.

## Payload Contract
- Difficulty Tagging: `mechanicPayload.marhalaDifficulty: 'easy' | 'medium' | 'hard'`.
- Answer: `answerPayload: { mode: 'multiple_choice', options: [{ id, label: { ar } }] × 4, correctOptionId }`.
  - Exactly 4 options, labels distinct after answer normalization.
  - The engine stores option ids as `a`, `b`, `c`, `d` and shuffles their order itself.

## Distractors (D-123)
- Close to the correct answer: the **same kind** of thing (a player for a player, a map for a map, a year for a year), from the same Scope, plausible to someone who half-knows the answer — and definitely wrong.
- The band sets how close they sit:
  - **Easy** — same kind, but a player who knows the answer separates it at once.
  - **Medium** — neighbours of the answer: same era, series, role, or nearby numbers.
  - **Hard** — the near-misses an informed player genuinely confuses with it (the sibling edition, the teammate, the adjacent year).
- No distractor may also be correct under any reasonable reading. Every distractor gets a one-line reason in `distractorRationale`.

## Option Language (D-124)
- Write the correct option in the form players know it: a name known in English stays in English as-is and is not translated (Future Stars, not «أبطال المستقبل»); a name commonly said in Arabic is written in Arabic (FUT Champions → «فوت شامبيونز»).
- Write the three distractors in the **same language and script** as the correct option, so the script never gives the answer away.

## Modality Constraints
- Allowed: `image`, `audio`, `none`.

## Anti-Patterns
- Too difficult for "Easy".
- Too trivial for "Hard".
- A typed-answer (`match`) item.
- A distractor of a different kind, a joke option, or one nobody would pick.
- The correct option standing out: the only one in its script, the only number, far longer or shorter, or the only one carrying a qualifier.

## QA Gates
- Difficulty alignment.
- Exactly four distinct options, one correct (`MARHALA_ITEM_CHOICES_INVALID` otherwise).
- The correct option is not the odd one out by script, numbers or length.
