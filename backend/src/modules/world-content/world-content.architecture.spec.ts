import { readdirSync, readFileSync, statSync } from 'fs';
import { join } from 'path';

/**
 * Structural guarantees from roadmap 0.3 and 17. These are the rules that decay
 * silently, so they are asserted rather than documented.
 */

const SRC_ROOT = join(__dirname, '..', '..');

function sourceFiles(root: string): string[] {
  return readdirSync(root).flatMap((entry) => {
    const path = join(root, entry);
    if (statSync(path).isDirectory()) return sourceFiles(path);
    return path.endsWith('.ts') ? [path] : [];
  });
}

const allFiles = sourceFiles(SRC_ROOT);
const worldContentFiles = allFiles.filter((path) =>
  path.includes(join('modules', 'world-content')),
);

describe('World Content architecture', () => {
  it('has world-content source files to check', () => {
    expect(worldContentFiles.length).toBeGreaterThan(10);
  });

  it('does not import legacy game, question, category, or catalog modules', () => {
    const forbidden = [
      'modules/games',
      'modules/questions',
      'modules/categories',
      'modules/catalogs',
      '../games/',
      '../questions/',
      '../categories/',
      '../catalogs/',
    ];
    const offenders = worldContentFiles.filter((path) => {
      const contents = readFileSync(path, 'utf8');
      return forbidden.some(
        (needle) =>
          contents.includes(`from '${needle}`) ||
          contents.includes(`from '../${needle}`) ||
          contents.includes(`from '../../${needle}`),
      );
    });
    expect(offenders).toEqual([]);
  });

  it('keeps exactly one Arabic answer normalizer', () => {
    const normalizers = allFiles.filter(
      (path) =>
        !path.endsWith('.spec.ts') &&
        /export function normalize(Answer|ArabicAnswer|Text)\s*\(/.test(
          readFileSync(path, 'utf8'),
        ),
    );
    expect(normalizers).toEqual([
      join(SRC_ROOT, 'common', 'utils', 'answer-normalization.util.ts'),
    ]);
  });

  it('mints score events in exactly one module', () => {
    const minters = allFiles.filter(
      (path) =>
        !path.endsWith('.spec.ts') &&
        readFileSync(path, 'utf8').includes('mintScoreEvent'),
    );
    expect(
      minters.every((path) => path.includes(join('modules', 'scoring'))),
    ).toBe(true);
    // Only the event module defines it and only the engine calls it.
    expect(minters).toHaveLength(2);
  });

  it('resolves scoring rules through the single registry', () => {
    const registries = allFiles.filter(
      (path) =>
        !path.endsWith('.spec.ts') &&
        readFileSync(path, 'utf8').includes('class ScoringRuleRegistry'),
    );
    expect(registries).toHaveLength(1);
  });

  it('leaves no reference to the replaced content-taxonomy module', () => {
    const offenders = allFiles
      .filter((path) => path !== __filename)
      .filter((path) =>
        /ContentTaxonomy|content-taxonomy/.test(readFileSync(path, 'utf8')),
      );
    expect(offenders).toEqual([]);
  });

  it('keeps world-content imports on explicit legacy and live-game integration edges', () => {
    const legacyImporters = allFiles
      .filter(
        (path) =>
          !path.includes(join('modules', 'world-content')) &&
          !path.includes(join('modules', 'scoring')) &&
          // Match orchestration is a designed consumer of World Content: it reads
          // boards, slot keys, and readiness. That whole edge is intentional.
          !path.includes(join('modules', 'match')) &&
          // The Content Engine must reuse the canonical compatibility policy;
          // evaluating an in-memory candidate is a designed read-only edge.
          !path.includes(join('modules', 'content-engine')) &&
          // The admin activity log reads the permanent-deletion log, and its
          // catalogue test reads the admin controllers' route metadata.
          !path.includes(join('modules', 'admin-audit')) &&
          !path.endsWith('app.module.ts') &&
          !path.includes(join('src', 'scripts')) &&
          readFileSync(path, 'utf8').includes('world-content/'),
      )
      .map((path) => path.replace(`${SRC_ROOT}/`, ''));
    // Everything left is the legacy question bridge or an existing challenge
    // launcher reading the content a mechanic is about to play.
    expect(legacyImporters.sort()).toEqual([
      // «قنبلة أكوان» asks published items outside a match. Read only: it reuses
      // the multiple-choice reader and the banned-mentions rule, for its
      // questions and for the names people type.
      'modules/akwaan-bomb/akwaan-bomb.module.ts',
      'modules/akwaan-bomb/application/bomb-questions.ts',
      'modules/akwaan-bomb/domain/bomb-name.ts',
      'modules/akwaan-bomb/domain/bomb-question.ts',
      // «تذكّر اللون» reads the question's own picture and its approval to cut
      // out the asked part. Read only.
      'modules/live-game-sessions/application/colour-part.service.spec.ts',
      'modules/live-game-sessions/application/colour-part.service.ts',
      // المرحلة's difficulty vocabulary is content metadata, so the runtime's
      // question port and supplier read it from World Content rather than
      // declaring a second copy of it.
      'modules/live-game-sessions/application/marhala-question-source.registry.ts',
      'modules/live-game-sessions/application/marhala-turn.supplier.ts',
      // رائد's guess is read against the map's own regions, borders and country
      // codes: a second copy could drift from the map the players see.
      'modules/live-game-sessions/application/place-guess.service.spec.ts',
      'modules/live-game-sessions/application/place-guess.service.ts',
      // Names the Scope behind each question a runtime plays, once at launch,
      // so the badge on the question card can change from question to
      // question without the snapshot ever reaching a database.
      'modules/live-game-sessions/application/scope-naming.service.ts',
      'modules/live-game-sessions/application/start-bomb-from-content.use-case.ts',
      'modules/live-game-sessions/application/start-closest-gameplay.use-case.ts',
      // Proves answer autocomplete attaches to a real Combo plan at launch.
      'modules/live-game-sessions/application/start-combo-answer-autocomplete.spec.ts',
      'modules/live-game-sessions/application/start-combo-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-ekshifni-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-eraser-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-first-note-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-la-tahriqha-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-laqatha-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-marhala-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-moving-xo-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-odd-piece-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-one-clue-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-qassa-athar-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-rakkibha.use-case.ts',
      'modules/live-game-sessions/application/start-ryo-gameplay.use-case.ts',
      'modules/live-game-sessions/application/start-top5.use-case.ts',
      'modules/live-game-sessions/application/start-travel-call-gameplay.use-case.ts',
      // The Top 5 plugin reads the content contract's own constants rather than
      // restating ten, five, and the rank set a second time.
      // المرحلة's difficulty vocabulary is content metadata, so the board reads it
      // from World Content rather than declaring a second copy.
      'modules/live-game-sessions/domain/closest-gameplay.plugin.spec.ts',
      'modules/live-game-sessions/domain/closest-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/colour-part.spec.ts',
      'modules/live-game-sessions/domain/colour-part.ts',
      'modules/live-game-sessions/domain/ekshifni-captain.spec.ts',
      'modules/live-game-sessions/domain/ekshifni-gameplay.plugin.spec.ts',
      'modules/live-game-sessions/domain/ekshifni-gameplay.plugin.ts',
      // «رسمسح» times its rounds, and compares two spellings, by the content
      // contract's own constants and rule.
      'modules/live-game-sessions/domain/eraser-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/eraser-ready-drawings.ts',
      'modules/live-game-sessions/domain/first-note-captain.spec.ts',
      'modules/live-game-sessions/domain/first-note-gameplay.plugin.spec.ts',
      'modules/live-game-sessions/domain/first-note-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/la-tahriqha-gameplay.plugin.spec.ts',
      'modules/live-game-sessions/domain/la-tahriqha-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/laqatha-gameplay.plugin.spec.ts',
      'modules/live-game-sessions/domain/laqatha-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/marhala-board.ts',
      'modules/live-game-sessions/domain/marhala-gameplay.plugin.ts',
      // Moving XO shares its canonical persisted slug with the runtime key.
      'modules/live-game-sessions/domain/moving-xo-board.ts',
      'modules/live-game-sessions/domain/odd-piece-captain.spec.ts',
      'modules/live-game-sessions/domain/odd-piece-hotspot-gameplay.plugin.spec.ts',
      'modules/live-game-sessions/domain/odd-piece-hotspot-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/one-clue-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/ryo-gameplay.plugin.spec.ts',
      'modules/live-game-sessions/domain/ryo-gameplay.plugin.ts',
      'modules/live-game-sessions/domain/safe-question-media.spec.ts',
      'modules/live-game-sessions/domain/safe-question-media.ts',
      // أفضل 5's content shape and its card figure split.
      'modules/live-game-sessions/domain/top5-content.ts',
      'modules/live-game-sessions/domain/top5-keep-or-give.plugin.ts',
      'modules/live-game-sessions/domain/top5-traps.plugin.ts',
      // «رسالة من المسافر» measures with the content contract's own distances.
      'modules/live-game-sessions/domain/travel-call-gameplay.plugin.ts',
      'modules/live-game-sessions/live-game-sessions.module.ts',
      'modules/live-game-sessions/presentation/gameplay-runtime.dto.ts',
    ]);
  });
});
