import {
  BadRequestException,
  Controller,
  Get,
  Query,
  ServiceUnavailableException,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { AuthoringContextUnavailableError } from '../application/authoring-context.service';
import {
  DEFAULT_ACCEPTANCE_DAYS,
  EngineAcceptanceService,
  MAX_ACCEPTANCE_DAYS,
} from '../application/engine-acceptance.service';
import { EngineBudgetService } from '../application/engine-budget.service';
import { EngineInventoryService } from '../application/engine-inventory.service';
import {
  DEFAULT_TARGET_MATCHES,
  MAX_TARGET_MATCHES,
} from '../domain/production-need';

/** `?matches=`: an integer 1..MAX_TARGET_MATCHES; absent means the default. */
export function parseTargetMatches(raw: string | undefined): number {
  const text = raw?.trim();
  if (!text) return DEFAULT_TARGET_MATCHES;
  const value = /^\d+$/.test(text) ? Number(text) : NaN;
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_TARGET_MATCHES) {
    throw new BadRequestException({
      code: 'INVALID_MATCHES',
      message: `matches must be an integer from 1 to ${MAX_TARGET_MATCHES}`,
    });
  }
  return value;
}

/** `?days=`: an integer 1..MAX_ACCEPTANCE_DAYS; absent means the default. */
export function parseAcceptanceDays(raw: string | undefined): number {
  const text = raw?.trim();
  if (!text) return DEFAULT_ACCEPTANCE_DAYS;
  const value = /^\d+$/.test(text) ? Number(text) : NaN;
  if (
    !Number.isSafeInteger(value) ||
    value < 1 ||
    value > MAX_ACCEPTANCE_DAYS
  ) {
    throw new BadRequestException({
      code: 'INVALID_DAYS',
      message: `days must be an integer from 1 to ${MAX_ACCEPTANCE_DAYS}`,
    });
  }
  return value;
}

const unavailable = (error: unknown): never => {
  if (error instanceof AuthoringContextUnavailableError) {
    throw new ServiceUnavailableException({
      code: error.code,
      message: error.message,
    });
  }
  throw error;
};

/**
 * The engine as an inventory: what each Scope and mechanic holds, what waits
 * for a decision, and what its last batch is doing. Read-only; same guard
 * stack and path prefix as the rest of the workspace.
 */
@ApiTags('Content Engine Jobs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine')
export class ContentEngineInventoryController {
  constructor(
    private readonly inventory: EngineInventoryService,
    private readonly budget: EngineBudgetService,
    private readonly acceptanceRates: EngineAcceptanceService,
  ) {}

  /** How often finished batches' questions were approved. Read-only. */
  @Get('acceptance')
  async readAcceptance(
    @Query('worldKey') worldKey?: string,
    @Query('days') days?: string,
  ) {
    const parsedDays = parseAcceptanceDays(days);
    try {
      return {
        data: await this.acceptanceRates.acceptance({
          days: parsedDays,
          ...(worldKey?.trim() ? { worldKey: worldKey.trim() } : {}),
        }),
      };
    } catch (error) {
      return unavailable(error);
    }
  }

  /** This month's engine spend, for the spend bar. Writes nothing. */
  @Get('budget')
  async readBudget() {
    const { periodKey, capMicros, spentMicros, reservedMicros } =
      await this.budget.snapshot();
    return { data: { periodKey, capMicros, spentMicros, reservedMicros } };
  }

  /** One row per World, poorest first, against a stock of `matches` Matches. */
  @Get('inventory/summary')
  async readSummary(@Query('matches') matches?: string) {
    const targetMatches = parseTargetMatches(matches);
    try {
      return { data: await this.inventory.summary({ targetMatches }) };
    } catch (error) {
      return unavailable(error);
    }
  }

  /** One row per cell, most urgent first; every World without `worldKey`. */
  @Get('inventory')
  async read(
    @Query('worldKey') worldKey?: string,
    @Query('matches') matches?: string,
  ) {
    const targetMatches = parseTargetMatches(matches);
    try {
      return {
        data: await this.inventory.inventory({
          targetMatches,
          ...(worldKey?.trim() ? { worldKey: worldKey.trim() } : {}),
        }),
      };
    } catch (error) {
      return unavailable(error);
    }
  }
}
