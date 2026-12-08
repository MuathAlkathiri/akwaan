import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
import { worldContentAssetInterceptor } from '../../world-content/presentation/world-content.http';
import { MediaLibraryService } from '../application/media-library.service';
import { VEHICLE_PHOTO_MAX_ZIP_BYTES } from '../domain/vehicle-photo';
import {
  MediaLibraryAdoptDto,
  MediaLibraryEntryDto,
  MediaLibrarySuggestionsDto,
} from './content-engine-media-library.dto';

const envelope = <T>(data: T) => ({ data });

const vehiclePhotosZipInterceptor = FileInterceptor('file', {
  limits: { fileSize: VEHICLE_PHOTO_MAX_ZIP_BYTES },
  fileFilter: (_request, file, callback) => {
    const isZipName = /\.zip$/i.test(file.originalname ?? '');
    const isZipMime =
      /^(application\/(x-)?zip(-compressed)?|application\/octet-stream|multipart\/x-zip)$/i.test(
        file.mimetype ?? '',
      );
    if (!isZipName && !isZipMime) {
      callback(
        new BadRequestException({
          code: 'VEHICLE_ZIP_INVALID',
          message: 'File must be a .zip archive',
        }),
        false,
      );
      return;
    }
    callback(null, true);
  },
});

@ApiTags('Content Engine Media Library')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/content-engine/media-library')
export class ContentEngineMediaLibraryController {
  constructor(private readonly library: MediaLibraryService) {}

  @Get()
  async list() {
    return envelope(await this.library.list());
  }

  /** Which players a drawing needs a face for, and which we already hold. */
  @Get('player-faces')
  async playerFaces() {
    return envelope(await this.library.playerFaces());
  }

  /**
   * What the licensed providers hold for one subject.
   *
   * POST rather than GET: the subject is an Arabic name, and a name in a path
   * segment is a name that survives one proxy and not the next.
   */
  @Post('suggestions')
  async suggestions(@Body() dto: MediaLibrarySuggestionsDto) {
    return envelope(await this.library.suggestions(dto.name, dto.kind));
  }

  /** Stores the picture a reviewer chose, with its licence on the record. */
  @Post('adopt')
  async adopt(
    @Body() dto: MediaLibraryAdoptDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.library.adoptSuggestion(dto, user));
  }

  @Post('vehicle-photos/import')
  @UseInterceptors(vehiclePhotosZipInterceptor)
  @ApiConsumes('multipart/form-data')
  async importVehiclePhotos(
    @UploadedFile()
    file: { buffer?: Buffer; originalname?: string } | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.library.importVehiclePhotosZip(file, user));
  }

  @Post()
  @UseInterceptors(worldContentAssetInterceptor)
  @ApiConsumes('multipart/form-data')
  async add(
    @Body() dto: MediaLibraryEntryDto,
    @UploadedFile() asset: { buffer?: Buffer } | undefined,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    return envelope(await this.library.add(dto, asset, user));
  }

  @Delete(':id')
  async remove(@Param('id') id: string) {
    return envelope(await this.library.remove(id));
  }
}
