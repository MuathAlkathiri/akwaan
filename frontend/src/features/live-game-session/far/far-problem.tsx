"use client";

import { LookButton } from "@/components/look/look-button";
import type { ViewerClosed } from "../realtime/live-session-socket";
import { FarState } from "./far-state";
import type { FarProblem } from "./use-watched-room";

export const FAR_PROBLEMS: Record<
  FarProblem | ViewerClosed,
  { title: string; line: string; again?: string }
> = {
  gone: {
    title: "الرابط ما عاد يشتغل",
    line: "اطلب من أصحابك رابط جديد من الغرفة.",
  },
  off: {
    title: "الرابط ما عاد يشتغل",
    line: "اطلب من أصحابك رابط جديد من الغرفة.",
    again: "حاول مرة ثانية",
  },
  over: {
    title: "خلصت هذه المباراة",
    line: "رابطها يقفل معها. المباراة الجاية لها رابط جديد.",
  },
  unreachable: {
    title: "الاتصال متوقف",
    line: "تأكد من الشبكة وجرّب مرة ثانية.",
    again: "حاول مرة ثانية",
  },
  full: {
    title: "فيه 3 شاشات مفتوحة",
    line: "هذا أكثر شي للغرفة. قفّلوا وحدة وجرّبوا مرة ثانية.",
    again: "حاول مرة ثانية",
  },
  replaced: {
    title: "الشاشة انفتحت في صفحة ثانية",
    line: "تقدر ترجّعها هنا.",
    again: "افتحها هنا",
  },
};

/** Why there is no copy of the TV here, and what can be done about it. */
export function FarProblemScreen({
  problem,
  onAgain,
}: {
  problem: FarProblem | ViewerClosed;
  onAgain: () => void;
}) {
  const { title, line, again } = FAR_PROBLEMS[problem];
  return (
    <FarState title={title} line={line}>
      {again && <LookButton onClick={onAgain}>{again}</LookButton>}
    </FarState>
  );
}
