import { LookTitle } from "@/components/look/look-title";

const STEPS = [
  {
    number: "1",
    title: "مضيف واحد يفتح المباراة",
    copy: "شخص واحد بس يحتاج حساب في أكوان — يختار 3 عوالم ويفتح الغرفة. بقية اللاعبين ما يحتاجون تسجيل ولا تحميل تطبيق.",
  },
  {
    number: "2",
    title: "شاشة وحدة للكل — حضوري أو عن بُعد",
    copy: "في المجلس أو الاستراحة افتحوا أكوان على التلفزيون أو اللابتوب. وإذا تلعبون عن بُعد، المضيف يشارك الشاشة على Discord أو Zoom أو Meet.",
  },
  {
    number: "3",
    title: "اربطوا جوالاتكم بمسحة وحدة",
    copy: "امسحوا رمز QR أو اكتبوا كود الغرفة من متصفح الجوال، اختاروا اسمكم وشخصيتكم وفريقكم وتطلعون على الشاشة فورًا.",
  },
  {
    number: "4",
    title: "العبوا، تراهنوا، واقرأوا خصمكم",
    copy: "جوالك يصير أداة اللعب السرية. كل عالم له تحدياته الخاصة مثل القنبلة وأفضل 5 واقرأ خصمك، وأكوان يحسب النقاط تلقائيًا.",
  },
] as const;

/** The four steps, and the picture they describe: one screen, a phone each. */
export function HowToPlaySteps() {
  return (
    <section className="space-y-8 lg:space-y-11">
      <div id="how-to-play-steps-title" className="text-center">
        <LookTitle as="h2" mark="اللعب">
          خطوات{" "}
        </LookTitle>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-10 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:gap-14">
        <ol
          aria-labelledby="how-to-play-steps-title"
          className="m-0 flex list-none flex-col gap-7 p-0"
        >
          {STEPS.map((step) => (
            <li key={step.number} className="flex items-start gap-4 sm:gap-5">
              <span
                aria-hidden
                className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--look-gold)] text-[26px] font-extrabold leading-none text-[color:var(--look-ink)] [font-family:var(--look-number-font)]"
              >
                {step.number}
              </span>
              <div className="min-w-0 space-y-1">
                <h3 className="text-h3 font-extrabold text-white">
                  {step.title}
                </h3>
                <p className="text-body leading-relaxed text-[#d9d9e0]">
                  {step.copy}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <aside className="flex flex-col items-center gap-5 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/home/sofa.webp"
            alt=""
            width={1300}
            height={703}
            loading="lazy"
            draggable={false}
            className="h-auto w-full max-w-[520px] select-none"
          />
          <p className="text-lead font-extrabold text-white">
            3 عوالم • 12 تحدي • فريق ضد فريق
          </p>
          <p className="mx-auto max-w-sm text-body leading-7 text-[color:var(--look-lavender-soft)]">
            بدون تحميل تطبيق، وبدون تسجيل لباقي اللاعبين — أي متصفح جوال يكفي.
          </p>
        </aside>
      </div>
    </section>
  );
}
