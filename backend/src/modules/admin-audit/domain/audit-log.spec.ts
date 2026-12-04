import {
  type AuditEntryRecord,
  type DeletionRecord,
  deletionLabel,
  entryRow,
  mergeAuditPage,
} from './audit-log';

const entry = (
  at: string,
  patch: Partial<AuditEntryRecord> = {},
): AuditEntryRecord => ({
  id: `e-${at}`,
  at: new Date(at),
  actor: { id: 'a1', email: 'admin@x.invalid', name: 'معاذ' },
  action: 'ContentEngineReviewController.approve',
  area: 'engine',
  method: 'POST',
  route: '/admin/content-engine/candidates/:candidateId/approve',
  params: { candidateId: 'c1' },
  outcome: 'ok',
  status: null,
  ...patch,
});

const deletion = (at: string): DeletionRecord => ({
  requestId: `d-${at}`,
  at: new Date(at),
  operation: 'permanent_delete',
  entity: { kind: 'world', id: 'w1', name: 'الأنمي' },
  actor: { id: 'a1', email: 'admin@x.invalid' },
  counts: { contentItems: 340 },
});

describe('audit log rows', () => {
  it('names the action in Arabic, and leaves an unknown one unnamed', () => {
    expect(entryRow(entry('2026-12-04T10:00:00Z')).label).toBe('اعتمد سؤال');
    const unknown = entryRow(
      entry('2026-12-04T10:00:00Z', {
        action: 'NewController.thing',
        area: null,
      }),
    );
    expect(unknown.label).toBeNull();
    expect(unknown.area).toBeNull();
  });

  it('names deletions by what was deleted', () => {
    expect(deletionLabel('permanent_delete', 'world')).toBe('حذف عالم نهائيًا');
    expect(deletionLabel('permanent_delete', 'contentItem')).toBe(
      'حذف سؤال نهائيًا',
    );
    expect(deletionLabel('detach', 'configuration')).toBe('فصل تحدي عن عالم');
    expect(deletionLabel('permanent_delete', 'something')).toBe('حذف نهائي');
  });

  it('merges both logs newest first and pages by time', () => {
    const page = mergeAuditPage(
      [entry('2026-12-04T10:00:00Z'), entry('2026-12-04T08:00:00Z')],
      [deletion('2026-12-04T09:00:00Z'), deletion('2026-12-04T07:00:00Z')],
      3,
    );
    expect(page.rows.map((row) => row.source)).toEqual([
      'action',
      'deletion',
      'action',
    ]);
    expect(page.rows[1].deletion?.counts).toEqual({ contentItems: 340 });
    expect(page.nextBefore).toBe('2026-12-04T08:00:00.000Z');
  });

  it('says there is no next page when both logs ran out', () => {
    const page = mergeAuditPage([entry('2026-12-04T10:00:00Z')], [], 50);
    expect(page.rows).toHaveLength(1);
    expect(page.nextBefore).toBeNull();
  });
});
