import { readFileSync, readdirSync, statSync } from 'fs';
import { join } from 'path';

const MATCH_ROOT = join(__dirname);
const SRC_ROOT = join(__dirname, '..', '..');

function walk(directory: string): string[] {
  return readdirSync(directory).flatMap((entry) => {
    const path = join(directory, entry);
    return statSync(path).isDirectory()
      ? walk(path)
      : path.endsWith('.ts')
        ? [path]
        : [];
  });
}

const matchFiles = walk(MATCH_ROOT).filter(
  (path) => !path.endsWith('.spec.ts'),
);
const read = (path: string) => readFileSync(path, 'utf8');
const relative = (path: string) => path.replace(`${SRC_ROOT}/`, '');

/**
 * The Match layer is orchestration only. These tests fail the moment it starts
 * re-implementing something a lower layer already owns.
 */
describe('Match module architecture', () => {
  it('introduces no second gateway, runtime, or scoring rule', () => {
    const offenders = matchFiles.filter((path) => {
      const content = read(path);
      return (
        /@WebSocketGateway|SubscribeMessage/.test(content) ||
        /class \w*GameplayRuntime\b/.test(content) ||
        /class \w*ScoringRule|mintScoreEvent|SCORE_EVENT_BRAND/.test(content)
      );
    });
    expect(offenders.map(relative)).toEqual([]);
  });

  it('never touches the legacy Game modules', () => {
    const offenders = matchFiles.filter((path) =>
      /modules\/(games|questions|question-history)\//.test(read(path)),
    );
    expect(offenders.map(relative)).toEqual([]);
  });

  it('launches mechanics through their existing use cases only', () => {
    const launchers = matchFiles.filter((path) =>
      path.endsWith('.launcher.ts'),
    );
    expect(launchers).toHaveLength(17);
    for (const path of launchers) {
      const content = read(path);
      expect(content).toMatch(
        /StartRyoGameplay|StartTop5|StartRakkibha|StartClosestGameplay|StartOneClueGameplay|StartTravelCallGameplay|StartEraserGameplay|StartBombGameplayFromContent|StartComboGameplay|StartMarhalaGameplay|StartOddPieceGameplay|StartLaqathaGameplay|StartFirstNoteGameplay|StartEkshifniGameplay|StartLaTahriqhaGameplay|StartMovingXoGameplay|StartQassaAtharGameplay/,
      );
      // No launcher may build a runtime, a round, or an interaction itself.
      expect(content).not.toMatch(
        /CreateGameplayRuntime|CreateGameplayRound|prepareInteraction|GameplayRuntime\.create/,
      );
    }
  });

  it('keeps exactly one ScoreEvent collector shared by every mechanic', () => {
    const collectors = matchFiles.filter((path) =>
      /scoreEventsJson/.test(read(path)),
    );
    expect(collectors.map(relative)).toEqual([
      'modules/match/application/runtime-score-event.collector.ts',
    ]);
  });

  it('keeps exactly one caller of the aggregate completion command', () => {
    // The aggregate declares completeChallenge; only the reconciliation bridge
    // may call it, so a challenge can never be finished from two places.
    const callers = matchFiles
      .filter((path) => !path.endsWith(join('domain', 'match.ts')))
      .filter((path) => /completeChallenge\(/.test(read(path)));
    expect(callers.map(relative)).toEqual([
      'modules/match/application/match-reconciliation.service.ts',
    ]);
  });

  it('exposes no route that finishes a challenge', () => {
    const routes = matchFiles
      .filter((path) => path.includes(join('presentation')))
      .flatMap((path) => [
        ...read(path).matchAll(/@(?:Post|Get|Patch|Delete)\('([^']*)'\)/g),
      ])
      .map((match) => match[1]);
    expect(routes).not.toHaveLength(0);
    // `unified/score` is the approved *operational scoreboard correction* — a
    // signed ±1 recovery control on the persisted ledger, not a challenge
    // adjudication/finishing route, which is what this guard forbids. Every other
    // complete/finish/score/resolve route stays banned.
    const APPROVED_CORRECTION_ROUTE = 'unified/score';
    expect(
      routes.filter(
        (route) =>
          /complete|finish|score|resolve/.test(route) &&
          route !== APPROVED_CORRECTION_ROUTE,
      ),
    ).toEqual([]);
  });

  it('never auto-completes an unimplemented mechanic', () => {
    const offenders = matchFiles.filter((path) => {
      const content = read(path);
      return (
        /CONFIGURED_BUT_UNIMPLEMENTED/.test(content) &&
        /completeChallenge|MatchSlotStatus.COMPLETED/.test(content)
      );
    });
    expect(offenders.map(relative)).toEqual([]);
  });

  /**
   * The unified redesign only pays off if the new contract stays clean of the
   * sequential one. These fail the moment unified code borrows a legacy concept
   * instead of leaving it behind.
   */
  describe('the unified preconfigured contract', () => {
    const unifiedFiles = matchFiles.filter((path) =>
      /unified/.test(path.split('/').pop() ?? ''),
    );
    // Persistence columns are a storage detail (removed in B11); the guards below
    // police the orchestration that drives the flow, not the on-disk shape.
    const orchestrationFiles = matchFiles.filter(
      (path) => !path.includes(join('persistence')),
    );

    it('has unified modules to guard', () => {
      expect(unifiedFiles.length).toBeGreaterThanOrEqual(4);
    });

    it('never treats currentOccurrenceIndex as an authority', () => {
      // The sequential sequence position is gone entirely; nothing may read it
      // back into existence.
      const offenders = orchestrationFiles.filter((path) =>
        /currentOccurrenceIndex/.test(read(path)),
      );
      expect(offenders.map(relative)).toEqual([]);
    });

    it('never transitions through world_complete', () => {
      const offenders = orchestrationFiles.filter((path) =>
        /WORLD_COMPLETE|world_complete|advanceToNextWorld/.test(read(path)),
      );
      expect(offenders.map(relative)).toEqual([]);
    });

    it('never reaches the legacy category or Game modules', () => {
      const offenders = unifiedFiles.filter((path) =>
        /modules\/(games|questions|question-history|categories)\//.test(
          read(path),
        ),
      );
      expect(offenders.map(relative)).toEqual([]);
    });

    it('accepts no client-owned setup state', () => {
      // The creation request carries the configuration and nothing else: stage,
      // board, setup mode, selecting team, and the coin toss are all
      // server-decided, so a frontend can never seed them.
      const dto = classBody('CreateUnifiedMatchDto');
      for (const field of [
        'stage',
        'status',
        'setupMode',
        'selectingTeamId',
        'coinToss',
        'startingTeamId',
        'boardPositions',
        'revision',
      ]) {
        expect(dto).not.toMatch(new RegExp(`\\b${field}[?!]?:`));
      }
    });

    it('accepts no client-chosen content on the launch request', () => {
      // The whole point of the unified launch: the caller names a position, and
      // the server decides what gets played there.
      const dto = classBody('LaunchUnifiedChallengeDto');
      for (const field of [
        'contentItemIds',
        'contentItemId',
        'worldId',
        'scopeIds',
        'challengeTypeId',
        'startingTeamId',
      ]) {
        expect(dto).not.toMatch(new RegExp(`\\b${field}[?!]?:`));
      }
      // And it does name a position.
      expect(dto).toMatch(/\boccurrenceIndex!:/);
      expect(dto).toMatch(/\bslotKey!:/);
    });

    it('never lets a client name the content the server draws', () => {
      const controller = read(
        join(MATCH_ROOT, 'presentation', 'unified-match.controller.ts'),
      );
      expect(controller).not.toMatch(/contentItemIds?/);
    });

    /** One DTO class body, so a shared file cannot blur two contracts together. */
    function classBody(name: string): string {
      const source = read(
        join(MATCH_ROOT, 'presentation', 'unified-match.dto.ts'),
      );
      const start = source.indexOf(`export class ${name}`);
      expect(start).toBeGreaterThanOrEqual(0);
      const next = source.indexOf('export class ', start + 1);
      return source.slice(start, next === -1 ? undefined : next);
    }

    it('builds a board position key in exactly one place', () => {
      const builders = matchFiles.filter((path) =>
        // Any other module joining the index and the slot key into one string
        // would let two spellings of the same identity exist.
        /\$\{[^}]*occurrenceIndex[^}]*\}\S*?\$\{[^}]*slotKey[^}]*\}/.test(
          read(path),
        ),
      );
      expect(builders.map(relative)).toEqual([
        'modules/match/domain/match-board-position-key.ts',
      ]);
    });

    it('leaves no trace of the sequential flow behind', () => {
      // Phase 5 removed the legacy journey; nothing may still speak its
      // vocabulary, or the guard list silently grows a second flow again.
      const offenders = orchestrationFiles.filter((path) =>
        /WorldSelectionMethod\.(TEAM_PICK|AGREED|RANDOM)|MatchStage\.WORLD_COMPLETE|advanceToNextWorld|isUnified|nextSelectionTurn|currentOccurrenceIndex/.test(
          read(path),
        ),
      );
      expect(offenders.map(relative)).toEqual([]);
    });
  });

  it('reaches live-game-sessions only through its published surfaces', () => {
    const allowed = [
      'live-game-sessions/application/start-ryo-gameplay.use-case',
      'live-game-sessions/application/start-top5.use-case',
      'live-game-sessions/application/start-rakkibha.use-case',
      'live-game-sessions/application/start-closest-gameplay.use-case',
      'live-game-sessions/application/start-combo-gameplay.use-case',
      'live-game-sessions/application/start-one-clue-gameplay.use-case',
      'live-game-sessions/application/start-odd-piece-gameplay.use-case',
      'live-game-sessions/application/start-laqatha-gameplay.use-case',
      // Releasing a challenge is the same class of published surface as
      // starting one: the Match aborts a runtime it owns through the runtime's
      // own cancel use case rather than reaching into its state.
      'live-game-sessions/application/gameplay-runtime.lifecycle',
      'live-game-sessions/application/gameplay-observer.registry',
      'live-game-sessions/application/get-live-game-session.use-case',
      'live-game-sessions/application/live-game-session.snapshot',
      'live-game-sessions/application/live-session-actor',
      'live-game-sessions/application/live-session-match.projection',
      'live-game-sessions/application/live-session-transition.publisher',
      // A challenge preflight shows the session's own join code rather than
      // inventing a second join system.
      'live-game-sessions/application/live-session-join-access.use-cases',
      'live-game-sessions/domain/live-session-join-access.repository',
      'live-game-sessions/domain/gameplay-runtime',
      'live-game-sessions/domain/gameplay-runtime.repository',
      'live-game-sessions/domain/live-game-session.repository',
      // Match preflight and live gameplay must use one participant eligibility
      // contract so an unchanged roster cannot pass one and fail the other.
      'live-game-sessions/domain/team-participant-eligibility',
      'live-game-sessions/presentation/live-session-http-exception.filter',
      // The Match's own routes report a refused command through the same
      // one-way observer registry the session's routes and socket do.
      'live-game-sessions/presentation/refused-command.interceptor',
      // A captain changed during a pause is handed the turn when it resumes.
      'live-game-sessions/application/reassign-team-actions.use-case',
      'live-game-sessions/domain/ryo-gameplay.plugin',
      'live-game-sessions/domain/top5-keep-or-give.plugin',
      'live-game-sessions/domain/top5-traps.plugin',
      'live-game-sessions/domain/rakkibha.plugin',
      'live-game-sessions/domain/closest-gameplay.plugin',
      'live-game-sessions/domain/combo-gameplay.plugin',
      'live-game-sessions/domain/one-clue-gameplay.plugin',
      'live-game-sessions/domain/bomb-gameplay.plugin',
      'live-game-sessions/domain/marhala-gameplay.plugin',
      'live-game-sessions/domain/odd-piece-hotspot-gameplay.plugin',
      'live-game-sessions/domain/laqatha-gameplay.plugin',
      'live-game-sessions/domain/first-note-gameplay.plugin',
      'live-game-sessions/domain/ekshifni-gameplay.plugin',
      'live-game-sessions/domain/la-tahriqha-gameplay.plugin',
      'live-game-sessions/domain/travel-call-gameplay.plugin',
      // المرحلة draws content on demand, so the Match layer reads the board's own
      // vocabulary to decide what a difficulty is worth.
      'live-game-sessions/domain/marhala-board',
      'live-game-sessions/application/start-marhala-gameplay.use-case',
      'live-game-sessions/application/start-first-note-gameplay.use-case',
      'live-game-sessions/application/start-ekshifni-gameplay.use-case',
      'live-game-sessions/application/start-la-tahriqha-gameplay.use-case',
      'live-game-sessions/application/start-travel-call-gameplay.use-case',
      // «رسمسح»: the launcher also asks which words the character can draw, for
      // a team of one.
      'live-game-sessions/domain/eraser-gameplay.plugin',
      'live-game-sessions/domain/eraser-ready-drawings',
      'live-game-sessions/application/start-eraser-gameplay.use-case',
      // المرحلة draws on demand, so the runtime declares what it needs through a
      // registry and the Match layer registers something that can answer — the
      // same one-way pattern as the gameplay observer registry.
      'live-game-sessions/application/marhala-question-source.registry',
      // Moving XO draws on demand through the same one-way registry, and reads
      // the board's own key plus the mechanic's verdict to report a result.
      'live-game-sessions/application/moving-xo-question-source.registry',
      'live-game-sessions/application/start-moving-xo-gameplay.use-case',
      'live-game-sessions/domain/moving-xo-board',
      'live-game-sessions/domain/moving-xo-gameplay.plugin',
      // خمّن المخفي plays from a reviewed list in code: the launcher checks that
      // list is playable and reads the mechanic's verdict to report a result.
      'live-game-sessions/application/start-qassa-athar-gameplay.use-case',
      'live-game-sessions/domain/qassa-athar-clues',
      'live-game-sessions/domain/qassa-athar-content',
      'live-game-sessions/domain/qassa-athar-gameplay.plugin',
      'live-game-sessions/application/start-bomb-from-content.use-case',
      'live-game-sessions/domain/team-action-assignment',
      // Who picks the next challenge from the phone follows the same
      // captain-else-take-turns rule as who moves a reveal on in play.
      'live-game-sessions/domain/team-navigator',
      'live-game-sessions/presentation/participant-auth',
      'live-game-sessions/live-game-sessions.module',
      // «أكوان مصغّر» has no account to host it, so the Match layer opens the
      // room, seats its first player, begins it and closes it through the same
      // use cases a host's requests run, under the join routes' own limiter.
      'live-game-sessions/application/create-live-game-session.use-case',
      'live-game-sessions/application/live-participant.use-cases',
      'live-game-sessions/application/live-session-lifecycle.use-cases',
      'live-game-sessions/infrastructure/public-join-rate-limiter',
      'live-game-sessions/domain/player-avatars',
      // How many that room holds, which the session enforces too.
      'live-game-sessions/domain/phones-session-limits',
      // Whether that room has a call, so the tap that opens it can ask for the
      // microphone.
      'live-game-sessions/application/room-voice.service',
    ];
    const imported = new Set<string>();
    for (const path of matchFiles) {
      for (const match of read(path).matchAll(
        /['"]\.\.\/(?:\.\.\/)?(live-game-sessions\/[\w./-]+)['"]/g,
      )) {
        imported.add(match[1]);
      }
    }
    expect([...imported].filter((entry) => !allowed.includes(entry))).toEqual(
      [],
    );
  });
});
