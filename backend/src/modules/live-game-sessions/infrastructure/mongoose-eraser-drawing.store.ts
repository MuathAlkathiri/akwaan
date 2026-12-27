import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import { EraserDrawingStore } from '../application/eraser-drawing.service';
import { EraserRoomSnapshot } from '../domain/eraser-room';
import { EraserDrawingDocument } from './eraser-drawing.schema';

/** A match put aside on the board may be picked up again the next day. */
const KEPT_MS = 48 * 60 * 60_000;

@Injectable()
export class MongooseEraserDrawingStore implements EraserDrawingStore {
  constructor(
    @InjectModel(EraserDrawingDocument.name)
    private readonly model: Model<EraserDrawingDocument>,
  ) {}

  async load(id: string): Promise<EraserRoomSnapshot | null> {
    const found = await this.model
      .findById(id)
      .lean<EraserDrawingDocument>()
      .exec();
    return found ? (JSON.parse(found.snapshot) as EraserRoomSnapshot) : null;
  }

  async save(id: string, snapshot: string): Promise<void> {
    await this.model.updateOne(
      { _id: id },
      { $set: { snapshot, expiresAt: new Date(Date.now() + KEPT_MS) } },
      { upsert: true },
    );
  }
}
