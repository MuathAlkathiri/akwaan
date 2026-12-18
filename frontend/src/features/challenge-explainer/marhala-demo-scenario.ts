import type { MarhalaTutorialScenario } from "./tutorial-scenario";

export type MarhalaDemoStepId =
  | "board"
  | "difficulty"
  | "question"
  | "correct"
  | "roll"
  | "movement"
  | "boost"
  | "pressure"
  | "takeaway";

export interface MarhalaDemoStep {
  id: MarhalaDemoStepId;
  caption: string;
  holdSeconds: number;
}

export const MARHALA_DEMO_STEPS: readonly MarhalaDemoStep[] = [
  { id: "board", caption: "سباق المرحلة على لوحة من 21 محطة في ثلاثة صفوف — أول فريق يوصل «النهاية» عند 21 يفوز.", holdSeconds: 2.8 },
  { id: "difficulty", caption: "قبل السؤال، يختار الفريق مقدار المخاطرة: سهل 1–2، متوسط 2–4، أو صعب 4–6.", holdSeconds: 3.2 },
  { id: "question", caption: "اختار الفريق صعبًا؛ الآن يجيب عن السؤال قبل أن يعرف مقدار الحركة.", holdSeconds: 2.8 },
  { id: "correct", caption: "الإجابة الصحيحة تفتح الحركة داخل النطاق المختار.", holdSeconds: 2.2 },
  { id: "roll", caption: "هذا ليس نردًا: الشريط يعرض قيم صعب الحقيقية، والنتيجة المعتمدة هي +6.", holdSeconds: 2.5 },
  { id: "movement", caption: "يتحرك الفريق الأول من 4 إلى 10 على المسار المتعرج.", holdSeconds: 2.8 },
  { id: "boost", caption: "المحطة 10 فيها سلّم: يطلّعهم من 10 إلى 17، قريب من النهاية.", holdSeconds: 2.9 },
  { id: "pressure", caption: "انتبهوا للزحاليق: من يوقف على 12 أو 13 أو 16 أو 18 ينزل لتحت. والفريق الثاني على 9 ما زال في السباق.", holdSeconds: 3.2 },
  { id: "takeaway", caption: "الصعوبة تحدد مدى الحركة، والإجابة الخاطئة لا تحرك الفريق، وأول من يوصل 21 أو يتعداها يفوز.", holdSeconds: 4.2 },
];

export const SAMPLE_MARHALA_TUTORIAL_SCENARIO: MarhalaTutorialScenario = {
  kind: "marhala",
  version: 1,
  prompt: "أي لعبة ترتبط بشخصية كريتوس؟",
  correctAnswer: "غود أوف وور",
  submittedAnswer: "غود أوف وور",
  teamAPosition: 4,
  teamBPosition: 9,
  activeTeam: "team-a",
  difficulty: "hard",
  movement: 6,
  baseLanding: 10,
  tile: "boost",
  finalLanding: 17,
  caption: "مثال تعليمي فقط — يشرح دورة المرحلة على لوحة حقيقية.",
  outcome: {
    teamAPosition: 17,
    teamBPosition: 9,
    activeTeam: "team-a",
    difficulty: "hard",
    movement: 6,
    baseLanding: 10,
    tile: "boost",
    finalLanding: 17,
    correct: true,
    matchPointDelta: 0,
    reason: "marhala.tutorial-turn",
  },
};
