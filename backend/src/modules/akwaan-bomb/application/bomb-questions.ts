import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { CANONICAL_WORLD_ALIASES } from '../../content-engine/application/authoring-target-aliases';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  WorldContentStatus,
} from '../../world-content/domain/world-content.constants';
import { ContentItem } from '../../world-content/schemas/content-item.schema';
import { World } from '../../world-content/schemas/world.schema';
import {
  BombQuestion,
  BombQuestionSource,
  readBombQuestion,
} from '../domain/bomb-question';

const FRESH_MS = 5 * 60_000;
/** After a failed read, so that every request does not try again. */
const RETRY_MS = 15_000;

/**
 * Every published question that fits, in memory. Read again every few minutes
 * while people play, behind their backs: nobody waits for it but the first.
 */
@Injectable()
export class BombQuestions {
  private readonly logger = new Logger(BombQuestions.name);
  private pool: BombQuestion[] = [];
  private staleAt = 0;
  private reading?: Promise<void>;

  constructor(
    @InjectModel(ContentItem.name) private readonly items: Model<ContentItem>,
    @InjectModel(World.name) private readonly worlds: Model<World>,
  ) {}

  async all(): Promise<readonly BombQuestion[]> {
    if (Date.now() >= this.staleAt) {
      const reading = this.refresh();
      if (!this.pool.length) await reading;
    }
    return this.pool;
  }

  refresh(): Promise<void> {
    this.reading ??= this.read().finally(() => {
      this.reading = undefined;
    });
    return this.reading;
  }

  private async read(): Promise<void> {
    try {
      const [open, puzzles] = await Promise.all([
        this.worlds.distinct('_id', { status: WorldContentStatus.ACTIVE }),
        // Their pictures are for counting and tracing: longer than seven
        // seconds (owner, 2027-01-01). Their other questions stay.
        this.worlds.distinct('_id', {
          slug: { $in: CANONICAL_WORLD_ALIASES.puzzles },
        }),
      ]);
      const noPictures = new Set(puzzles.map(String));
      const pool: BombQuestion[] = [];
      const cursor = this.items
        .find(
          {
            worldId: { $in: open },
            status: ContentItemStatus.READY,
            'answerPayload.mode': ChallengeAnswerMode.MULTIPLE_CHOICE,
          },
          { worldId: 1, prompt: 1, media: 1, answerPayload: 1 },
        )
        .lean<BombQuestionSource[]>()
        .cursor();
      for await (const item of cursor) {
        const question = readBombQuestion(item as BombQuestionSource);
        if (!question) continue;
        if (question.picture && noPictures.has(question.worldId)) continue;
        pool.push(question);
      }
      this.pool = pool;
      this.staleAt = Date.now() + FRESH_MS;
      this.logger.log({
        event: 'bomb_questions_read',
        count: pool.length,
        // How many of each World fit seven seconds.
        worlds: pool.reduce<Record<string, number>>((all, { worldId }) => {
          all[worldId] = (all[worldId] ?? 0) + 1;
          return all;
        }, {}),
      });
    } catch (error) {
      this.staleAt = Date.now() + RETRY_MS;
      this.logger.error({
        event: 'bomb_questions_failed',
        message: error instanceof Error ? error.message : String(error),
      });
    }
  }
}
