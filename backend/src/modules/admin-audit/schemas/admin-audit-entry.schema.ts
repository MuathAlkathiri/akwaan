import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { SchemaTypes } from 'mongoose';
import { AUDIT_RETENTION_DAYS } from '../domain/audit-actions';

/**
 * One row per admin write: who, when, which action, on which record, and
 * whether it went through. The request body is never kept: it can hold
 * personal data or keys.
 *
 * Rows expire after a year (TTL on `at`), which also serves as the time index.
 */
@Schema({ collection: 'admin_audit_log', versionKey: false })
export class AdminAuditEntry {
  @Prop({ required: true })
  at!: Date;

  /** `{ id, email, name }` of the admin, as they were at the time. */
  @Prop({ type: SchemaTypes.Mixed, required: true })
  actor!: { id: string; email: string; name: string };

  /** `Controller.handler`; the words live in `audit-actions.ts`. */
  @Prop({ required: true })
  action!: string;

  @Prop({ type: String, default: null })
  area!: string | null;

  @Prop({ required: true })
  method!: string;

  /** The route pattern, e.g. `/admin/worlds/:worldId`. */
  @Prop({ required: true })
  route!: string;

  /** The ids in the URL, e.g. `{ worldId: '…' }`. */
  @Prop({ type: SchemaTypes.Mixed, default: {} })
  params!: Record<string, string>;

  @Prop({ required: true, enum: ['ok', 'failed'] })
  outcome!: 'ok' | 'failed';

  /** The HTTP status of a failed write; null when it went through. */
  @Prop({ type: Number, default: null })
  status!: number | null;
}

export const AdminAuditEntrySchema =
  SchemaFactory.createForClass(AdminAuditEntry);
AdminAuditEntrySchema.index(
  { at: 1 },
  { expireAfterSeconds: AUDIT_RETENTION_DAYS * 24 * 60 * 60 },
);
AdminAuditEntrySchema.index({ 'actor.id': 1, at: -1 });
