import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsMongoId,
  IsOptional,
  IsString,
  MaxLength,
  Max,
  Min,
} from 'class-validator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { AdminActivityService } from '../application/admin-activity.service';
import { SystemHealthService } from '../application/system-health.service';
import {
  ACTIVITY_PAGE_LIMIT,
  ACTIVITY_PAGE_MAX,
  MATCH_FILTERS,
  type MatchFilter,
  PURCHASE_FILTERS,
  type PurchaseFilter,
  USERS_PAGE_LIMIT,
} from '../domain/activity';

class PageDto {
  @IsOptional()
  @IsISO8601()
  before?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(ACTIVITY_PAGE_MAX)
  limit?: number;

  @IsOptional()
  @Transform(({ value }) => value === true || value === 'true')
  @IsBoolean()
  includeAdmins?: boolean;

  /** One account's rows only, for its profile. */
  @IsOptional()
  @IsMongoId()
  accountId?: string;
}

export class PurchasesQueryDto extends PageDto {
  @IsOptional()
  @IsIn(PURCHASE_FILTERS)
  filter?: PurchaseFilter;
}

export class MatchesQueryDto extends PageDto {
  @IsOptional()
  @IsIn(MATCH_FILTERS)
  filter?: MatchFilter;
}

export class UsersQueryDto {
  /** Name, email or phone, anywhere in it. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  q?: string;

  /** The previous page's `nextCursor`. */
  @IsOptional()
  @IsString()
  @MaxLength(64)
  cursor?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(ACTIVITY_PAGE_MAX)
  limit?: number;
}

const page = (dto: PageDto) => ({
  before: dto.before ? new Date(dto.before) : undefined,
  limit: dto.limit ?? ACTIVITY_PAGE_LIMIT,
  includeAdmins: dto.includeAdmins ?? false,
  accountId: dto.accountId,
});

@ApiTags('Admin overview')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminActivityController {
  constructor(
    private readonly activity: AdminActivityService,
    private readonly health: SystemHealthService,
  ) {}

  @Get('purchases')
  @ApiOperation({
    operationId: 'adminPurchases',
    summary: 'Purchases, newest first, with the account named',
  })
  async purchases(@Query() query: PurchasesQueryDto) {
    return {
      data: await this.activity.purchasesPage({
        filter: query.filter ?? 'all',
        ...page(query),
      }),
    };
  }

  @Get('matches')
  @ApiOperation({
    operationId: 'adminMatches',
    summary: 'Matches, newest first, with the owner named',
  })
  async matches(@Query() query: MatchesQueryDto) {
    return {
      data: await this.activity.matchesPage({
        filter: query.filter ?? 'all',
        ...page(query),
      }),
    };
  }

  @Get('users')
  @ApiOperation({
    operationId: 'adminUsers',
    summary:
      'Accounts, newest sign-up first, with balance, Matches, purchases and last activity',
  })
  async users(@Query() query: UsersQueryDto) {
    return {
      data: await this.activity.usersPage({
        query: query.q,
        cursor: query.cursor,
        limit: query.limit ?? USERS_PAGE_LIMIT,
      }),
    };
  }

  @Get('accounts/:accountId')
  @ApiOperation({
    operationId: 'adminAccountProfile',
    summary: 'One account: who, since when, what it bought and played',
  })
  async account(@Param('accountId') accountId: string) {
    const profile = await this.activity.accountProfile(accountId);
    if (!profile) throw new NotFoundException('No such account');
    return { data: profile };
  }

  @Get('players-left')
  @ApiOperation({
    operationId: 'adminPlayersLeft',
    summary: 'Per World, players close to having seen every question',
  })
  async playersLeft() {
    return { data: await this.activity.playersLeft() };
  }

  @Get('system-health')
  @ApiOperation({
    operationId: 'adminSystemHealth',
    summary: 'Running commit, database, payment keys, last sale and Match',
  })
  async systemHealth() {
    return { data: await this.health.read() };
  }
}
