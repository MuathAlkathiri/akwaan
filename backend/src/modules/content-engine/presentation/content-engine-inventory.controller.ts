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
import { EngineBudgetService } from '../application/engine-budget.service';
import {
  DEFAULT_CELL_TARGET,
  EngineInventoryService,
  MAX_CELL_TARGET,
} from '../application/engine-inventory.service';

/** `?target=`: an integer 1..MAX_CELL_TARGET; absent means the default. */
export function parseCellTarget(raw: string | undefined): number {
  const text = raw?.trim();
  if (!text) return DEFAULT_CELL_TARGET;
  const value = /^\d+$/.test(text) ? Number(text) : NaN;
  if (!Number.isSafeInteger(value) || value < 1 || value > MAX_CELL_TARGET) {
    throw new BadRequestException({
      code: 'INVALID_TARGET',
      message: `target must be an integer from 1 to ${MAX_CELL_TARGET}`,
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
  ) {}

  /** This month's engine spend, for the spend bar. Writes nothing. */
  @Get('budget')
  async readBudget() {
    const { periodKey, capMicros, spentMicros, reservedMicros } =
      await this.budget.snapshot();
    return { data: { periodKey, capMicros, spentMicros, reservedMicros } };
  }

  /** One row per World, poorest first, against `target` approved per cell. */
  @Get('inventory/summary')
  async readSummary(@Query('target') target?: string) {
    const parsed = parseCellTarget(target);
    try {
      return { data: await this.inventory.summary({ target: parsed }) };
    } catch (error) {
      return unavailable(error);
    }
  }

  @Get('inventory')
  async read(@Query('worldKey') worldKey?: string) {
    try {
      return {
        data: await this.inventory.inventory({
          ...(worldKey?.trim() ? { worldKey: worldKey.trim() } : {}),
        }),
      };
    } catch (error) {
      return unavailable(error);
    }
  }
}
