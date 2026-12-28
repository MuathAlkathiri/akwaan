import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Header,
  Param,
  Put,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { IsString, Matches, MaxLength } from 'class-validator';
import { Roles } from '../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { UserRole } from '../users/schemas/user.schema';
import { PACK_ID } from './trial-counter.domain';
import { postIdFromLink } from './trial-reply-post.domain';
import { TrialReplyPostRepository } from './trial-reply-post.repository';

export class TrialPackParamDto {
  @IsString()
  @Matches(PACK_ID)
  packId!: string;
}

export class TrialReplyPostDto {
  /** The post's own link on X. Empty takes the post away. */
  @ApiProperty({ example: 'https://x.com/playakwaan/status/1234567890' })
  @IsString()
  @MaxLength(300)
  link!: string;
}

/** What the trial's result asks: which post to reply to, if any. */
@ApiTags('Trial')
@Controller('trial-reply-posts')
export class TrialReplyPostController {
  constructor(private readonly posts: TrialReplyPostRepository) {}

  @Get(':packId')
  @Header('Cache-Control', 'public, max-age=60')
  @ApiOperation({
    operationId: 'trialReplyPost',
    summary: "The post on X a pack's results are replies to",
  })
  async read(@Param() { packId }: TrialPackParamDto) {
    return { data: { postId: await this.posts.find(packId) } };
  }
}

@ApiTags('Trial')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/trial-reply-posts')
export class TrialReplyPostAdminController {
  constructor(private readonly posts: TrialReplyPostRepository) {}

  @Get()
  @ApiOperation({
    operationId: 'adminTrialReplyPosts',
    summary: 'The post on X of every pack that has one',
  })
  async list() {
    return { data: await this.posts.list() };
  }

  @Put(':packId')
  @ApiOperation({
    operationId: 'adminTrialReplyPostSave',
    summary: "Set or clear a pack's post on X",
  })
  async save(
    @Param() { packId }: TrialPackParamDto,
    @Body() { link }: TrialReplyPostDto,
  ) {
    const postId = link.trim() ? postIdFromLink(link) : null;
    if (link.trim() && !postId)
      throw new BadRequestException('Not a link to a post on X.');
    await this.posts.save(packId, postId);
    return { data: { packId, postId } };
  }
}
