import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  MinLength,
  ValidateIf,
} from 'class-validator';
import {
  AUTOPILOT_MECHANICS,
  DEFAULT_AUTOPILOT_SETTINGS as START,
} from '../domain/autopilot-settings';

/** Left out, a setting stays as it is; null is not a value for any of them. */
const Given = () =>
  ValidateIf((_dto: object, value: unknown) => value !== undefined);

/**
 * The settings that change, and no others. Here only the types are checked;
 * `settingsProblem` checks the ranges and the names, and answers in Arabic.
 */
export class AutopilotSettingsDto {
  @ApiPropertyOptional({ example: START.enabled })
  @Given()
  @IsBoolean()
  enabled?: boolean;

  @ApiPropertyOptional({ example: START.dailyMoneySar })
  @Given()
  @IsNumber()
  dailyMoneySar?: number;

  @ApiPropertyOptional({ example: START.dailySearches })
  @Given()
  @IsNumber()
  dailySearches?: number;

  @ApiPropertyOptional({ example: START.maxWaiting })
  @Given()
  @IsNumber()
  maxWaiting?: number;

  @ApiPropertyOptional({ example: START.stockTarget })
  @Given()
  @IsNumber()
  stockTarget?: number;

  @ApiPropertyOptional({ enum: AUTOPILOT_MECHANICS, isArray: true })
  @Given()
  @IsArray()
  @IsString({ each: true })
  mechanicKeys?: string[];

  @ApiPropertyOptional({ example: START.excludedWorldKeys })
  @Given()
  @IsArray()
  @IsString({ each: true })
  excludedWorldKeys?: string[];
}

/** «رجّعها»: a cell, or one family in it. */
export class AutopilotResumeDto {
  @ApiProperty({ example: 'food' })
  @IsString()
  @MinLength(1)
  worldKey!: string;

  @ApiProperty({ example: 'coffee' })
  @IsString()
  @MinLength(1)
  scopeKey!: string;

  @ApiProperty({ example: 'closest' })
  @IsString()
  @MinLength(1)
  mechanicKey!: string;

  @ApiPropertyOptional({ description: 'Left out: the whole cell.' })
  @IsOptional()
  @IsString()
  @MinLength(1)
  familyKey?: string;
}
