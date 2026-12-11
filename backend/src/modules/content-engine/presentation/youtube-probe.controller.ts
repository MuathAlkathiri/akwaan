import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { IsOptional, IsString, Matches, MaxLength } from 'class-validator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { YoutubeProbeService } from '../application/youtube-probe.service';

class YoutubeProbeDto {
  @IsString() @MaxLength(120) query!: string;

  @IsOptional()
  @IsString()
  @Matches(/^[A-Za-z0-9_-]{11}$/)
  videoId?: string;
}

/** Admin-only trial: can this host fetch from YouTube? Stores nothing. */
@ApiTags('Content Engine Diagnostics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/diagnostics')
export class YoutubeProbeController {
  constructor(private readonly youtube: YoutubeProbeService) {}

  @Post('youtube-probe')
  async probe(@Body() dto: YoutubeProbeDto) {
    return { data: await this.youtube.probe(dto) };
  }
}
