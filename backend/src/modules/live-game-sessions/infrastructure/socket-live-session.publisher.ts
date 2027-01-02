import { Injectable } from '@nestjs/common';
import { Namespace } from 'socket.io';
import { LiveGameSessionSnapshot } from '../application/live-game-session.snapshot';
import { LiveSessionTransitionPublisher } from '../application/live-session-transition.publisher';

@Injectable()
export class SocketLiveSessionPublisher implements LiveSessionTransitionPublisher {
  private namespace?: Namespace;
  private readonly watchers: ((event: string, sessionId: string) => void)[] =
    [];

  attach(namespace: Namespace): void {
    this.namespace = namespace;
  }

  /** Told of every change of a session, after its phones are. */
  watch(watcher: (event: string, sessionId: string) => void): void {
    this.watchers.push(watcher);
  }

  publish(event: string, snapshot: LiveGameSessionSnapshot): void {
    const room = `live-session:${snapshot.sessionId}`;
    this.namespace?.to(room).emit(event, {
      sessionId: snapshot.sessionId,
      revision: snapshot.revision,
    });
    for (const watcher of this.watchers) watcher(event, snapshot.sessionId);
  }

  publishEvent(
    sessionId: string,
    event: string,
    payload: Record<string, unknown>,
  ): void {
    this.namespace?.to(`live-session:${sessionId}`).emit(event, payload);
  }
}
