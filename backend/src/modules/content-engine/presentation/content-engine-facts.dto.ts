import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { FACT_STATUSES, type FactStatus } from '../domain/engine-facts';

const KEY = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export class FactFamilyDto {
  @IsString()
  @MaxLength(80)
  @Matches(KEY)
  worldKey!: string;

  @IsString()
  @MaxLength(80)
  @Matches(KEY)
  scopeKey!: string;

  @IsString()
  @MaxLength(80)
  @Matches(KEY)
  familyKey!: string;
}

export class FactListDto extends FactFamilyDto {
  @IsOptional()
  @IsIn([...FACT_STATUSES])
  status?: FactStatus;
}

export class FactRunDto extends FactFamilyDto {
  /** Confirmed facts wanted. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  target?: number;

  /** One year only, for a recipe that walks years. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1950)
  @Max(2100)
  year?: number;
}
