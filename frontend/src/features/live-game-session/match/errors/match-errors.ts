import axios from "axios";

/**
 * Server refusals, in Arabic.
 *
 * Every entry answers one server code, and the four kinds of refusal a host can
 * hit are kept apart on purpose: a mechanic with no launcher, a Scope pool with
 * nothing playable left in it, phones that are not in the room, and a position
 * that is simply not this team's to choose are different problems with different
 * fixes. Collapsing them into one "still being prepared" message is what made an
 * implemented mechanic look unfinished.
 */
const messages: Record<string, string> = {
  // Concurrency and authority.
  MATCH_STALE_REVISION: "تغيّرت المباراة من جهاز ثاني. نجيب آخر حالة الحين.",
  STALE_REVISION: "اللي بالشاشة قديم. نحدّثه الحين.",
  CONCURRENT_UPDATE: "وصل تحديث أحدث للمباراة. جرّب مرة ثانية بعد التحديث.",
  STALE_RUNTIME_REVISION: "تغيّر التحدي قبل ما توصل حركتك. نحدّثه ونكمل.",
  STALE_INTERACTION_REVISION: "خلصت هذي الخطوة قبل ما توصل حركتك. نحدّث ونكمل.",
  STALE_PRESENTATION_GENERATION:
    "الشاشة انتقلت للخطوة اللي بعدها. نلحقها الحين.",
  PRESENTATION_SURFACE_INVALID: "الشاشة المشتركة مو جاهزة لهذي الخطوة بعد.",
  MATCH_FORBIDDEN: "هذا الإجراء للمتحكّم بس.",
  SESSION_FORBIDDEN: "ما عندك صلاحية تحكّم بهذه الجلسة.",
  MATCH_NOT_FOUND: "ما فيه مباراة لهذه الجلسة بعد.",
  MATCH_ALREADY_ACTIVE: "فيه مباراة شغّالة لهذه الجلسة أصلاً.",
  MATCH_CANCELLED: "هذه المباراة انلغت.",
  SESSION_NOT_ACTIVE: "ابدأ الجلسة الأول، بعدها أنشئ المباراة.",
  MATCH_STAGE_INVALID: "هذا الإجراء مو متاح في هالمرحلة.",
  MATCH_CONCURRENT_MODIFICATION: "سبقكم جهاز ثاني. نجيب آخر حالة الحين.",
  MATCH_PICK_FORBIDDEN: "الاختيار لغيرك هالمرة.",

  // The host moving a player to the other team between challenges.
  MATCH_MOVE_NOT_BETWEEN_CHALLENGES: "النقل بين التحديات بس.",
  MATCH_MOVE_WHILE_PAUSED: "فيه تحدي موقّف. كمّلوه أول، وبعدها انقل اللاعب.",
  TEAM_WOULD_BE_EMPTY: "ما ينفع، فريقه بيبقى بدون لاعب متصل.",
  TEAM_FULL: "الفريق الثاني مليان.",

  // Changing a World's Scopes in the waiting room.
  MATCH_SCOPES_LOCKED: "بدأت المباراة، وما عاد تتغيّر النطاقات.",
  MATCH_REPLAY_SCOPES_FIXED:
    "هذي إعادة لنفس الأسئلة، فنطاقاتها ما تتغيّر.",
  MATCH_SCOPE_CONTENT_SHORT: "أحد النطاقات ما فيه أسئلة كافية، اختر نطاق ثاني.",

  // «أكوان مصغّر»: one World on two phones, no account.
  MINI_MATCH_DAY_USED: "لعبت هالعالم اليوم، تقدر تلعبه مرة ثانية بكرة.",
  MINI_MATCH_WORLD_UNAVAILABLE: "هالعالم قريب، اختر غيره.",
  MINI_MATCH_NO_SCOPES:
    "هالعالم ما فيه أسئلة تكفي لعبة كاملة الحين، جرّبه وقت ثاني.",
  MINI_MATCH_WAITING_FOR_FRIEND: "ننتظر خويك.",
  MINI_MATCH_OPPONENT_PRESENT: "خويك رجع، كمّلوا.",
  MINI_MATCH_NOT_FINISHED: "باقي تحديات ما انلعبت.",
  JOIN_RATE_EXCEEDED: "فيه زحمة الحين، جرّب بعد شوي.",
  MINI_MATCH_FORBIDDEN: "ما قدرنا ندخلك. جرّب مرة ثانية",

  // The mechanic itself cannot be launched.
  CHALLENGE_NOT_LAUNCHABLE: "هذا التحدي غير متاح للعب حاليًا.",
  CHALLENGE_LAUNCHER_NOT_FOUND: "هذا التحدي غير متاح للعب حاليًا.",
  CHALLENGE_LAUNCHER_UNAVAILABLE: "مشغّل هذا التحدي مو متاح الحين.",

  // The board position.
  BOARD_SLOT_NOT_AVAILABLE:
    "ما تقدرون تختارون هذه الخانة الحين؛ يمكن خلصت أو بدأ تحدي ثاني.",
  BOARD_SLOT_NOT_SCHEDULED: "هذه الخانة مو ضمن لوحة هذه المباراة.",
  MATCH_SLOT_ALREADY_COMPLETED: "هذا التحدي خلص من قبل.",
  MATCH_CHALLENGE_ALREADY_ACTIVE: "فيه تحدي شغّال الحين.",
  MATCH_OCCURRENCE_NOT_FOUND: "ما فيه محطة عوالم بهذا الرقم في المباراة.",
  MATCH_WRONG_SELECTION_TURN: "مو دور هذا الفريق في اختيار التحدي.",
  MATCH_SELECTION_TURN_INVALID: "الاختيار ما يطابق دور الفريق الحالي.",

  // Preparation and preflight.
  MATCH_NO_PENDING_CHALLENGE: "ما فيه خانة مجهّزة للتشغيل.",
  MATCH_PENDING_CHALLENGE_MISMATCH:
    "الخانة المجهّزة تغيّرت. ارجع للوحة واختار من جديد.",
  MATCH_REQUIRES_TWO_TEAMS: "المباراة تحتاج فريقين نشطين.",
  TEAM_NEEDS_MORE_PLAYERS: "أحد الفريقين يحتاج لاعبين متصلين زيادة.",
  MATCH_CHALLENGE_NOT_READY: "أحد الفريقين يحتاج لاعبين متصلين زيادة.",
  TEAM_HAS_TOO_MANY_PLAYERS: "أحد الفريقين عنده لاعبين متصلين أكثر من اللازم.",

  // Content: the mechanic works, its Scope pool does not have enough for it.
  MATCH_INSUFFICIENT_PLAYABLE_CONTENT:
    "ما فيه محتوى كافي ومتوافق في نطاقات هذه المحطة لتشغيل هذا التحدي.",
  // Not a fault: this account has played every question this challenge has.
  // Nothing is ever repeated to fill it (owner, 2026-12-11).
  MATCH_CONTENT_EXHAUSTED_FOR_ACCOUNT:
    "خلّصتوها ✓ لعبتوا كل أسئلة هذا التحدي. اختاروا تحدي ثاني.",
  SCOPE_SELECTION_INCOMPLETE: "نطاقات هذه المحطة الأربعة ما كملت.",
  SCOPE_NOT_FOUND: "أحد نطاقات هذه المحطة ما عاد موجود.",
  SCOPE_NOT_IN_OCCURRENCE_WORLD: "أحد النطاقات مو تابع لعالم هذه المحطة.",
  SCOPE_NOT_ACTIVE: "أحد نطاقات هذه المحطة مو مفعّل.",
  SCOPE_HAS_NO_READY_CONTENT: "أحد نطاقات هذه المحطة ما فيه محتوى جاهز.",
  SCOPE_HAS_NO_USABLE_SLOT:
    "أحد نطاقات هذه المحطة ما يناسب أي تحدي في لوحة العالم.",
  CONTENT_ITEM_ALREADY_PLAYED: "هذا المحتوى انلعب في هذه المحطة من قبل.",
  CONTENT_ITEM_NOT_READY: "محتوى هذا التحدي مو جاهز للعب.",
  CONTENT_ITEM_INCOMPATIBLE: "المحتوى المتاح ما يناسب آلية هذا التحدي.",

  // Mechanic-specific startup refusals.
  RYO_REQUIRES_THREE_ITEMS: "تحدي اقرأ خصمك يحتاج 3 عناصر محتوى مختلفة بالضبط.",
  TOP5_REQUIRES_ONE_ITEM: "تحدي أفضل 5 يحتاج من موضوع إلى 3 مواضيع مختلفة.",
  RAKKIBHA_REQUIRES_THREE_ITEMS:
    "تحدي ركّبها يحتاج 3 عناصر محتوى مختلفة بالضبط.",
  TOP5_VARIANT_INVALID: "عنصر المحتوى المختار غير مُعد لتحدي أفضل 5.",
  RYO_STARTING_TEAM_INVALID: "الفريق المحدد للبدء مو مشارك في المباراة.",
  TOP5_STARTING_TEAM_INVALID: "الفريق المحدد للبدء مو مشارك في المباراة.",
  RYO_RUNTIME_NOT_CREATED: "ما ضبط بدء اقرأ خصمك. جرّبوا مرة ثانية.",
  TOP5_RUNTIME_NOT_CREATED: "ما ضبط بدء أفضل 5. جرّبوا مرة ثانية.",
  // القنبلة refusals a host can actually meet at the board. Every one of these
  // used to land on the anonymous fallback, which is how a lifecycle defect
  // spent weeks looking like a random "try again".
  BOMB_REQUIRES_TEN_TO_FIFTEEN_ITEMS:
    "تحدي القنبلة يحتاج من 10 إلى 30 عنصر محتوى مختلف.",
  BOMB_ITEMS_NOT_DISTINCT: "ما ينفع يتكرر نفس العنصر في جولة القنبلة.",
  BOMB_RUNTIME_NOT_CREATED: "ما ضبط بدء القنبلة. جرّبوا مرة ثانية.",
  BOMB_LAUNCH_FORBIDDEN: "تشغيل القنبلة للمتحكّم بس.",
  BOMB_SLOT_INVALID: "هذه الخانة مو مضبوطة على آلية القنبلة.",
  BOMB_CONTENT_INVALID: "محتوى القنبلة المختار مو مناسب لهذه الخانة.",
  BOMB_REQUIRES_TWO_TEAMS: "القنبلة تحتاج فريقين نشطين بالضبط.",
  BOMB_REPRESENTATIVE_REQUIRED:
    "الفريق الأول يحتاج لاعب متصل يمسك القنبلة قبل ما تبدأ.",
  ACTIVE_CLOCK_CANNOT_BE_REALLOCATED:
    "فيه دور فريق ما زال مفتوح من تحدي قبل. ارجعوا للوحة وجرّبوا مرة ثانية.",
  TOP5_CONTENT_INVALID: "ما فيه محتوى أفضل 5 جاهز لهذه الخانة.",
  TOP5_MECHANIC_INCOMPATIBLE:
    "إعداد أفضل 5 في هذا العالم لا يناسب المحتوى المتاح.",
  // Server-side team-action authority. A hidden button is never the boundary.
  TEAM_ACTION_WRONG_PARTICIPANT: "القرار في هذه الجولة للاعب ثاني من فريقك.",
  TEAM_ACTION_WRONG_TEAM: "هذا القرار للفريق الثاني.",
  TEAM_ACTION_STALE_ASSIGNMENT:
    "تغيّر صاحب القرار قبل ما يوصل اختيارك. حدّث الشاشة وجرّب مرة ثانية.",
  TEAM_ACTION_NOT_ASSIGNED: "ما فيه قرار مفتوح لهذا التحدي الحين.",
  RYO_NOT_ASSIGNED_PARTICIPANT:
    "لاعب ثاني من فريقك هو المسؤول عن هذا الإجراء في هذه الفقرة.",
  // المرحلة multiple choice: a choice the question does not offer, or an
  // answer sent in the wrong shape (a typed answer to a four-choice question).
  MARHALA_OPTION_UNKNOWN:
    "هذا الاختيار مو من خيارات السؤال. حدّثوا الشاشة وجرّبوا مرة ثانية.",
  MARHALA_ANSWER_SHAPE_INVALID:
    "طريقة الإجابة ما تناسب هذا السؤال. حدّثوا الشاشة وجرّبوا مرة ثانية.",

  // Transport.
  GAMEPLAY_RUNTIME_NOT_FOUND: "جارٍ استعادة التحدي الحالي.",
  CONNECTION_ERROR: "ما قدرنا نتصل بالمباراة. بنواصل المحاولة تلقائياً.",
  LOAD_FAILED: "ما قدرنا نحمّل حالة المباراة.",
};

export interface LocalizedMatchError {
  code: string;
  message: string;
  rawMessage?: string;
}

export function localizeMatchError(error: unknown): LocalizedMatchError {
  if (axios.isAxiosError(error)) {
    const data = error.response?.data as
      | {
          code?: string;
          message?: string | string[];
          error?: string;
          /** The server's own Arabic, when it names what to change. */
          details?: { userMessage?: string };
        }
      | undefined;
    const code = data?.code ?? (error.code || "NETWORK_ERROR");
    const raw = Array.isArray(data?.message)
      ? data.message.join("، ")
      : data?.message || data?.error || error.message;
    return {
      code,
      message:
        data?.details?.userMessage ??
        messages[code] ??
        (error.response
          ? "ما ضبط. تأكد من الحالة وجرّب مرة ثانية."
          : "انقطع الاتصال. تأكدوا من الشبكة وجرّبوا مرة ثانية."),
      rawMessage: raw,
    };
  }
  if (error instanceof Error) {
    return {
      code: "UNKNOWN_ERROR",
      message: "صار خطأ غير متوقع. حدّث المباراة وجرّب مرة ثانية.",
      rawMessage: error.message,
    };
  }
  return {
    code: "UNKNOWN_ERROR",
    message: "صار خطأ غير متوقع. جرّب مرة ثانية.",
  };
}

export function matchErrorMessage(code?: string): string | undefined {
  return code ? messages[code] : undefined;
}

/**
 * Refusals the client recovers from on its own.
 *
 * These are concurrency control, not failures. The server is saying "your
 * command raced a newer state"; the client resyncs and the player's action
 * lands. Nothing was lost and there is nothing for them to do.
 *
 * They were being painted as warnings anyway, which is why a room playing at
 * any speed saw «تعذر تنفيذ آخر إجراء.» over and over during a normal match —
 * a banner shouting about things that had already worked. A surface reserved
 * for actionable errors has to be told which ones are not.
 *
 * The bar for adding a code here is narrow: the client must already retry or
 * resync on it, and the player must have nothing to decide. A code that leaves
 * the player stuck, or that hides a real bug, belongs in `messages` with a
 * sentence instead.
 */
const recoverable = new Set([
  "MATCH_STALE_REVISION",
  "STALE_REVISION",
  "STALE_RUNTIME_REVISION",
  "STALE_INTERACTION_REVISION",
  "STALE_PRESENTATION_GENERATION",
  "PRESENTATION_SURFACE_INVALID",
  "CONCURRENT_UPDATE",
  "TEAM_ACTION_STALE_ASSIGNMENT",
]);

export const RECOVERABLE_MATCH_ERROR_CODES: readonly string[] = [
  ...recoverable,
];

export function matchErrorIsRecoverable(code?: string): boolean {
  return code ? recoverable.has(code) : false;
}

/**
 * Refusals a challenge's own phone screen already answers in place (the gold
 * line under «لا تحرقها»'s input), or a pin or message of «رسالة من المسافر»
 * that landed just after its round closed or its role changed hands: the next
 * snapshot shows it. The room's banner stays quiet for them: nothing went wrong
 * with the Match.
 */
const handledInPlace = new Set<string>([
  "LA_TAHRIQHA_INGREDIENT_STAPLE",
  "LA_TAHRIQHA_INGREDIENT_IN_DISH_NAME",
  "LA_TAHRIQHA_INGREDIENT_NOT_ESSENTIAL",
  "LA_TAHRIQHA_INGREDIENT_NEAR_SAME",
  "LA_TAHRIQHA_INGREDIENT_NOT_IN_PANTRY",
  "LA_TAHRIQHA_INGREDIENT_ALREADY_CHOSEN",
  "LA_TAHRIQHA_INGREDIENT_NOT_CHOSEN",
  "LA_TAHRIQHA_INGREDIENT_NOT_ON_DISH",
  "TRAVEL_CALL_STALE_ROUND",
  "TRAVEL_CALL_ALREADY_LOCKED",
  "TRAVEL_CALL_NOT_MAP_HOLDER",
  "TRAVEL_CALL_NOT_TRAVELLER",
  "TRAVEL_CALL_NO_MESSAGES_LEFT",
  "TRAVEL_CALL_NOTHING_WRITTEN",
  // A guess or a choice that landed just after its round moved on.
  "ERASER_STALE_ROUND",
  "ERASER_NOT_DRAWER",
  "ERASER_NOT_GUESSER",
  "ERASER_TOO_FAST",
]);

export function matchErrorIsHandledInPlace(code?: string): boolean {
  return code ? handledInPlace.has(code) : false;
}
