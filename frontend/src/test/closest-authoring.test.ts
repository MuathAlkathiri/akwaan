import { describe, expect, it } from "vitest";
import {
  buildContentItemPayload,
  emptyContentItemForm,
  findLocalFormProblems,
  hasClosestSliderMode,
  hexToHue,
  hueToHex,
  toContentItemForm,
} from "@/features/world-management/services/content-item-form.service";
import type { ContentItem } from "@/features/world-management/types";

describe("Closest slider authoring", () => {
  it("serializes numeric ranges and keeps legacy content metadata-free", () => {
    const values = emptyContentItemForm("scope-1");
    values.answer.mode = "closest";
    values.answer.correctValue = "50";
    // A form that has not chosen yet emits no slider — it must not be mistaken
    // for a deliberate legacy choice, and it must not invent one either.
    expect(values.answer.closestInteraction).toBe("");
    expect(buildContentItemPayload(values).mechanicPayload).toBeUndefined();

    values.answer.closestInteraction = "numeric-range";
    values.answer.closestMin = "0";
    values.answer.closestMax = "100";
    values.answer.closestStep = "5";
    values.answer.closestUnit = "كم";
    expect(buildContentItemPayload(values).mechanicPayload).toEqual({
      closestSlider: {
        mode: "numeric-range",
        min: 0,
        max: 100,
        step: 5,
        unit: "كم",
      },
    });
  });

  it("gives a proverb back its key words, and adds none to other items", () => {
    const edited = (answerPayload: ContentItem["answerPayload"]) =>
      buildContentItemPayload(
        toContentItemForm({
          id: "item-1",
          scopeId: "scope-1",
          worldId: "world-1",
          prompt: { ar: "وش المثل؟" },
          compatibleChallengeTypeIds: [],
          answerPayload,
          status: "draft",
          isReusableAcrossSessions: false,
          readiness: { readiness: "not_ready", blockers: [], warnings: [] },
        } as unknown as ContentItem),
      ).answerPayload;
    const proverb = {
      mode: "match" as const,
      acceptedAnswers: ["إذا غاب القط العب يا فار"],
      keyWords: ["قط|قطة", "فار"],
    };
    expect(edited(proverb)).toEqual(proverb);
    const plain = { mode: "match" as const, acceptedAnswers: ["مثلث"] };
    expect(edited(plain)).toEqual(plain);
  });

  /**
   * The review page saves a whole draft built from this form, so a field the
   * form does not show has to come back from it all the same: two questions
   * kept apart by their tags would otherwise meet after a word is corrected.
   */
  it("gives back what the engine wrote and the form does not show", () => {
    const edited = (
      answerPayload: ContentItem["answerPayload"],
      mechanicPayload: Record<string, unknown>,
    ) =>
      buildContentItemPayload(
        toContentItemForm({
          id: "item-1",
          scopeId: "scope-1",
          worldId: "world-1",
          prompt: { ar: "سؤال" },
          compatibleChallengeTypeIds: [],
          answerPayload,
          mechanicPayload,
          status: "draft",
          isReusableAcrossSessions: false,
          readiness: { readiness: "not_ready", blockers: [], warnings: [] },
          compatibleFamilies: [],
          isSessionReuseExempt: false,
        }),
      ).mechanicPayload;

    const line = {
      closestSlider: { mode: "numeric-range", min: 0, max: 40, step: 1 },
      drawTags: ["ends:الرياض|جدة"],
    };
    expect(edited({ mode: "closest", correctValue: 7 }, line)).toEqual(line);
    const card = {
      bombTextCard: { text: "كندا" },
      drawTags: ["country:ca", "currency:دولار"],
    };
    expect(edited({ mode: "match", acceptedAnswers: ["دولار"] }, card)).toEqual(
      card,
    );
    const picture = { subjectPresentation: "close-up" };
    expect(
      edited({ mode: "match", acceptedAnswers: ["الأسد"] }, picture),
    ).toEqual(picture);
    // Anything else it does not know is still not carried along.
    expect(
      edited({ mode: "match", acceptedAnswers: ["الأسد"] }, { other: 1 }),
    ).toBeUndefined();
  });

  it("keeps the plural of the unit through an edit, and only beside a unit", () => {
    const slider = {
      mode: "numeric-range" as const,
      min: 0,
      max: 40,
      step: 1,
      unit: "دولة",
      unitPlural: "دول",
    };
    const restored = toContentItemForm({
      id: "item-1",
      scopeId: "scope-1",
      worldId: "world-1",
      prompt: { ar: "كم دولة آخر اسمها «ستان»؟" },
      compatibleChallengeTypeIds: [],
      answerPayload: { mode: "closest", correctValue: 7 },
      mechanicPayload: { closestSlider: slider },
      status: "draft",
      isReusableAcrossSessions: false,
      readiness: { readiness: "not_ready", blockers: [], warnings: [] },
      compatibleFamilies: [],
      isSessionReuseExempt: false,
    });
    expect(restored.answer).toMatchObject({
      closestUnit: "دولة",
      closestUnitPlural: "دول",
    });
    expect(buildContentItemPayload(restored).mechanicPayload).toEqual({
      closestSlider: slider,
    });
    // With the unit cleared there is nothing for it to be the plural of.
    restored.answer.closestUnit = "";
    expect(buildContentItemPayload(restored).mechanicPayload).toEqual({
      closestSlider: { mode: "numeric-range", min: 0, max: 40, step: 1 },
    });
  });

  it("round-trips a between-anchors configuration", () => {
    const values = emptyContentItemForm("scope-1");
    values.answer.mode = "closest";
    values.answer.correctValue = "0.35";
    values.answer.closestInteraction = "between-anchors";
    values.answer.closestMin = "0";
    values.answer.closestMax = "1";
    values.answer.closestStep = "0.01";
    values.answer.closestLeftAnchor = "خفيف";
    values.answer.closestRightAnchor = "ثقيل";
    const payload = buildContentItemPayload(values);
    const restored = toContentItemForm({
      id: "item-1",
      scopeId: "scope-1",
      worldId: "world-1",
      prompt: { ar: "قدّر" },
      compatibleChallengeTypeIds: [],
      answerPayload: payload.answerPayload,
      mechanicPayload: payload.mechanicPayload,
      status: "draft",
      isReusableAcrossSessions: false,
      readiness: { readiness: "not_ready", blockers: [], warnings: [] },
      compatibleFamilies: [],
      isSessionReuseExempt: false,
    });
    expect(restored.answer).toMatchObject({
      closestInteraction: "between-anchors",
      closestMin: "0",
      closestMax: "1",
      closestStep: "0.01",
      closestLeftAnchor: "خفيف",
      closestRightAnchor: "ثقيل",
    });
  });
});

/**
 * The approved authoring rule: `legacy` is backward compatibility for content
 * written before the slider, never a choice available to new content.
 */
describe("the interaction mode new Closest content must choose", () => {
  const MODE_REQUIRED =
    "اختر طريقة التفاعل لمين أقرب: نطاق رقمي، بين نقطتي ارتكاز، تذكّر اللون، أو تقليد الصوت.";

  const newClosest = () => {
    const values = emptyContentItemForm("scope-1");
    values.compatibleChallengeTypeIds = ["closest-type"];
    values.promptAr = "كم عدد الأهداف؟";
    values.answer.mode = "closest";
    values.answer.correctValue = "50";
    return values;
  };

  it("starts unselected rather than defaulting to legacy", () => {
    expect(emptyContentItemForm("scope-1").answer.closestInteraction).toBe("");
    expect(hasClosestSliderMode("")).toBe(false);
    expect(hasClosestSliderMode("legacy")).toBe(false);
    expect(hasClosestSliderMode("numeric-range")).toBe(true);
    expect(hasClosestSliderMode("numeric-references")).toBe(true);
    expect(hasClosestSliderMode("between-anchors")).toBe(true);
  });

  it("refuses a new item with no mode, and one still calling itself legacy", () => {
    expect(findLocalFormProblems(newClosest(), { isNewItem: true })).toContain(
      MODE_REQUIRED,
    );
    const legacy = newClosest();
    legacy.answer.closestInteraction = "legacy";
    expect(findLocalFormProblems(legacy, { isNewItem: true })).toContain(
      MODE_REQUIRED,
    );
  });

  it("accepts a new item that authored either continuum", () => {
    const ranged = newClosest();
    ranged.answer.closestInteraction = "numeric-range";
    ranged.answer.closestMin = "0";
    ranged.answer.closestMax = "100";
    expect(findLocalFormProblems(ranged, { isNewItem: true })).toEqual([]);

    const anchored = newClosest();
    anchored.answer.closestInteraction = "between-anchors";
    anchored.answer.closestMin = "0";
    anchored.answer.closestMax = "100";
    anchored.answer.closestLeftAnchor = "قريب";
    anchored.answer.closestRightAnchor = "بعيد";
    expect(findLocalFormProblems(anchored, { isNewItem: true })).toEqual([]);
  });

  it("refuses a continuum that does not contain its own answer", () => {
    const values = newClosest();
    values.answer.closestInteraction = "numeric-range";
    values.answer.closestMin = "0";
    values.answer.closestMax = "10";
    expect(findLocalFormProblems(values, { isNewItem: true })).toContain(
      "الإجابة الصحيحة يجب أن تقع داخل النطاق المحدد.",
    );
  });

  it("refuses an inverted range, a non-positive step, and repeated anchors", () => {
    const inverted = newClosest();
    inverted.answer.closestInteraction = "numeric-range";
    inverted.answer.closestMin = "100";
    inverted.answer.closestMax = "0";
    expect(findLocalFormProblems(inverted, { isNewItem: true })).toContain(
      "حدّد حدًّا أدنى وحدًّا أعلى صحيحين، والأدنى أقل من الأعلى.",
    );

    const badStep = newClosest();
    badStep.answer.closestInteraction = "numeric-range";
    badStep.answer.closestMin = "0";
    badStep.answer.closestMax = "100";
    badStep.answer.closestStep = "-1";
    expect(findLocalFormProblems(badStep, { isNewItem: true })).toContain(
      "الخطوة يجب أن تكون رقمًا موجبًا.",
    );

    const sameAnchors = newClosest();
    sameAnchors.answer.closestInteraction = "between-anchors";
    sameAnchors.answer.closestMin = "0";
    sameAnchors.answer.closestMax = "100";
    sameAnchors.answer.closestLeftAnchor = "نفس الشيء";
    sameAnchors.answer.closestRightAnchor = "نفس الشيء";
    expect(findLocalFormProblems(sameAnchors, { isNewItem: true })).toContain(
      "نقطتا الارتكاز مطلوبتان ويجب أن تكونا مختلفتين.",
    );
  });

  const savedLegacyItem = () =>
    ({
      id: "legacy-1",
      scopeId: "scope-1",
      worldId: "world-1",
      prompt: { ar: "كم عدد الأهداف؟" },
      compatibleChallengeTypeIds: ["closest-type"],
      answerPayload: {
        mode: "closest",
        correctValue: 50,
        acceptedTolerance: 0,
      },
      status: "ready",
      isReusableAcrossSessions: false,
      readiness: { readiness: "ready", blockers: [], warnings: [] },
      compatibleFamilies: [],
      isSessionReuseExempt: false,
    }) as unknown as ContentItem;

  it("loads an existing legacy item as legacy and lets it be edited", () => {
    const loaded = toContentItemForm(savedLegacyItem());
    expect(loaded.answer.closestInteraction).toBe("legacy");
    // Editing it is not migrating it: the rule is about authoring moment, so an
    // edit raises no complaint and the payload stays metadata-free.
    loaded.promptAr = "كم عدد الأهداف بالضبط؟";
    expect(findLocalFormProblems(loaded)).toEqual([]);
    expect(buildContentItemPayload(loaded).mechanicPayload).toBeUndefined();
    expect(buildContentItemPayload(loaded).answerPayload).toMatchObject({
      mode: "closest",
      correctValue: 50,
    });
  });

  it("applies the full contract once a legacy item is deliberately migrated", () => {
    const migrating = toContentItemForm(savedLegacyItem());
    migrating.answer.closestInteraction = "numeric-range";
    migrating.answer.closestMin = "0";
    migrating.answer.closestMax = "10";
    expect(findLocalFormProblems(migrating)).toContain(
      "الإجابة الصحيحة يجب أن تقع داخل النطاق المحدد.",
    );
    migrating.answer.closestMax = "200";
    expect(findLocalFormProblems(migrating)).toEqual([]);
    const payload = buildContentItemPayload(migrating);
    expect(payload.mechanicPayload).toEqual({
      closestSlider: { mode: "numeric-range", min: 0, max: 200 },
    });
    // The factual answer is untouched by the migration.
    expect(payload.answerPayload).toMatchObject({
      mode: "closest",
      correctValue: 50,
    });
  });

  it("holds a legacy item copied as new to the new rule", () => {
    // Duplication is authoring: the copy is a new item, so carrying the old
    // shape forward has to be refused rather than inherited silently.
    const copy = toContentItemForm(savedLegacyItem());
    expect(copy.answer.closestInteraction).toBe("legacy");
    expect(findLocalFormProblems(copy, { isNewItem: true })).toContain(
      MODE_REQUIRED,
    );
  });
});

/**
 * The defect Pilot Batch 01 exposed.
 *
 * Every slider range in the tests that shipped with the runtime happened to
 * have a midpoint on its own step grid (0→100 step 5 starts at 50). Real
 * authored content does not: eight of the first pilot's seventeen ranges seed a
 * value the step forbids, and the server refuses those with
 * "Estimate does not match the authored step". The `<input type="range">` hid it
 * by snapping itself, so the thumb sat on a legal value while the bubble and the
 * submitted state held an illegal one.
 */
describe("the value a Closest slider starts on", () => {
  it("lands on the authored step grid, not on the raw midpoint", async () => {
    const { seedClosestEstimate } =
      await import("@/features/live-game-session/components/closest-gameplay-panel");
    const onStep = (value: number, slider: { min: number; step?: number }) => {
      if (!slider.step) return true;
      const steps = (value - slider.min) / slider.step;
      return Math.abs(steps - Math.round(steps)) < 1e-8;
    };
    // The exact ranges Pilot 01 authored whose midpoint is off-grid.
    const pilotRanges = [
      { min: 10, max: 25, step: 1 },
      { min: 1, max: 8, step: 1 },
      { min: 5, max: 20, step: 1 },
      { min: 2, max: 15, step: 1 },
      { min: 0, max: 15, step: 1 },
      { min: 15, max: 40, step: 1 },
    ];
    for (const slider of pilotRanges) {
      const seeded = seedClosestEstimate(slider);
      expect(onStep(seeded, slider), JSON.stringify(slider)).toBe(true);
      expect(seeded).toBeGreaterThanOrEqual(slider.min);
      expect(seeded).toBeLessThanOrEqual(slider.max);
    }
  });

  it("leaves an unstepped range on its exact midpoint", async () => {
    const { seedClosestEstimate } =
      await import("@/features/live-game-session/components/closest-gameplay-panel");
    expect(seedClosestEstimate({ min: 0, max: 1 })).toBe(0.5);
    // And a stepped range whose midpoint is already legal is left alone.
    expect(seedClosestEstimate({ min: 0, max: 100, step: 5 })).toBe(50);
    expect(seedClosestEstimate({ min: 150, max: 350, step: 5 })).toBe(250);
    expect(seedClosestEstimate({ min: 1900, max: 1960, step: 1 })).toBe(1930);
  });
});

describe("«تذكّر اللون» authoring", () => {
  const colour = () => {
    const values = emptyContentItemForm("scope-1");
    values.compatibleChallengeTypeIds = ["closest-type"];
    values.promptAr = "وش لون القميص؟";
    values.mediaType = "image";
    values.mediaUrls = ["https://cdn/shirt.webp"];
    values.answer.mode = "closest";
    values.answer.closestInteraction = "colour-hue";
    values.answer.closestMin = "0";
    values.answer.closestMax = "360";
    values.answer.closestStep = "1";
    values.answer.correctValue = "210";
    return values;
  };

  it("is a mode new content may choose", () => {
    expect(hasClosestSliderMode("colour-hue")).toBe(true);
    expect(findLocalFormProblems(colour(), { isNewItem: true })).toEqual([]);
  });

  it("serializes the whole wheel, with the reveal only when authored", () => {
    expect(buildContentItemPayload(colour()).mechanicPayload).toEqual({
      closestSlider: { mode: "colour-hue", min: 0, max: 360, step: 1 },
    });
    const timed = colour();
    timed.answer.closestRevealSeconds = "6";
    expect(buildContentItemPayload(timed).mechanicPayload).toEqual({
      closestSlider: {
        mode: "colour-hue",
        min: 0,
        max: 360,
        step: 1,
        revealSeconds: 6,
      },
    });
  });

  it("keeps how long a counted picture is shown, while it has a picture", () => {
    const crowd = colour();
    crowd.answer.closestInteraction = "numeric-range";
    crowd.answer.closestPictureSeconds = 6;
    crowd.mediaType = "image";
    const slider = () =>
      (buildContentItemPayload(crowd).mechanicPayload as { closestSlider: object }).closestSlider;
    expect(slider()).toMatchObject({ pictureSeconds: 6 });
    crowd.mediaType = "none";
    expect(slider()).not.toHaveProperty("pictureSeconds");
  });

  it("round-trips through a stored item", () => {
    const timed = colour();
    timed.answer.closestRevealSeconds = "6";
    const payload = buildContentItemPayload(timed);
    const restored = toContentItemForm({
      id: "item-1",
      scopeId: "scope-1",
      worldId: "world-1",
      prompt: { ar: "وش لون القميص؟" },
      compatibleChallengeTypeIds: [],
      answerPayload: payload.answerPayload,
      mechanicPayload: payload.mechanicPayload,
      status: "draft",
      isReusableAcrossSessions: false,
      readiness: { readiness: "not_ready", blockers: [], warnings: [] },
      compatibleFamilies: [],
      isSessionReuseExempt: false,
    });
    expect(restored.answer).toMatchObject({
      closestInteraction: "colour-hue",
      closestMin: "0",
      closestMax: "360",
      closestRevealSeconds: "6",
      correctValue: "210",
    });
  });

  it("refuses a colour question with no picture", () => {
    const values = colour();
    values.mediaType = "none";
    expect(findLocalFormProblems(values, { isNewItem: true })).toContain(
      "سؤال اللون يحتاج صورة: اللون موجود فيها.",
    );
  });

  it.each(["0", "11", "2.5"])("refuses a reveal of %s seconds", (reveal) => {
    const values = colour();
    values.answer.closestRevealSeconds = reveal;
    expect(
      findLocalFormProblems(values, { isNewItem: true }).some((problem) =>
        problem.startsWith("مدة ظهور الصورة ملوّنة"),
      ),
    ).toBe(true);
  });

  it("reads a hue off a picked colour, and gives none for a grey", () => {
    expect(hexToHue("#ff0000")).toBe(0);
    expect(hexToHue("#00ff00")).toBe(120);
    expect(hexToHue("#0000ff")).toBe(240);
    expect(hexToHue("#888888")).toBeUndefined();
    expect(hexToHue("#ffffff")).toBeUndefined();
    expect(hexToHue("#000000")).toBeUndefined();
    expect(hexToHue("not a colour")).toBeUndefined();
  });

  it("shows the author the colour the players will see", () => {
    // The picker round-trips: what it displays for a hue reads back as that hue.
    for (const hue of [0, 30, 120, 210, 300, 359])
      expect(hexToHue(hueToHex(hue))).toBe(hue);
  });
});

describe("«تقليد الصوت» authoring", () => {
  const voiceMimic = () => {
    const values = emptyContentItemForm("scope-1");
    values.compatibleChallengeTypeIds = ["closest-type"];
    values.promptAr = "قلّد صوت الجملة بأقرب نبرة!";
    values.mediaType = "audio";
    values.mediaUrls = ["https://cdn/voice-ref.mp3"];
    values.answer.mode = "closest";
    values.answer.closestInteraction = "voice-mimic";
    return values;
  };

  it("is a mode new content may choose and defaults to speech / 4s", () => {
    expect(hasClosestSliderMode("voice-mimic")).toBe(true);
    const values = voiceMimic();
    expect(values.answer.closestVoiceClipKind).toBe("speech");
    expect(values.answer.closestVoiceMaxRecordSeconds).toBe("4");
    expect(values.answer.closestVoiceTargetTranscript).toBe("");
    expect(findLocalFormProblems(values, { isNewItem: true })).toEqual([]);
  });

  it("serializes fixed 0..100 bounds, correctValue 100, and voice-mimic fields", () => {
    const basePayload = buildContentItemPayload(voiceMimic());
    expect(basePayload.answerPayload).toEqual({
      mode: "closest",
      correctValue: 100,
    });
    expect(basePayload.mechanicPayload).toEqual({
      closestSlider: {
        mode: "voice-mimic",
        min: 0,
        max: 100,
        step: 1,
        clipKind: "speech",
        maxRecordSeconds: 4,
      },
    });

    const speech = voiceMimic();
    speech.answer.closestVoiceMaxRecordSeconds = "6";
    speech.answer.closestVoiceTargetTranscript = "  يا سلام عليك  ";
    expect(buildContentItemPayload(speech).mechanicPayload).toEqual({
      closestSlider: {
        mode: "voice-mimic",
        min: 0,
        max: 100,
        step: 1,
        clipKind: "speech",
        maxRecordSeconds: 6,
        targetTranscript: "يا سلام عليك",
      },
    });

    const soundEffect = voiceMimic();
    soundEffect.answer.closestVoiceClipKind = "sound-effect";
    soundEffect.answer.closestVoiceMaxRecordSeconds = "5";
    soundEffect.answer.closestVoiceTargetTranscript = "ignored for sfx";
    expect(buildContentItemPayload(soundEffect).mechanicPayload).toEqual({
      closestSlider: {
        mode: "voice-mimic",
        min: 0,
        max: 100,
        step: 1,
        clipKind: "sound-effect",
        maxRecordSeconds: 5,
      },
    });
  });

  it("round-trips through a stored item", () => {
    const values = voiceMimic();
    values.answer.closestVoiceClipKind = "speech";
    values.answer.closestVoiceMaxRecordSeconds = "7";
    values.answer.closestVoiceTargetTranscript = "أهلاً وسهلاً";
    const payload = buildContentItemPayload(values);
    const restored = toContentItemForm({
      id: "item-voice-1",
      scopeId: "scope-1",
      worldId: "world-1",
      prompt: { ar: "قلّد صوت الجملة بأقرب نبرة!" },
      compatibleChallengeTypeIds: ["closest-type"],
      media: payload.media,
      answerPayload: payload.answerPayload,
      mechanicPayload: payload.mechanicPayload,
      status: "draft",
      isReusableAcrossSessions: false,
      readiness: { readiness: "not_ready", blockers: [], warnings: [] },
      compatibleFamilies: [],
      isSessionReuseExempt: false,
    });
    expect(restored.mediaType).toBe("audio");
    expect(restored.mediaUrls).toEqual(["https://cdn/voice-ref.mp3"]);
    expect(restored.answer).toMatchObject({
      closestInteraction: "voice-mimic",
      closestMin: "0",
      closestMax: "100",
      closestStep: "1",
      correctValue: "100",
      closestVoiceClipKind: "speech",
      closestVoiceMaxRecordSeconds: "7",
      closestVoiceTargetTranscript: "أهلاً وسهلاً",
    });

    const sfx = voiceMimic();
    sfx.answer.closestVoiceClipKind = "sound-effect";
    sfx.answer.closestVoiceMaxRecordSeconds = "4";
    const sfxPayload = buildContentItemPayload(sfx);
    const restoredSfx = toContentItemForm({
      id: "item-voice-2",
      scopeId: "scope-1",
      worldId: "world-1",
      prompt: { ar: "قلّد الصرخة!" },
      compatibleChallengeTypeIds: ["closest-type"],
      media: sfxPayload.media,
      answerPayload: sfxPayload.answerPayload,
      mechanicPayload: sfxPayload.mechanicPayload,
      status: "draft",
      isReusableAcrossSessions: false,
      readiness: { readiness: "not_ready", blockers: [], warnings: [] },
      compatibleFamilies: [],
      isSessionReuseExempt: false,
    });
    expect(restoredSfx.answer).toMatchObject({
      closestInteraction: "voice-mimic",
      closestVoiceClipKind: "sound-effect",
      closestVoiceMaxRecordSeconds: "4",
      closestVoiceTargetTranscript: "",
      correctValue: "100",
    });
  });

  it("refuses a voice-mimic question with no audio media", () => {
    const noMedia = voiceMimic();
    noMedia.mediaType = "none";
    expect(findLocalFormProblems(noMedia, { isNewItem: true })).toContain(
      "سؤال تقليد الصوت يحتاج ملف صوت مرجعي (الوسائط: صوت).",
    );

    const imageMedia = voiceMimic();
    imageMedia.mediaType = "image";
    expect(findLocalFormProblems(imageMedia, { isNewItem: true })).toContain(
      "سؤال تقليد الصوت يحتاج ملف صوت مرجعي (الوسائط: صوت).",
    );

    const emptyAudioUrl = voiceMimic();
    emptyAudioUrl.mediaUrls = ["   "];
    expect(findLocalFormProblems(emptyAudioUrl, { isNewItem: true })).toContain(
      "سؤال تقليد الصوت يحتاج ملف صوت مرجعي (الوسائط: صوت).",
    );
  });

  it.each(["0", "2", "11", "4.5", "abc"])(
    "refuses a maxRecordSeconds of %s",
    (seconds) => {
      const values = voiceMimic();
      values.answer.closestVoiceMaxRecordSeconds = seconds;
      expect(
        findLocalFormProblems(values, { isNewItem: true }).some((problem) =>
          problem.startsWith("أقصى مدة تسجيل"),
        ),
      ).toBe(true);
    },
  );

  it("refuses an unknown clipKind", () => {
    const values = voiceMimic();
    values.answer.closestVoiceClipKind = "music" as "speech";
    expect(findLocalFormProblems(values, { isNewItem: true })).toContain(
      "اختر نوع المقطع الصوتي: كلام / جملة أو صرخة / صوت.",
    );
  });
});
