import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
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

export class SongLibraryDecisionDto {
  /** `proposed` takes a decision back. */
  @IsIn([...SONG_LIBRARY_STATUSES])
  status!: SongLibraryStatus;

  /** Left out, the tick stays as it was. */
  @IsOptional()
  @IsBoolean()
  openingGivesTitle?: boolean;
}
