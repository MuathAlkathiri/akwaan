import { normalizeAnswer } from '../../common/utils/answer-normalization.util';

/**
 * Questions a Scope holds more than once.
 *
 * Separate from the deterministic screen on purpose: the screen finds a
 * duplicate by loading a Scope's history through the database models, and the
 * audit runs as a plain script with none of them wired. What it can do
 * instead is compare the rows it already read against each other, which is
 * the whole of what matters when the question is "what did we accumulate".
 *
 * Folded with `normalizeAnswer`, the same normalizer the runtime grades with,
 * so «ما اسم هذا الملعب؟» and «ما اسم هذا الملعب» are one question — the
 * difference is punctuation the player never types.
 *
 * Scope-keyed: the same question in two Scopes is two questions. A player
 * meets one Scope at a time, and «في أي سنة تأسس النادي؟» is a different
 * question in each.
 */
export interface AuditedQuestion {
  id: string;
  world: string;
  scope: string;
  mechanic: string;
  prompt: string;
  /** The answer as the player would give it, for a same-answer check. */
  answer: string;
  /**
   * Whether the question carries a picture.
   *
   * A picture question asks the same words every time on purpose — «من هذه
   * الشخصية؟» fourteen times over fourteen different faces is fourteen
   * questions, not one repeated. Counting those as duplicates reported 194
   * droppable questions in a library that had almost none (owner,
   * 2026-12-01). For them only a repeated ANSWER is a repeat.
   */
  hasMedia: boolean;
}

export interface DuplicateGroup {
  world: string;
  scope: string;
  /** 'prompt' — the same question asked twice. 'answer' — same answer, different wording. */
  kind: 'prompt' | 'answer';
  key: string;
  ids: string[];
  prompts: string[];
}

const keyOf = (value: string): string => normalizeAnswer(value ?? '').trim();

export function findDuplicates(
  questions: readonly AuditedQuestion[],
): DuplicateGroup[] {
  const groups: DuplicateGroup[] = [];

  const collect = (
    kind: 'prompt' | 'answer',
    valueOf: (question: AuditedQuestion) => string,
  ) => {
    const buckets = new Map<string, AuditedQuestion[]>();
    for (const question of questions) {
      const value = keyOf(valueOf(question));
      if (!value) continue;
      const key = `${question.world}/${question.scope}/${value}`;
      buckets.set(key, [...(buckets.get(key) ?? []), question]);
    }
    for (const [key, members] of buckets) {
      if (members.length < 2) continue;
      groups.push({
        world: members[0].world,
        scope: members[0].scope,
        kind,
        key: key.split('/').slice(2).join('/'),
        ids: members.map((member) => member.id),
        prompts: [...new Set(members.map((member) => member.prompt))],
      });
    }
  };

  // Only for questions whose words are the whole question. Where a picture
  // carries it, the words are a frame and repeating them is the design.
  collect('prompt', (question) =>
    question.hasMedia ? '' : question.prompt,
  );
  collect('answer', (question) => question.answer);

  // A group that repeats the prompt already explains itself; reporting the
  // same rows again under "same answer" would double-count the same problem.
  const byPrompt = new Set(
    groups
      .filter((group) => group.kind === 'prompt')
      .flatMap((group) => group.ids),
  );
  return groups
    .filter(
      (group) =>
        group.kind === 'prompt' ||
        group.ids.some((id) => !byPrompt.has(id)),
    )
    .sort((a, b) => b.ids.length - a.ids.length);
}
