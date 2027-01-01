import type { Metadata } from "next";
import { VoiceTestPage } from "@/features/voice-test/voice-test-page";
import { SITE_IMAGE, ownPage } from "@/lib/page-metadata";

const title = "اختبار الصوت";

// A throwaway page for trying an open call on real phones. Linked from nowhere.
export const metadata: Metadata = {
  title,
  ...ownPage("/voice-test", {
    title,
    description: "نجرّب المكالمة على جوالاتكم",
    image: SITE_IMAGE,
  }),
  robots: { index: false, follow: false },
};

export default function VoiceTest() {
  return <VoiceTestPage />;
}
