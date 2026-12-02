import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import { ConfigService } from '@nestjs/config';
import { DeterministicScreenService } from './deterministic-screen.service';
import {
  BOMB_TASK_GUIDANCE,
  CLOSEST_TASK_GUIDANCE,
  COMBO_TASK_GUIDANCE,
  MOVING_XO_TASK_GUIDANCE,
  PUZZLES_RYO_TASK_GUIDANCE,
  RYO_TASK_GUIDANCE,
} from './candidate-generator.service';
import { resolveCanonicalFamilies } from '../domain/canonical-families';

/**
 * The engine says each of its rules three times.
 *
 * A rule lives in the Skill a person reads, in the guidance the author model
 * is given, and in the screen that decides. Only the screen decides, and twice
 * in November 2026 the three drifted apart without anything noticing: a Bomb
 * batch of 2026-11-29 came back with two usable cards out of a full grid
 * because the guidance offered example questions the screen rejects, and the
 * author copied them. One of those rejections — any prompt holding a
 * four-digit number — was itself invented on 2026-11-28 and attributed to a
 * decision the owner never made.
 *
 * Reading the documents through the screen is the only thing that makes such a
 * drift visible before a batch pays for it.
 */
describe('engine rules: the instructions agree with the screen', () => {
  const SKILLS = join(__dirname, '../../../../../ai/.opencode/skills');
  const CHALLENGE_TYPES = join(SKILLS, 'challenge-types');
  const WORLDS = join(SKILLS, 'worlds');

  const GUIDANCE: Array<[string, string, string]> = [
    ['bomb', 'BOMB_TASK_GUIDANCE', BOMB_TASK_GUIDANCE],
    ['combo', 'COMBO_TASK_GUIDANCE', COMBO_TASK_GUIDANCE],
    ['closest', 'CLOSEST_TASK_GUIDANCE', CLOSEST_TASK_GUIDANCE],
    ['read-your-opponent', 'RYO_TASK_GUIDANCE', RYO_TASK_GUIDANCE],
    [
      'read-your-opponent',
      'PUZZLES_RYO_TASK_GUIDANCE',
      PUZZLES_RYO_TASK_GUIDANCE,
    ],
    ['moving-xo', 'MOVING_XO_TASK_GUIDANCE', MOVING_XO_TASK_GUIDANCE],
  ];

  /**
   * Codes that judge the prompt alone.
   *
   * An example sentence in a document has no answer payload and no slider, so
   * only the rules that read the wording can speak about it. Holding it to the
   * payload rules would report the fixture's shape, not the document's.
   */
  const judgesTheWording = (code: string, mechanicKey: string): boolean =>
    code.startsWith('PROMPT_') ||
    code.startsWith('ANSWER_') ||
    code === 'DANGLING_DEMONSTRATIVE' ||
    (mechanicKey === 'bomb' && code.startsWith('BOMB_'));

  const screen = (prompt: string, mechanicKey: string): string[] => {
    const service = new DeterministicScreenService({
      get: () => undefined,
    } as unknown as ConfigService);
    service.beginBatch();
    return service
      .screen(
        {
          prompt: { ar: prompt },
          // A nonsense answer, so ANSWER_LEAKAGE speaks about the prompt
          // rather than about a word the fixture happened to share with it.
          answerPayload: { mode: 'match', acceptedAnswers: ['زقزقة'] },
        } as never,
        {
          mediaIntent: {
            slotKey: 'item-image',
            subject: 'X',
            kind: 'other',
            mustNotShow: [],
          },
        },
        { mechanicKey },
      )
      .findings.filter(
        (finding) =>
          (finding.severity === 'blocking' || finding.severity === 'warning') &&
          judgesTheWording(finding.code, mechanicKey),
      )
      .map((finding) => `${finding.severity}:${finding.code}`);
  };

  /**
   * Example questions quoted in a document.
   *
   * Bounded deliberately: a quoted span that runs over a line or past ninety
   * characters is prose or a table, not a prompt anyone is being shown.
   */
  const exampleQuestions = (text: string): string[] => {
    const found: string[] = [];
    for (const pattern of [/"([^"]*[؀-ۿ][^"]*)"/g, /«([^»]*[؀-ۿ][^»]*)»/g]) {
      for (const match of text.matchAll(pattern)) {
        const question = match[1].trim();
        if (
          question.includes('؟') &&
          !question.includes('\n') &&
          [...question].length <= 90
        ) {
          found.push(question);
        }
      }
    }
    return [...new Set(found)];
  };

  it('offers no example question that the screen rejects', () => {
    const documents: Array<[string, string, string]> = [...GUIDANCE];
    for (const type of readdirSync(CHALLENGE_TYPES)) {
      const path = join(CHALLENGE_TYPES, type, 'SKILL.md');
      if (existsSync(path)) {
        documents.push([type, `SKILL ${type}`, readFileSync(path, 'utf8')]);
      }
    }

    const rejected: string[] = [];
    let examined = 0;
    for (const [mechanicKey, where, text] of documents) {
      for (const question of exampleQuestions(text)) {
        examined += 1;
        const codes = screen(question, mechanicKey);
        if (codes.length) {
          rejected.push(`${where}: «${question}» → ${codes.join(', ')}`);
        }
      }
    }

    // The negative control: an empty list of rejections has to mean the
    // documents are clean, not that nothing was read.
    expect(documents.length).toBeGreaterThanOrEqual(20);
    expect(examined).toBeGreaterThanOrEqual(30);
    expect(rejected).toEqual([]);
  });

  /**
   * One vocabulary of now-words, two severities.
   *
   * The engine held two lists for this one idea, written a month apart:
   * «حتى اليوم» and «هذا العام» in the mechanic-wide warning, «الحين» and
   * «الآن» in Bomb's blocker, and neither list held the other's words. A Bomb
   * prompt saying «حتى اليوم» was therefore only warned about, and «الحين»
   * anywhere else was not noticed at all. What may differ between mechanics is
   * how hard the rule bites, never which words it knows.
   */
  it.each([
    'حاليًا',
    'الحين',
    'الآن',
    'هذا الموسم',
    'هذا العام',
    'حتى اليوم',
    'في الوقت الحالي',
  ])('knows "%s" as a now-word in every mechanic', (word) => {
    const prompt = `وش اسم اللي فاز ${word}؟`;
    expect(screen(prompt, 'bomb')).toContain(
      'blocking:BOMB_ANSWER_NOT_PINNED_IN_TIME',
    );
    expect(screen(prompt, 'combo')).toContain(
      'warning:ANSWER_MAY_BE_TIME_UNSTABLE',
    );
  });

  it('fixes no template question that the screen rejects, in any Scope', () => {
    const prompts: string[] = [];
    for (const world of readdirSync(WORLDS)) {
      const scopes = join(WORLDS, world, 'scopes');
      if (!existsSync(scopes)) continue;
      for (const scope of readdirSync(scopes)) {
        const path = join(scopes, scope, 'KNOWLEDGE.md');
        if (!existsSync(path)) continue;
        const catalog = resolveCanonicalFamilies(
          [
            {
              slot: 'knowledge',
              source: path,
              text: readFileSync(path, 'utf8'),
            },
          ],
          { worldKey: world, scopeKey: scope },
          { skipParityCheck: true },
        );
        for (const family of catalog.families) {
          for (const variant of family.variants ?? []) {
            if (variant.prompt) prompts.push(variant.prompt);
          }
        }
      }
    }

    const distinct = [...new Set(prompts)];
    expect(distinct.length).toBeGreaterThanOrEqual(5);
    // Every fixed question is a Bomb question today; screened as one.
    const rejected = distinct.filter(
      (prompt) => screen(prompt, 'bomb').length > 0,
    );
    expect(rejected).toEqual([]);
  });
});
