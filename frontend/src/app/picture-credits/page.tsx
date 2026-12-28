import { SitePage } from "@/components/akwaan/site-page";
import { LookTitle } from "@/components/look/look-title";
import { pageMetadata } from "@/lib/page-metadata";
import { PICTURE_CREDITS } from "./credits";

export const metadata = pageMetadata("/picture-credits");

const LINK =
  "inline-flex min-h-11 items-center font-semibold text-[color:var(--look-gold)] underline underline-offset-4";

export default function PictureCreditsPage() {
  return (
    <SitePage>
      <main className="mx-auto w-full max-w-[792px] px-4 pb-20 pt-8 text-right sm:pt-12">
        <LookTitle mark="الصور">مصادر </LookTitle>
        <p className="mt-6 text-body text-[#ececf1]">
          صور في اللعبة نشرها أصحابها برخصة تسمح باستخدامها مع ذكرهم.
        </p>
        <ul className="m-0 mt-8 flex list-none flex-col gap-4 p-0">
          {PICTURE_CREDITS.map((credit) => (
            <li
              key={credit.sourceUrl}
              className="rounded-[20px] bg-[var(--look-surface-3)] p-5 text-body text-[#ececf1]"
            >
              <h2 className="m-0 text-lead font-extrabold text-white">
                {credit.name}
              </h2>
              <p className="m-0 mt-1">
                تصوير <bdi>{credit.author}</bdi>
                {credit.cropped && "، وقصّينا الصورة"}
              </p>
              <p className="m-0 mt-1 flex flex-wrap gap-x-6">
                <a
                  href={credit.licence.url}
                  target="_blank"
                  rel="license noopener noreferrer"
                  className={LINK}
                >
                  <bdi>{credit.licence.name}</bdi>
                </a>
                <a
                  href={credit.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={LINK}
                >
                  المصدر
                </a>
              </p>
            </li>
          ))}
        </ul>
      </main>
    </SitePage>
  );
}
