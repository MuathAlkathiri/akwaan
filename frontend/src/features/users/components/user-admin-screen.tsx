"use client";

import Link from "next/link";
import { useMemo, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";

import {
  AdminButton,
  AdminCard,
  AdminDrawer,
  AdminDrawerSection,
  AdminErrorBanner,
  AdminField,
  AdminInput,
  AdminPageHeader,
  AdminResultLine,
  AdminSegmented,
  AdminSelect,
  AdminStatusChip,
  AdminTechnicalDetails,
  adminInputClass,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { useOptionalAuth } from "@/features/auth";
import {
  accountLedgerKey,
  useAccountLedger,
  useGrantMatches,
} from "@/features/entitlements/admin/matches-admin.api";
import { getApiErrorMessage } from "@/lib/utils";
import type { User } from "@/types";

import {
  BALANCE_REASONS,
  balanceAfter,
  describeMovement,
  EMPTY_BALANCE_DRAFT,
  filterUsers,
  isBalanceDraftDirty,
  isBalanceDraftValid,
  matchesLabel,
  MAX_GRANT,
  paginate,
  roleLabel,
  signupDate,
  sortNewestFirst,
  toGrantNote,
  usersSummary,
  type BalanceDraft,
  type BalanceReason,
} from "../admin/users-admin";
import { useUsers } from "../hooks/use-users";

const PAGE_SIZE = 20;

/**
 * The people with accounts, and the one thing an operator does to them:
 * put Matches on a balance. The page used to be about subscriptions; the
 * product sells Matches now, so those columns and the manual id form are gone.
 */
export function UserAdminScreen() {
  const users = useUsers();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<User>();

  const all = useMemo(() => sortNewestFirst(users.data ?? []), [users.data]);
  const visible = useMemo(() => filterUsers(all, query), [all, query]);
  const current = paginate(visible, page, PAGE_SIZE);

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="المستخدمين"
        subtitle={users.data ? usersSummary(users.data, new Date()) : undefined}
      />

      <AdminCard className="flex flex-col gap-3">
        <input
          type="search"
          aria-label="ابحث بالاسم أو البريد"
          placeholder="ابحث بالاسم أو البريد"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setPage(1);
          }}
          className={adminInputClass}
        />

        {users.isPending ? (
          <p className="py-8 text-center text-brand-slate">جاري التحميل…</p>
        ) : users.isError ? (
          <AdminErrorBanner
            message="ما قدرنا نجيب المستخدمين."
            onRetry={() => void users.refetch()}
          />
        ) : (
          <>
            <AdminTable
              rows={current.rows}
              getRowKey={(user) => user.id}
              caption="المستخدمين"
              empty={
                <p className="py-8 text-center text-brand-slate">
                  {query.trim() ? "ما فيه أحد بهالاسم أو البريد." : "ما فيه مستخدمين للحين."}
                </p>
              }
              columns={[
                {
                  key: "user",
                  header: "المستخدم",
                  cell: (user) => (
                    <div className="flex flex-col">
                      <span className="flex items-center gap-2 font-bold">
                        <Link
                          href={`/admin/accounts/${user.id}`}
                          className="underline decoration-brand-dash underline-offset-4 hover:decoration-brand-navy"
                        >
                          {user.fullName}
                        </Link>
                        {user.role === "admin" && (
                          <AdminStatusChip tone="active">{roleLabel(user.role)}</AdminStatusChip>
                        )}
                      </span>
                      <span dir="ltr" className="text-end text-[13px] text-brand-slate">
                        {user.email}
                      </span>
                      {/* On a phone the date column folds in here, so the action stays on screen. */}
                      <span className="text-[13px] text-brand-slate sm:hidden">
                        سجّل في {signupDate(user)}
                      </span>
                    </div>
                  ),
                },
                {
                  key: "signup",
                  header: "سجّل في",
                  className: "hidden whitespace-nowrap sm:table-cell",
                  cell: (user) => signupDate(user),
                },
                {
                  key: "actions",
                  header: <span className="sr-only">إجراءات</span>,
                  className: "w-px whitespace-nowrap text-end",
                  cell: (user) => (
                    <AdminButton
                      size="sm"
                      variant="secondary"
                      aria-label={`تعديل رصيد ${user.fullName}`}
                      onClick={() => setEditing(user)}
                    >
                      تعديل الرصيد
                    </AdminButton>
                  ),
                },
              ]}
            />
            {current.label && (
              <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-brand-slate">
                <span>{current.label}</span>
                <div className="flex gap-2">
                  <AdminButton
                    variant="secondary"
                    disabled={current.page <= 1}
                    onClick={() => setPage(current.page - 1)}
                  >
                    السابق
                  </AdminButton>
                  <AdminButton
                    variant="secondary"
                    disabled={current.page >= current.pageCount}
                    onClick={() => setPage(current.page + 1)}
                  >
                    التالي
                  </AdminButton>
                </div>
              </div>
            )}
          </>
        )}
      </AdminCard>

      <BalanceDrawer user={editing} onClose={() => setEditing(undefined)} />
    </div>
  );
}

/** The account a balance is changed for: enough to name it and key the ledger. */
export type BalanceSubject = Pick<User, "id" | "fullName" | "email">;

export function BalanceDrawer({ user, onClose }: { user?: BalanceSubject; onClose: () => void }) {
  const viewerId = useOptionalAuth()?.user?.id;
  const queryClient = useQueryClient();
  const ledger = useAccountLedger(user?.id);
  const grant = useGrantMatches();
  const [draft, setDraft] = useState<BalanceDraft>(EMPTY_BALANCE_DRAFT);
  // One key per drawer fill: a double click adds once, a new save adds again.
  const [key, setKey] = useState(() => crypto.randomUUID());

  const update = (patch: Partial<BalanceDraft>) => setDraft((d) => ({ ...d, ...patch }));
  const current = ledger.data?.balance;
  const after = balanceAfter(current, draft.amount);
  const valid = isBalanceDraftValid(draft) && current !== undefined;

  const close = (next: boolean) => {
    if (next) return;
    setDraft(EMPTY_BALANCE_DRAFT);
    setKey(crypto.randomUUID());
    grant.reset();
    onClose();
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!user || !valid || grant.isPending) return;
    const count = Number(draft.amount);
    grant.mutate(
      { accountId: user.id, amount: count, note: toGrantNote(draft), idempotencyKey: key },
      {
        onSuccess: (result) => {
          toast.success(`انضافت ${matchesLabel(count)}. رصيده صار ${result.balance}.`);
          void queryClient.invalidateQueries({ queryKey: accountLedgerKey(user.id) });
          close(false);
        },
      },
    );
  };

  const movements = (ledger.data?.movements ?? []).map((movement) =>
    describeMovement(movement, viewerId),
  );

  return (
    <AdminDrawer
      open={Boolean(user)}
      onOpenChange={close}
      title="تعديل الرصيد"
      subject={
        user && (
          <>
            {user.fullName} · <span dir="ltr">{user.email}</span>
          </>
        )
      }
      dirty={isBalanceDraftDirty(draft) && !grant.isPending}
      onSubmit={submit}
      primaryAction={
        <AdminButton type="submit" variant="primary" disabled={!valid || grant.isPending}>
          {grant.isPending ? "جاري الحفظ…" : "حفظ الرصيد"}
        </AdminButton>
      }
    >
      <div className="flex items-center justify-between py-4">
        <span className="text-[15px] text-brand-slate">الرصيد الحالي</span>
        <span className="text-3xl font-bold" data-testid="current-balance">
          {ledger.isPending ? "…" : current === undefined ? "—" : matchesLabel(current)}
        </span>
      </div>
      {ledger.isError && (
        <AdminErrorBanner
          message="ما قدرنا نجيب رصيده."
          onRetry={() => void ledger.refetch()}
        />
      )}

      <AdminDrawerSection number={1} title="التعديل">
        <AdminSegmented<"add" | "deduct">
          label="نوع التعديل"
          value="add"
          onChange={() => undefined}
          options={[
            { value: "add", label: "إضافة مباريات" },
            { value: "deduct", label: "خصم مباريات", disabled: true },
          ]}
        />
        <p className="-mt-2 text-[13px] leading-relaxed text-brand-slate">
          الخصم ما هو متاح للحين: السيرفر يقبل الإضافة بس.
        </p>
        <AdminField label="العدد" help={`من 1 إلى ${MAX_GRANT}.`}>
          {({ id, describedBy }) => (
            <AdminInput
              id={id}
              aria-describedby={describedBy}
              type="number"
              inputMode="numeric"
              min={1}
              max={MAX_GRANT}
              dir="ltr"
              value={draft.amount}
              onChange={(event) => update({ amount: event.target.value })}
            />
          )}
        </AdminField>
        {after !== null && (
          <AdminResultLine>الرصيد بعد الحفظ: {matchesLabel(after)}</AdminResultLine>
        )}
      </AdminDrawerSection>

      <AdminDrawerSection number={2} title="السبب">
        <AdminField label="ليش التعديل؟">
          {({ id, describedBy }) => (
            <AdminSelect
              id={id}
              aria-describedby={describedBy}
              value={draft.reason}
              onChange={(event) => update({ reason: event.target.value as BalanceReason })}
            >
              {BALANCE_REASONS.map((reason) => (
                <option key={reason.value} value={reason.value}>
                  {reason.label}
                </option>
              ))}
            </AdminSelect>
          )}
        </AdminField>
        <AdminField
          label={draft.reason === "other" ? "ملاحظة" : "ملاحظة (اختياري)"}
          help="تنحفظ في سجل رصيده مع حسابك، وتطلع تحت في «آخر الحركات»."
        >
          {({ id, describedBy }) => (
            <AdminInput
              id={id}
              aria-describedby={describedBy}
              maxLength={240}
              value={draft.note}
              placeholder="مثال: المباراة علّقت في العالم الثالث"
              onChange={(event) => update({ note: event.target.value })}
            />
          )}
        </AdminField>
      </AdminDrawerSection>

      {movements.length > 0 && (
        <AdminDrawerSection number={3} title="آخر الحركات">
          <ul className="flex flex-col">
            {movements.map((movement, index) => (
              <li
                key={index}
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-brand-mist py-2.5 text-sm first:border-t-0"
              >
                <b dir="ltr" className="akwaan-numeral w-10 text-[15px]">
                  {movement.delta}
                </b>
                <span className="font-bold">{movement.reason}</span>
                {movement.by && <span className="text-brand-slate">· {movement.by}</span>}
                {movement.note && <span className="text-brand-slate">· {movement.note}</span>}
                <span className="ms-auto text-brand-slate">
                  الرصيد {movement.balanceAfter}
                </span>
              </li>
            ))}
          </ul>
        </AdminDrawerSection>
      )}

      {grant.isError && (
        <div
          role="alert"
          className="mb-2 rounded-xl border-2 border-brand-navy bg-brand-coral-tint px-4 py-3 text-[15px] font-bold"
        >
          {getApiErrorMessage(grant.error, "ما انحفظ. جرّب مرة ثانية.")}
        </div>
      )}

      {user && (
        <AdminTechnicalDetails items={[{ label: "معرّف الحساب", value: user.id }]} />
      )}
    </AdminDrawer>
  );
}
