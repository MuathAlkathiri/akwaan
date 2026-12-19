import Link from "next/link";
import {
  Bomb,
  Eye,
  Globe,
  Monitor,
  Smartphone,
  Sparkles,
  Target,
  User,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { SectionTag, STICKER } from "@/components/akwaan/sticker";

/**
 * The written half of «كيف تلعب».
 *
 * The steps above show the four moves in pictures; this is the part a
 * first-time visitor — or a search engine — can actually read. It answers the
 * questions in the order someone new asks them: what do we need and how do we
 * get in, what a Match is made of, what we play, and who gets the point.
 *
 * Each answer is one short block with the rest folded under «التفاصيل»: the
 * page used to give every question its own full section, which made it run to
 * almost seven screens. Nothing was cut; the detail is one tap away and stays
 * in the markup.
 */

const NEEDS: { Icon: LucideIcon; title: string; copy: string }[] = [
  {
    Icon: Monitor,
    title: "شاشة يشوفها الجميع",
    copy: "تلفزيون، شاشة عرض، أو لابتوب تحطونه في وسط الجلسة. هذي الشاشة هي لوحة المباراة: منها تتابعون التحدي الحالي والنقاط والنتيجة.",
  },
  {
    Icon: Smartphone,
    title: "جوال لكل لاعب",
    copy: "الجوال هو أداة اللاعب الخاصة. منه يجاوب ويقرر، وما أحد في الغرفة يشوف وش اختار إلا بعد الكشف.",
  },
  {
    Icon: Globe,
    title: "متصفح وإنترنت",
    copy: "أكوان لعبة ويب، ما فيه تطبيق تحمّله. أي جوال فيه متصفح حديث يكفي، وتفتحون اللعبة من نفس الرابط.",
  },
  {
    Icon: User,
    title: "حساب واحد يكفي",
    copy: "اللاعب اللي يفتح المباراة يحتاج حساب في أكوان. بقية اللاعبين ينضمون باسمهم وشخصيتهم فقط، بدون تسجيل ولا كلمة سر.",
  },
];

const STRUCTURE = [
  {
    figure: "3",
    title: "عوالم",
    copy: "تختارون 3 عوالم للمباراة، والترتيب اللي تختارونه هو ترتيب اللعب نفسه.",
  },
  {
    figure: "4",
    title: "مجالات داخل كل عالم",
    copy: "بعد ما تختارون العالم، تختارون 4 مجالات منه. المجالات هي اللي تحدد نوع المحتوى اللي يجيكم.",
  },
  {
    figure: "12",
    title: "تحدي في المباراة",
    copy: "كل عالم يجيب 4 تحديات، يعني 12 تحدي في المباراة الواحدة، وداخل كل تحدي 3 جولات.",
  },
] as const;

/** «اقرأ خصمك» payoff, mirroring RyoPayoffMatrixRule on the backend. */
const RYO_SCORING_ROWS: {
  read: string;
  answered: string;
  opposing: string;
  answering: string;
}[] = [
  { read: "متأكد منهم", answered: "عرفوا ✅", opposing: "+1", answering: "—" },
  { read: "متأكد منهم", answered: "غلطوا ❌", opposing: "−1", answering: "—" },
  { read: "شاكك فيهم", answered: "غلطوا ❌", opposing: "+1", answering: "—" },
  { read: "شاكك فيهم", answered: "عرفوا ✅", opposing: "−1", answering: "+1" },
];

const CHALLENGES: {
  Icon: LucideIcon;
  title: string;
  copy: string;
  surface: string;
}[] = [
  {
    Icon: Eye,
    title: "اقرأ خصمك",
    copy: "فريق يجاوب على السؤال، والفريق الثاني في نفس الوقت يقرأهم: «متأكد منهم» إنهم يعرفون الجواب، أو «شاكك فيهم». بعد كل سؤال ينكشف الجواب الصحيح، ثم قرار الخصم، ثم لمين راحت النقطة.",
    surface: "bg-[hsl(var(--brand-purple))] text-white",
  },
  {
    Icon: Target,
    title: "مين أقرب",
    copy: "السؤال جوابه رقم، وكل فريق يقدّر تقديره بسرية. بعد ما يقفل التقديران، نقيس مين أقرب للرقم الصحيح.",
    surface: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
  },
  {
    Icon: Bomb,
    title: "القنبلة",
    copy: "مواجهة 1 ضد 1: لاعب من كل فريق — والفريق هو اللي يقرر مين يطلع. الإجابة الصحيحة ترمي الضغط على الخصم، والساعة ما ترجع من جديد مع كل إجابة.",
    surface: "bg-white text-[hsl(var(--brand-navy))]",
  },
];

const TAG = "min-h-[60px] self-center px-[26px] text-h2";
const CARD = cn("rounded-[20px] p-6", STICKER.base);
const LINK =
  "font-bold text-[hsl(var(--brand-navy))] underline decoration-2 underline-offset-4 hover:text-brand-bronze";

/**
 * The rest of a long answer, one tap away. The first paragraph answers the
 * question; the detail stays on the page (and in the markup) without making
 * every visitor scroll past it.
 */
function Fold({ children }: { children: React.ReactNode }) {
  return (
    <details className="group">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 font-bold text-[hsl(var(--brand-navy))] underline decoration-2 underline-offset-4 hover:text-brand-bronze [&::-webkit-details-marker]:hidden">
        <span className="group-open:hidden">التفاصيل</span>
        <span className="hidden group-open:inline">أخفِ التفاصيل</span>
      </summary>
      <div className="mt-3 flex flex-col gap-4">{children}</div>
    </details>
  );
}

function ChallengeCard({
  Icon,
  title,
  surface,
  children,
}: {
  Icon: LucideIcon;
  title: string;
  surface: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-start gap-[18px] rounded-[22px] p-5 sm:p-[26px]",
        "border-[3px] border-[hsl(var(--brand-navy))] shadow-[7px_8px_0_hsl(var(--brand-navy))]",
        surface,
      )}
    >
      <span
        aria-hidden
        className="grid size-16 shrink-0 place-items-center rounded-full bg-[hsl(var(--brand-navy))]"
      >
        <Icon className="size-8 text-[hsl(var(--brand-gold))]" strokeWidth={2} />
      </span>
      <div className="flex flex-col gap-2">
        <dt className="font-display text-h3 font-extrabold">
          {title}
        </dt>
        <dd className="m-0 text-body">{children}</dd>
      </div>
    </div>
  );
}

export function HowToPlayDetails() {
  return (
    <>
      <section
        aria-labelledby="needs-title"
        className={cn(
          "flex flex-col gap-3 rounded-3xl bg-brand-lavender px-6 py-7 sm:px-8",
          STICKER.base,
        )}
      >
        <h2
          id="needs-title"
          className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]"
        >
          وش تحتاجون، وكيف ينضم اللاعبون؟
        </h2>
        <p className="text-body text-[hsl(var(--brand-navy))]">
          شاشة يشوفها الجميع، وجوال لكل لاعب فيه متصفح — ما فيه تطبيق تحمّله.
          المضيف يفتح المباراة على الشاشة وتظهر غرفة انتظار فيها رمز QR، وكل
          لاعب يمسحه بجواله، يكتب اسمه ويختار فريقه.
        </p>
        <Fold>
          <ul className="grid list-none gap-x-8 gap-y-4 p-0 sm:grid-cols-2">
            {NEEDS.map(({ Icon, title, copy }) => (
              <li key={title} className="flex items-start gap-3">
                <span
                  aria-hidden
                  className="grid size-11 shrink-0 place-items-center rounded-xl border-[3px] border-[hsl(var(--brand-navy))] bg-white"
                >
                  <Icon className="size-5 text-[hsl(var(--brand-navy))]" strokeWidth={2} />
                </span>
                <div className="flex flex-col gap-1">
                  <h3 className="font-display text-body font-extrabold text-[hsl(var(--brand-navy))]">
                    {title}
                  </h3>
                  <p className="text-body text-brand-slate">{copy}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="text-body text-brand-slate">
            المسح مرة وحدة بس لكل مباراة. بعدها جوال اللاعب يبقى مربوط طول
            الوقت، ولو سكّر الصفحة بالغلط أو انقطع عنه النت، يرجع لنفس فريقه
            ونفس اللحظة من غير ما يمسح الرمز من جديد.
          </p>
          <p className="text-body text-brand-slate">
            أكوان تلعب بفريقين، والمضيف هو اللي يحدد سعة كل فريق وعدد اللاعبين
            وقت ما يفتح الانضمام — فتنفع للجلسة الصغيرة ولجلسة الأهل الكبيرة.
          </p>
        </Fold>
      </section>

      <section aria-labelledby="structure-title" className="flex flex-col gap-6">
        <SectionTag tone="gold" tilt={1.5} className={TAG}>
          <h2 id="structure-title">كيف تتكوّن المباراة؟</h2>
        </SectionTag>
        <ul className="grid list-none gap-6 p-0 sm:grid-cols-3">
          {STRUCTURE.map(({ figure, title, copy }, index) => (
            <li
              key={title}
              className={cn(
                CARD,
                "flex flex-col gap-2.5",
                index % 2 === 0 ? "bg-[hsl(var(--brand-gold))]" : "bg-white",
              )}
            >
              <h3 className="flex items-baseline gap-3 text-[hsl(var(--brand-navy))]">
                <span className="text-numeral font-bold">{figure}</span>
                <span className="font-display text-h3 font-extrabold">
                  {title}
                </span>
              </h3>
              <p
                className={cn(
                  "text-body",
                  index % 2 === 0 ? "text-[hsl(var(--brand-navy))]" : "text-brand-slate",
                )}
              >
                {copy}
              </p>
            </li>
          ))}
        </ul>
        <p className="max-w-[760px] self-center text-center text-lead text-[hsl(var(--brand-navy))]">
          المباراة الكاملة تأخذ منكم حوالي{" "}
          <b className="text-lobby-card-2">40 إلى 45 دقيقة</b> مع النقاش والضحك،
          وتنتهي بشاشة نتيجة تبيّن الفريق الفايز. وما تختارون التحديات بنفسكم:
          أكوان هو اللي يركّب اللوحة ويغيّر ترتيبها من مباراة لمباراة.
        </p>
      </section>

      <section aria-labelledby="challenges-title" className="flex flex-col gap-6">
        <SectionTag tone="purple" tilt={-1} className={TAG}>
          <h2 id="challenges-title">التحديات اللي تلعبونها</h2>
        </SectionTag>
        <dl className="m-0 grid gap-7 lg:grid-cols-2">
          {CHALLENGES.map(({ copy, ...card }) => (
            <ChallengeCard key={card.title} {...card}>
              {copy}
            </ChallengeCard>
          ))}
          <ChallengeCard
            Icon={Sparkles}
            title="التحدي الخاص بكل عالم"
            surface="bg-brand-lavender text-[hsl(var(--brand-navy))]"
          >
            كل عالم يملك تحدي ما تلقاه في غيره — مثل «أفضل 5» في عالم كرة
            القدم، و«الكومبو» في الأنمي، و«المرحلة» في فيديو قيمز. تفاصيل أكثر
            في{" "}
            <Link href="/worlds" className={LINK}>
              صفحة العوالم
            </Link>
            .
          </ChallengeCard>
        </dl>
        <div className="flex flex-col gap-4 rounded-3xl border-[3px] border-[hsl(var(--brand-navy))] bg-brand-paper px-6 py-7 text-body text-brand-slate shadow-[6px_7px_0_hsl(var(--brand-gold))] sm:px-9 sm:py-8">
          <h3
            id="scoring-title"
            className="font-display text-h3 font-extrabold text-[hsl(var(--brand-navy))]"
          >
            وكيف تُحسب النقاط؟
          </h3>
          <p className="text-[hsl(var(--brand-navy))]">
            ما فيه حكم ولا شخص يوقف عن اللعب عشان يصحّح. كل إجابة تتحسب
            تلقائيًا، وما أحد يشوف إجابة غيره قبل الكشف — عشان كذا ما تحتاجون
            تتفقون على شيء ولا تتناقشون في النتيجة.
          </p>
          <Fold>
          <p>
            في «اقرأ خصمك» النقطة على قراءتك للخصم، مو على الإجابة: إذا
            قريتهم صح تكسب نقطة، وإذا قريتهم غلط تخسر نقطة. وإذا شكّيت فيهم
            وطلعوا يعرفون، ياخذون هم بعد نقطة — عشان كذا الفريق المجاوب يكسب
            دايم إذا جاوب صح.
          </p>
          <table
            data-testid="ryo-scoring-table"
            className="w-full border-collapse text-start text-small"
          >
            <thead>
              <tr className="border-b-2 border-brand-dash">
                <th className="py-1.5 text-start font-extrabold">قرار الخصم</th>
                <th className="py-1.5 text-start font-extrabold">الفريق المجاوب</th>
                <th className="py-1.5 text-start font-extrabold">الخصم</th>
                <th className="py-1.5 text-start font-extrabold">المجاوب</th>
              </tr>
            </thead>
            <tbody>
              {RYO_SCORING_ROWS.map((row) => (
                <tr
                  key={`${row.read}-${row.answered}`}
                  className="border-b border-dashed border-brand-dash"
                >
                  <td className="py-1.5 font-bold">{row.read}</td>
                  <td className="py-1.5">{row.answered}</td>
                  <td className="akwaan-numeral py-1.5 font-extrabold">{row.opposing}</td>
                  <td className="akwaan-numeral py-1.5 font-extrabold">{row.answering}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            في بقية التحديات، النقطة تروح للفريق اللي ينجح في الجولة، وفيه
            نقطة إضافية للفريق اللي يكمل جولات التحدي الثلاث كلها — هذي
            النقطة الإضافية ما تنطبق على «اقرأ خصمك»، لأن حسابه أصلًا معلّق
            بقرار الخصم.
          </p>
          <p>
            المجموع المعروض على الشاشة ما ينزل تحت 0، وبعد آخر تحدي تطلع
            شاشة النتيجة بمجموع الفريقين.
          </p>
          </Fold>
          <p className="border-t-2 border-dashed border-brand-dash pt-4 text-[hsl(var(--brand-navy))]">
            <b className="text-lobby-card-2">ولا سؤال يتكرر عليك:</b> أي محتوى
            لعبته في تحدي معيّن ما يرجع لك في نفس التحدي مرة ثانية على نفس
            الحساب. عندك سؤال ثاني؟ جوابه موجود في{" "}
            <Link href="/faq" className={LINK}>
              الأسئلة الشائعة
            </Link>
            .
          </p>
        </div>
      </section>


    </>
  );
}
