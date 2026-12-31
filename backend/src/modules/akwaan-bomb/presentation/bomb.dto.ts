import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { BombCity, bombCity } from '../domain/bomb-city';
import { BOMB_OPTIONS_MAX } from '../domain/bomb-question';

export class BombPhoneDto {
  /** The random id this phone keeps for itself, `/mini`'s own. */
  @IsUUID()
  phoneId!: string;
}

export class OpenBombDto extends BombPhoneDto {
  /** From a friend's link. Any short text: a wrong one gets its own line. */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  token?: string;
}

export class CatchBombDto extends OpenBombDto {
  @IsOptional()
  @IsUUID()
  bombId?: string;

  /** Not on the list, or not known: no city, never a refusal. */
  @IsOptional()
  @Transform(({ value }) => bombCity(value))
  city?: BombCity;
}

export class BombTurnDto extends BombPhoneDto {
  @IsUUID()
  turnId!: string;
}

export class AnswerBombDto extends BombTurnDto {
  /** The choice's place, or `null` when the seven seconds ran out. */
  @ValidateIf((_, value) => value !== null)
  @IsInt()
  @Min(0)
  @Max(BOMB_OPTIONS_MAX - 1)
  choice!: number | null;
}

export class ThrowBombDto extends BombTurnDto {
  @IsIn(['stranger', 'friend'])
  to!: 'stranger' | 'friend';

  @IsOptional()
  @IsString()
  @MaxLength(60)
  name?: string;
}

export class NameBombDto extends BombTurnDto {
  @IsString()
  @MaxLength(60)
  name!: string;
}

/** The one step the server cannot see for itself. */
export class CountBombDto extends BombPhoneDto {
  @IsIn(['mini'])
  event!: 'mini';
}

export class BombTurnParamDto {
  @IsString()
  @Matches(/^[0-9a-f-]{36}$/)
  turnId!: string;
}

export class BombSwitchDto {
  @IsBoolean()
  enabled!: boolean;
}
