import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsMongoId,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  MaxLength,
} from 'class-validator';
import { PLAYER_AVATAR_KEYS } from '../../live-game-sessions/domain/player-avatars';
import { MATCH_SCOPES_PER_OCCURRENCE } from '../domain/match.constants';
import { MatchCommandDto } from './match.dto';

export class DrawMiniMatchScopesDto {
  @ApiProperty({ description: 'A random id this phone keeps for itself' })
  @IsUUID()
  phoneId!: string;

  @ApiProperty()
  @IsMongoId()
  worldId!: string;
}

export class CreateMiniMatchDto extends DrawMiniMatchScopesDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(MATCH_SCOPES_PER_OCCURRENCE)
  @ArrayMaxSize(MATCH_SCOPES_PER_OCCURRENCE)
  @IsString({ each: true })
  selectedScopeIds!: string[];

  @ApiProperty({ description: 'As the join page takes it' })
  @IsString()
  @MaxLength(40)
  @Matches(/^[\p{L}\p{M}\p{N} _-]+$/u)
  displayName!: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsIn([...PLAYER_AVATAR_KEYS])
  avatarKey?: string;

  @ApiProperty()
  @IsUUID()
  requestId!: string;
}

export class ChangeMiniMatchScopesDto extends MatchCommandDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(MATCH_SCOPES_PER_OCCURRENCE)
  @ArrayMaxSize(MATCH_SCOPES_PER_OCCURRENCE)
  @IsString({ each: true })
  selectedScopeIds!: string[];
}
