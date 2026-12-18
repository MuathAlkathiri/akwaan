import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import { createIntegrationTestApp } from '../helpers/test-app';
import {
  connectTestDatabase,
  isolatedTestDatabaseUri,
  resetTestDatabase,
} from '../helpers/test-database';
import {
  LIVE_GAME_SESSION_REPOSITORY,
  LiveGameSessionRepository,
} from '../../src/modules/live-game-sessions/domain/live-game-session.repository';
import { LiveGameSession } from '../../src/modules/live-game-sessions/domain/live-game-session';
import { CORE_TIMED_TURNS_MODE } from '../../src/modules/live-game-sessions/domain/live-game-mode.registry';
import { CreateSessionJoinAccess } from '../../src/modules/live-game-sessions/application/live-session-join-access.use-cases';
import { JoinLiveSession } from '../../src/modules/live-game-sessions/application/live-participant.use-cases';

/**
 * The room's limits against real Mongo (batch 3): 12 players, 6 a side, and
 * two phones tapping the same character in the same second.
 *
 * The race is why this is an integration suite. Both joins read the room at
 * one revision; the loser's save is refused by the revision guard. Only a real
 * repository shows whether that player gets an honest AVATAR_TAKEN (which the
 * phone turns into «سبقك أحد عليها») or a bare failure.
 */
describe('room capacity integration', () => {
  let app: INestApplication;
  let database: Connection;
  let sessions: LiveGameSessionRepository;
  let joinAccess: CreateSessionJoinAccess;
  let join: JoinLiveSession;

  const NOW = new Date();

  beforeAll(async () => {
    database = await connectTestDatabase('room-capacity');
    await resetTestDatabase(database);
    app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri('room-capacity') },
    });
    sessions = app.get<LiveGameSessionRepository>(LIVE_GAME_SESSION_REPOSITORY);
    joinAccess = app.get(CreateSessionJoinAccess);
    join = app.get(JoinLiveSession);
  }, 120_000);

  afterAll(async () => {
    await app?.close();
    await resetTestDatabase(database);
    await database?.close();
  });

  /** A room whose join access asks for the old 24 / 12, as rooms did. */
  const seedRoom = async () => {
    const controllerActorId = `host-${Math.random().toString(16).slice(2)}`;
    const session = LiveGameSession.create({
      controllerActorId,
      controllerDisplayName: 'Host',
      teamNames: ['الأول', 'الثاني'],
      reconnectTokenHash: 'hash',
      rules: CORE_TIMED_TURNS_MODE,
      now: NOW,
    });
    await sessions.create(session);
    const access = await joinAccess.execute({
      sessionId: session.id,
      actorId: controllerActorId,
      assignmentPolicy: 'explicit',
      maximumParticipantCount: 24,
      teamCapacity: 12,
    });
    const [first, second] = session.serialize().teams;
    return { code: access.joinCode, teams: [first.id, second.id], access };
  };

  let names = 0;
  const player = (code: string, teamId: string, avatarKey?: string) =>
    join.execute({
      joinCode: code,
      displayName: `لاعب${(names += 1)}`,
      requestedTeamId: teamId,
      joinRequestId: `join-${names}-${Math.random().toString(16).slice(2)}`,
      ...(avatarKey ? { avatarKey } : {}),
    });

  it('holds an old 24 / 12 room to 12 / 6', async () => {
    const { access } = await seedRoom();
    expect(access.maximumParticipantCount).toBe(12);
    expect(access.teamCapacity).toBe(6);
  });

  it('takes 6 on a side and refuses the 7th', async () => {
    const { code, teams } = await seedRoom();
    for (let index = 0; index < 6; index += 1) {
      await player(code, teams[0]);
    }
    await expect(player(code, teams[0])).rejects.toMatchObject({
      code: 'TEAM_FULL',
    });
  });

  it('takes 12 players and refuses the 13th', async () => {
    const { code, teams } = await seedRoom();
    for (let index = 0; index < 12; index += 1) {
      await player(code, teams[index % 2]);
    }
    await expect(player(code, teams[0])).rejects.toMatchObject({
      code: 'SESSION_FULL',
    });
  });

  it('two phones on one character at once: one joins, one hears AVATAR_TAKEN', async () => {
    const { code, teams } = await seedRoom();
    const results = await Promise.allSettled([
      player(code, teams[0], 'star'),
      player(code, teams[1], 'star'),
    ]);
    const joined = results.filter((result) => result.status === 'fulfilled');
    const refused = results.filter(
      (result): result is PromiseRejectedResult => result.status === 'rejected',
    );
    expect(joined).toHaveLength(1);
    expect(refused).toHaveLength(1);
    expect(refused[0].reason).toMatchObject({ code: 'AVATAR_TAKEN' });
  });
});
