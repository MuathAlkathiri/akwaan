import { PICTURE_REQUIRED_NOT_FOUND } from '../domain/real-photo-batch';
import { engineRun, PICTURE_SLOT } from './engine-run.fixture';

const REAL_PHOTO = { ...PICTURE_SLOT, mediaIntent: { photographOnly: true } };

describe('a Bomb picture question gets its picture before it costs a fact check', () => {
  it('finds the picture, then checks the facts and judges', async () => {
    const job = engineRun({ answers: [['كبسة']] });
    await job.run();
    expect(job.events[0]).toBe('generate');
    expect(job.events[1]).toBe('enrich');
    expect(job.events).toEqual(expect.arrayContaining(['verify', 'judge']));
    expect(job.rows[0].status).toBe('awaiting_review');
    expect(job.rows[0].draft.media.assets).toHaveLength(1);
  });

  it('pays for no search and no judgement of a question without one', async () => {
    const job = engineRun({
      answers: [['منسف', 'كبسة'], [], []],
      noPicture: ['منسف'],
      mediaReason: 'MEDIA_ANSWER_VISIBLE_IN_ALL',
    });
    await job.run();
    expect(job.verify).toHaveBeenCalledTimes(1);
    expect(job.judge).toHaveBeenCalledTimes(1);
    expect(job.rows[0].status).toBe('screened_reject');
    expect(job.rows[0].findings).toContainEqual(
      expect.objectContaining({ code: PICTURE_REQUIRED_NOT_FOUND }),
    );
    expect(job.rows[0].factVerification).toBeUndefined();
  });

  it('is judged as before: as a card whose picture is still to come', async () => {
    const job = engineRun({ answers: [['كبسة']] });
    await job.run();
    const [asked] = job.judge.mock.calls[0] as [Record<string, any>];
    expect(asked.media).toEqual({ picturePlanned: true });
    expect(asked.draft).not.toHaveProperty('media');
    expect(asked.draft.answerPayload.acceptedAnswers).toEqual(['كبسة']);
  });

  it('looks for each picture once, not again after the facts', async () => {
    const job = engineRun({ answers: [['كبسة', 'منسف']] });
    await job.run();
    const searches = job.enrich.mock.calls.filter(
      ([input]) => !input.mediaPlan[0]?.asset?.url,
    );
    expect(searches).toHaveLength(2);
    expect(
      job.jobs.checkpoint.mock.calls.filter(
        ([input]: any[]) => input.stage === 'media_enriched',
      ),
    ).toHaveLength(1);
  });

  it('writes the lost ones again and finds their picture first too', async () => {
    const job = engineRun({
      answers: [['كبسة', 'منسف'], ['برجر']],
      noPicture: ['منسف'],
    });
    await job.run();
    const second = job.events.lastIndexOf('generate');
    expect(job.events[second + 1]).toBe('enrich');
    expect(job.verify).toHaveBeenCalledTimes(2);
    expect(job.ended()).not.toHaveProperty('shortfall');
  });

  it('comes back after a crash without looking for a found picture again', async () => {
    const job = engineRun({ answers: [['كبسة', 'منسف']] });
    job.verify.mockImplementationOnce(async () => {
      job.loseLease();
      return { state: 'SUPPORTED', claims: [] };
    });
    await expect(job.run(1)).rejects.toThrow();
    expect(job.rows.map((row) => row.status)).toEqual([
      'screened_pass',
      'screened_pass',
    ]);
    job.regainLease();
    await job.run(2);
    expect(job.generate).toHaveBeenCalledTimes(1);
    expect(
      job.enrich.mock.calls.filter(
        ([input]) => !input.mediaPlan[0]?.asset?.url,
      ),
    ).toHaveLength(2);
    expect(job.rows.map((row) => row.status)).toEqual([
      'awaiting_review',
      'awaiting_review',
    ]);
  });

  it('comes back after dying between two pictures and looks for the rest', async () => {
    const job = engineRun({
      answers: [['كبسة', 'منسف']],
      enrich: async (input) => {
        if (input.check.acceptedAnswers[0] === 'منسف' && !died) {
          died = true;
          job.loseLease();
        }
        return null as never;
      },
    });
    let died = false;
    await expect(job.run(1)).rejects.toThrow();
    expect(job.verify).not.toHaveBeenCalled();
    job.regainLease();
    await job.run(2);
    expect(
      job.enrich.mock.calls
        .filter(([input]) => !input.mediaPlan[0]?.asset?.url)
        .map(([input]) => input.check.acceptedAnswers[0]),
    ).toEqual(['كبسة', 'منسف', 'منسف']);
    expect(job.rows.map((row) => row.status)).toEqual([
      'awaiting_review',
      'awaiting_review',
    ]);
  });

  it('stops before the facts when it was cancelled during the pictures', async () => {
    const job = engineRun({
      answers: [['كبسة']],
      enrich: async () => {
        job.jobs.isCancellationRequested.mockResolvedValue(true);
        return null as never;
      },
    });
    await job.run();
    expect(job.jobs.cancelLeased).toHaveBeenCalled();
    expect(job.verify).not.toHaveBeenCalled();
    expect(job.judge).not.toHaveBeenCalled();
  });

  it('still tells a repeated subject and a repeated file of real photos', async () => {
    const same = async (input: Record<string, any>) => ({
      set: {
        mediaPlan: [
          {
            ...input.mediaPlan[0],
            status: 'resolved',
            failureReason: null,
            asset: { url: '/uploads/same.jpg', sha256: 'f'.repeat(64) },
          },
        ],
      },
      resolved: [],
      unresolved: [],
      tried: [],
    });
    const job = engineRun({
      answers: [['أسد', 'نمر'], [], []],
      slots: [REAL_PHOTO, REAL_PHOTO],
      enrich: (input) =>
        input.mediaPlan[0]?.asset?.url
          ? (null as never)
          : (same(input) as never),
    });
    await job.run();
    const codes = job.rows.map((row) =>
      row.findings.map((finding: { code: string }) => finding.code),
    );
    expect(codes).toEqual([[], ['PICTURE_FILE_REPEATED_IN_BATCH']]);
    expect(job.verify).toHaveBeenCalledTimes(1);
  });
});

describe('every other question keeps its order', () => {
  it('a Bomb text card, whose picture the engine draws itself', async () => {
    const job = engineRun({
      answers: [['كبسة']],
      slots: [{ familyKey: 'cards', familyModality: 'none' }],
    });
    await job.run();
    expect(job.events[1]).not.toBe('enrich');
    expect(job.verify).toHaveBeenCalledTimes(1);
  });

  it('a Bomb family whose pictures the owner uploads', async () => {
    const job = engineRun({
      answers: [['كبسة']],
      slots: [{ ...PICTURE_SLOT, imageAcquisition: 'upload' }],
    });
    await job.run();
    expect(job.events[1]).not.toBe('enrich');
    expect(job.verify).toHaveBeenCalledTimes(1);
  });

  it('a picture question of another challenge', async () => {
    const job = engineRun({
      answers: [['كبسة']],
      mechanicKey: 'read-your-opponent',
    });
    await job.run();
    expect(job.events.indexOf('verify')).toBeLessThan(
      job.events.indexOf('enrich'),
    );
  });

  it('a batch that runs without picture search', async () => {
    const job = engineRun({
      answers: [['كبسة']],
      env: { ENGINE_MEDIA_ENRICHMENT_ENABLED: 'false' },
    });
    await job.run();
    expect(job.enrich).not.toHaveBeenCalled();
    expect(job.verify).toHaveBeenCalledTimes(1);
    expect(job.rows[0].status).toBe('awaiting_review');
  });
});
