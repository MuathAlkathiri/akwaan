"use client";

import Link from "next/link";
import { useState } from "react";

import { AdminButton, AdminCard, AdminErrorBanner, AdminStatusChip, AdminTechnicalDetails } from "@/components/admin";
import { StatCard } from "@/components/dashboard/admin-dashboard";
import { useOptionalAuth } from "@/features/auth";
import { useAccountLedger } from "@/features/entitlements/admin/matches-admin.api";
import { describeMovement, matchesLabel } from "@/features/users/admin/users-admin";
import { BalanceDrawer } from "@/features/users/components/user-admin-screen";

import { useAccountProfile } from "./api";
import { MatchesList } from "./matches-list";
import { accountContact, accountLabel, dayLabel, sarLabel, whenLabel } from "./model";
import { PurchasesList } from "./sales-screen";

/** How many balance changes the profile shows; the server's ceiling is 200. */
export const LEDGER_LIMIT = 50;

/**
 * One account in one place: who it is, its balance and every change to it,
 * what it bought and what it played. Matches are added from here; nothing is
 * taken away (the server only adds).
 */
export function AccountProfileScreen({ accountId }: { accountId: string }) {
  const profile = useAccountProfile(accountId);
  const ledger = useAccountLedger(accountId, LEDGER_LIMIT);
  const [granting, setGranting] = useState(false);
  const viewerId = useOptionalAuth()?.user?.id;

  const back = (
    <Link href="/admin/subscriptions" className="inline-flex min-h-11 items-center text-sm font-bold hover:text-brand-bronze">
      → كل المستخدمين
    </Link>
  );

  if (profile.isError) {
    const missing = (profile.error as { response?: { status?: number } })?.response?.status === 404;
    return (
      <div className="flex flex-col gap-4">
        {back}
        {missing ? (
          <AdminCard>
            <p className="py-6 text-center font-semibold">ما فيه حساب بهالرابط. يمكن انحذف.</p>
          </AdminCard>
        ) : (
          <AdminErrorBanner message="ما قدرنا نجيب الحساب." onRetry={() => void profile.refetch()} />
        )}
      </div>
    );
  }

  const data = profile.data;
  const account = data?.account;
  const contact = account ? accountContact(account) : null;
  const movements = (ledger.data?.movements ?? []).map((movement) => describeMovement(movement, viewerId));

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        {back}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-3 font-display text-[clamp(28px,4vw,40px)] font-extrabold leading-tight">
              {account ? accountLabel(account) : "…"}
              {account?.isAdmin && <AdminStatusChip tone="active">أدمن</AdminStatusChip>}
            </h1>
            <p className="text-[15px] text-brand-slate">
              {contact && (
                <span dir="auto" className="me-2">
                  {contact}
                </span>
              )}
              {account?.createdAt && `· سجّل ${whenLabel(account.createdAt)}`}
            </p>
          </div>
          <AdminButton variant="primary" disabled={!account} onClick={() => setGranting(true)}>
            أضف مباريات
          </AdminButton>
        </div>
      </div>

      <section aria-label="ملخص الحساب" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4" data-testid="account-summary">
        <StatCard
          label="الرصيد"
          value={ledger.data ? matchesLabel(ledger.data.balance) : undefined}
          pending={ledger.isPending}
          helper={ledger.isError ? "الرصيد ما وصل" : undefined}
        />
        <StatCard
          label="اشترى"
          value={data ? sarLabel(data.purchases.paidHalalas) : undefined}
          pending={profile.isPending}
          helper={data && (data.purchases.paid ? `${data.purchases.paid} طلب مدفوع` : "ما اشترى شي")}
          detail={data?.purchases.lastPaidAt ? `آخر شراء ${whenLabel(data.purchases.lastPaidAt)}` : undefined}
        />
        <StatCard
          label="لعب"
          value={data ? matchesLabel(data.matches.total) : undefined}
          pending={profile.isPending}
          helper={data && `خلصت ${data.matches.completed} · شغّالة ${data.matches.active}`}
        />
        <StatCard
          label="آخر مباراة"
          value={data ? (data.matches.lastStartedAt ? dayLabel(data.matches.lastStartedAt) : "ما لعب") : undefined}
          pending={profile.isPending}
          helper={data?.matches.lastStartedAt ? whenLabel(data.matches.lastStartedAt) : undefined}
        />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="account-ledger">
        <h2 id="account-ledger" className="font-display text-xl font-extrabold">
          سجل الرصيد
        </h2>
        <AdminCard data-testid="account-ledger">
          {ledger.isPending ? (
            <p className="py-6 text-center text-brand-slate">جاري التحميل…</p>
          ) : ledger.isError ? (
            <AdminErrorBanner message="ما قدرنا نجيب سجل الرصيد." onRetry={() => void ledger.refetch()} />
          ) : movements.length === 0 ? (
            <p className="py-6 text-center text-brand-slate">ما تغيّر رصيده للحين.</p>
          ) : (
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
                  <span className="ms-auto flex gap-3 text-brand-slate">
                    {movement.at && <span className="text-[13px]">{whenLabel(movement.at)}</span>}
                    <span>الرصيد {movement.balanceAfter}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
          {movements.length === LEDGER_LIMIT && (
            <p className="mt-2 text-[13px] text-brand-slate">آخر {LEDGER_LIMIT} حركة بس.</p>
          )}
        </AdminCard>
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="account-purchases">
        <h2 id="account-purchases" className="font-display text-xl font-extrabold">
          المشتريات
        </h2>
        <PurchasesList accountId={accountId} />
      </section>

      <section className="flex flex-col gap-3" aria-labelledby="account-matches">
        <h2 id="account-matches" className="font-display text-xl font-extrabold">
          المباريات
        </h2>
        <MatchesList accountId={accountId} />
      </section>

      <AdminTechnicalDetails items={[{ label: "معرّف الحساب", value: accountId }]} />

      <BalanceDrawer
        user={
          granting && account
            ? { id: accountId, fullName: accountLabel(account), email: account.email ?? account.phone ?? "" }
            : undefined
        }
        onClose={() => setGranting(false)}
      />
    </div>
  );
}
