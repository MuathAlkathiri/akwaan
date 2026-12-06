import { Module } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { MongooseModule } from '@nestjs/mongoose';
import { WorldContentModule } from '../world-content/world-content.module';
import { AdminAuditInterceptor } from './application/admin-audit.interceptor';
import { AdminAuditService } from './application/admin-audit.service';
import { AdminAuditController } from './presentation/admin-audit.controller';
import {
  AdminAuditEntry,
  AdminAuditEntrySchema,
} from './schemas/admin-audit-entry.schema';

/**
 * The admin activity log. One global interceptor records every admin-only
 * write, wherever its controller lives; the content engine's routes are
 * covered without touching the engine.
 */
@Module({
  imports: [
    WorldContentModule,
    MongooseModule.forFeature([
      { name: AdminAuditEntry.name, schema: AdminAuditEntrySchema },
    ]),
  ],
  controllers: [AdminAuditController],
  providers: [
    AdminAuditService,
    { provide: APP_INTERCEPTOR, useClass: AdminAuditInterceptor },
  ],
})
export class AdminAuditModule {}
