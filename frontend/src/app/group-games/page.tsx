import {
  Cards,
  SearchPage,
  Section,
  Steps,
} from "@/features/search-pages/search-page";
import { pageMetadata } from "@/lib/page-metadata";

export const metadata = pageMetadata("/group-games");

const CHALLENGES = [
  {
    name: "القنبلة",
    copy: "جاوبوا صح وارموها على الفريق الثاني قبل ما يخلص وقتكم.",
  },
  { name: "اقرأ خصمك", copy: "واحد يجاوب، وأنتم تتوقعون: يعرفها ولا يهبد؟" },
  {
    name: "مين أقرب",
    copy: "خمّنوا رقم أو لون أو قلّدوا صوت، والأقرب ياخذها.",
  },
  { name: "من أول نغمة", copy: "كم ثانية تكفيكم عشان تعرفون الأغنية؟" },
  { name: "خمّن المخفي", copy: "حيوان مخفي، وكل تخمين يعطيكم دليل." },
  { name: "المرحلة", copy: "جاوبوا، ارموا النرد، وانتبهوا من الزحليقة." },
] as const;

/** The Worlds open to players. */
const WORLDS = [
  { picture: "anime", name: "عالم الأنمي" },
  { picture: "football", name: "عالم كرة القدم" },
  { picture: "games", name: "عالم الألعاب" },
  { picture: "movies", name: "عالم الأفلام" },
  { picture: "music", name: "عالم الأغاني" },
  { picture: "puzzles", name: "عالم الألغاز" },
  { picture: "food", name: "عالم الأكل" },
  { picture: "animals", name: "عالم الحيوانات" },
  { picture: "countries", name: "عالم الدول" },
] as const;

const NEEDS = [
  "شاشة يشوفها الكل: تلفزيون أو لابتوب.",
  "جوال لكل لاعب.",
  "فريقين. واحد يفتح المباراة، والباقي يصوّرون الباركود.",
] as const;

const FAQ = [
  {
    question: "كم لاعب نحتاج؟",
    answer:
      "فريقين، وما فيه عدد ثابت. تنفع لشخصين ضد شخصين، وتنفع لجمعة أهل كبيرة.",
  },
  {
    question: "أحتاج أحمّل تطبيق؟",
    answer: "لا. تفتح من المتصفح، على الشاشة وعلى الجوال.",
  },
  {
    question: "كم تطول المباراة؟",
    answer: "حوالي 40 إلى 45 دقيقة: 3 عوالم و12 تحدي.",
  },
  {
    question: "هل هي مجانية؟",
    answer:
      "أول مباراة مجانية لكل حساب جديد. اللي يفتح المباراة بس يحتاج حساب.",
  },
] as const;

export default function GroupGamesPage() {
  return (
    <SearchPage
      path="/group-games"
      title="ألعاب جماعية"
      mark="للجمعات"
      lead="12 تحدي مختلف في لعبة وحدة. فريق ضد فريق، شاشة وحدة وكل واحد بجواله."
      picture={
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src="/home/sofa.webp"
          alt="خمس شخصيات من أكوان على كنبة وكل واحد ماسك جواله"
          width={1300}
          height={703}
          fetchPriority="high"
          className="block h-auto w-full"
        />
      }
      faq={FAQ}
    >
      <Section title="وش" mark="تلعبون؟">
        <Cards items={CHALLENGES} />
        <p className="m-0 mt-6 text-center text-[color:var(--look-on-soft)]">
          ثلاث تحديات تلعبونها في كل العوالم، وكل عالم له تحديه الخاص.
        </p>
      </Section>

      <Section title="اختاروا" mark="3 عوالم">
        <ul className="m-0 flex list-none flex-wrap justify-center gap-x-[26px] gap-y-[18px] p-0">
          {WORLDS.map(({ picture, name }) => (
            <li
              key={picture}
              className="w-24 text-center text-small md:w-[150px] md:text-body"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/planets/${picture}.webp`}
                alt={name}
                width={320}
                height={320}
                loading="lazy"
                className="block h-auto w-full"
              />
              {name}
            </li>
          ))}
        </ul>
      </Section>

      <Section title="وش" mark="تحتاجون؟">
        <Steps items={NEEDS} />
      </Section>
    </SearchPage>
  );
}
