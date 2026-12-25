import 'dotenv/config';
import { readFileSync } from 'fs';
import { MongoClient, ObjectId } from 'mongodb';
import { ClosestColourPaint } from '../modules/world-content/domain/world-content.types';
import { planColourPaint } from './colour-paint.plan';

/**
 * «تذكّر اللون»: marks the questions whose picture somebody has looked at, so
 * the phone paints the asked part instead of showing a circle.
 *
 * Takes a JSON file of `{ "<question id>": ClosestColourPaint }`. Touches only
 * `mechanicPayload.closestSlider.paint`, and only where the question still has
 * the picture that was looked at. Deploy the backend first.
 *
 *   cd backend
 *   TARGET_MONGODB_URI="<database>" npx ts-node -r tsconfig-paths/register \
 *     src/scripts/apply-colour-paint.ts approvals.json          # says what it would do
 *   ... src/scripts/apply-colour-paint.ts approvals.json --apply
 *   ... src/scripts/apply-colour-paint.ts approvals.json --clear --apply  # back to the circle
 */
const PAINT = 'mechanicPayload.closestSlider.paint';

async function main(): Promise<void> {
  const uri = process.env.TARGET_MONGODB_URI;
  const file = process.argv[2];
  if (!uri || !file || file.startsWith('--')) {
    console.error('Set TARGET_MONGODB_URI and name the approvals file.');
    process.exitCode = 1;
    return;
  }
  const apply = process.argv.includes('--apply');
  const clear = process.argv.includes('--clear');
  const approvals = JSON.parse(readFileSync(file, 'utf8')) as Record<
    string,
    ClosestColourPaint
  >;
  const ids = Object.keys(approvals).map((id) => new ObjectId(id));
  const client = new MongoClient(uri);
  await client.connect();
  try {
    const items = client.db().collection('content_items');
    console.log(`Database: ${client.db().databaseName}`);
    if (clear) {
      const marked = { _id: { $in: ids }, [PAINT]: { $exists: true } };
      console.log(`Marked now: ${await items.countDocuments(marked)}`);
      if (apply) {
        const { modifiedCount } = await items.updateMany(marked, {
          $unset: { [PAINT]: '' },
        });
        console.log(`Cleared: ${modifiedCount}`);
      }
      return;
    }
    const plan = planColourPaint(
      await items
        .find(
          { _id: { $in: ids } },
          { projection: { media: 1, mechanicPayload: 1 } },
        )
        .toArray(),
      approvals,
    );
    console.log(
      `To mark: ${plan.write.length}. Already marked: ${plan.unchanged.length}. Refused: ${plan.refused.length}. Not here: ${plan.absent.length}.`,
    );
    if (plan.refused.length) console.log(`Refused: ${plan.refused.join(', ')}`);
    if (!apply) {
      console.log('Dry run: nothing was written. Add --apply to write.');
      return;
    }
    let written = 0;
    for (const { id, paint } of plan.write) {
      const { modifiedCount } = await items.updateOne(
        { _id: new ObjectId(id), 'media.assets.0.url': paint.picture },
        { $set: { [PAINT]: paint } },
      );
      written += modifiedCount;
    }
    console.log(`Marked: ${written}`);
  } finally {
    await client.close();
  }
}

void main();
