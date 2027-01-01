import {
  ArrayMaxSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { BOMB_PLACES, BombPlace } from '../domain/bomb-region';
import { BOMB_PAGE_COUNTS } from '../domain/bomb-rules';

const given = (_: unknown, value: unknown) => value !== null;

export class OfferBombDto {
  /** A friend's token. Any short text: a wrong one gets its own line. */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  link?: string;
}

export class CatchBombDto {
  @IsString()
  @MaxLength(64)
  offerId!: string;

  @ValidateIf(given)
  @IsIn(BOMB_PLACES)
  region!: BombPlace | null;
}

/** Which of a turn's questions is meant: how many skips were left with it. */
export class HeldBombDto {
  /** Not said by pages opened before there were skips. */
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(20)
  skipsLeft?: number;
}

export class SkipBombDto {
  @IsInt()
  @Min(1)
  @Max(20)
  skipsLeft!: number;
}

export class AnswerBombDto extends HeldBombDto {
  /** `null` when the seven seconds ran out. */
  @ValidateIf(given)
  @IsString()
  @MaxLength(8)
  optionId!: string | null;
}

export class ThrowBombDto {
  @IsIn(['stranger', 'friend'])
  to!: 'stranger' | 'friend';

  /** With a friend's throw. Screened after this. */
  @ValidateIf(({ to }: ThrowBombDto) => to === 'friend')
  @IsString()
  @MaxLength(200)
  name?: string;
}

export class NameBombDto {
  @IsString()
  @MaxLength(200)
  name!: string;
}

export class SeenNewsDto {
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @MaxLength(64, { each: true })
  throwIds!: string[];
}

export class CountBombDto {
  @IsIn(BOMB_PAGE_COUNTS)
  event!: (typeof BOMB_PAGE_COUNTS)[number];
}

export class BombTurnParamDto {
  @IsString()
  @Matches(/^[0-9a-f-]{36}$/)
  turnId!: string;
}

export class BombThrowParamDto {
  @IsString()
  @Matches(/^[0-9a-f-]{36}$/)
  throwId!: string;
}

export class BombSwitchDto {
  @IsBoolean()
  enabled!: boolean;
}
