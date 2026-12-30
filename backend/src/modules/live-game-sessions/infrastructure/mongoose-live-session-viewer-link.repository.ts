import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import {
  LiveSessionViewerLink,
  LiveSessionViewerLinkRepository,
} from '../domain/live-session-viewer-link';
import { LiveSessionViewerLinkDocument } from './live-session-viewer-link.schema';

@Injectable()
export class MongooseLiveSessionViewerLinkRepository implements LiveSessionViewerLinkRepository {
  constructor(
    @InjectModel(LiveSessionViewerLinkDocument.name)
    private readonly model: Model<LiveSessionViewerLinkDocument>,
  ) {}

  async findEnabled(sessionId: string): Promise<LiveSessionViewerLink | null> {
    return toLink(
      await this.model.findOne({ sessionId, enabled: true }).lean().exec(),
    );
  }

  async findEnabledByToken(
    token: string,
  ): Promise<LiveSessionViewerLink | null> {
    return toLink(
      await this.model.findOne({ token, enabled: true }).lean().exec(),
    );
  }

  async isEnabled(linkId: string): Promise<boolean> {
    return Boolean(await this.model.exists({ linkId, enabled: true }).exec());
  }

  async createOrFind(
    link: LiveSessionViewerLink,
  ): Promise<LiveSessionViewerLink> {
    const { id, ...rest } = link;
    try {
      await this.model.create({ linkId: id, ...rest });
      return link;
    } catch (error) {
      // The other tab asked at the same moment: both get its link.
      const existing = isDuplicateKey(error)
        ? await this.findEnabled(link.sessionId)
        : null;
      if (existing) return existing;
      throw error;
    }
  }

  async disable(sessionId: string): Promise<void> {
    await this.model
      .updateMany({ sessionId, enabled: true }, { $set: { enabled: false } })
      .exec();
  }
}

function toLink(
  document: LiveSessionViewerLinkDocument | null,
): LiveSessionViewerLink | null {
  return document
    ? {
        id: document.linkId,
        sessionId: document.sessionId,
        token: document.token,
        enabled: document.enabled,
        createdAt: document.createdAt,
      }
    : null;
}

function isDuplicateKey(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}
