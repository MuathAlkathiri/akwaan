import {
  Cards,
  HeroPlanet,
  Quiz,
  SearchPage,
  Section,
} from "@/features/search-pages/search-page";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/anime-quiz");

const QUIZ = [
  {
    topic: "دراغون بول",
    question: "وش اسم غوكو الحقيقي؟",
    answer: "كاكاروت",
  },
  {
    topic: "ناروتو",
    question: "مين صاحب المنجل أبو ثلاث شفرات؟",
    answer: "هيدان",
  },
  {
    topic: "ون بيس",
    question: "وش أول سفينة لطاقم قبعة القش؟",
    answer: "Going Merry",
  },
  {
    topic: "ون بيس",
    question: "مين فيهم مو أدميرال: كيزارو، أوكيجي، أكاينو، سموكر؟",
    answer: "سموكر",
  },
  {
    topic: "هجوم العمالقة",
    question: "أي جدار أقرب للعاصمة: ماريا، روز، سينا؟",
    answer: "سينا",
  },
  {
    topic: "هجوم العمالقة",
    question: "مين اشتهرت بالقوس والسهم؟",
    answer: "ساشا براوس",
  },
  {
    topic: "قاتل الشياطين",
    question: "وش أول تنفّس تعلّمه تانجيرو؟",
    answer: "تنفّس الماء",
  },
  {
    topic: "جوجوتسو كايسن",
    question: "وش بلع يوجي وصار وعاء لسوكونا؟",
    answer: "إصبع سوكونا",
  },
  {
    topic: "جوجوتسو كايسن",
    question: "وش لقب سوكونا؟",
    answer: "ملك اللعنات",
  },
  {
    topic: "بليتش",
    question: "أي فرقة يقودها هيتسوغايا؟",
    answer: "الفرقة العاشرة",
  },
] as const;

const CHALLENGES = [
  {
    name: "الكومبو",
    copy: "كل إجابة صح تكبّر رصيدكم. تثبّتون ولا تكمّلون؟",
  },
  {
    name: "القنبلة",
    copy: "شخصية تطلع على الشاشة، قولوا اسمها وارموا القنبلة.",
  },
  { name: "اقرأ خصمك", copy: "يعرف الجواب ولا يهبد؟" },
] as const;

const FAQ = [
  {
    question: "أي أنميات موجودة؟",
    answer:
      "ناروتو، ون بيس، هجوم العمالقة، بليتش، دراغون بول، قاتل الشياطين، وجوجوتسو كايسن.",
  },
  {
    question: "فيها حرق؟",
    answer: "ممكن. فيه أسئلة عن أحداث متأخرة، فاختاروا الأنميات اللي خلصتوها.",
  },
  {
    question: "أحتاج أحمّل تطبيق؟",
    answer: "لا. تفتح من المتصفح، على الشاشة وعلى الجوال.",
  },
] as const;

export default function AnimeQuizPage() {
  return (
    <SearchPage
      path="/anime-quiz"
      title="أسئلة أنمي"
      mark="مع الأجوبة"
      lead="10 أسئلة من 7 أنميات. كم وحدة تعرف قبل ما تفتح الجواب؟"
      picture={<HeroPlanet world="anime" alt="كوكب عالم الأنمي" />}
      faq={FAQ}
    >
      <section aria-label="الأسئلة">
        <Quiz items={QUIZ} />
      </section>

      <Section title="مع أصحابكم" mark="أحلى">
        <p className="m-0 mb-5 text-center text-[clamp(17px,1.7vw,21px)] text-[color:var(--look-on-soft)]">
          عالم الأنمي في أكوان مو بس أسئلة:
        </p>
        <Cards items={CHALLENGES} />
      </Section>
    </SearchPage>
  );
}
