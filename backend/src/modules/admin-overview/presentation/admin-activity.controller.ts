import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  Max,
  Min,
} from 'class-validator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { AdminActivityService } from '../application/admin-activity.service';
import {
  ACTIVITY_PAGE_LIMIT,
  ACTIVITY_PAGE_MAX,
  MATCH_FILTERS,
  type MatchFilter,
  PURCHASE_FILTERS,
  type PurchaseFilter,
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

const page = (dto: PageDto) => ({
  before: dto.before ? new Date(dto.before) : undefined,
  limit: dto.limit ?? ACTIVITY_PAGE_LIMIT,
  includeAdmins: dto.includeAdmins ?? false,
});

@ApiTags('Admin overview')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin')
export class AdminActivityController {
  constructor(private readonly activity: AdminActivityService) {}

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
}
