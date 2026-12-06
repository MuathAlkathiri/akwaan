"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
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
import { accountContact, accountLabel } from "@/features/activity/model";
import { adminUsersKey, useAdminUsers } from "@/features/activity/api";
import { useOptionalAuth } from "@/features/auth";
import { useAdminOverview } from "@/features/dashboard/overview";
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
  isBalanceDraftDirty,
  isBalanceDraftValid,
  lastActiveLabel,
  matchesLabel,
  MAX_GRANT,
  paidLabel,
  playedLabel,
  roleLabel,
  signupDate,
  toGrantNote,
  userFiguresLine,
  type BalanceDraft,
  type BalanceReason,
} from "../admin/users-admin";

/** How long the search box waits after the last key before asking the server. */
const SEARCH_DELAY_MS = 300;

function useDebounced(value: string, delay: number) {
  const [settled, setSettled] = useState(value);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(value), delay);
    return () => clearTimeout(timer);
  }, [value, delay]);
  return settled;
}

/**
 * The people with accounts, a page at a time, with what each has done:
 * balance, Matches played, what they paid and when they were last active
 * (owner, 2026-12-05). The one thing an operator does here is put Matches on
 * a balance.
 */
export function UserAdminScreen() {
  const [query, setQuery] = useState("");
  const search = useDebounced(query.trim(), SEARCH_DELAY_MS);
  const users = useAdminUsers(search);
  const overview = useAdminOverview();
  const [editing, setEditing] = useState<BalanceSubject>();
  const now = new Date();

  const rows = users.data?.pages.flatMap((page) => page.items) ?? [];
  const players = overview.data?.players;

  return (
    <div className="flex flex-col gap-6">
      <AdminPageHeader
        title="المستخدمين"
        subtitle={
          players
            ? `${players.total} لاعب · ${players.new7} سجّلوا آخر 7 أيام`
            : "الأحدث تسجيلاً أول"
        }
      />

      <AdminCard className="flex flex-col gap-3">
        <input
          type="search"
          aria-label="ابحث بالاسم أو البريد أو الجوال"
          placeholder="ابحث بالاسم أو البريد أو الجوال"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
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
              rows={rows}
              getRowKey={(row) => row.account.accountId}
              caption="المستخدمين"
              empty={
                <p className="py-8 text-center text-brand-slate">
                  {search ? "ما فيه أحد بهالاسم أو البريد أو الجوال." : "ما فيه مستخدمين للحين."}
                </p>
              }
              columns={[
                {
                  key: "user",
                  header: "المستخدم",
                  cell: (row) => (
                    <div className="flex flex-col">
                      <span className="flex items-center gap-2 font-bold">
                        <Link
                          href={`/admin/accounts/${row.account.accountId}`}
                          className="underline decoration-brand-dash underline-offset-4 hover:decoration-brand-navy"
                        >
                          {accountLabel(row.account)}
                        </Link>
                        {row.account.isAdmin && (
                          <AdminStatusChip tone="active">{roleLabel("admin")}</AdminStatusChip>
                        )}
                      </span>
                      {accountContact(row.account) && (
                        <span dir="ltr" className="text-end text-caption text-brand-slate">
                          {accountContact(row.account)}
                        </span>
                      )}
                      {/* On a phone the figures fold into one line here, so the action stays on screen. */}
                      <span
                        className="text-caption text-brand-slate lg:hidden"
                        data-testid="user-figures-line"
                      >
                        {userFiguresLine(row, now)}
                      </span>
                    </div>
                  ),
                },
                {
                  key: "balance",
                  header: "الرصيد",
                  className: "hidden whitespace-nowrap lg:table-cell",
                  cell: (row) => row.balance,
                },
                {
                  key: "played",
                  header: "لعب",
                  className: "hidden whitespace-nowrap lg:table-cell",
                  cell: (row) => playedLabel(row.matches.completed),
                },
                {
                  key: "paid",
                  header: "دفع",
                  className: "hidden whitespace-nowrap lg:table-cell",
                  cell: (row) => paidLabel(row.purchases.paid, row.purchases.paidHalalas),
                },
                {
                  key: "active",
                  header: "آخر نشاط",
                  className: "hidden whitespace-nowrap lg:table-cell",
                  cell: (row) => lastActiveLabel(row.lastActiveAt, now),
                },
                {
                  key: "signup",
                  header: "سجّل في",
                  // Below 1280 the table runs out of room; the date is on the account page.
                  className: "hidden whitespace-nowrap xl:table-cell",
                  cell: (row) => signupDate(row.account),
                },
                {
                  key: "actions",
                  header: <span className="sr-only">إجراءات</span>,
                  className: "w-px whitespace-nowrap text-end",
                  cell: (row) => (
                    <AdminButton
                      size="sm"
                      variant="secondary"
                      aria-label={`تعديل رصيد ${accountLabel(row.account)}`}
                      onClick={() =>
                        setEditing({
                          id: row.account.accountId,
                          fullName: accountLabel(row.account),
                          email: row.account.email ?? "",
                        })
                      }
                    >
                      تعديل الرصيد
                    </AdminButton>
                  ),
                },
              ]}
            />
            {users.hasNextPage && (
              <AdminButton
                variant="secondary"
                className="self-center"
                disabled={users.isFetchingNextPage}
                onClick={() => void users.fetchNextPage()}
              >
                {users.isFetchingNextPage ? "جاري التحميل…" : "اعرض أقدم"}
              </AdminButton>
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
          void queryClient.invalidateQueries({ queryKey: adminUsersKey });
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
        <span className="text-body text-brand-slate">الرصيد الحالي</span>
        <span className="text-h2 font-bold" data-testid="current-balance">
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
        <p className="-mt-2 text-caption text-brand-slate">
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
                className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-brand-mist py-2.5 text-small first:border-t-0"
              >
                <b dir="ltr" className="akwaan-numeral w-10 text-body">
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
          className="mb-2 rounded-xl border-2 border-brand-navy bg-brand-coral-tint px-4 py-3 text-body font-bold"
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
