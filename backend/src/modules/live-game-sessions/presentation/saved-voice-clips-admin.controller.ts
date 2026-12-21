import {
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Query,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsInt, IsISO8601, IsOptional, Max, Min } from 'class-validator';
import { Response } from 'express';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { SavedVoiceClipService } from '../application/saved-voice-clip.service';

const PAGE_LIMIT = 50;

export class SavedVoiceClipsQueryDto {
  /** Only clips older than this instant. */
  @IsOptional()
  @IsISO8601()
  before?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(200)
  limit?: number;
}

/** Player recordings kept with consent. The only way to reach the files. */
@ApiTags('Admin voice clips')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/voice-clips')
export class SavedVoiceClipsAdminController {
  constructor(private readonly clips: SavedVoiceClipService) {}

  @Get()
  @ApiOperation({
    operationId: 'adminVoiceClips',
    summary: 'Voice takes kept with consent, newest first',
  })
  async list(@Query() query: SavedVoiceClipsQueryDto) {
    const clips = await this.clips.page({
      ...(query.before ? { before: new Date(query.before) } : {}),
      limit: query.limit ?? PAGE_LIMIT,
    });
    return {
      data: clips.map((clip) => ({
        id: clip._id,
        sessionId: clip.sessionId,
        itemId: clip.itemId,
        prompt: clip.prompt,
        worldId: clip.worldId,
        scopeId: clip.scopeId,
        scopeName: clip.scopeName,
        score: clip.score,
        durationMs: clip.durationMs,
        mimeType: clip.mimeType,
        consentAt: clip.consentAt,
        consentVersion: clip.consentVersion,
      })),
    };
  }

  @Get(':id/audio')
  @ApiOperation({
    operationId: 'adminVoiceClipAudio',
    summary: 'The recording itself',
  })
  async audio(@Param('id') id: string, @Res() res: Response): Promise<void> {
    const file = await this.clips.audio(id);
    if (!file) throw new NotFoundException('Voice clip not found');
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.bytes.length));
    res.setHeader('Cache-Control', 'private, no-store');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.send(file.bytes);
  }

  @Delete(':id')
  @ApiOperation({
    operationId: 'adminDeleteVoiceClip',
    summary: 'Delete a recording and its record for good',
  })
  async remove(@Param('id') id: string) {
    if (!(await this.clips.delete(id))) {
      throw new NotFoundException('Voice clip not found');
    }
    return { data: { deleted: true } };
  }
}
