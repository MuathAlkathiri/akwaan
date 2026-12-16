import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOperation,
  ApiProperty,
  ApiTags,
} from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsMongoId,
} from 'class-validator';
import { CurrentUser } from '../../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { AuthenticatedUser } from '../../auth/auth.types';
import { MatchSetupContentCheck } from '../application/match-setup-content-check.service';
import { MATCH_SCOPES_PER_OCCURRENCE } from '../domain/match.constants';

export class ScopeAvailabilityQueryDto {
  @ApiProperty({
    description: 'Comma-separated World ids.',
    type: String,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.split(',').filter(Boolean) : value,
  )
  @IsArray()
  // The World step shows a handful; a cap keeps one request bounded.
  @ArrayMaxSize(30)
  @IsMongoId({ each: true })
  worldIds!: string[];
}

export class ScopeCheckDto {
  @ApiProperty()
  @IsMongoId()
  worldId!: string;

  @ApiProperty({ type: [String] })
  @IsArray()
  @ArrayMinSize(MATCH_SCOPES_PER_OCCURRENCE)
  @ArrayMaxSize(MATCH_SCOPES_PER_OCCURRENCE)
  @IsMongoId({ each: true })
  selectedScopeIds!: string[];
}

/**
 * What the setup screen needs to know before the host can continue, always
 * about the caller's own account: which Scopes it has used up, and whether
 * it has seen too much of four picked Scopes to play them. Nothing here writes.
 */
@ApiTags('match-setup')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('match-setup')
export class MatchSetupController {
  constructor(private readonly check: MatchSetupContentCheck) {}

  @Get('scope-availability')
  @ApiOperation({
    summary: 'Scopes this account has used up, per World',
    description:
      'A Scope is used up when it has ready questions on the World board and the account has seen every one of them. A World with fewer than four open Scopes cannot be picked.',
  })
  scopeAvailability(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ScopeAvailabilityQueryDto,
  ) {
    return this.check.scopeAvailability(user.id, query.worldIds);
  }

  @Post('scope-check')
  @ApiOperation({
    summary: 'Whether this account can still play four Scopes',
    description:
      'Runs the launch draw for each launchable board position of the World, against this account. When the account has seen too much for one, names the picked Scope with the fewest unseen questions for it. A position the catalogue cannot fill for anyone is not refused; the board shows it as unavailable.',
  })
  async scopeCheck(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: ScopeCheckDto,
  ) {
    const shortfall = await this.check.checkOccurrence({
      ownerAccountId: user.id,
      worldId: body.worldId,
      selectedScopeIds: body.selectedScopeIds,
    });
    return shortfall ? { ok: false, shortfall } : { ok: true };
  }
}
