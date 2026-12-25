import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Post,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiTags } from '@nestjs/swagger';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../../common/decorators/current-user.decorator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import {
  CandidateMediaReviewService,
  UploadedCandidateMediaFile,
} from '../application/candidate-media-review.service';
import { MediaFetchServiceService } from '../application/media-fetch-service.service';
import { isMediaFetchService } from '../domain/media-fetch-actor';
import {
  CandidateMediaAttachDto,
  CandidateMediaFetchFailureDto,
  MediaFetchLinkDto,
  PreparedClipsDoneDto,
  PreparedClipUploadDto,
} from './content-engine-review.dto';
import { MediaFetchGuard } from './media-fetch.guard';

const envelope = <T>(data: T) => ({ data });

/** The service learns that its call was taken, not what the question is. */
const answer = <T>(user: AuthenticatedUser, detail: T) =>
  envelope(isMediaFetchService(user) ? { ok: true as const } : detail);

/** Candidate slots may request an image, an MP3 or a WAV; bytes are checked again on ingestion. */
export const candidateMediaAssetInterceptor = FileInterceptor('asset', {
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_request, file, callback) => {
    if (
      !/^(image\/(jpe?g|png|webp)|audio\/(mpeg|wav|x-wav))$/.test(file.mimetype)
    ) {
      callback(
        new BadRequestException(
          'Asset must be a jpg, png, webp, MP3 or WAV file',
        ),
        false,
      );
      return;
    }
    callback(null, true);
  },
});

/**
 * The only routes the owner's fetch service can open, and what an Admin sends
 * a file through. A route added here is a route its token opens. The role is
 * what the audit log reads; the guard is what lets anybody in.
 */
@ApiTags('Content Engine Review')
@ApiBearerAuth()
@UseGuards(MediaFetchGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine')
export class ContentEngineMediaFetchController {
  constructor(private readonly media: CandidateMediaReviewService) {}

  /**
   * Attach or replace a slot's image or MP3. The 5 MB interceptor checks the
   * declared type; ingestion verifies bytes and stores them durably.
   */
  @Post('candidates/:candidateId/media/:slotKey/asset')
  @UseInterceptors(candidateMediaAssetInterceptor)
  @ApiConsumes('multipart/form-data')
  async attachMedia(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: CandidateMediaAttachDto,
    @UploadedFile() asset: UploadedCandidateMediaFile | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return answer(
      user,
      await this.media.attachUpload(candidateId, slotKey, dto, asset, user),
    );
  }

  /**
   * Clips a reviewer chose that this host cannot fetch (YouTube). Read by
   * the owner's fetch tool, which sends each recording to the route above.
   */
  @Get('pending-media-fetches')
  async pendingMediaFetches() {
    return envelope(await this.media.pendingFetches());
  }

  /**
   * Voice slots whose clips the owner's fetch tool should prepare. It sends
   * each clip to `prepared-clips`, then `prepared-clips/done`.
   */
  @Get('pending-voice-preparations')
  async pendingVoicePreparations() {
    return envelope(await this.media.pendingVoicePreparations());
  }

  /** A voice clip the fetch tool cut, stored beside the slot (not attached). */
  @Post('candidates/:candidateId/media/:slotKey/prepared-clips')
  @UseInterceptors(candidateMediaAssetInterceptor)
  @ApiConsumes('multipart/form-data')
  async attachPreparedClip(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: PreparedClipUploadDto,
    @UploadedFile() asset: UploadedCandidateMediaFile | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return answer(
      user,
      await this.media.attachPreparedClip(
        candidateId,
        slotKey,
        dto,
        asset,
        user,
      ),
    );
  }

  /** The fetch tool finished preparing a slot, with notes on results it skipped. */
  @Post('candidates/:candidateId/media/:slotKey/prepared-clips/done')
  async finishVoicePreparation(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: PreparedClipsDoneDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return answer(
      user,
      await this.media.finishVoicePreparation(candidateId, slotKey, dto, user),
    );
  }

  /** The fetch tool could not bring a chosen clip: the slot stops waiting. */
  @Post('candidates/:candidateId/media/:slotKey/fetch-failure')
  async reportMediaFetchFailure(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: CandidateMediaFetchFailureDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return answer(
      user,
      await this.media.reportFetchFailure(candidateId, slotKey, dto, user),
    );
  }
}

/** The link itself: seen, made and revoked by an Admin, never by the service. */
@ApiTags('Content Engine Review')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/media-fetch-service')
export class ContentEngineMediaFetchLinkController {
  constructor(private readonly service: MediaFetchServiceService) {}

  @Get()
  async status() {
    return envelope(await this.service.status());
  }

  @Post('link')
  async link(
    @Body() dto: MediaFetchLinkDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.service.link(dto.code, user.id));
  }

  @Post('revoke')
  async revoke(@CurrentUser() user: AuthenticatedUser) {
    return envelope(await this.service.revoke(user.id));
  }
}
