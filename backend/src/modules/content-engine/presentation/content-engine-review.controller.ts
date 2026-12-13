import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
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
import { ContentEngineReviewService } from '../application/content-engine-review.service';
import {
  CandidateMediaReviewService,
  UploadedCandidateMediaFile,
} from '../application/candidate-media-review.service';
import {
  BulkApproveAndPublishDto,
  CandidateApprovalDto,
  CandidateAssessmentDto,
  CandidateEditDto,
  CandidateMediaAttachDto,
  CandidateMediaFetchFailureDto,
  CandidateMediaReviewDto,
  CandidateMediaRightsAcknowledgementDto,
  CandidateMediaSuggestionDto,
  CandidateRejectionDto,
  CreateCandidateDraftDto,
  ReviewCandidateQueryDto,
} from './content-engine-review.dto';

const envelope = <T>(data: T) => ({ data });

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

@ApiTags('Content Engine Review')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine')
export class ContentEngineReviewController {
  constructor(
    private readonly review: ContentEngineReviewService,
    private readonly media: CandidateMediaReviewService,
  ) {}

  @Get('candidates')
  async list(@Query() query: ReviewCandidateQueryDto) {
    return envelope(await this.review.list(query));
  }

  @Get('jobs/:jobId/spending')
  async spending(@Param('jobId') jobId: string) {
    return envelope(await this.review.spending(jobId));
  }

  @Get('candidates/:candidateId')
  async detail(@Param('candidateId') candidateId: string) {
    return envelope(await this.review.detail(candidateId));
  }

  @Patch('candidates/:candidateId')
  async edit(
    @Param('candidateId') candidateId: string,
    @Body() dto: CandidateEditDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.review.edit(candidateId, dto, user));
  }

  @Post('candidates/:candidateId/assessment')
  async assess(
    @Param('candidateId') candidateId: string,
    @Body() dto: CandidateAssessmentDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.review.assess(candidateId, dto, user));
  }

  @Post('candidates/bulk-approve-and-publish')
  async bulkApproveAndPublish(
    @Body() dto: BulkApproveAndPublishDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.review.bulkApproveAndPublish(dto, user, this.media),
    );
  }

  @Post('candidates/:candidateId/approve')
  async approve(
    @Param('candidateId') candidateId: string,
    @Body() dto: CandidateApprovalDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.review.approve(candidateId, dto, user));
  }

  @Post('candidates/:candidateId/reject')
  async reject(
    @Param('candidateId') candidateId: string,
    @Body() dto: CandidateRejectionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.review.reject(candidateId, dto, user));
  }

  @Post('candidates/:candidateId/rescreen')
  async rescreen(
    @Param('candidateId') candidateId: string,
    @Body() dto: CreateCandidateDraftDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.review.rescreenCandidate(
        candidateId,
        dto.expectedRevision,
        user,
      ),
    );
  }

  @Post('candidates/:candidateId/create-draft')
  async createDraft(
    @Param('candidateId') candidateId: string,
    @Body() dto: CreateCandidateDraftDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.review.createDraft(candidateId, dto.expectedRevision, user),
    );
  }

  @Post('candidates/:candidateId/publish-ready')
  async publishReady(
    @Param('candidateId') candidateId: string,
    @Body() dto: CreateCandidateDraftDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.review.publishReady(candidateId, dto.expectedRevision, user),
    );
  }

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
    return envelope(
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

  /** The fetch tool could not bring a chosen clip: the slot stops waiting. */
  @Post('candidates/:candidateId/media/:slotKey/fetch-failure')
  async reportMediaFetchFailure(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: CandidateMediaFetchFailureDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.media.reportFetchFailure(candidateId, slotKey, dto, user),
    );
  }

  @Post('candidates/:candidateId/media/:slotKey/suggestion')
  async attachSuggestedMedia(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: CandidateMediaSuggestionDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.media.attachSuggestion(candidateId, slotKey, dto, user),
    );
  }

  @Post('candidates/:candidateId/media/:slotKey/review')
  async reviewMedia(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: CandidateMediaReviewDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.media.recordReview(candidateId, slotKey, dto, user),
    );
  }

  @Post('candidates/:candidateId/media/:slotKey/rights-acknowledgement')
  async acknowledgeMediaRights(
    @Param('candidateId') candidateId: string,
    @Param('slotKey') slotKey: string,
    @Body() dto: CandidateMediaRightsAcknowledgementDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(
      await this.media.acknowledgeRights(candidateId, slotKey, dto, user),
    );
  }
}
