"use client";

import { useMemo, useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AdminButton,
  AdminCard,
  AdminDrawer,
  AdminDrawerSection,
  AdminErrorBanner,
  AdminField,
  AdminFieldGrid,
  AdminInput,
  AdminMono,
  AdminPageHeader,
  AdminResultLine,
  AdminSegmented,
  AdminSelect,
  AdminStatusChip,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { cn } from "@/lib/utils";
import { useShopCatalogue, type TokenPack } from "../api/shop";
import {
  useCreateDiscountCode,
  useDiscountCodes,
  useSetDiscountCodeActive,
  type AdminDiscountCode,
} from "./discount-codes.api";
import {
  codeStatus,
  codesSummary,
  discountLabel,
  filterCodes,
  packsLabel,
  STATUS_LABEL,
  STATUS_TONE,
  usageLabel,
  type CodeStatus,
  type StatusFilter,
} from "./code-status";
import {
  discountExample,
  EMPTY_DRAFT,
  generateCode,
  isDraftDirty,
  isDraftValid,
  toCreateInput,
  type DiscountCodeDraft,
  type DiscountKind,
} from "./discount-code-form";

const STATUS_FILTERS: Array<{ value: StatusFilter; label: string }> = [
  { value: "all", label: "كل الحالات" },
  ...(["live", "off", "expired", "used-up"] as CodeStatus[]).map((status) => ({
    value: status,
    label: STATUS_LABEL[status],
  })),
];

// Gregorian on purpose: `ar-SA` alone defaults to the Umm al-Qura calendar in
// browsers, so a date picked as "31 December" came back as a Hijri date.
const expiryFormat = new Intl.DateTimeFormat("ar-SA-u-ca-gregory-nu-latn", {
  dateStyle: "long",
  timeZone: "Asia/Riyadh",
});

/**
 * Making and retiring discount codes.
 *
 * The list is the point, not the form: by the week after launch there will be
 * codes nobody remembers issuing, and the column that matters is what each one
 * is actually doing — a code can be switched on and still refuse everybody
 * because its date passed or its allocation is gone. Making a code happens in
 * a side drawer, the admin's one form pattern.
 */
export function DiscountCodesScreen() {
  const codes = useDiscountCodes();
  const { data: catalogue } = useShopCatalogue();
  const setActive = useSetDiscountCodeActive();
  const [creating, setCreating] = useState(false);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const now = new Date();

  const visible = useMemo(
    () => filterCodes(codes.data ?? [], query, status, new Date()),
    [codes.data, query, status],
  );

  const copy = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      toast.success(`انتسخ الكود ${code}`);
    } catch {
      toast.error("ما قدرنا ننسخ الكود. انسخه يدويًا.");
    }
  };

  return (
    <>
      <AdminPageHeader
        title="أكواد الخصم"
        subtitle={codes.data ? codesSummary(codes.data, now) : undefined}
        actions={
          <AdminButton variant="primary" onClick={() => setCreating(true)}>
            + كود جديد
          </AdminButton>
        }
      />

      {codes.isError ? (
        <AdminErrorBanner
          message="ما قدرنا نجيب الأكواد."
          onRetry={() => void codes.refetch()}
        />
      ) : (
        <AdminCard className="flex flex-col gap-3">
          <div className="flex flex-wrap gap-2.5">
            <AdminInput
              type="search"
              aria-label="ابحث بالكود أو الملاحظة"
              placeholder="ابحث بالكود أو الملاحظة"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="min-w-0 flex-1 sm:min-w-[240px]"
            />
            <AdminSelect
              aria-label="الحالة"
              value={status}
              onChange={(event) => setStatus(event.target.value as StatusFilter)}
              className="sm:w-[200px]"
            >
              {STATUS_FILTERS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </AdminSelect>
          </div>

          {codes.isPending ? (
            <p className="py-8 text-center text-body text-brand-slate">
              جاري التحميل…
            </p>
          ) : (
            <AdminTable
              rows={visible}
              getRowKey={(code) => code.code}
              caption="أكواد الخصم"
              empty={
                codes.data?.length
                  ? "ما فيه كود يطابق البحث."
                  : "ما فيه أكواد لين الحين. سوِّ واحد من «كود جديد»."
              }
              columns={[
                {
                  key: "code",
                  header: "الكود",
                  cell: (code) => (
                    <>
                      <AdminMono>{code.code}</AdminMono>
                      {code.note && (
                        <div className="max-w-56 truncate text-caption text-brand-slate">
                          {code.note}
                        </div>
                      )}
                    </>
                  ),
                },
                {
                  key: "discount",
                  className: "whitespace-nowrap",
                  header: "الخصم",
                  cell: (code) => (
                    <span className="font-bold">{discountLabel(code)}</span>
                  ),
                },
                {
                  key: "packs",
                  className: "min-w-28",
                  header: "الباقات",
                  cell: (code) => packsLabel(code, catalogue?.packs),
                },
                {
                  key: "usage",
                  className: "whitespace-nowrap",
                  header: "الاستخدام",
                  cell: (code) => usageLabel(code),
                },
                {
                  key: "expires",
                  className: "xl:whitespace-nowrap",
                  header: "ينتهي في",
                  cell: (code) =>
                    code.expiresAt
                      ? expiryFormat.format(new Date(code.expiresAt))
                      : "بدون تاريخ",
                },
                {
                  key: "status",
                  className: "whitespace-nowrap",
                  header: "الحالة",
                  cell: (code) => {
                    const current = codeStatus(code, now);
                    return (
                      <AdminStatusChip tone={STATUS_TONE[current]}>
                        {STATUS_LABEL[current]}
                      </AdminStatusChip>
                    );
                  },
                },
                {
                  key: "actions",
                  className: "whitespace-nowrap",
                  header: <span className="sr-only">إجراءات</span>,
                  cell: (code) => (
                    <RowActions
                      code={code}
                      busy={setActive.isPending}
                      onCopy={() => void copy(code.code)}
                      onToggle={() =>
                        // Switched off, never deleted: the purchases that used
                        // it name it, and a code that vanishes takes the
                        // explanation of those sales with it.
                        setActive.mutate({
                          code: code.code,
                          active: !code.active,
                        })
                      }
                    />
                  ),
                },
              ]}
            />
          )}
        </AdminCard>
      )}

      <NewCodeDrawer
        open={creating}
        onOpenChange={setCreating}
        packs={catalogue?.packs}
      />
    </>
  );
}

function RowActions({
  code,
  busy,
  onCopy,
  onToggle,
}: {
  code: AdminDiscountCode;
  busy: boolean;
  onCopy: () => void;
  onToggle: () => void;
}) {
  return (
    // Stacked below xl so both stay in view at 1024 without scrolling the
    // table sideways; side by side once there is room.
    <div className="flex flex-col items-stretch gap-1.5 xl:flex-row xl:justify-end xl:gap-2">
      <AdminButton size="sm" onClick={onCopy} aria-label={`انسخ ${code.code}`}>
        نسخ
      </AdminButton>
      <AdminButton
        size="sm"
        disabled={busy}
        onClick={onToggle}
        aria-label={`${code.active ? "أوقف" : "شغّل"} ${code.code}`}
      >
        {code.active ? "إيقاف" : "تشغيل"}
      </AdminButton>
    </div>
  );
}

function NewCodeDrawer({
  open,
  onOpenChange,
  packs,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  packs: TokenPack[] | undefined;
}) {
  const create = useCreateDiscountCode();
  const [draft, setDraft] = useState<DiscountCodeDraft>(EMPTY_DRAFT);
  const update = (patch: Partial<DiscountCodeDraft>) =>
    setDraft((current) => ({ ...current, ...patch }));

  const valid = isDraftValid(draft);
  // The example uses the cheapest pack, where a fixed amount bites hardest.
  const examplePack = packs?.reduce<TokenPack | undefined>(
    (cheapest, pack) =>
      !cheapest || pack.priceHalalas < cheapest.priceHalalas ? pack : cheapest,
    undefined,
  );
  const example = discountExample(examplePack, draft.kind, draft.value);

  const close = (next: boolean) => {
    onOpenChange(next);
    if (!next) {
      setDraft(EMPTY_DRAFT);
      create.reset();
    }
  };

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!valid || create.isPending) return;
    create.mutate(toCreateInput(draft), {
      onSuccess: (saved) => {
        toast.success(`انحفظ الكود ${saved?.code ?? draft.code.trim()}`);
        close(false);
      },
    });
  };

  const togglePack = (id: string) =>
    update({
      packIds: draft.packIds.includes(id)
        ? draft.packIds.filter((packId) => packId !== id)
        : [...draft.packIds, id],
    });

  return (
    <AdminDrawer
      open={open}
      onOpenChange={close}
      title="كود جديد"
      subject="أكواد الخصم"
      dirty={isDraftDirty(draft) && !create.isPending}
      onSubmit={submit}
      primaryAction={
        <AdminButton
          type="submit"
          variant="primary"
          disabled={!valid || create.isPending}
        >
          {create.isPending ? "جاري الحفظ…" : "سوِّ الكود"}
        </AdminButton>
      }
    >
      <AdminDrawerSection number={1} title="الكود">
        <AdminField label="الكود" help="حروف إنجليزية وأرقام و - و _ فقط.">
          {({ id, describedBy }) => (
            <div className="flex gap-2">
              <AdminInput
                id={id}
                aria-describedby={describedBy}
                value={draft.code}
                onChange={(event) =>
                  update({ code: event.target.value.toUpperCase() })
                }
                placeholder="AKWAAN20"
                maxLength={32}
                dir="ltr"
                className="flex-1 text-left font-mono font-bold"
                autoComplete="off"
              />
              <AdminButton onClick={() => update({ code: generateCode() })}>
                ولّد كود
              </AdminButton>
            </div>
          )}
        </AdminField>
      </AdminDrawerSection>

      <AdminDrawerSection number={2} title="الخصم">
        <AdminSegmented<DiscountKind>
          label="نوع الخصم"
          value={draft.kind}
          onChange={(kind) => update({ kind })}
          options={[
            { value: "percent", label: "نسبة %" },
            { value: "amount", label: "مبلغ ثابت" },
          ]}
        />
        <AdminField
          label={draft.kind === "percent" ? "النسبة" : "المبلغ بالريال"}
          help={
            draft.kind === "percent" ? "من 1 إلى 100." : "ينخصم من سعر الباقة."
          }
        >
          {({ id, describedBy }) => (
            <AdminInput
              id={id}
              aria-describedby={describedBy}
              value={draft.value}
              onChange={(event) => update({ value: event.target.value })}
              inputMode="decimal"
              placeholder={draft.kind === "percent" ? "20" : "5"}
            />
          )}
        </AdminField>
        {example && <AdminResultLine>{example}</AdminResultLine>}
      </AdminDrawerSection>

      <AdminDrawerSection number={3} title="الحدود">
        <AdminFieldGrid>
          <AdminField label="سقف الاستخدام" help="اتركه فاضي = بلا حدود.">
            {({ id, describedBy }) => (
              <AdminInput
                id={id}
                aria-describedby={describedBy}
                value={draft.maxRedemptions}
                onChange={(event) =>
                  update({ maxRedemptions: event.target.value })
                }
                inputMode="numeric"
                placeholder="بلا حدود"
              />
            )}
          </AdminField>
          <AdminField label="ينتهي في" help="اتركه فاضي = ما ينتهي.">
            {({ id, describedBy }) => (
              <AdminInput
                id={id}
                aria-describedby={describedBy}
                type="date"
                value={draft.expiresAt}
                onChange={(event) => update({ expiresAt: event.target.value })}
              />
            )}
          </AdminField>
        </AdminFieldGrid>

        <div className="flex flex-col gap-2">
          <span className="text-small font-bold" id="packs-label">
            الباقات
          </span>
          <div
            role="group"
            aria-labelledby="packs-label"
            className="flex flex-wrap gap-2"
          >
            <PackChip
              selected={draft.packIds.length === 0}
              onClick={() => update({ packIds: [] })}
            >
              كل الباقات
            </PackChip>
            {packs?.map((pack) => (
              <PackChip
                key={pack.id}
                selected={draft.packIds.includes(pack.id)}
                onClick={() => togglePack(pack.id)}
              >
                {pack.label}
              </PackChip>
            ))}
          </div>
        </div>
      </AdminDrawerSection>

      <AdminDrawerSection number={4} title="ملاحظة داخلية">
        <AdminField label="ملاحظة" help="ما يشوفها العميل.">
          {({ id, describedBy }) => (
            <AdminInput
              id={id}
              aria-describedby={describedBy}
              value={draft.note}
              onChange={(event) => update({ note: event.target.value })}
              placeholder="مثال: حملة انستقرام، حساب فلان"
              maxLength={200}
            />
          )}
        </AdminField>
      </AdminDrawerSection>

      {create.isError && (
        <div
          role="alert"
          className="mb-2 rounded-xl border-2 border-brand-navy bg-brand-coral-tint px-4 py-3 text-body font-bold"
        >
          ما انحفظ. يمكن الكود موجود من قبل.
        </div>
      )}
    </AdminDrawer>
  );
}

function PackChip({
  selected,
  onClick,
  children,
}: {
  selected: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "min-h-11 rounded-full border-2 border-brand-navy px-4 text-small font-bold text-brand-navy transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-purple",
        selected ? "bg-brand-gold" : "bg-white hover:bg-brand-lavender",
      )}
    >
      {children}
    </button>
  );
}
