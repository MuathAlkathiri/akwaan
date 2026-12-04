"use client";

import { useState } from "react";

import {
  AdminButton,
  AdminCard,
  AdminErrorBanner,
  AdminField,
  AdminInput,
  AdminMono,
  AdminPageHeader,
  AdminResultLine,
  AdminStatusChip,
  type AdminStatusTone,
} from "@/components/admin";
import { AdminTable } from "@/components/shared";
import { useOptionalAuth } from "@/features/auth";
import { describeMovement } from "@/features/users/admin/users-admin";
import { getApiErrorMessage } from "@/lib/utils";
import {
  useCampaignSettings,
  useCreateGiftCode,
  useGiftCodes,
  useGrantMatches,
  useLookupAccount,
  useSetGiftCodeActive,
  useSetWeeklyLimit,
  type AccountLedger,
  type GiftCode,
} from "./matches-admin.api";

const ALERT =
  "rounded-xl border-2 border-brand-navy bg-brand-coral-tint px-4 py-3 text-[15px] font-bold";

/**
 * Matches, by hand.
 *
 * Three jobs the launch month needs somebody to do without a deploy: put
 * Matches on an account that asked for more, change how many are free each
 * week, and issue a code that gives Matches to whoever types it.
 */
export function MatchesAdminScreen({ withHeader = true }: { withHeader?: boolean }) {
  return (
    <div className="flex flex-col gap-6">
      {withHeader && (
        <AdminPageHeader
          title="المباريات والحملة"
          subtitle="أضف مباريات لحساب، غيّر العدد المجاني الأسبوعي، وسوِّ أكواد هدايا."
        />
      )}
      <GrantCard />
      <WeeklyLimitCard />
      <GiftCodesCard />
    </div>
  );
}

function CardTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="font-display text-xl font-extrabold">{children}</h2>;
}

function GrantCard() {
  const viewerId = useOptionalAuth()?.user?.id;
  const lookup = useLookupAccount();
  const grant = useGrantMatches();
  const [email, setEmail] = useState("");
  const [account, setAccount] = useState<AccountLedger>();
  const [amount, setAmount] = useState("3");
  const [note, setNote] = useState("");
  const [done, setDone] = useState<string>();
  // One key per form fill: a double click adds once, a new grant adds again.
  const [key, setKey] = useState(() => crypto.randomUUID());

  const find = () => {
    const wanted = email.trim();
    if (!wanted) return;
    setDone(undefined);
    setAccount(undefined);
    lookup.mutate(wanted, { onSuccess: setAccount });
  };

  const count = Number(amount);
  const valid =
    account && Number.isInteger(count) && count >= 1 && count <= 500 && note.trim();

  return (
    <AdminCard className="flex flex-col gap-4" data-testid="admin-grant-matches">
      <CardTitle>أضف مباريات لحساب</CardTitle>
      <form
        className="flex flex-wrap items-end gap-3"
        onSubmit={(event) => {
          event.preventDefault();
          find();
        }}
      >
        <AdminField label="إيميل الحساب" className="min-w-[16rem] flex-1">
          {({ id }) => (
            <AdminInput
              id={id}
              type="email"
              dir="ltr"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="name@example.com"
            />
          )}
        </AdminField>
        <AdminButton type="submit" disabled={!email.trim() || lookup.isPending}>
          {lookup.isPending ? "ندوّر…" : "دوّر"}
        </AdminButton>
      </form>
      {lookup.isError ? (
        <p role="alert" className={ALERT}>
          {getApiErrorMessage(lookup.error, "ما قدرنا ندوّر على الحساب.")}
        </p>
      ) : null}

      {account ? (
        <div className="flex flex-col gap-4 rounded-xl border border-dashed border-brand-plum bg-brand-lavender p-4">
          <p className="text-[15px]">
            <b dir="ltr">{account.email}</b> · رصيده الحين{" "}
            <b className="akwaan-numeral">{account.balance}</b>
            {account.weekly ? (
              <>
                {" "}
                · المجانية هالأسبوع{" "}
                <b className="akwaan-numeral">
                  {account.weekly.remaining}/{account.weekly.limit}
                </b>
              </>
            ) : null}
          </p>
          <form
            className="grid gap-3 sm:grid-cols-[8rem_1fr_auto] sm:items-end"
            onSubmit={(event) => {
              event.preventDefault();
              if (!valid || !account) return;
              grant.mutate(
                {
                  accountId: account.accountId,
                  amount: count,
                  note: note.trim(),
                  idempotencyKey: key,
                },
                {
                  onSuccess: (result) => {
                    setDone(`انضافت ${count}. رصيده صار ${result.balance}.`);
                    setAccount({ ...account, balance: result.balance });
                    setNote("");
                    setKey(crypto.randomUUID());
                  },
                },
              );
            }}
          >
            <AdminField label="كم مباراة">
              {({ id }) => (
                <AdminInput
                  id={id}
                  type="number"
                  min={1}
                  max={500}
                  dir="ltr"
                  value={amount}
                  onChange={(event) => setAmount(event.target.value)}
                />
              )}
            </AdminField>
            <AdminField label="السبب">
              {({ id }) => (
                <AdminInput
                  id={id}
                  value={note}
                  maxLength={280}
                  onChange={(event) => setNote(event.target.value)}
                  placeholder="طلب من زر «كلمنا»، تعويض عن خلل…"
                />
              )}
            </AdminField>
            <AdminButton type="submit" variant="primary" disabled={!valid || grant.isPending}>
              {grant.isPending ? "نضيف…" : "أضف"}
            </AdminButton>
          </form>
          <p className="text-[13px] leading-relaxed text-brand-slate">
            تنضاف لرصيده العادي: تنسحب بعد ما تخلص المجانية، وتبقى معه بعد
            نهاية الحملة. العملية تتسجل باسمك مع السبب.
          </p>
          {done ? <AdminResultLine>{done}</AdminResultLine> : null}
          {grant.isError ? (
            <p role="alert" className={ALERT}>
              {getApiErrorMessage(grant.error, "ما قدرنا نضيف المباريات.")}
            </p>
          ) : null}

          {account.movements.length > 0 ? (
            <details>
              <summary className="cursor-pointer text-sm font-bold">
                آخر الحركات على رصيده
              </summary>
              <ul className="mt-2 flex flex-col gap-1 text-sm">
                {account.movements.map((raw, index) => {
                  const movement = describeMovement(raw, viewerId);
                  return (
                    <li key={index} className="flex flex-wrap gap-x-3">
                      <b className="akwaan-numeral" dir="ltr">
                        {movement.delta}
                      </b>
                      <span>{movement.reason}</span>
                      {movement.by ? (
                        <span className="text-brand-slate">{movement.by}</span>
                      ) : null}
                      {movement.note ? (
                        <span className="text-brand-slate" dir="auto">
                          {movement.note}
                        </span>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </details>
          ) : null}
        </div>
      ) : null}
    </AdminCard>
  );
}

function WeeklyLimitCard() {
  const settings = useCampaignSettings();
  const save = useSetWeeklyLimit();
  const [value, setValue] = useState<string>();
  const current = settings.data?.weeklyFreeMatches;
  const shown = value ?? (current === undefined ? "" : String(current));
  const next = Number(shown);
  const valid = shown !== "" && Number.isInteger(next) && next >= 0 && next <= 10;

  return (
    <AdminCard className="flex flex-col gap-4" data-testid="admin-weekly-limit">
      <CardTitle>المباريات المجانية في الأسبوع</CardTitle>
      {settings.isPending ? (
        <p className="text-brand-slate">جاري التحميل…</p>
      ) : settings.isError ? (
        <AdminErrorBanner
          message="ما قدرنا نجيب إعدادات الحملة."
          onRetry={() => void settings.refetch()}
        />
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-[15px]">
            <span>الحملة</span>
            <AdminStatusChip tone={settings.data.open ? "active" : "neutral"}>
              {settings.data.open ? "شغالة" : "منتهية"}
            </AdminStatusChip>
            <span className="ms-2">الشراء</span>
            <AdminStatusChip tone={settings.data.salesOpen ? "active" : "neutral"}>
              {settings.data.salesOpen ? "مفتوح" : "مقفل"}
            </AdminStatusChip>
          </div>
          <form
            className="flex flex-wrap items-end gap-3"
            onSubmit={(event) => {
              event.preventDefault();
              if (!valid) return;
              save.mutate(next, { onSuccess: () => setValue(undefined) });
            }}
          >
            <AdminField label="العدد لكل حساب" className="w-36">
              {({ id }) => (
                <AdminInput
                  id={id}
                  type="number"
                  min={0}
                  max={10}
                  dir="ltr"
                  value={shown}
                  onChange={(event) => setValue(event.target.value)}
                />
              )}
            </AdminField>
            <AdminButton
              type="submit"
              variant="primary"
              disabled={!valid || next === current || save.isPending}
            >
              {save.isPending ? "نحفظ…" : "احفظ"}
            </AdminButton>
          </form>
          <p className="text-[13px] leading-relaxed text-brand-slate">
            يتغير على طول بدون نشر. نزّله لـ2 لو المحتوى ينحرق، أو ارفعه لـ4 لو
            كثر الطلب. يتجدد كل خميس وما يتجمع.
          </p>
          {save.isError ? (
            <p role="alert" className={ALERT}>
              {getApiErrorMessage(save.error, "ما انحفظ. جرّب مرة ثانية.")}
            </p>
          ) : null}
        </>
      )}
    </AdminCard>
  );
}

function giftStatus(gift: GiftCode): { label: string; tone: AdminStatusTone } {
  if (!gift.active) return { label: "موقوف", tone: "neutral" };
  if (gift.redemptionCount >= gift.maxRedemptions) return { label: "خلص", tone: "failed" };
  return { label: "شغال", tone: "ready" };
}

function GiftCodesCard() {
  const codes = useGiftCodes();
  const create = useCreateGiftCode();
  const setActive = useSetGiftCodeActive();
  const [code, setCode] = useState("");
  const [tokens, setTokens] = useState("2");
  const [uses, setUses] = useState("50");
  const [note, setNote] = useState("");

  const perAccount = Number(tokens);
  const cap = Number(uses);
  const valid =
    /^[A-Za-z0-9_-]{3,32}$/.test(code.trim()) &&
    Number.isInteger(perAccount) &&
    perAccount >= 1 &&
    perAccount <= 50 &&
    Number.isInteger(cap) &&
    cap >= 1;

  return (
    <AdminCard className="flex flex-col gap-4" data-testid="admin-gift-codes">
      <div>
        <CardTitle>أكواد الهدايا</CardTitle>
        <p className="mt-1 text-[15px] text-brand-slate">
          الكود يعطي مباريات لرصيد اللي يدخله، مرة وحدة لكل حساب. غير أكواد
          الخصم: هذي ما لها علاقة بالشراء.
        </p>
      </div>
      <form
        className="grid gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_9rem_9rem_1fr_auto] xl:items-end"
        onSubmit={(event) => {
          event.preventDefault();
          if (!valid) return;
          create.mutate(
            {
              code: code.trim(),
              tokens: perAccount,
              maxRedemptions: cap,
              ...(note.trim() ? { note: note.trim() } : {}),
            },
            {
              onSuccess: () => {
                setCode("");
                setNote("");
              },
            },
          );
        }}
      >
        <AdminField label="الكود">
          {({ id }) => (
            <AdminInput
              id={id}
              dir="ltr"
              value={code}
              onChange={(event) => setCode(event.target.value.toUpperCase())}
              placeholder="FEEDBACK"
            />
          )}
        </AdminField>
        <AdminField label="مباريات لكل حساب">
          {({ id }) => (
            <AdminInput
              id={id}
              type="number"
              min={1}
              max={50}
              dir="ltr"
              value={tokens}
              onChange={(event) => setTokens(event.target.value)}
            />
          )}
        </AdminField>
        <AdminField label="عدد الاستخدامات">
          {({ id }) => (
            <AdminInput
              id={id}
              type="number"
              min={1}
              dir="ltr"
              value={uses}
              onChange={(event) => setUses(event.target.value)}
            />
          )}
        </AdminField>
        <AdminField label="ملاحظة (اختياري)">
          {({ id }) => (
            <AdminInput
              id={id}
              value={note}
              maxLength={280}
              onChange={(event) => setNote(event.target.value)}
              placeholder="كود الفيدباك"
            />
          )}
        </AdminField>
        <AdminButton type="submit" variant="primary" disabled={!valid || create.isPending}>
          {create.isPending ? "نسوّيه…" : "سوِّ الكود"}
        </AdminButton>
      </form>
      {create.isError ? (
        <p role="alert" className={ALERT}>
          {getApiErrorMessage(create.error, "ما قدرنا نسوّي الكود.")}
        </p>
      ) : null}

      {codes.isPending ? (
        <p className="text-brand-slate">جاري التحميل…</p>
      ) : codes.isError ? (
        <AdminErrorBanner
          message="ما قدرنا نجيب الأكواد."
          onRetry={() => void codes.refetch()}
        />
      ) : (
        <AdminTable
          rows={codes.data}
          getRowKey={(gift) => gift.code}
          caption="أكواد الهدايا"
          empty={<p className="py-6 text-center text-brand-slate">ما فيه أكواد هدايا للحين.</p>}
          columns={[
            {
              key: "code",
              header: "الكود",
              className: "whitespace-nowrap",
              cell: (gift) => <AdminMono className="font-bold">{gift.code}</AdminMono>,
            },
            {
              key: "tokens",
              header: "المباريات",
              cell: (gift) => <span className="akwaan-numeral">{gift.tokens}</span>,
            },
            {
              key: "usage",
              header: "الاستخدام",
              className: "whitespace-nowrap",
              cell: (gift) => (
                // Each figure isolated on its own: the numeral class is LTR, and
                // wrapping the whole phrase in it printed «من 50 17».
                <span>
                  <span className="akwaan-numeral">{gift.redemptionCount}</span> من{" "}
                  <span className="akwaan-numeral">{gift.maxRedemptions}</span>
                </span>
              ),
            },
            {
              key: "status",
              header: "الحالة",
              cell: (gift) => {
                const status = giftStatus(gift);
                return <AdminStatusChip tone={status.tone}>{status.label}</AdminStatusChip>;
              },
            },
            { key: "note", header: "ملاحظة", cell: (gift) => gift.note ?? "—" },
            {
              key: "actions",
              header: <span className="sr-only">إجراءات</span>,
              className: "w-px whitespace-nowrap text-end",
              cell: (gift) => (
                <AdminButton
                  size="sm"
                  variant="secondary"
                  aria-label={`${gift.active ? "أوقف" : "شغّل"} ${gift.code}`}
                  disabled={setActive.isPending}
                  onClick={() => setActive.mutate({ code: gift.code, active: !gift.active })}
                >
                  {gift.active ? "أوقفه" : "شغّله"}
                </AdminButton>
              ),
            },
          ]}
        />
      )}
    </AdminCard>
  );
}
