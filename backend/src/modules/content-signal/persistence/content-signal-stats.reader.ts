import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import type {
  FeedbackStats,
  OverviewWindows,
} from '../../admin-overview/domain/overview';
import { ContentSignalDocument } from './content-signal.schema';

/** «فيه غلط» reports, for the admin overview. Read-only. */
@Injectable()
export class ContentSignalStatsReader {
  constructor(
    @InjectModel(ContentSignalDocument.name)
    private readonly signals: Model<ContentSignalDocument>,
  ) {}

  async read(windows: OverviewWindows): Promise<FeedbackStats> {
    const defects = (from: Date) => ({
      kind: 'defect',
      createdAt: { $gte: from },
    });
    const [defectsToday, defects7, items] = await Promise.all([
      this.signals.countDocuments(defects(windows.today.from)).exec(),
      this.signals.countDocuments(defects(windows.last7.from)).exec(),
      this.signals
        .distinct('contentItemId', defects(windows.last7.from))
        .exec(),
    ]);
    return { defectsToday, defects7, questionsReported7: items.length };
  }
}
