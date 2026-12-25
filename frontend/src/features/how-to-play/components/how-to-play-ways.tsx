import { Briefcase, Flame, MonitorPlay, Users } from "lucide-react";
import { LookTitle } from "@/components/look/look-title";

const WAYS_TO_PLAY = [
  {
    key: "family",
    title: "جمعة الأهل والمجلس",
    copy: "شاشة تلفزيون وحدة قدام الجميع، وكل شخص يجاوب من جواله بدون تعقيد.",
    Icon: Users,
  },
  {
    key: "friends",
    title: "سهرة الاستراحة والشلّة",
    copy: "ضغط وقت في القنبلة، خداع في اقرأ خصمك، وصراخ وتحدي على كل نقطة.",
    Icon: Flame,
  },
  {
    key: "remote",
    title: "أونلاين عن بُعد",
    copy: "شارك الشاشة في Discord أو Zoom أو Meet، أرسل رابط الغرفة، والعبوا من أي مكان.",
    Icon: MonitorPlay,
  },
  {
    key: "events",
    title: "الفعاليات والدوام",
    copy: "فريق ضد فريق يكسر الجليد في دقيقتين — تناسب التجمعات الكبيرة والصغيرة.",
    Icon: Briefcase,
  },
] as const;

/** When and where Akwaan is played, for a visitor to find their own evening. */
export function HowToPlayWays() {
  return (
    <section className="space-y-8 lg:space-y-11">
      <div id="how-to-play-ways-title" className="text-center">
        <LookTitle as="h2" mark="أكوان؟">
          وين تلعبون{" "}
        </LookTitle>
      </div>

      <ul
        aria-labelledby="how-to-play-ways-title"
        className="m-0 grid list-none gap-4 p-0 sm:grid-cols-2 lg:gap-5"
      >
        {WAYS_TO_PLAY.map(({ key, title, copy, Icon }) => (
          <li
            key={key}
            className="flex items-start gap-4 rounded-[24px] bg-[var(--look-surface-3)] p-5 sm:p-6"
          >
            <span
              aria-hidden
              className="grid size-12 shrink-0 place-items-center rounded-full bg-[var(--look-purple)] text-white"
            >
              <Icon className="size-6" />
            </span>
            <div className="min-w-0 space-y-1">
              <h3 className="text-h3 font-extrabold text-white">{title}</h3>
              <p className="text-body leading-relaxed text-[#d9d9e0]">{copy}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
