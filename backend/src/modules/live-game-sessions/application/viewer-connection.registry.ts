import { Injectable } from '@nestjs/common';
import { VIEWER_LIMIT_PER_ROOM } from '../domain/live-session-viewer-link';

/** Why a copy was closed by the server; the page says which. */
export type ViewerClosedReason = 'off' | 'replaced';

export interface ViewerConnection {
  socketId: string;
  close(reason: ViewerClosedReason): void;
}

/**
 * The copies of the TV open right now, by room and by browser tab.
 *
 * Held in memory beside the sockets themselves: a restart drops both together.
 * A copy is never a participant and has no presence entry.
 */
@Injectable()
export class ViewerConnectionRegistry {
  private readonly rooms = new Map<string, Map<string, ViewerConnection>>();

  /**
   * Takes a place in the room, or answers `false` when it is full. The same tab
   * coming back takes its own old place, and the connection it left is closed.
   */
  claim(
    sessionId: string,
    copyId: string,
    connection: ViewerConnection,
  ): boolean {
    const room = this.rooms.get(sessionId) ?? new Map();
    const previous = room.get(copyId);
    if (!previous && room.size >= VIEWER_LIMIT_PER_ROOM) return false;
    room.set(copyId, connection);
    this.rooms.set(sessionId, room);
    if (previous && previous.socketId !== connection.socketId) {
      previous.close('replaced');
    }
    return true;
  }

  /** Only the connection that holds the place gives it up. */
  release(sessionId: string, copyId: string, socketId: string): void {
    const room = this.rooms.get(sessionId);
    if (room?.get(copyId)?.socketId !== socketId) return;
    room.delete(copyId);
    if (room.size === 0) this.rooms.delete(sessionId);
  }

  closeAll(sessionId: string): void {
    const room = this.rooms.get(sessionId);
    this.rooms.delete(sessionId);
    for (const connection of room?.values() ?? []) connection.close('off');
  }
}
