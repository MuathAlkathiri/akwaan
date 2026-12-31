import { IoAdapter } from '@nestjs/platform-socket.io';
import type { MessageMappingProperties } from '@nestjs/websockets';
import { type Observable, Subscription } from 'rxjs';
import type { Socket } from 'socket.io';

/**
 * Nest's `IoAdapter` with a much smaller cost for each connected client.
 *
 * Nest's builds a chain of observables for every message of every client and
 * keeps it while the client stays: most of what a waiting phone cost. This one
 * keeps one plain listener for each message, and subscribes only to the answer
 * of a message that has arrived. What handlers and clients see is the same:
 * the tests run on both adapters.
 *
 * `bindMessageHandlers` replaces the one of `@nestjs/platform-socket.io`
 * 10.4.22. Compare the two when that package is upgraded.
 */
export class LightIoAdapter extends IoAdapter {
  override bindMessageHandlers(
    socket: Socket,
    handlers: MessageMappingProperties[],
    transform: (data: unknown) => Observable<unknown>,
  ): void {
    // The answers still on their way. Each leaves by itself when it is done.
    const answering = new Subscription();
    // Before Nest's own listener, so they are closed before `handleDisconnect` runs.
    socket.once('disconnect', () => answering.unsubscribe());

    for (const { message, callback } of handlers) {
      socket.on(message, (...received: unknown[]) => {
        if (answering.closed) return;
        // One value comes as itself and several as a list, as `fromEvent` has it.
        const { data, ack } = this.mapPayload(
          received.length > 1 ? received : received[0],
        );
        answering.add(
          transform(callback(data, ack)).subscribe((response) => {
            if (response === undefined || response === null) return;
            const named = response as { event?: string; data?: unknown };
            if (named.event) socket.emit(named.event, named.data);
            else ack?.(response);
          }),
        );
      });
    }
  }
}
