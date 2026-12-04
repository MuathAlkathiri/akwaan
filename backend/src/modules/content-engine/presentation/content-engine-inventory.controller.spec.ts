import {
  BadRequestException,
  ServiceUnavailableException,
} from '@nestjs/common';
import { AuthoringContextUnavailableError } from '../application/authoring-context.service';
import {
  ContentEngineInventoryController,
  parseCellTarget,
} from './content-engine-inventory.controller';

describe('parseCellTarget', () => {
  it('defaults to 60', () => {
    expect(parseCellTarget(undefined)).toBe(60);
    expect(parseCellTarget('  ')).toBe(60);
  });

  it.each(['1', '60', '500', ' 42 '])('accepts %p', (raw) => {
    expect(parseCellTarget(raw)).toBe(Number(raw.trim()));
  });

  it.each([
    '0',
    '501',
    '-5',
    '1.5',
    '6e1',
    'abc',
    '60abc',
    '99999999999999999999',
  ])('rejects %p with INVALID_TARGET', (raw) => {
    expect(() => parseCellTarget(raw)).toThrow(BadRequestException);
    try {
      parseCellTarget(raw);
    } catch (error) {
      expect((error as BadRequestException).getResponse()).toMatchObject({
        code: 'INVALID_TARGET',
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
    await expect(controller.readSummary('75')).resolves.toEqual({
      data: { worlds: [] },
    });
    expect(summary).toHaveBeenCalledWith({ target: 75 });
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
