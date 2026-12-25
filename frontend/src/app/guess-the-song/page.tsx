import {
  HeroPlanet,
  Quiz,
  SearchPage,
  Section,
  Steps,
} from "@/features/search-pages/search-page";
import { cn } from "@/lib/utils";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/guess-the-song");

const STEPS = [
  "يطلع لكم تلميح، مثل اسم المغني.",
  "الفريقين يتزايدون: 10 ثواني، 6، 3…",
  "صاحب الأقل يسمع ثوانيه بالضبط، ويجاوب.",
] as const;

/** What a bid is worth: 16 less its seconds (`firstNoteReward` in the backend). */
const BIDS = [
  { seconds: 10, worth: "ثواني = 6 نقاط" },
  { seconds: 6, worth: "ثواني = 10 نقاط" },
  { seconds: 3, worth: "ثواني = 13 نقطة" },
] as const;

/** The music World's open Scopes. */
const KINDS = [
  "سعودية",
  "خليجية",
  "مصرية",
  "عراقية",
  "مغربية",
  "أجنبية",
  "سبيستون",
] as const;

const QUIZ = [
  {
    topic: "أغاني سعودية",
    question: "مين يُعرف بلقب «مخاوي الليل»؟",
    answer: "خالد عبدالرحمن",
  },
  {
    topic: "أغاني مصرية",
    question: "مين غنّى «شبابيك»؟",
    answer: "محمد منير",
  },
  {
    topic: "أغاني أجنبية",
    question: "كمّل اسم الأغنية: «… Counting»",
    answer: "Stars",
  },
  {
    topic: "أغاني مصرية",
    question: "مع مين غنّى «أبو» أغنية «3 دقات»؟",
    answer: "يسرا",
  },
  {
    topic: "أغاني عراقية",
    question: "مين يُلقّب بـ«القيصر»؟",
    answer: "كاظم الساهر",
  },
] as const;

const FAQ = [
  {
    question: "وش أنواع الأغاني؟",
    answer: "سبعة أنواع، وتختارون منها أربعة قبل ما تبدأون.",
  },
  {
    question: "بس أغاني؟",
    answer:
      "لا. عالم الأغاني فيه أربع تحديات، منها القنبلة وتقليد الأصوات في مين أقرب.",
  },
  {
    question: "أحتاج أحمّل تطبيق؟",
    answer: "لا. تفتح من المتصفح، على الشاشة وعلى الجوال.",
  },
] as const;

export default function GuessTheSongPage() {
  return (
    <SearchPage
      path="/guess-the-song"
      title="خمّن الأغنية"
      mark="من أول نغمة"
      lead="كم ثانية تكفيكم عشان تعرفون الأغنية؟ الفريق اللي يطلب أقل يسمع ويجاوب أول."
      picture={<HeroPlanet world="music" alt="كوكب عالم الأغاني" />}
      faq={FAQ}
    >
      <Section title="كيف" mark="تنلعب؟">
        <Steps items={STEPS} />
        <div className="mt-8 flex flex-wrap justify-center gap-3.5">
          {BIDS.map(({ seconds, worth }, index) => (
            <span
              key={seconds}
              className={cn(
                "rounded-2xl px-[22px] py-3",
                index === BIDS.length - 1
                  ? "bg-[var(--look-gold)] text-[color:var(--look-ink)]"
                  : "bg-[var(--look-surface-3)]",
              )}
            >
              <b className="text-[28px] font-black">{seconds}</b> {worth}
            </span>
          ))}
        </div>
      </Section>

      <Section title="أغاني" mark="تعرفونها">
        <ul className="m-0 flex list-none flex-wrap justify-center gap-3 p-0">
          {KINDS.map((kind) => (
            <li
              key={kind}
              className="rounded-full bg-[var(--look-surface-3)] px-6 py-2.5 text-[19px]"
            >
              {kind}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="جرّب" mark="نفسك">
        <Quiz items={QUIZ} />
      </Section>
    </SearchPage>
  );
}
