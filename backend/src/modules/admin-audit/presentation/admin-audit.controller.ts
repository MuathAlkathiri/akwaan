import { Controller, Get, Query, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsISO8601,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { Roles } from '../../../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { UserRole } from '../../users/schemas/user.schema';
import { AdminAuditService } from '../application/admin-audit.service';
import {
  AUDIT_AREAS,
  AUDIT_PAGE_LIMIT,
  AUDIT_PAGE_MAX,
  type AuditArea,
} from '../domain/audit-actions';
import { AUDIT_OUTCOMES, type AuditOutcome } from '../domain/audit-log';

export class AuditLogQueryDto {
  @IsOptional()
  @IsISO8601()
  before?: string;

  @IsOptional()
  @Transform(({ value }) => Number(value))
  @IsInt()
  @Min(1)
  @Max(AUDIT_PAGE_MAX)
  limit?: number;

  @IsOptional()
  @IsString()
  actorId?: string;

  @IsOptional()
  @IsIn(AUDIT_AREAS)
  area?: AuditArea;

  @IsOptional()
  @IsIn(AUDIT_OUTCOMES)
  outcome?: AuditOutcome;
}

@ApiTags('Admin audit')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(UserRole.ADMIN)
@Controller('admin/audit-log')
export class AdminAuditController {
  constructor(private readonly audit: AdminAuditService) {}

  @Get()
  @ApiOperation({
    operationId: 'adminAuditLog',
    summary: 'Admin writes and permanent deletions, newest first',
  })
  async list(@Query() query: AuditLogQueryDto) {
    return {
      data: await this.audit.page({
        before: query.before ? new Date(query.before) : undefined,
        limit: query.limit ?? AUDIT_PAGE_LIMIT,
        actorId: query.actorId,
        area: query.area,
        outcome: query.outcome,
      }),
    };
  }
}
