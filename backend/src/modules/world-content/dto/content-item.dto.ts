import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayNotEmpty,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsMongoId,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import {
  ChallengeAnswerMode,
  ContentItemStatus,
  ContentMediaType,
  RYO_CLIP_MAX_DURATION_MS,
  VoteConsensusRule,
} from '../domain/world-content.constants';
import { CLOSEST_REVEAL_SOUND_MAX_SECONDS } from '../domain/world-content.types';
import { ContentAssetDto, LocalizedTextDto } from './world-content-shared.dto';

export class ContentAnswerOptionDto {
  @IsString() @MaxLength(60) id: string;

  @ValidateNested() @Type(() => LocalizedTextDto) label: LocalizedTextDto;
}

export class ContentSplitFragmentDto {
  @ApiProperty({ description: 'Which seat privately receives this fragment' })
  @IsInt()
  @Min(1)
  seat: number;

  @ValidateNested() @Type(() => LocalizedTextDto) clue: LocalizedTextDto;
}

export class ContentSplitPayloadDto {
  @ApiProperty({ type: [ContentSplitFragmentDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ValidateNested({ each: true })
  @Type(() => ContentSplitFragmentDto)
  fragments: ContentSplitFragmentDto[];
}

/**
 * One transport shape for all six answer modes, discriminated by `mode`.
 * Structural validity per mode is decided by ContentItemCompatibilityPolicy so
 * the rule exists exactly once (roadmap 14).
 */
export class ContentAnswerPayloadDto {
  @ApiProperty({ enum: ChallengeAnswerMode })
  @IsEnum(ChallengeAnswerMode)
  mode: ChallengeAnswerMode;

  @ApiPropertyOptional({ type: [ContentAnswerOptionDto], nullable: true })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContentAnswerOptionDto)
  options?: ContentAnswerOptionDto[] | null;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(60)
  correctOptionId?: string;

  @ApiPropertyOptional() @IsOptional() @IsNumber() correctValue?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @IsNumber()
  @Min(0)
  acceptedTolerance?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  acceptedAnswers?: string[];

  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  keyWords?: string[];

  @ApiPropertyOptional({ enum: VoteConsensusRule })
  @IsOptional()
  @IsEnum(VoteConsensusRule)
  consensusRule?: VoteConsensusRule;

  @ApiPropertyOptional({ type: ContentSplitPayloadDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContentSplitPayloadDto)
  splitPayload?: ContentSplitPayloadDto;
}

export class ContentItemMediaAssetDto extends ContentAssetDto {
  @ApiPropertyOptional({
    description: 'A video clip length, as its upload reported it',
    minimum: 1,
    maximum: RYO_CLIP_MAX_DURATION_MS,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(RYO_CLIP_MAX_DURATION_MS)
  durationMs?: number;
}

export class ContentItemMediaDto {
  @ApiProperty({ enum: ContentMediaType })
  @IsEnum(ContentMediaType)
  type: ContentMediaType;

  @ApiProperty({ type: [ContentItemMediaAssetDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ContentItemMediaAssetDto)
  assets: ContentItemMediaAssetDto[];
}

/** What the reveal shows or plays: a sound there may be a longer one. */
export class ContentItemRevealAssetDto extends ContentAssetDto {
  @ApiPropertyOptional({
    description: 'How long the sound of a closest reveal is',
    minimum: 1,
    maximum: CLOSEST_REVEAL_SOUND_MAX_SECONDS * 1000,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(CLOSEST_REVEAL_SOUND_MAX_SECONDS * 1000)
  durationMs?: number;
}

export class ContentItemRevealMediaDto {
  @ApiProperty({ enum: ContentMediaType })
  @IsEnum(ContentMediaType)
  type: ContentMediaType;

  @ApiProperty({ type: [ContentItemRevealAssetDto] })
  @IsArray()
  @ValidateNested({ each: true })
  // Only a sound may be the longer one; a video keeps its own limit.
  @Type((options) =>
    (options?.object as { type?: unknown } | undefined)?.type ===
    ContentMediaType.AUDIO
      ? ContentItemRevealAssetDto
      : ContentItemMediaAssetDto,
  )
  assets: ContentItemRevealAssetDto[];
}

export class ContentItemMetadataDto {
  @IsOptional() @IsString() @MaxLength(200) source?: string;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string;
  @IsOptional() @IsArray() @IsString({ each: true }) tags?: string[];
  @IsOptional() @IsString() @MaxLength(200) familyKey?: string;
  @IsOptional() @IsString() @MaxLength(200) subject?: string;
  @IsOptional() @IsString() @MaxLength(200) entityId?: string;
  /** Where a clip was taken from. For the Admin; never sent to a game. */
  @IsOptional()
  @IsString()
  @MaxLength(2048)
  @Matches(/^https?:\/\/\S+$/i, {
    message: 'mediaSourceUrl must be an absolute http(s) URL',
  })
  mediaSourceUrl?: string;
}

export class CreateContentItemDto {
  @ApiProperty({ description: 'Owning Scope; the World is derived from it' })
  @IsMongoId()
  scopeId: string;

  @ValidateNested() @Type(() => LocalizedTextDto) prompt: LocalizedTextDto;

  @ApiProperty({ type: [String] })
  @IsArray()
  @IsMongoId({ each: true })
  compatibleChallengeTypeIds: string[];

  @ApiPropertyOptional({ type: ContentItemMediaDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContentItemMediaDto)
  media?: ContentItemMediaDto;

  @ApiPropertyOptional({ type: ContentItemRevealMediaDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContentItemRevealMediaDto)
  revealMedia?: ContentItemRevealMediaDto;

  @ApiProperty({ type: ContentAnswerPayloadDto })
  @ValidateNested()
  @Type(() => ContentAnswerPayloadDto)
  answerPayload: ContentAnswerPayloadDto;

  @ApiPropertyOptional({ description: 'Mechanic-specific extras' })
  @IsOptional()
  @IsObject()
  mechanicPayload?: Record<string, unknown>;

  @ApiPropertyOptional({
    description: 'Defaults to true for Relational-only content (roadmap 6.4)',
  })
  @IsOptional()
  @IsBoolean()
  isReusableAcrossSessions?: boolean;

  @IsOptional() @IsEnum(ContentItemStatus) status?: ContentItemStatus;

  @ApiPropertyOptional({ type: ContentItemMetadataDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => ContentItemMetadataDto)
  metadata?: ContentItemMetadataDto;
}

export class UpdateContentItemDto extends PartialType(CreateContentItemDto) {}

export class QueryContentItemsDto {
  @IsOptional() @IsMongoId() worldId?: string;
  @IsOptional() @IsMongoId() scopeId?: string;
  @IsOptional() @IsMongoId() challengeTypeId?: string;
  @IsOptional() @IsEnum(ContentItemStatus) status?: ContentItemStatus;
}

/** The Admin's «احتياطي» switch, applied to one item or a selection. */
export class SetContentItemsFallbackDto {
  @IsArray()
  @ArrayNotEmpty()
  @ArrayMaxSize(5000)
  @IsMongoId({ each: true })
  itemIds!: string[];

  @IsBoolean()
  isFallback!: boolean;
}
