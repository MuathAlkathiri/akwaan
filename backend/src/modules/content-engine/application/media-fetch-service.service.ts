import { createHash } from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { MEDIA_FETCH_TOKEN_PREFIX } from '../domain/media-fetch-actor';
import { EngineCandidateDocument } from '../schemas/engine-candidate.schema';
import {
  EngineMediaFetchLinkDocument,
  MEDIA_FETCH_LINK_ID,
} from '../schemas/engine-media-fetch-link.schema';

/**
 * The service asks every minute, but one long recording or a voice clip keeps
 * it busy for minutes; after this long it is not busy, it is gone.
 */
const SILENT_AFTER_MS = 15 * 60_000;
const WRITE_EVERY_MS = 60_000;

export type MediaFetchServiceState =
  /** No machine is linked to this server. */
  | 'not-linked'
  /** Linked, and has not come yet. */
  | 'never-seen'
  | 'ok'
  /** It came before and stopped. */
  | 'silent'
  /** It is coming, and it is turned away. */
  | 'refused';

export interface MediaFetchServiceStatus {
  state: MediaFetchServiceState;
  linked: boolean;
  linkedAt: Date | null;
  lastSeenAt: Date | null;
  /** Questions whose clip is waiting for the service. */
  waiting: number;
}

/**
 * The link between this server and the owner's machine, which fetches what
 * YouTube refuses this host. The token opens only the routes behind
 * `MediaFetchGuard`, has no expiry, and stops the moment it is revoked.
 */
@Injectable()
export class MediaFetchServiceService {
  private readonly logger = new Logger(MediaFetchServiceService.name);
  private readonly written = new Map<string, number>();

  /** Replaced in tests. */
  now: () => Date = () => new Date();

  constructor(
    @InjectModel(EngineMediaFetchLinkDocument.name)
    private readonly links: Model<EngineMediaFetchLinkDocument>,
    @InjectModel(EngineCandidateDocument.name)
    private readonly candidates: Model<EngineCandidateDocument>,
  ) {}

  private read() {
    return this.links
      .findById(MEDIA_FETCH_LINK_ID)
      .lean<EngineMediaFetchLinkDocument>()
      .exec();
  }

  private async save(
    fields: Partial<EngineMediaFetchLinkDocument>,
  ): Promise<void> {
    await this.links
      .updateOne(
        { _id: MEDIA_FETCH_LINK_ID },
        { $set: fields },
        { upsert: true },
      )
      .exec();
  }

  async accepts(token: string): Promise<boolean> {
    if (!token.startsWith(MEDIA_FETCH_TOKEN_PREFIX)) return false;
    const link = await this.read();
    return (
      Boolean(link?.codeSha256) &&
      link!.codeSha256 === createHash('sha256').update(token).digest('hex')
    );
  }

  /** Links one machine by the SHA-256 it printed; the one before it stops. */
  async link(
    codeSha256: string,
    actorId: string,
  ): Promise<MediaFetchServiceStatus> {
    await this.save({
      codeSha256,
      linkedAt: this.now(),
      linkedBy: actorId,
      revokedAt: null,
      revokedBy: null,
      lastSeenAt: null,
      lastRefusedAt: null,
    });
    this.written.clear();
    return this.status();
  }

  async revoke(actorId: string): Promise<MediaFetchServiceStatus> {
    await this.save({
      codeSha256: null,
      revokedAt: this.now(),
      revokedBy: actorId,
      lastSeenAt: null,
      lastRefusedAt: null,
    });
    this.written.clear();
    return this.status();
  }

  seen(): Promise<void> {
    return this.mark('lastSeenAt');
  }

  refused(): Promise<void> {
    return this.mark('lastRefusedAt');
  }

  /** A write a minute is enough, and a failed one must not stop the work. */
  private async mark(field: 'lastSeenAt' | 'lastRefusedAt'): Promise<void> {
    const now = this.now();
    if (now.getTime() - (this.written.get(field) ?? 0) < WRITE_EVERY_MS) return;
    this.written.set(field, now.getTime());
    try {
      await this.save({ [field]: now });
    } catch (error) {
      this.logger.warn(
        `media fetch check-in not written: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  async status(): Promise<MediaFetchServiceStatus> {
    const [link, waiting] = await Promise.all([
      this.read(),
      this.candidates
        .countDocuments({
          'mediaPlan.pendingFetch.downloadUrl': { $exists: true },
          publishedContentItemId: null,
          reviewStatus: { $nin: ['approved', 'rejected'] },
        })
        .exec(),
    ]);
    return {
      state: this.stateOf(link),
      linked: Boolean(link?.codeSha256),
      linkedAt: link?.codeSha256 ? (link.linkedAt ?? null) : null,
      lastSeenAt: link?.lastSeenAt ?? null,
      waiting,
    };
  }

  private stateOf(
    link: Partial<EngineMediaFetchLinkDocument> | null,
  ): MediaFetchServiceState {
    const recent = (at: Date | null | undefined) =>
      Boolean(at) &&
      this.now().getTime() - new Date(at!).getTime() <= SILENT_AFTER_MS;
    if (recent(link?.lastSeenAt)) return 'ok';
    if (!link?.codeSha256) return 'not-linked';
    if (recent(link.lastRefusedAt)) return 'refused';
    return link.lastSeenAt ? 'silent' : 'never-seen';
  }
}
