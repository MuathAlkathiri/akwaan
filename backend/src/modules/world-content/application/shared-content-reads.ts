import { contentVersion } from '../persistence/content-changes';

/**
 * How long an answer about content may be shared. Changes made by this server
 * drop it at once; this bounds the others: a script, or the old server while a
 * new one starts.
 */
export const SHARED_CONTENT_MS = 30_000;

/**
 * One read for everybody who asks the same thing about content, in place of
 * one each. Only for what is the same for every player, and never for what a
 * launch plays: a launch reads what is true at that moment.
 */
export class SharedContentReads<T> {
  private readonly answers = new Map<
    string,
    { answer: Promise<T>; version: number; until: number }
  >();

  get(key: string, read: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const version = contentVersion();
    for (const [known, { version: readAt, until }] of this.answers) {
      if (readAt !== version || until <= now) this.answers.delete(known);
    }
    const shared = this.answers.get(key);
    if (shared) return shared.answer;
    const entry = { answer: read(), version, until: now + SHARED_CONTENT_MS };
    this.answers.set(key, entry);
    entry.answer.catch(() => {
      if (this.answers.get(key) === entry) this.answers.delete(key);
    });
    return entry.answer;
  }
}
