import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AuthoringContextUnavailableError } from '../application/authoring-context.service';
import {
  ContentEngineInventoryController,
  parseAcceptanceDays,
  parseTargetMatches,
} from './content-engine-inventory.controller';

describe('parseTargetMatches', () => {
  it('defaults to 5', () => {
    expect(parseTargetMatches(undefined)).toBe(5);
    expect(parseTargetMatches('  ')).toBe(5);
  });

  it.each(['1', '5', '50', ' 42 '])('accepts %p', (raw) => {
    expect(parseTargetMatches(raw)).toBe(Number(raw.trim()));
  });

  it.each([
    '0',
    '51',
    '-5',
    '1.5',
    '6e1',
    'abc',
    '5abc',
    '99999999999999999999',
  ])('rejects %p with INVALID_MATCHES', (raw) => {
    expect(() => parseTargetMatches(raw)).toThrow(BadRequestException);
    try {
      parseTargetMatches(raw);
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toMatchObject({
        code: 'INVALID_MATCHES',
      });
    }
  });
});

describe('ContentEngineInventoryController', () => {
  const make = (summary: jest.Mock = jest.fn(async () => ({ worlds: [] }))) => {
    const budget = {
      snapshot: jest.fn(async () => ({
        periodKey: '2026-12',
        capMicros: 100_000_000,
        spentMicros: 2_500_000,
        reservedMicros: 300_000,
        availableMicros: 97_200_000,
      })),
    };
    const controller = new ContentEngineInventoryController(
      { summary } as never,
      budget as never,
      {} as never,
    );
    return { controller, budget, summary };
  };

  it("returns this month's budget in the four fields the spend bar reads", async () => {
    const { controller, budget } = make();
    await expect(controller.readBudget()).resolves.toEqual({
      data: {
        periodKey: '2026-12',
        capMicros: 100_000_000,
        spentMicros: 2_500_000,
        reservedMicros: 300_000,
      },
    });
    expect(budget.snapshot).toHaveBeenCalledTimes(1);
  });

  it('passes the parsed target to the summary and wraps it in data', async () => {
    const { controller, summary } = make();
    await expect(controller.readSummary('7')).resolves.toEqual({
      data: { worlds: [] },
    });
    expect(summary).toHaveBeenCalledWith({ targetMatches: 7 });
  });

  it('rejects a bad target before reading anything', async () => {
    const { controller, summary } = make();
    await expect(controller.readSummary('0')).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(summary).not.toHaveBeenCalled();
  });

  it('turns an unavailable authoring context into 503', async () => {
    const { controller } = make(
      jest.fn(async () => {
        throw new AuthoringContextUnavailableError('missing root' as never);
      }),
    );
    await expect(controller.readSummary(undefined)).rejects.toBeInstanceOf(
      ServiceUnavailableException,
    );
  });
});

describe('ContentEngineInventoryController.read', () => {
  it('reads every World for the production list, or one World', async () => {
    const inventory = jest.fn(async () => ({ rows: [] }));
    const controller = new ContentEngineInventoryController(
      { inventory } as never,
      {} as never,
      {} as never,
    );
    await controller.read(undefined, undefined);
    expect(inventory).toHaveBeenLastCalledWith({ targetMatches: 5 });
    await controller.read(' anime ', '8');
    expect(inventory).toHaveBeenLastCalledWith({
      targetMatches: 8,
      worldKey: 'anime',
    });
    await expect(controller.read(undefined, '0')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});

describe('parseAcceptanceDays', () => {
  it('defaults to 90 and accepts 1..365', () => {
    expect(parseAcceptanceDays(undefined)).toBe(90);
    expect(parseAcceptanceDays('1')).toBe(1);
    expect(parseAcceptanceDays('365')).toBe(365);
  });

  it.each(['0', '366', '-1', '7.5', 'week'])('rejects %p', (raw) => {
    expect(() => parseAcceptanceDays(raw)).toThrow(BadRequestException);
  });
});

describe('ContentEngineInventoryController.readAcceptance', () => {
  const make = (acceptance: jest.Mock) =>
    new ContentEngineInventoryController(
      {} as never,
      {} as never,
      { acceptance } as never,
    );

  it('passes days and a trimmed worldKey, and wraps the result in data', async () => {
    const acceptance = jest.fn(async () => ({ days: 30 }));
    await expect(
      make(acceptance).readAcceptance(' كرة قدم ', '30'),
    ).resolves.toEqual({ data: { days: 30 } });
    expect(acceptance).toHaveBeenCalledWith({ days: 30, worldKey: 'كرة قدم' });
  });

  it('reads every World without a worldKey', async () => {
    const acceptance = jest.fn(async () => ({}));
    await make(acceptance).readAcceptance(undefined, undefined);
    expect(acceptance).toHaveBeenCalledWith({ days: 90 });
  });
});
