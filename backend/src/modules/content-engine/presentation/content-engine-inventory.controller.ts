import {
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
import { EngineInventoryService } from '../application/engine-inventory.service';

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
  constructor(private readonly inventory: EngineInventoryService) {}

  @Get('inventory')
  async read(@Query('worldKey') worldKey?: string) {
    try {
      return {
        data: await this.inventory.inventory({
          ...(worldKey?.trim() ? { worldKey: worldKey.trim() } : {}),
        }),
      };
    } catch (error) {
      if (error instanceof AuthoringContextUnavailableError) {
        throw new ServiceUnavailableException({
          code: error.code,
          message: error.message,
        });
      }
      throw error;
    }
  }
}
