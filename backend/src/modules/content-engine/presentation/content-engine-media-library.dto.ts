import {
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { BOMB_IMAGE_KINDS } from '../domain/candidate-media-intent';

/** Multipart fields sent beside the image when adding a library picture. */
export class MediaLibraryEntryDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  nameAr?: string;

  /** Other names the subject goes by, separated by commas or new lines. */
  @IsOptional()
  @IsString()
  @MaxLength(2000)
  aliases?: string;

  @IsOptional()
  @IsIn([...BOMB_IMAGE_KINDS])
  kind?: string;
}

/** Asking the licensed providers what pictures they hold of one subject. */
export class MediaLibrarySuggestionsDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsOptional()
  @IsIn([...BOMB_IMAGE_KINDS])
  kind?: string;
}

/** Storing one of those pictures: the names, plus where it came from. */
export class MediaLibraryAdoptDto extends MediaLibraryEntryDto {
  /** The suggestion's `downloadUrl`, unchanged. */
  @IsString()
  @IsNotEmpty()
  @MaxLength(2048)
  url!: string;

  /** Which provider offered it, kept on the asset's provenance. */
  @IsOptional()
  @IsString()
  @MaxLength(80)
  provider?: string;

  /** The licence exactly as the provider stated it. */
  @IsOptional()
  @IsString()
  @MaxLength(500)
  licenceNote?: string;
}
