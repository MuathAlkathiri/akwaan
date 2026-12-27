import { bombPlay, HOST, phone, TEAM_A, TEAM_B } from './bomb-play.fixture';

/** What the mic last heard stays with a question that closed unanswered. */
const eventOf = (play: ReturnType<typeof bombPlay>, type: string) =>
  play.runtime
    .serialize()
    .events.filter((event) => event.type === type)
    .at(-1)?.payload;

describe('what was heard for a question nobody got', () => {
  it('is kept on a skip: the last readings, each in its longest form', async () => {
    const play = bombPlay();
    await play.at(1_000).hear('باد');
    await play.at(1_300).hear('باد قاي');
    await play.at(2_000).hear('تخطي');
    await play.at(2_500).skip();
    expect(eventOf(play, 'bomb-item-skipped')).toMatchObject({
      heard: 'باد قاي | تخطي',
    });
  });

  it('is kept when the clock runs out', async () => {
    const play = bombPlay({ allocatedMs: 10_000 });
    await play.at(4_000).hear('توقذر');
    await play.fireDeadline();
    expect(eventOf(play, 'bomb-clock-expired')).toMatchObject({
      heard: 'توقذر',
    });
  });

  it('belongs to its own question only', async () => {
    const play = bombPlay();
    await play.at(1_000).hear('كلام');
    await play.at(2_000).answer(0);
    await play.at(4_000).skip();
    expect(eventOf(play, 'bomb-item-skipped')).not.toHaveProperty('heard');
  });

  it('reaches no screen', async () => {
    const play = bombPlay();
    await play.at(1_000).hear('كلمه_سريه');
    await play.at(2_000).skip();
    for (const actor of [HOST, phone(TEAM_A), phone(TEAM_B)]) {
      expect(JSON.stringify(play.snapshot(actor))).not.toContain('كلمه_سريه');
    }
  });
});
