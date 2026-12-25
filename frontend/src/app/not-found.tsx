import Link from "next/link";
import { SitePage } from "@/components/akwaan/site-page";
import { LookButton } from "@/components/look/look-button";
import { LookCharacter } from "@/components/look/look-character";
import { LookTitle } from "@/components/look/look-title";

export default function NotFound() {
  return (
    <SitePage className="items-center justify-center px-4 py-12 text-center">
      <section
        dir="rtl"
        data-testid="state-404"
        className="flex max-w-3xl flex-col items-center gap-5"
      >
        <LookCharacter
          characterKey="astronaut"
          pose="stand"
          className="h-44 sm:h-52"
        />
        <LookTitle mark="الفضاء">هالصفحة ضايعة في </LookTitle>
        <p className="m-0 text-balance text-lead text-[color:var(--look-on-soft)]">
          الرابط اللي فتحته ما يودّي لشي عندنا. ممكن انكتب غلط، أو الصفحة
          انشالت.
        </p>
        <div className="mt-2 flex flex-wrap items-center justify-center gap-3">
          <LookButton asChild>
            <Link href="/">الرئيسية</Link>
          </LookButton>
          <LookButton asChild tone="quiet" className="bg-[var(--look-track)]">
            <Link href="/how-to-play">كيف تلعب</Link>
          </LookButton>
        </div>
      </section>
    </SitePage>
  );
}
