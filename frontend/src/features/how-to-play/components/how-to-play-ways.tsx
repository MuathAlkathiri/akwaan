import { Briefcase, Flame, MonitorPlay, Users } from "lucide-react";
import { SectionTag, STICKER } from "@/components/akwaan/sticker";
import { cn } from "@/lib/utils";

const WAYS_TO_PLAY = [
  {
    key: "family",
    title: "جمعة الأهل والمجلس",
    copy: "شاشة تلفزيون وحدة قدام الجميع، وكل شخص يجاوب من جواله بدون تعقيد.",
    Icon: Users,
    cardClass: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
    copyClass: "text-[hsl(var(--brand-navy)/.82)]",
    iconClass: "bg-white text-[hsl(var(--brand-navy))]",
  },
  {
    key: "friends",
    title: "سهرة الاستراحة والشلّة",
    copy: "ضغط وقت في القنبلة، خداع في اقرأ خصمك، وصراخ وتحدي على كل نقطة.",
    Icon: Flame,
    cardClass: "bg-[hsl(var(--brand-purple))] text-white",
    copyClass: "text-white/85",
    iconClass: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
  },
  {
    key: "remote",
    title: "أونلاين عن بُعد",
    copy: "شارك الشاشة في Discord أو Zoom أو Meet، أرسل رابط الغرفة، والعبوا من أي مكان.",
    Icon: MonitorPlay,
    cardClass: "bg-brand-lavender text-[hsl(var(--brand-navy))]",
    copyClass: "text-brand-slate",
    iconClass: "bg-white text-[hsl(var(--brand-navy))]",
  },
  {
    key: "events",
    title: "الفعاليات والدوام",
    copy: "فريق ضد فريق يكسر الجليد في دقيقتين — تناسب التجمعات الكبيرة والصغيرة.",
    Icon: Briefcase,
    cardClass: "bg-white text-[hsl(var(--brand-navy))]",
    copyClass: "text-brand-slate",
    iconClass: "bg-[hsl(var(--brand-gold))] text-[hsl(var(--brand-navy))]",
  },
] as const;

/**
 * Jackbox-inspired "Ways to Play" scenario cards, giving visitors an instant
 * picture of when and where Akwaan shines.
 */
export function HowToPlayWays() {
  return (
    <section aria-labelledby="how-to-play-ways-title" className="space-y-8">
      <div className="flex justify-start">
        <SectionTag tone="gold" tilt={1.5}>
          <h2 id="how-to-play-ways-title" className="m-0 font-[inherit]">
            وين تلعبون أكوان؟
          </h2>
        </SectionTag>
      </div>

      <ul className="m-0 grid list-none gap-5 p-0 sm:grid-cols-2">
        {WAYS_TO_PLAY.map(({ key, title, copy, Icon, cardClass, copyClass, iconClass }) => (
          <li
            key={key}
            className={cn(
              "flex flex-col gap-3 rounded-[24px] p-6 transition-transform duration-150 hover:-translate-y-0.5",
              STICKER.base,
              cardClass,
            )}
          >
            <span
              aria-hidden
              className={cn(
                "grid size-12 place-items-center rounded-2xl border-[3px] border-[hsl(var(--brand-navy))] shadow-[3px_4px_0_hsl(var(--brand-navy))]",
                iconClass,
              )}
            >
              <Icon className="size-6" />
            </span>
            <h3 className="font-display text-h3 font-black">{title}</h3>
            <p className={cn("text-body leading-relaxed font-semibold", copyClass)}>
              {copy}
            </p>
          </li>
        ))}
      </ul>
    </section>
  );
}
