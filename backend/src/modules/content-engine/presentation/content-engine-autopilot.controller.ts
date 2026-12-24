import {
  Body,
  Controller,
  Get,
  Patch,
  Post,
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
  type AutopilotView,
  EngineAutopilotService,
} from '../application/engine-autopilot.service';
import {
  AutopilotResumeDto,
  AutopilotSettingsDto,
} from './content-engine-autopilot.dto';

const envelope = async (view: Promise<AutopilotView>) => {
  try {
    return { data: await view };
  } catch (error) {
    if (error instanceof AuthoringContextUnavailableError) {
      throw new ServiceUnavailableException({
        code: error.code,
        message: error.message,
      });
    }
    throw error;
  }
};

/**
 * The panel of the hourly automatic generation: what it did and why it
 * stopped, the owner's settings, and «رجّعها». Every route answers the same
 * view, so a change shows itself. Same guard stack and path prefix as the rest
 * of the workspace. Nothing here starts a batch: only the clock does.
 */
@ApiTags('Content Engine Jobs')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/autopilot')
export class ContentEngineAutopilotController {
  constructor(private readonly autopilot: EngineAutopilotService) {}

  @Get()
  read() {
    return envelope(this.autopilot.view());
  }

  @Patch()
  update(@Body() body: AutopilotSettingsDto) {
    return envelope(this.autopilot.update(body));
  }

  @Post('resume')
  resume(@Body() body: AutopilotResumeDto) {
    return envelope(this.autopilot.resume(body));
  }
}
