import 'reflect-metadata';
import { GUARDS_METADATA } from '@nestjs/common/constants';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { ROLES_KEY } from '../../../common/decorators/roles.decorator';
import { UserRole } from '../../users/schemas/user.schema';
import { ContentEngineFactsController } from './content-engine-facts.controller';
import { FactRunDto } from './content-engine-facts.dto';

const errors = (over: Record<string, unknown>) =>
  validateSync(
    plainToInstance(FactRunDto, {
      worldKey: 'kashkool',
      scopeKey: 'trends',
      familyKey: 'trend-story',
      ...over,
    }),
  ).length;

describe('the fact store’s Admin routes', () => {
  it('take a family’s address, a sane target and a year', () => {
    expect(errors({})).toBe(0);
    expect(errors({ target: 20, year: 2025 })).toBe(0);
    expect(errors({ target: 1_000 })).toBe(1);
    expect(errors({ year: 25 })).toBe(1);
    expect(errors({ familyKey: { $ne: null } })).toBeGreaterThan(0);
  });

  it('are for admins only', () => {
    expect(
      Reflect.getMetadata(GUARDS_METADATA, ContentEngineFactsController),
    ).toHaveLength(2);
    expect(
      Reflect.getMetadata(ROLES_KEY, ContentEngineFactsController),
    ).toEqual([UserRole.ADMIN]);
  });
});
