import { INestApplication } from '@nestjs/common';
import { Connection } from 'mongoose';
import { io as connectClient, Socket as ClientSocket } from 'socket.io-client';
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
import { CORE_ROUND_RUNTIME_PLUGIN } from '../../src/modules/live-game-sessions/domain/gameplay-mode.plugin';
import { GameplayRuntime } from '../../src/modules/live-game-sessions/domain/gameplay-runtime';
import { PresenceOwnershipService } from '../../src/modules/live-game-sessions/application/presence-ownership.service';
import { PresenceConnectionRegistry } from '../../src/modules/live-game-sessions/application/presence-connection.registry';
import { PresenceEffectsReconciler } from '../../src/modules/live-game-sessions/application/presence-effects.reconciler';
import { MongoosePresenceReconcileTargets } from '../../src/modules/live-game-sessions/infrastructure/mongoose-presence-reconcile-targets';
import {
  GAMEPLAY_RUNTIME_REPOSITORY,
  GameplayRuntimeRepository,
} from '../../src/modules/live-game-sessions/domain/gameplay-runtime.repository';
import { UpdateParticipantPresence } from '../../src/modules/live-game-sessions/application/update-participant-presence.use-case';
import { ParticipantCredentialService } from '../../src/modules/live-game-sessions/application/participant-credential.service';
import {
  PRESENCE_INSTANCE,
  PresenceInstance,
} from '../../src/modules/live-game-sessions/application/presence-instance';

/**
 * Instance-owned presence against real Mongo with several real backend
 * instances (full Nest apps) sharing one replica-set database — the zero-
 * downtime deploy overlap, a crash, a rollback to the legacy release and a
 * roll-forward — plus a real Socket.IO client for the recovery protocol.
 */
const SUITE = 'presence-ownership';
const NOW = new Date();

interface Instance {
  app: INestApplication;
  id: string;
  ownership: PresenceOwnershipService;
  registry: PresenceConnectionRegistry;
  presence: UpdateParticipantPresence;
  sessions: LiveGameSessionRepository;
}

describe('presence instance ownership (multi-instance integration)', () => {
  let database: Connection;
  const open: INestApplication[] = [];

  const boot = async (env: Record<string, string> = {}): Promise<Instance> => {
    const app = await createIntegrationTestApp({
      env: { MONGODB_URI: isolatedTestDatabaseUri(SUITE), ...env },
    });
    for (const key of Object.keys(env)) delete process.env[key];
    open.push(app);
    return {
      app,
      id: app.get<PresenceInstance>(PRESENCE_INSTANCE).instanceId,
      ownership: app.get(PresenceOwnershipService),
      registry: app.get(PresenceConnectionRegistry),
      presence: app.get(UpdateParticipantPresence),
      sessions: app.get<LiveGameSessionRepository>(
        LIVE_GAME_SESSION_REPOSITORY,
      ),
    };
  };
  /** A crash, as far as presence can tell: no release, no more heartbeats. */
  const crash = async (instance: Instance) => {
    await instance.app.close();
    open.splice(open.indexOf(instance.app), 1);
    await leases().updateOne(
      { _id: instance.id as never },
      { $set: { lastSeenAt: new Date(Date.now() - 60_000) } },
    );
  };
  const leases = () => database.collection('backend_instance_leases');
  const rows = () => database.collection('live_session_presence');
  const entriesOf = async (sessionId: string, participantId: string) =>
    ((await rows().findOne({ sessionId, participantId }))?.connections ??
      []) as string[];
  const rnd = () => Math.random().toString(16).slice(2);

  const seed = async (sessions: LiveGameSessionRepository) => {
    const session = LiveGameSession.create({
      controllerActorId: `host-${rnd()}`,
      controllerDisplayName: 'Host',
      teamNames: ['One', 'Two'],
      reconnectTokenHash: 'hash',
      rules: CORE_TIMED_TURNS_MODE,
      now: NOW,
    });
    const teams = session.serialize().teams;
    const players = teams.map((team) =>
      session.enrollParticipant({
        displayName: `Player ${rnd()}`,
        teamId: team.id,
        role: 'team-player',
        joinRequestId: `join-${rnd()}`,
        now: NOW,
      }),
    );
    await sessions.create(session);
    return { sessionId: session.id, players: players.map((p) => p.id) };
  };

  /** Records a socket the way the gateway does: registry first, then presence. */
  const attach = async (
    instance: Instance,
    sessionId: string,
    participantId: string,
    socketId: string,
    requestRecovery: () => void = () => undefined,
  ) => {
    instance.registry.register({
      sessionId,
      participantId,
      socketId,
      requestRecovery,
    });
    const ok = await instance.presence.connected(
      sessionId,
      participantId,
      socketId,
    );
    if (!ok) instance.registry.unregister(socketId, sessionId);
    return ok;
  };
  const detach = async (
    instance: Instance,
    sessionId: string,
    participantId: string,
    socketId: string,
  ) => {
    instance.registry.unregister(socketId, sessionId);
    await instance.presence.disconnected(sessionId, participantId, socketId);
  };
  const runtimesOf = (instance: Instance) =>
    instance.app.get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY);
  /**
   * A challenge waiting for its screens, with these sockets counted as ready:
   * the effect a departed connection owes. Its readiness must be withdrawn, or
   * the challenge could start on a screen that is no longer there.
   */
  const awaitScreens = async (
    instance: Instance,
    sessionId: string,
    socketIds: string[],
  ) => {
    const runtime = GameplayRuntime.create({
      sessionId,
      plugin: CORE_ROUND_RUNTIME_PLUGIN,
      commandId: `create-${rnd()}`,
      actorId: 'host',
      now: NOW,
      expiresAt: new Date(Date.now() + 3_600_000),
    });
    for (const socketId of socketIds) {
      runtime.recordSurfaceReady(
        'shared',
        socketId,
        `ready-${rnd()}`,
        'host',
        NOW,
      );
    }
    await runtimesOf(instance).create(runtime);
  };
  const readySocketsOf = async (instance: Instance, sessionId: string) =>
    (
      (await runtimesOf(instance).findBySessionId(sessionId))!.serialize()
        .presentationReady ?? []
    ).map((entry) => entry.connectionId);

  beforeAll(async () => {
    database = await connectTestDatabase(SUITE);
    await resetTestDatabase(database);
  }, 120_000);

  beforeEach(async () => {
    // Apps closed by an earlier test leave stale-owned entries behind (exactly
    // like a crash); start each scenario from an empty presence table.
    await rows().deleteMany({});
    await leases().deleteMany({});
  });

  afterEach(async () => {
    while (open.length) await open.pop()!.close();
  });

  afterAll(async () => {
    await resetTestDatabase(database);
    await database?.close();
  });

  it('deploy overlap: a new instance wipes nothing and neither sweeps the other', async () => {
    const a = await boot();
    const { sessionId, players } = await seed(a.sessions);
    await attach(a, sessionId, players[0], 'sock-a1');

    const b = await boot();
    expect(b.id).not.toBe(a.id);
    expect(await entriesOf(sessionId, players[0])).toEqual([`${a.id}:sock-a1`]);
    await attach(b, sessionId, players[1], 'sock-b1');

    for (let i = 0; i < 4; i += 1) {
      await a.ownership.tick();
      await b.ownership.tick();
    }
    expect(await entriesOf(sessionId, players[0])).toEqual([`${a.id}:sock-a1`]);
    expect(await entriesOf(sessionId, players[1])).toEqual([`${b.id}:sock-b1`]);
    expect(a.ownership.lastTick?.stepFailures).toEqual([]);
    expect(b.ownership.lastTick?.stepFailures).toEqual([]);
  }, 120_000);

  it("crash: the survivor sweeps exactly the dead owner's entries and recovers effects after a partial failure", async () => {
    const a = await boot();
    const b = await boot();
    const { sessionId, players } = await seed(b.sessions);
    await attach(a, sessionId, players[0], 'sock-a1');
    await attach(b, sessionId, players[1], 'sock-b1');
    await awaitScreens(b, sessionId, ['sock-a1', 'sock-b1']);

    await crash(a);
    // The reconciliation after the sweep fails once (a lost revision race or a
    // database error) — the crash-between-pull-and-effects shape.
    const save = jest
      .spyOn(runtimesOf(b), 'save')
      .mockRejectedValueOnce(new Error('transient'));

    const first = await b.ownership.tick();
    expect(first.removed).toBe(0); // one stale observation is not proof
    expect(await readySocketsOf(b, sessionId)).toEqual(['sock-a1', 'sock-b1']);
    const second = await b.ownership.tick();
    expect(second.deadOwners).toEqual([a.id]);
    expect(second.removed).toBe(1);
    expect(await entriesOf(sessionId, players[0])).toEqual([]);
    expect(await entriesOf(sessionId, players[1])).toEqual([`${b.id}:sock-b1`]);
    expect(save).toHaveBeenCalledTimes(1); // the effect ran, and failed
    expect(await readySocketsOf(b, sessionId)).toEqual(['sock-a1', 'sock-b1']);

    // Retry uses the production backoff. Advance the injectable ownership
    // clock deterministically instead of depending on how fast this host runs.
    const retryAt = b.ownership.now() + b.ownership.options.retryBaseMs;
    b.ownership.now = () => retryAt;
    await b.ownership.tick(); // backoff elapsed: retried from persisted state
    // Only the dead owner's screen stops counting; the survivor's still does.
    expect(await readySocketsOf(b, sessionId)).toEqual(['sock-b1']);
    save.mockRestore();
  }, 120_000);

  it('backstop: readiness whose withdrawal was lost with its process is still withdrawn', async () => {
    const b = await boot();
    const { sessionId } = await seed(b.sessions);
    await awaitScreens(b, sessionId, ['sock-gone']);
    // Nobody is connected and nothing is dirty in memory: the effect was owed
    // by a process that no longer exists.
    for (let i = 0; i < 3; i += 1) await b.ownership.tick();
    expect(await readySocketsOf(b, sessionId)).toEqual([]);
  }, 120_000);

  it('two-device limit: preserved across instances; only provably dead slots are reclaimed', async () => {
    const a = await boot();
    const b = await boot();
    const { sessionId, players } = await seed(a.sessions);
    const p = players[0];
    expect(await attach(a, sessionId, p, 'phone')).toBe(true);
    expect(await attach(b, sessionId, p, 'tablet')).toBe(true);
    // Two live owners: a third device is refused, wherever it connects.
    expect(await attach(b, sessionId, p, 'laptop')).toBe(false);
    expect(await attach(a, sessionId, p, 'laptop')).toBe(false);
    expect(await entriesOf(sessionId, p)).toHaveLength(2);

    // A late (not yet dead) lease is not enough to displace a device.
    await leases().updateOne(
      { _id: a.id as never },
      { $set: { lastSeenAt: new Date(Date.now() - 20_000) } },
    );
    expect(await attach(b, sessionId, p, 'laptop')).toBe(false);

    // Once its owner is provably dead, the slot is freed on demand.
    await crash(a);
    expect(await attach(b, sessionId, p, 'laptop')).toBe(true);
    expect((await entriesOf(sessionId, p)).sort()).toEqual(
      [`${b.id}:laptop`, `${b.id}:tablet`].sort(),
    );
  }, 120_000);

  it('rollback and roll-forward: legacy reset, recovery, limit, ghost purge once, redeploy never re-purges', async () => {
    const commit = `commit-${rnd()}`;
    const nonce = `nonce-${rnd()}`;
    const b = await boot();
    const { sessionId, players } = await seed(b.sessions);
    const [solo, duo] = players;
    const recoveries: string[] = [];
    const ask = (id: string) => () => recoveries.push(id);
    await attach(b, sessionId, solo, 'solo-1', ask('solo-1'));
    await attach(b, sessionId, duo, 'duo-1', ask('duo-1'));
    await attach(b, sessionId, duo, 'duo-2', ask('duo-2'));

    // ROLLBACK: the legacy release boots and runs its global reset...
    await rows().updateMany({}, { $set: { connections: [] } });
    // ...and one of duo's devices moves to it, writing a bare socket id.
    await detach(b, sessionId, duo, 'duo-2');
    await rows().updateOne(
      { sessionId, participantId: duo },
      { $addToSet: { connections: 'legacy-sock' } },
    );

    // The new instance notices its live sockets lost their entries and asks
    // each to reconnect (after the grace period), once.
    const realNow = b.ownership.now;
    b.ownership.now = () => realNow() + 11_000;
    await b.ownership.tick();
    await b.ownership.tick();
    expect(recoveries.sort()).toEqual(['duo-1', 'solo-1']);
    // Each recovers with a new connection.
    await detach(b, sessionId, solo, 'solo-1');
    await detach(b, sessionId, duo, 'duo-1');
    expect(await attach(b, sessionId, solo, 'solo-2')).toBe(true);
    expect(await attach(b, sessionId, duo, 'duo-3')).toBe(true);
    // Never more than two devices, legacy entries included.
    expect((await entriesOf(sessionId, duo)).sort()).toEqual(
      [`${b.id}:duo-3`, 'legacy-sock'].sort(),
    );
    expect(await attach(b, sessionId, duo, 'duo-4')).toBe(false);
    // Legacy entries are never swept as dead owners.
    for (let i = 0; i < 3; i += 1) await b.ownership.tick();
    expect(await entriesOf(sessionId, duo)).toContain('legacy-sock');

    // ROLL FORWARD: the legacy instance is gone (its entry is now a ghost) and
    // the operator arms the one-time purge for this exact commit.
    const c = await boot({
      RENDER_GIT_COMMIT: commit,
      PRESENCE_LEGACY_PURGE: `${commit}:${nonce}`,
    });
    c.ownership.options.legacyPurgeMinUptimeMs = 0;
    c.ownership.options.legacyFreezeMs = 0;
    await c.ownership.tick(); // baseline
    await c.ownership.tick(); // unchanged → claim and purge
    expect(await entriesOf(sessionId, duo)).toEqual([`${b.id}:duo-3`]);
    expect(await entriesOf(sessionId, solo)).toEqual([`${b.id}:solo-2`]);
    expect(
      await leases().findOne({ _id: `legacy-purge:${nonce}` as never }),
    ).toMatchObject({ kind: 'legacy-purge', commit, consumedBy: c.id });
    // The device that was on the legacy instance reconnects to the new one.
    expect(await attach(c, sessionId, duo, 'duo-back')).toBe(true);

    // A second rollback and a redeploy of the same commit with the same
    // setting: the consumed nonce means it never purges again.
    await rows().updateOne(
      { sessionId, participantId: solo },
      { $addToSet: { connections: 'legacy-again' } },
    );
    const d = await boot({
      RENDER_GIT_COMMIT: commit,
      PRESENCE_LEGACY_PURGE: `${commit}:${nonce}`,
    });
    d.ownership.options.legacyPurgeMinUptimeMs = 0;
    d.ownership.options.legacyFreezeMs = 0;
    for (let i = 0; i < 3; i += 1) await d.ownership.tick();
    expect(await entriesOf(sessionId, solo)).toContain('legacy-again');
  }, 180_000);

  it('legacy purge never strips a live legacy instance whose players are stable but heartbeating (failed or slow deploy)', async () => {
    // The hazard: the purge is armed for a deploy that never takes traffic
    // (health check failing) or is slow to, while the legacy release keeps
    // serving. Mid-game, its players neither join nor leave, so the legacy
    // entry set is unchanged for minutes — but each player's heartbeat still
    // advances its row's `lastSeenAt`, which is the legacy release's only
    // other write. That must count as legacy activity.
    const commit = `commit-${rnd()}`;
    const c = await boot({
      RENDER_GIT_COMMIT: commit,
      PRESENCE_LEGACY_PURGE: `${commit}:nonce-${rnd()}`,
    });
    const { sessionId, players } = await seed(c.sessions);
    await rows().insertMany(
      players.map((participantId, i) => ({
        sessionId,
        participantId,
        connections: [`legacy-live-${i}`],
        lastSeenAt: new Date(),
      })),
    );
    c.ownership.options.legacyPurgeMinUptimeMs = 0;
    const realNow = c.ownership.now;
    let offset = 0;
    c.ownership.now = () => realNow() + offset;
    const legacyHeartbeat = () =>
      rows().updateMany(
        { sessionId },
        { $set: { lastSeenAt: new Date(Date.now() + offset) } },
      );

    await c.ownership.tick(); // baseline
    for (let i = 0; i < 4; i += 1) {
      offset += 60_000; // the legacy heartbeat cadence
      await legacyHeartbeat();
      await c.ownership.tick();
    }
    // Four minutes with an unchanged entry set, beyond the 180s freeze window.
    for (const participantId of players) {
      expect(await entriesOf(sessionId, participantId)).toHaveLength(1);
    }

    // The legacy instance is retired: heartbeats stop, and only then does the
    // freeze window run out.
    offset += 60_000;
    await c.ownership.tick(); // last observed heartbeat → new baseline
    offset += 181_000;
    await c.ownership.tick();
    for (const participantId of players) {
      expect(await entriesOf(sessionId, participantId)).toEqual([]);
    }
  }, 120_000);

  it('real Socket.IO client: foreign removal → recovery event → new connection restores presence and snapshot', async () => {
    const b = await boot();
    const { sessionId, players } = await seed(b.sessions);
    const participantId = players[0];
    const session = (await b.sessions.findById(sessionId))!.serialize();
    const credentialVersion = session.participants.find(
      (candidate) => candidate.id === participantId,
    )!.credentialVersion;
    const { credential } = await b.app.get(ParticipantCredentialService).issue({
      sessionId,
      participantId,
      role: 'team-player',
      credentialVersion,
    });
    const url = `${await b.app.getUrl()}/live-game-sessions`.replace(
      '[::1]',
      '127.0.0.1',
    );
    const sockets: ClientSocket[] = [];
    const disconnects: Promise<unknown>[] = [];
    let bothDisconnectsStarted!: () => void;
    const started = new Promise<void>((resolve) => {
      bothDisconnectsStarted = resolve;
    });
    const presence = b.app.get(UpdateParticipantPresence);
    const originalDisconnect = presence.disconnected.bind(presence);
    const disconnectSpy = jest
      .spyOn(presence, 'disconnected')
      .mockImplementation((...args) => {
        const work = originalDisconnect(...args);
        disconnects.push(work);
        if (disconnects.length === 2) bothDisconnectsStarted();
        return work;
      });
    const connect = async () => {
      const socket = connectClient(url, {
        auth: { token: credential },
        transports: ['websocket'],
        reconnection: false,
      });
      sockets.push(socket);
      await new Promise<void>((resolve, reject) => {
        socket.once('connect', () => resolve());
        socket.once('connect_error', reject);
      });
      return socket;
    };
    const subscribe = (socket: ClientSocket) =>
      new Promise<{ snapshot: unknown; ack: unknown }>((resolve) => {
        let snapshot: unknown;
        socket.once('live-session:snapshot', (s: unknown) => (snapshot = s));
        socket.emit(
          'live-session:participant-subscribe',
          { sessionId },
          (ack: unknown) => resolve({ snapshot, ack }),
        );
      });

    try {
      const first = await connect();
      const firstId = first.id!;
      const subscribed = await subscribe(first);
      expect(subscribed.snapshot).toBeTruthy();
      expect(await entriesOf(sessionId, participantId)).toEqual([
        `${b.id}:${firstId}`,
      ]);

      // Foreign removal: e.g. a rollback reset, or a false expiry elsewhere.
      const recovery = new Promise<{ sessionId: string }>((resolve) =>
        first.once('live-session:presence-recovery', resolve),
      );
      await rows().updateMany({}, { $set: { connections: [] } });
      const realNow = b.ownership.now;
      b.ownership.now = () => realNow() + 11_000;
      const stats = await b.ownership.tick();
      expect(stats.recoveriesRequested).toBe(1);
      expect(await recovery).toEqual({ sessionId });

      // The client's recovery: a new connection that re-subscribes.
      first.disconnect();
      const second = await connect();
      expect(second.id).not.toBe(firstId);
      const resubscribed = await subscribe(second);
      expect(resubscribed.snapshot).toMatchObject({ sessionId });
      expect(await entriesOf(sessionId, participantId)).toEqual([
        `${b.id}:${second.id}`,
      ]);
      const participant = (await b.sessions.findById(sessionId))!
        .serialize()
        .participants.find((candidate) => candidate.id === participantId)!;
      expect(participant.connected).toBe(true);
      expect(participant.connectedDeviceCount).toBe(1);

      // Fallback for a client that ignores the event: the transport is closed,
      // which removes it from presence while remaining auto-recoverable for an
      // old client whose manager has normal reconnection enabled.
      const reason = new Promise<string>((resolve) =>
        second.once('disconnect', resolve),
      );
      await rows().updateMany({}, { $set: { connections: [] } });
      b.ownership.now = () => realNow() + 30_000;
      await b.ownership.tick();
      expect(await reason).toBe('transport close');
    } finally {
      for (const socket of sockets) socket.disconnect();
      await started;
      await Promise.all(disconnects);
      disconnectSpy.mockRestore();
    }
  }, 120_000);

  /** A persisted runtime document, written raw, as history left it. */
  const rawRuntime = (input: {
    sessionId: string;
    status?: string;
    expired?: boolean;
    createdAt?: Date;
    modeKey?: string;
    revision?: number;
  }) => {
    const createdAt = input.createdAt ?? new Date(Date.now() - 3_600_000);
    const expiresAt = new Date(
      Date.now() + (input.expired ? -3_600_000 : 3_600_000),
    );
    const runtimeId = `rt-${rnd()}`;
    const modeKey = input.modeKey ?? 'retired-legacy-mode';
    return {
      runtimeId,
      sessionId: input.sessionId,
      modeKey,
      modeVersion: 1,
      status: input.status ?? 'active',
      revision: input.revision ?? 3,
      createdAt,
      expiresAt,
      state: {
        id: runtimeId,
        sessionId: input.sessionId,
        modeKey,
        modeVersion: 1,
        stateSchemaVersion: 1,
        status: input.status ?? 'active',
        revision: input.revision ?? 3,
        runtimeState: {},
        completedRounds: [],
        transitions: [],
        events: [],
        processedCommandIds: [],
        createdAt,
        expiresAt,
      },
    };
  };
  const runtimesCollection = () => database.collection('gameplay_runtimes');

  it('backstop targets: only the newest runtime of each playable session', async () => {
    const b = await boot();
    await runtimesCollection().deleteMany({});
    const older = new Date(Date.now() - 7_200_000);
    await runtimesCollection().insertMany([
      rawRuntime({ sessionId: 'playable' }),
      rawRuntime({ sessionId: 'expired', expired: true }),
      rawRuntime({ sessionId: 'finished', status: 'completed' }),
      // History: an older live runtime under a newer finished one.
      rawRuntime({ sessionId: 'history', createdAt: older }),
      rawRuntime({ sessionId: 'history', status: 'cancelled' }),
      // A newer live runtime replaces an older finished one.
      rawRuntime({
        sessionId: 'relaunched',
        status: 'completed',
        createdAt: older,
      }),
      rawRuntime({ sessionId: 'relaunched', revision: 9 }),
    ]);
    const targets = b.app.get(MongoosePresenceReconcileTargets);
    const playable = await targets.playable(new Date());
    expect(playable.map((fp) => fp.sessionId).sort()).toEqual([
      'playable',
      'relaunched',
    ]);
    expect(playable.find((fp) => fp.sessionId === 'relaunched')?.revision).toBe(
      9,
    );
    // Deadline recovery excludes expired runtimes too.
    const shared = await b.app
      .get<GameplayRuntimeRepository>(GAMEPLAY_RUNTIME_REPOSITORY)
      .findSessionIdsWithLiveRuntimes();
    expect(shared.sort()).toEqual(['playable', 'relaunched']);
    // Fingerprints follow the newest runtime whatever its status.
    const [history] = await targets.fingerprints(['history']);
    expect(history.sessionId).toBe('history');
    await runtimesCollection().deleteMany({});
  }, 120_000);

  it('leaves a registered RYO runtime with missing team actions unchanged', async () => {
    const b = await boot();
    await runtimesCollection().deleteMany({});
    const broken = rawRuntime({
      sessionId: 'broken-ryo',
      modeKey: 'read-your-opponent',
    });
    broken.state.runtimeState = {
      itemsJson: JSON.stringify([{}, {}, {}]),
      teamIdsJson: JSON.stringify(['team-a', 'team-b']),
      startingTeamId: 'team-a',
    };
    await runtimesCollection().insertOne(broken);
    const repository = b.app.get<GameplayRuntimeRepository>(
      GAMEPLAY_RUNTIME_REPOSITORY,
    );
    const before = await runtimesCollection().findOne({
      runtimeId: broken.runtimeId,
    });
    await expect(
      repository.findBySessionId('broken-ryo'),
    ).rejects.toMatchObject({
      code: 'INVALID_TEAM_ACTION_STATE',
    });
    const after = await runtimesCollection().findOne({
      runtimeId: broken.runtimeId,
    });
    expect(after).toEqual(before);
    await runtimesCollection().deleteMany({});
  }, 120_000);

  it('workload: ~50 abandoned runtimes and 6 unrestorable ones, before vs after', async () => {
    const b = await boot();
    await runtimesCollection().deleteMany({});
    const abandoned = Array.from({ length: 50 }, (_, i) =>
      rawRuntime({ sessionId: `abandoned-${i}`, expired: true }),
    );
    // Unrestorable and still unexpired: their plugin is not registered, so
    // every restore fails deterministically, like production's six.
    const broken = Array.from({ length: 6 }, (_, i) =>
      rawRuntime({ sessionId: `broken-${i}` }),
    );
    await runtimesCollection().insertMany([...abandoned, ...broken]);

    // BEFORE: the previous backstop reconciled every non-terminal runtime on
    // every pass, through the shared query, with no quarantine.
    const reconciler = b.app.get(PresenceEffectsReconciler);
    const legacySelection = (
      await runtimesCollection()
        .aggregate<{ _id: string }>([
          { $sort: { sessionId: 1, createdAt: -1 } },
          { $group: { _id: '$sessionId', status: { $first: '$status' } } },
          { $match: { status: { $nin: ['completed', 'cancelled'] } } },
        ])
        .toArray()
    ).map((row) => row._id);
    const beforeStarted = Date.now();
    let cursor = 0;
    await Promise.all(
      Array.from({ length: 8 }, async () => {
        while (cursor < legacySelection.length) {
          await reconciler.forSession(legacySelection[cursor++]);
        }
      }),
    );
    const beforePassMs = Date.now() - beforeStarted;

    // AFTER: the presence backstop only sees playable sessions, quarantines
    // the unrestorable ones once, and then has nothing left to do.
    const ticks: Array<{
      ms: number;
      reconciled: number;
      quarantined: number;
    }> = [];
    for (let pass = 0; pass < 3; pass += 1) {
      for (let i = 0; i < b.ownership.options.fullReconcileEveryTicks; i += 1) {
        const stats = await b.ownership.tick();
        if (stats.sessionsReconciled || i === 2) {
          ticks.push({
            ms: stats.durationMs,
            reconciled: stats.sessionsReconciled,
            quarantined: stats.quarantineSize,
          });
        }
      }
    }
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify({
        reconcileWorkload: {
          before: {
            sessionsPerBackstop: legacySelection.length,
            passMs: beforePassMs,
          },
          after: { backstopTicks: ticks },
        },
      }),
    );
    expect(legacySelection).toHaveLength(56);
    expect(ticks[0].reconciled).toBe(6);
    expect(ticks[0].quarantined).toBe(6);
    // Every later backstop: nothing reconciled, the six stay quarantined.
    for (const later of ticks.slice(1)) {
      expect(later.reconciled).toBe(0);
      expect(later.quarantined).toBe(6);
    }
    expect(Math.max(...ticks.map((t) => t.ms))).toBeLessThan(2_500);
    await runtimesCollection().deleteMany({});
  }, 180_000);

  it('two instances reconciling the same unrestorable sessions concurrently stay independent and quiet', async () => {
    const a = await boot();
    const b = await boot();
    await runtimesCollection().deleteMany({});
    await runtimesCollection().insertMany(
      Array.from({ length: 4 }, (_, i) => rawRuntime({ sessionId: `c-${i}` })),
    );
    const backstopBoth = () =>
      Promise.all(
        [a, b].map(async (instance) => {
          for (
            let i = 0;
            i < instance.ownership.options.fullReconcileEveryTicks;
            i += 1
          ) {
            await instance.ownership.tick();
          }
        }),
      );
    await backstopBoth();
    expect(a.ownership.lastTick).toMatchObject({
      quarantineSize: 4,
      stepFailures: [],
    });
    expect(b.ownership.lastTick).toMatchObject({
      quarantineSize: 4,
      stepFailures: [],
    });
    await backstopBoth();
    expect(a.ownership.lastTick?.sessionsReconciled).toBe(0);
    expect(b.ownership.lastTick?.sessionsReconciled).toBe(0);
    await runtimesCollection().deleteMany({});
  }, 120_000);

  it('workload: the 5-second tick, measured', async () => {
    const b = await boot();
    const owners = Array.from({ length: 4 }, (_, i) => `peer-${i}-${rnd()}`);
    await leases().insertMany(
      owners.map((owner) => ({
        _id: owner as never,
        kind: 'instance',
        protocol: 2,
        lastSeenAt: new Date(),
      })),
    );
    const SESSIONS = 500;
    const PER_SESSION = 8;
    const docs = [];
    for (let s = 0; s < SESSIONS; s += 1) {
      for (let p = 0; p < PER_SESSION; p += 1) {
        docs.push({
          sessionId: `load-${s}`,
          participantId: `p-${p}`,
          connections: [`${owners[(s + p) % owners.length]}:sock-${s}-${p}`],
        });
      }
    }
    await rows().insertMany(docs);
    const refresh = () =>
      leases().updateMany(
        { _id: { $in: owners as never[] } },
        { $currentDate: { lastSeenAt: true } },
      );

    const steady: number[] = [];
    for (let i = 0; i < 6; i += 1) {
      await refresh();
      const started = Date.now();
      const stats = await b.ownership.tick();
      steady.push(Date.now() - started);
      expect(stats.entriesScanned).toBeGreaterThanOrEqual(
        SESSIONS * PER_SESSION,
      );
      expect(stats.removed).toBe(0);
    }

    // One of four peers dies: a quarter of all entries swept in one tick, and
    // every touched session reconciled.
    await leases().updateOne(
      { _id: owners[0] as never },
      { $set: { lastSeenAt: new Date(Date.now() - 60_000) } },
    );
    const refreshOthers = () =>
      leases().updateMany(
        { _id: { $in: owners.slice(1) as never[] } },
        { $currentDate: { lastSeenAt: true } },
      );
    await refreshOthers();
    await b.ownership.tick();
    await refreshOthers();
    const sweepStarted = Date.now();
    const sweep = await b.ownership.tick();
    const sweepMs = Date.now() - sweepStarted;
    expect(sweep.removed).toBe((SESSIONS * PER_SESSION) / owners.length);
    expect(sweep.sessionsReconciled).toBeLessThanOrEqual(
      b.ownership.options.reconcileBudget,
    );
    // The backlog drains over the following ticks.
    const drain: number[] = [];
    let backlog = sweep.reconcileBacklog;
    while (backlog > 0 && drain.length < 10) {
      await refreshOthers();
      const started = Date.now();
      const next = await b.ownership.tick();
      drain.push(Date.now() - started);
      backlog = next.reconcileBacklog;
    }
    expect(backlog).toBe(0);

    const sorted = [...steady].sort((x, y) => x - y);
    // eslint-disable-next-line no-console
    console.log(
      JSON.stringify({
        workload: {
          entries: SESSIONS * PER_SESSION,
          sessions: SESSIONS,
          owners: owners.length + 1,
          steadyTickMs: { min: sorted[0], median: sorted[3], max: sorted[5] },
          sweep: {
            ms: sweepMs,
            removed: sweep.removed,
            sessionsReconciled: sweep.sessionsReconciled,
            backlogAfter: sweep.reconcileBacklog,
          },
          drainTicksMs: drain,
        },
      }),
    );
    // A tick must comfortably fit its own 5-second interval.
    expect(sorted[5]).toBeLessThan(2_500);
    expect(Math.max(sweepMs, ...drain)).toBeLessThan(5_000);
  }, 180_000);
});
