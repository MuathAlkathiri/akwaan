import {
  ArrayMaxSize,
  IsArray,
  IsInt,
  IsObject,
  IsIn,
  IsBoolean,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  Matches,
  ValidateIf,
} from 'class-validator';
import { PLAYER_AVATAR_KEYS } from '../domain/player-avatars';
import { TEAM_NAME_WIRE_MAX_LENGTH } from '../domain/team-names';

export class CreateLiveGameSessionDto {
  @IsString()
  modeKey!: string;

  @IsInt()
  @Min(1)
  modeVersion!: number;

  /**
   * The colour each team wears, positional: first team, then second.
   *
   * Optional, and deliberately not validated against a colour list: which colours
   * exist is a presentation concern the client owns, and a server that also knew the
   * palette would be a second source of truth for it. An id the client does not
   * recognise falls back to that team's default.
   */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(8)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  teamColorIds?: string[];
}

export class LiveSessionMutationDto {
  @IsUUID()
  commandId!: string;

  @IsInt()
  @Min(0)
  expectedRevision!: number;

  @IsOptional()
  @IsString()
  clientTimestamp?: string;
}

export class LiveSessionSocketMutationDto extends LiveSessionMutationDto {
  @IsUUID()
  sessionId!: string;
}

export class LiveSessionTurnMutationDto extends LiveSessionSocketMutationDto {
  @IsOptional()
  @IsUUID()
  teamId?: string;

  @IsString()
  @MaxLength(100)
  reason!: string;
}

export class FinishLiveSessionDto extends LiveSessionSocketMutationDto {
  @IsString()
  @MaxLength(100)
  reason!: string;

  @IsOptional()
  @IsUUID()
  winnerTeamId?: string;

  @IsOptional()
  @IsObject()
  metadata?: Record<string, string | number | boolean>;
}

export class SubscribeLiveSessionDto {
  @IsUUID()
  sessionId!: string;
}

export class ReconnectLiveSessionDto extends LiveSessionMutationDto {
  @IsString()
  reconnectToken!: string;
}

export class CreateJoinAccessDto {
  @IsIn(['explicit', 'balanced', 'host-assigned'])
  assignmentPolicy!: 'explicit' | 'balanced' | 'host-assigned';

  @IsOptional()
  @IsUUID()
  teamScopeId?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  maximumParticipantCount?: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  teamCapacity?: number;

  @IsOptional()
  @IsInt()
  @Min(5)
  expiresInMinutes?: number;
}

export class JoinLiveSessionDto {
  @IsString()
  @MaxLength(40)
  /**
   * A human display name, Unicode-aware.
   *
   * `\p{M}` is the fix: Arabic diacritics are *combining marks*, not letters, so
   * a letters-and-numbers pattern rejected "مُعاذ" and "مُحَمَّد" while accepting
   * "معاذ" — players were being told their own name was invalid.
   *
   * Deliberately still a whitelist rather than a loosened free-text field: format
   * characters (`\p{Cf}`) stay out, which is what keeps bidi overrides and
   * zero-width joiners from being smuggled into a name every phone renders.
   */
  @Matches(/^[\p{L}\p{M}\p{N} _-]+$/u)
  displayName!: string;

  @IsOptional()
  @IsUUID()
  requestedTeamId?: string;

  /**
   * The character the player picked. Omitted when they did not choose, and the
   * session hands out the first free one rather than refusing the join.
   */
  @IsOptional()
  @IsIn([...PLAYER_AVATAR_KEYS])
  avatarKey?: string;

  @IsUUID()
  joinRequestId!: string;

  @IsOptional()
  @IsObject()
  device?: { label?: string; platform?: string };
}

export class AssignParticipantTeamDto extends LiveSessionMutationDto {
  @IsUUID()
  teamId!: string;
}

/**
 * The host naming a team's lobby captain. `null` clears it: the team then
 * rotates its actions automatically.
 */
export class SetTeamCaptainDto extends LiveSessionMutationDto {
  @IsOptional()
  @IsUUID()
  participantId!: string | null;
}

/**
 * The host renaming a team. Normalised and length-checked by the session, so
 * an over-long name comes back as `INVALID_TEAM_NAME`; the bound here only
 * refuses a payload that is not a name at all.
 */
export class RenameTeamDto extends LiveSessionMutationDto {
  @IsString()
  @MaxLength(TEAM_NAME_WIRE_MAX_LENGTH)
  name!: string;
}

/** A player choosing their own side, as opposed to the host assigning it. */
export class ChooseOwnTeamDto extends LiveSessionMutationDto {
  @IsUUID()
  teamId!: string;
}

export class ParticipantReadinessDto extends LiveSessionMutationDto {
  @ValidateIf((value: ParticipantReadinessDto) => value.ready !== undefined)
  @IsBoolean()
  ready?: boolean;
}
