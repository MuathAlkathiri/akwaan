"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminMono,
  AdminPageHeader,
  AdminSegmented,
  AdminStatusChip,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { useShopCatalogue } from "@/features/payments/api/shop";

import { usePurchases, type ActivityAccount, type AdminPurchase, type PurchaseFilter } from "./api";
import {
  accountContact,
  accountLabel,
  paidTotal,
  PURCHASE_STATE,
  sarLabel,
  whenLabel,
} from "./model";

/**
 * Every purchase, newest first: who bought which pack, for how much, with
 * which code, and whether the money arrived. The dashboard's sales figures
 * are these rows added up.
 */
export function SalesScreen() {
  return (
    <>
      <AdminPageHeader
        title="المبيعات"
        subtitle="كل طلب شراء، الأحدث أول. «ما اكتمل» يعني فتح صفحة الدفع قبل أكثر من 30 دقيقة وما دفع — غالبًا قفلها."
      />
      <PurchasesList />
    </>
  );
}

/**
 * The purchases table. Given an account, it lists that account's purchases
 * only, and drops the account column and the admins toggle.
 */
export function PurchasesList({ accountId }: { accountId?: string }) {
  const [filter, setFilter] = useState<PurchaseFilter>("all");
  const [includeAdmins, setIncludeAdmins] = useState(false);
  const purchases = usePurchases(filter, includeAdmins, accountId);
  const { data: catalogue } = useShopCatalogue();
  const rows = useMemo(
    () => purchases.data?.pages.flatMap((page) => page.items) ?? [],
    [purchases.data],
  );
  const total = paidTotal(rows);
  const packLabel = (id: string) =>
    catalogue?.packs.find((pack) => pack.id === id)?.label ?? "باقة غير معروفة";

  return (
    <>
      {purchases.isError ? (
        <AdminErrorBanner message="ما قدرنا نجيب المبيعات." onRetry={() => void purchases.refetch()} />
      ) : (
        <AdminCard className="flex flex-col gap-3" data-testid="sales-list">
          <Filters
            filter={filter}
            onFilter={setFilter}
            includeAdmins={includeAdmins}
            onIncludeAdmins={accountId ? undefined : setIncludeAdmins}
          />
          {purchases.isPending ? (
            <p className="py-8 text-center text-brand-slate">جاري التحميل…</p>
          ) : (
            <>
              <p className="text-small font-semibold" data-testid="sales-total">
                المعروض: {total.count} طلب مدفوع · {sarLabel(total.halalas)}
              </p>
              <AdminTable
                rows={rows}
                getRowKey={(row) => `${row.provider}/${row.providerPaymentId}`}
                caption="المبيعات"
                empty={filter === "all" ? "ما فيه طلبات شراء لين الحين." : "ما فيه طلبات بهالحالة."}
                columns={[
                  ...(accountId
                    ? []
                    : [
                        {
                          key: "account",
                          header: "الحساب",
                          className: "min-w-[12rem]",
                          cell: (row: AdminPurchase) => <AccountCell account={row.account} />,
                        },
                      ]),
                  {
                    key: "amount",
                    header: "المبلغ",
                    className: "whitespace-nowrap",
                    cell: (row) => <AmountCell purchase={row} />,
                  },
                  {
                    key: "state",
                    header: "الحالة",
                    className: "whitespace-nowrap",
                    cell: (row) => (
                      <AdminStatusChip tone={PURCHASE_STATE[row.state].tone}>
                        {PURCHASE_STATE[row.state].label}
                      </AdminStatusChip>
                    ),
                  },
                  {
                    key: "pack",
                    header: "الباقة",
                    className: "whitespace-nowrap",
                    cell: (row) => packLabel(row.packId),
                  },
                  {
                    key: "when",
                    header: "الوقت",
                    className: "whitespace-nowrap text-caption",
                    cell: (row) => whenLabel(row.fulfilledAt ?? row.createdAt),
                  },
                  {
                    key: "technical",
                    header: <span className="sr-only">تفاصيل تقنية</span>,
                    cell: (row) => (
                      <details className="text-caption text-brand-slate">
                        <summary className="cursor-pointer select-none whitespace-nowrap">تفاصيل تقنية</summary>
                        <AdminMono className="mt-1 block">{row.providerPaymentId}</AdminMono>
                        <AdminMono className="mt-1 block">{row.account.accountId}</AdminMono>
                      </details>
                    ),
                  },
                ]}
              />
              {purchases.hasNextPage && (
                <AdminButton
                  size="sm"
                  className="self-center"
                  disabled={purchases.isFetchingNextPage}
                  onClick={() => void purchases.fetchNextPage()}
                >
                  {purchases.isFetchingNextPage ? "جاري التحميل…" : "اعرض أقدم"}
                </AdminButton>
              )}
            </>
          )}
        </AdminCard>
      )}
    </>
  );
}

function Filters({
  filter,
  onFilter,
  includeAdmins,
  onIncludeAdmins,
}: {
  filter: PurchaseFilter;
  onFilter: (filter: PurchaseFilter) => void;
  includeAdmins: boolean;
  /** Left out on one account's profile, where there is nothing to hide. */
  onIncludeAdmins?: (value: boolean) => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <AdminSegmented<PurchaseFilter>
        label="الحالة"
        value={filter}
        onChange={onFilter}
        className="flex-wrap [&>button]:flex-none"
        options={[
          { value: "all", label: "الكل" },
          { value: "paid", label: "مدفوع" },
          { value: "unfinished", label: <span className="whitespace-nowrap">ما اكتمل</span> },
        ]}
      />
      {onIncludeAdmins && <AdminsToggle checked={includeAdmins} onChange={onIncludeAdmins} />}
    </div>
  );
}

export function AdminsToggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-2 text-small font-semibold">
      <input
        type="checkbox"
        className="size-4 accent-brand-navy"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        data-testid="include-admins"
      />
      اعرض حسابات الأدمن
    </label>
  );
}

/** The account on a row, linking to its profile. */
export function AccountCell({ account }: { account: ActivityAccount | null }) {
  if (!account) return <span className="font-semibold">{accountLabel(null)}</span>;
  const contact = accountContact(account);
  return (
    <div>
      <Link
        href={`/admin/accounts/${account.accountId}`}
        className="font-semibold underline decoration-brand-dash underline-offset-4 hover:decoration-brand-navy"
      >
        {accountLabel(account)}
      </Link>
      {account.isAdmin && (
        <AdminStatusChip tone="neutral" className="ms-2">
          أدمن
        </AdminStatusChip>
      )}
      {contact && (
        <p className="text-caption text-brand-slate" dir="auto">
          {contact}
        </p>
      )}
    </div>
  );
}

function AmountCell({ purchase }: { purchase: AdminPurchase }) {
  const discounted =
    purchase.listPriceHalalas !== null && purchase.listPriceHalalas > purchase.amountHalalas;
  return (
    <div>
      <span className="font-bold">{sarLabel(purchase.amountHalalas)}</span>
      {discounted && (
        <span className="ms-2 text-caption text-brand-slate line-through">
          {sarLabel(purchase.listPriceHalalas!)}
        </span>
      )}
      {purchase.discountCode && (
        <p className="text-caption text-brand-slate">
          بكود <AdminMono>{purchase.discountCode}</AdminMono>
        </p>
      )}
    </div>
  );
}
