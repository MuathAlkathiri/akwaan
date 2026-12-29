import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { MUSIC_SCOPES } from '../domain/song-sources';
import {
  SONG_LIBRARY_STATUSES,
  type SongLibraryStatus,
} from '../domain/song-library';

export class SongLibraryQueryDto {
  @IsOptional()
  @IsIn([...SONG_LIBRARY_STATUSES])
  status?: SongLibraryStatus;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  scopeKey?: string;
}

/** The only seconds of a trend song people know. */
export class SongViralPartDto {
  @IsString() @MaxLength(500) sourceUrl!: string;
  @IsNumber() @Min(0) startSeconds!: number;
  @IsNumber() @Min(0) endSeconds!: number;
}

export class SongSingerDecisionDto {
  @IsIn(['confirmed', 'rejected'])
  status!: 'confirmed' | 'rejected';

  @IsOptional()
  @IsIn([...MUSIC_SCOPES])
  scopeKey?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  @Matches(/[\u0600-\u06ff]/)
  nameAr?: string;
}

export class SongLibraryDecisionDto {
  /** `proposed` takes a decision back. */
  @IsIn([...SONG_LIBRARY_STATUSES])
  status!: SongLibraryStatus;

  /** Left out, the tick stays as it was. */
  @IsOptional()
  @IsBoolean()
  openingGivesTitle?: boolean;

  /** People know the song only by the part that went viral. */
  @IsOptional()
  @IsBoolean()
  trendOnly?: boolean;

  @IsOptional()
  @ValidateNested()
  @Type(() => SongViralPartDto)
  viralPart?: SongViralPartDto;
}
