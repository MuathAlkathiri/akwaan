import { AUDIT_ACTIONS, auditAction, type AuditArea } from './audit-actions';

export const AUDIT_OUTCOMES = ['ok', 'failed'] as const;
export type AuditOutcome = (typeof AUDIT_OUTCOMES)[number];

export interface AuditActor {
  id: string;
  email: string;
  name: string;
}

/** An `admin_audit_log` row, as read. */
export interface AuditEntryRecord {
  id: string;
  at: Date;
  actor: AuditActor;
  action: string;
  area: string | null;
  method: string;
  route: string;
  params: Record<string, string>;
  outcome: AuditOutcome;
  status: number | null;
}

/** An `admin_deletion_log` row, as read. */
export interface DeletionRecord {
  requestId: string;
  at: Date;
  operation: string;
  entity: { kind: string; id: string; name: string };
  actor: { id: string; email: string };
  counts: Record<string, number>;
}

/** One line of the activity log, whichever log it came from. */
export interface AuditRow {
  id: string;
  at: string;
  actor: AuditActor;
  source: 'action' | 'deletion';
  action: string;
  /** Arabic, read after the admin's name; null for an action not yet named. */
  label: string | null;
  area: AuditArea | null;
  outcome: AuditOutcome;
  status: number | null;
  method: string | null;
  route: string | null;
  params: Record<string, string>;
  deletion: {
    operation: string;
    entity: { kind: string; id: string; name: string };
    counts: Record<string, number>;
  } | null;
}

/** Actions whose successful runs the deletion log already records in full. */
export const DELETION_ACTIONS = Object.entries(AUDIT_ACTIONS)
  .filter(([, info]) => info.deletion)
  .map(([key]) => key);

const DELETION_LABELS: Record<string, string> = {
  world: 'حذف عالم نهائيًا',
  scope: 'حذف نطاق نهائيًا',
  challengeType: 'حذف تحدي نهائيًا',
  contentItem: 'حذف سؤال نهائيًا',
  configuration: 'حذف تحدي من عالم نهائيًا',
};

export function deletionLabel(operation: string, kind: string): string {
  if (operation === 'detach') return 'فصل تحدي عن عالم';
  return DELETION_LABELS[kind] ?? 'حذف نهائي';
}

export function entryRow(entry: AuditEntryRecord): AuditRow {
  const info = auditAction(entry.action);
  return {
    id: entry.id,
    at: entry.at.toISOString(),
    actor: entry.actor,
    source: 'action',
    action: entry.action,
    label: info?.label ?? null,
    area: (info?.area ?? (entry.area as AuditArea | null)) || null,
    outcome: entry.outcome,
    status: entry.status,
    method: entry.method,
    route: entry.route,
    params: entry.params ?? {},
    deletion: null,
  };
}

export function deletionRow(record: DeletionRecord): AuditRow {
  return {
    id: record.requestId,
    at: record.at.toISOString(),
    // The deletion log keeps no name; the email says who.
    actor: { id: record.actor.id, email: record.actor.email, name: '' },
    source: 'deletion',
    action: record.operation,
    label: deletionLabel(record.operation, record.entity.kind),
    area: 'content',
    outcome: 'ok',
    status: null,
    method: null,
    route: null,
    params: {},
    deletion: {
      operation: record.operation,
      entity: record.entity,
      counts: record.counts,
    },
  };
}

/**
 * The newest `limit` rows of both logs together. Each source was asked for
 * `limit` rows before the same cursor, so the merge is exact; `nextBefore` is
 * the cursor for the following page, or null when this one is the last.
 */
export function mergeAuditPage(
  entries: AuditEntryRecord[],
  deletions: DeletionRecord[],
  limit: number,
): { rows: AuditRow[]; nextBefore: string | null } {
  const rows = [...entries.map(entryRow), ...deletions.map(deletionRow)]
    .sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : 0))
    .slice(0, limit);
  // A source that filled its page may hold more past it.
  const more =
    entries.length + deletions.length > limit ||
    entries.length >= limit ||
    deletions.length >= limit;
  return {
    rows,
    nextBefore: more && rows.length ? rows[rows.length - 1].at : null,
  };
}
