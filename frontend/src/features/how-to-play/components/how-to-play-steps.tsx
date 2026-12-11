import { SectionTag, STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    number: "1",
    title: "مضيف واحد يفتح المباراة",
    copy: "شخص واحد بس يحتاج حساب في أكوان — يختار 3 عوالم ويفتح الغرفة. بقية اللاعبين ما يحتاجون تسجيل ولا تحميل تطبيق.",
    badgeTone: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
  },
  {
    number: "2",
    title: "شاشة وحدة للكل — حضوري أو عن بُعد",
    copy: "في المجلس أو الاستراحة افتحوا أكوان على التلفزيون أو اللابتوب. وإذا تلعبون عن بُعد، المضيف يشارك الشاشة على Discord أو Zoom أو Meet.",
    badgeTone: "bg-[hsl(var(--brand-purple))] text-white",
  },
  {
    number: "3",
    title: "اربطوا جوالاتكم بمسحة وحدة",
    copy: "امسحوا رمز QR أو اكتبوا كود الغرفة من متصفح الجوال، اختاروا اسمكم وشخصيتكم وفريقكم وتطلعون على الشاشة فورًا.",
    badgeTone: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
  },
  {
    number: "4",
    title: "العبوا، تراهنوا، واقرأوا خصمكم",
    copy: "جوالك يصير أداة اللعب السرية. كل عالم له تحدياته الخاصة مثل القنبلة وأفضل 5 واقرأ خصمك، وأكوان يحسب النقاط تلقائيًا.",
    badgeTone: "bg-[hsl(var(--brand-purple))] text-white",
  },
] as const;

function ToyPhone({
  tilt,
  action,
}: {
  tilt: string;
  action: "purple" | "gold";
}) {
  return (
    <span
      className={cn(
        "flex h-28 w-[68px] shrink-0 flex-col gap-2 rounded-2xl bg-white px-2.5 py-2.5",
        "border-[3px] border-[hsl(var(--brand-navy))] shadow-[4px_5px_0_hsl(var(--brand-navy))]",
        tilt,
      )}
    >
      <span className="h-2 rounded-full bg-brand-mist" />
      <span className="h-2 w-[70%] rounded-full bg-brand-mist" />
      <span
        className={cn(
          "mt-auto h-6 rounded-[10px] border-2 border-[hsl(var(--brand-navy))]",
          action === "purple"
            ? "bg-[hsl(var(--brand-purple))]"
            : "bg-[hsl(var(--brand-gold))]",
        )}
      />
    </span>
  );
}

/**
 * Jackbox-inspired 2-column step guide: a big playful visual anchor on one
 * side paired with 4 ultra-scannable numbered steps on the other.
 */
export function HowToPlaySteps() {
  return (
    <section aria-labelledby="how-to-play-steps-title" className="space-y-8">
      <div className="flex justify-start">
        <SectionTag tone="purple" tilt={-2}>
          <h2 id="how-to-play-steps-title" className="m-0 font-[inherit]">
            خطوات اللعب
          </h2>
        </SectionTag>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-8 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-12">
        {/* 4 crisp numbered steps */}
        <ol className="m-0 flex list-none flex-col gap-5 p-0">
          {STEPS.map((step) => (
            <li
              key={step.number}
              className={cn(
                "flex items-start gap-4 rounded-[24px] bg-white p-5 sm:gap-5 sm:p-6",
                STICKER.small,
              )}
            >
              <span
                aria-hidden
                className={cn(
                  "akwaan-numeral grid size-12 shrink-0 place-items-center rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] text-h3 font-black shadow-[3px_4px_0_hsl(var(--brand-navy))]",
                  step.badgeTone,
                )}
              >
                {step.number}
              </span>
              <div className="min-w-0 space-y-1.5">
                <h3 className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]">
                  {step.title}
                </h3>
                <p className="text-body leading-relaxed text-brand-slate">
                  {step.copy}
                </p>
              </div>
            </li>
          ))}
        </ol>

        {/* Visual guide card (inspired by Jackbox's left-side mascot panel) */}
        {/* Decoration only, and wider than a phone: below `sm` it pushed the
            whole page into a sideways scroll, so it waits for room. */}
        <aside
          aria-hidden
          className={cn(
            "hidden flex-col sm:flex items-center justify-center gap-7 rounded-[28px] bg-brand-lavender px-6 py-10 text-center",
            STICKER.raised,
          )}
        >
          <div className="flex items-end justify-center gap-3">
            <ToyPhone tilt="-rotate-[8deg]" action="purple" />
            <span
              className={cn(
                "mb-5 flex h-[156px] w-[210px] flex-col gap-2.5 rounded-[20px] bg-[hsl(var(--brand-navy))] p-4",
                "border-[3px] border-[hsl(var(--brand-navy))] shadow-[5px_6px_0_hsl(var(--brand-gold))]",
              )}
            >
              <span className="h-3 w-[60%] rounded-full bg-[hsl(var(--brand-gold))]" />
              <span className="h-2.5 w-[80%] rounded-full bg-[#3A3470]" />
              <span className="mt-auto flex gap-2">
                <span className="h-9 flex-1 rounded-xl bg-[hsl(var(--brand-purple))]" />
                <span className="h-9 flex-1 rounded-xl bg-white" />
              </span>
            </span>
            <ToyPhone tilt="rotate-[7deg]" action="gold" />
          </div>

          <div className="space-y-2">
            <p className="font-display text-h3 font-black text-[hsl(var(--brand-navy))]">
              3 عوالم • 12 تحدي • فريق ضد فريق
            </p>
            <p className="mx-auto max-w-xs text-small font-bold leading-6 text-brand-slate">
              بدون تحميل تطبيق، وبدون تسجيل لباقي اللاعبين — أي متصفح جوال يكفي.
            </p>
          </div>
        </aside>
      </div>
    </section>
  );
}
