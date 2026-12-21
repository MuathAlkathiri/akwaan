import { engineRun, TEXT_SLOT } from './engine-run.fixture';

const credits = (spent: string | null | Array<string | null>, low = false) => {
  const answers = Array.isArray(spent) ? [...spent] : null;
  return {
    spentSearchService: jest.fn(async () =>
      answers ? (answers.shift() ?? null) : spent,
    ),
    cleaningCreditLow: jest.fn(async () => low),
  };
};

describe('a batch whose search credit is spent', () => {
  it('is refused before its paid generation, naming the service', async () => {
    const check = credits('serper');
    const job = engineRun({ answers: [['كبسة']], credits: check });
    await job.run();
    expect(job.generate).not.toHaveBeenCalled();
    expect(job.ended()).toMatchObject({
      reason: 'SEARCH_CREDITS_EXHAUSTED: serper',
    });
    expect(check.spentSearchService).toHaveBeenCalledWith(
      expect.objectContaining({
        mechanicKey: 'bomb',
        scopeKey: 'restaurants-fast-food',
        slots: [expect.objectContaining({ familyKey: 'dishes' })],
      }),
    );
  });

  it('runs when nothing is known to be spent', async () => {
    const job = engineRun({
      answers: [['كبسة']],
      slots: [TEXT_SLOT],
      credits: credits(null),
    });
    await job.run();
    expect(job.generate).toHaveBeenCalledTimes(1);
    expect(job.ended().reason).toBe('PHASE_1C_EVALUATION_COMPLETE');
  });

  it('is not refused once its questions are written: a resumed job goes on', async () => {
    const check = credits(null);
    const job = engineRun({
      answers: [['كبسة']],
      slots: [TEXT_SLOT],
      credits: check,
    });
    job.verify.mockImplementationOnce(async () => {
      job.loseLease();
      return { state: 'SUPPORTED', claims: [] };
    });
    await expect(job.run(1)).rejects.toThrow();
    job.regainLease();
    check.spentSearchService.mockResolvedValue('serper');
    await job.run(2);
    expect(job.generate).toHaveBeenCalledTimes(1);
    expect(job.ended().reason).toBe('PHASE_1C_EVALUATION_COMPLETE');
  });

  it('buys no replacement questions once it ran out midway', async () => {
    const job = engineRun({
      answers: [['كبسة', 'منسف'], ['برجر']],
      noPicture: ['منسف'],
      credits: credits([null, 'serper']),
    });
    await job.run();
    expect(job.generate).toHaveBeenCalledTimes(1);
    expect(job.ended().shortfall).toMatchObject({
      produced: 1,
      stoppedBy: 'service_down',
    });
  });
});
