import { randomUUID } from 'crypto';
import { LiveGameSessionRepository } from '../../live-game-sessions/domain/live-game-session.repository';

/** The team clock a paused challenge stopped, so resuming restarts that one. */
export interface SuspendedSessionClock {
  teamId: string;
  /** How long after the pause the clock was due to start burning, if later. */
  startsInMs: number;
}

/**
 * Stops the session's running team clock while a challenge waits on the board.
 *
 * Only القنبلة keeps its time on the session clock; every other mechanic keeps
 * it in runtime state, which suspension already freezes. The turn itself stays
 * with its team — resuming hands the same team the same remaining time.
 */
export async function suspendSessionClock(input: {
  sessions: LiveGameSessionRepository;
  sessionId: string;
  now: Date;
}): Promise<SuspendedSessionClock | undefined> {
  const session = await input.sessions.findById(input.sessionId);
  if (!session) return undefined;
  const state = session.serialize();
  if (state.status !== 'active' || !state.activeTeamId) return undefined;
  const team = state.teams.find(
    (candidate) => candidate.id === state.activeTeamId,
  );
  if (!team?.clock.running) return undefined;
  const startedAt = team.clock.startedAt
    ? new Date(team.clock.startedAt).getTime()
    : input.now.getTime();
  const expectedRevision = session.revision;
  session.pauseTurn(input.now);
  session.completeCommand(randomUUID(), input.now);
  await input.sessions.save(session, expectedRevision);
  return {
    teamId: state.activeTeamId,
    startsInMs: Math.max(0, startedAt - input.now.getTime()),
  };
}

/** Restarts the clock {@link suspendSessionClock} stopped, if it is still that turn. */
export async function resumeSessionClock(input: {
  sessions: LiveGameSessionRepository;
  sessionId: string;
  now: Date;
  clock?: SuspendedSessionClock;
}): Promise<void> {
  if (!input.clock) return;
  const session = await input.sessions.findById(input.sessionId);
  if (!session) return;
  const state = session.serialize();
  if (state.status !== 'active' || state.activeTeamId !== input.clock.teamId) {
    return;
  }
  const team = state.teams.find(
    (candidate) => candidate.id === input.clock?.teamId,
  );
  if (!team || team.clock.running) return;
  const expectedRevision = session.revision;
  session.resumeTurn(
    input.now,
    new Date(input.now.getTime() + input.clock.startsInMs),
  );
  session.completeCommand(randomUUID(), input.now);
  await input.sessions.save(session, expectedRevision);
}
