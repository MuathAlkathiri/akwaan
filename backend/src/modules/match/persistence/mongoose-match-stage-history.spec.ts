import { Model } from 'mongoose';
import { ScoringRuleRegistry } from '../../scoring/application/scoring-rule.registry';
import { ScoringService } from '../../scoring/application/scoring.service';
import { MongooseMatchRepository } from './mongoose-match.repository';
import { MatchDocument } from './match.schema';

/** A save replaces the whole document, so the history has to survive both ways. */
const NOW = '2026-12-17T18:00:00.000Z';

const stored = (extra: Record<string, unknown> = {}) => ({
  matchId: 'match-1',
  liveSessionId: 'session-1',
  status: 'active',
  stage: 'board',
  stageEnteredAt: NOW,
  revision: 1,
  teams: [],
  createdAt: NOW,
  ...extra,
});

function repository(document: Record<string, unknown>) {
  const replaced: Array<Record<string, unknown>> = [];
  const model = {
    findOne: () => ({
      lean: () => ({ exec: () => Promise.resolve(document) }),
    }),
    replaceOne: (_filter: unknown, next: Record<string, unknown>) => {
      replaced.push(next);
      return { exec: () => Promise.resolve({ modifiedCount: 1 }) };
    },
  } as unknown as Model<MatchDocument>;
  return {
    replaced,
    matches: new MongooseMatchRepository(
      model,
      new ScoringService(new ScoringRuleRegistry()),
    ),
  };
}

describe('persisting the stage history of a Match', () => {
  it('reads it back and writes it again unchanged', async () => {
    const { matches, replaced } = repository(
      stored({ stageHistory: [{ stage: 'board', enteredAt: NOW }] }),
    );
    const match = await matches.findById('match-1');
    await matches.save(match!, 1);

    expect(replaced[0].stageHistory).toEqual([
      { stage: 'board', enteredAt: new Date(NOW) },
    ]);
  });

  it('opens a Match stored before the history existed', async () => {
    const { matches } = repository(stored());
    const match = await matches.findById('match-1');
    expect(match!.serialize().stageHistory).toBeUndefined();
  });
});
