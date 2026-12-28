"use client";

import { EntityFormSubmit, useEntityFormId } from "../shared/entity-form-dialog";
import { useEffect, useState } from "react";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

import {
  useCreateContentItem,
  useScopes,
  useUpdateContentItem,
  useWorldBoard,
  useWorldContentMetadata,
} from "../../hooks/use-world-content";
import { useEntityFormSubmit } from "../../hooks/use-entity-form-submit";
import {
  buildContentItemPayload,
  emptyContentItemForm,
  findLocalFormProblems,
  selectCompatibleContentPattern,
  toContentItemForm,
  type ContentItemFormValues,
  hasComboMechanic,
  hasMarhalaMechanic,
  hasOddPieceMechanic,
  hasFirstNoteMechanic,
  hasEkshifniMechanic,
  hasLaTahriqhaMechanic,
} from "../../services/content-item-form.service";
import { offeredToAuthors } from "../../services/world-content-forms";
import { FormIssueList } from "../shared";
import { UploadField } from "../shared/upload-field";
import { VideoClipFields } from "./video-clip-fields";
import { AudioUploadField } from "../shared/audio-upload-field";
import {
  uploadContentItemAsset,
  uploadContentItemAudio,
} from "../../api/world-content.api";
import { AnswerPayloadFields } from "./answer-payload-fields";
import { Top5Fields } from "./top5-fields";
import { RakkibhaFields } from "./rakkibha-fields";
import { OneClueFields } from "./one-clue-fields";
import { ComboFields } from "./combo-fields";
import { MarhalaFields } from "./marhala-fields";
import { OddPieceFields } from "./odd-piece-fields";
import { EkshifniFields } from "./ekshifni-fields";
import { LaTahriqhaPantryFields } from "./la-tahriqha-pantry-fields";
import { LaqathaFields } from "./laqatha-fields";
import { FirstNoteFields } from "./first-note-fields";
import {
  CONTENT_STATUSES,
  CONTENT_STATUS_LABEL,
  MEDIA_TYPES,
  MEDIA_TYPE_LABEL,
  worldChallengeConfigurationName,
} from "../../utils/world-content.labels";
import type {
  ChallengeAnswerMode,
  ContentAnswerPayload,
  ContentItem,
  ContentItemStatus,
  ContentMediaType,
  WorldChallengeConfiguration,
} from "../../types";

export interface LockedCandidateTarget {
  scopeId: string;
  scopeName?: string;
  challengeTypeId: string;
  challengeTypeName?: string;
  challengeTypeSlug?: string;
  challengeAnswerMode?: string;
}

interface ContentItemFormProps {
  worldId: string;
  contentItem?: ContentItem;
  defaultScopeId?: string;
  onSuccess: () => void;
  /** Review candidates reuse this editor without writing a ContentItem yet. */
  onSubmitOverride?: (payload: Record<string, unknown>) => Promise<void>;
  submitLabel?: string;
  /** Locks Scope, Mechanic, and DRAFT status when editing a generated candidate. */
  lockedCandidateTarget?: LockedCandidateTarget;
}

export function ContentItemForm({
  worldId,
  contentItem,
  defaultScopeId,
  onSuccess,
  onSubmitOverride,
  submitLabel,
  lockedCandidateTarget,
}: ContentItemFormProps) {
  const formId = useEntityFormId();
  const { data: scopes = [] } = useScopes(worldId);
  const { data: board } = useWorldBoard(worldId);
  const { data: metadata } = useWorldContentMetadata();
  const [values, setValues] = useState<ContentItemFormValues>(
    contentItem
      ? toContentItemForm(contentItem)
      : emptyContentItemForm(defaultScopeId ?? ""),
  );
  const [localProblems, setLocalProblems] = useState<string[]>([]);
  const [overridePending, setOverridePending] = useState(false);
  const isNewItem = !contentItem;
  const [uploading, setUploading] = useState(false);

  const set = (patch: Partial<ContentItemFormValues>) =>
    setValues((current) => ({ ...current, ...patch }));

  const selectedScope = scopes.find((scope) => scope.id === values.scopeId);
  // Mechanics the Scope excludes are not offered at all (roadmap 5.2), and
  // neither is a retired one, unless this item already holds it.
  const boardChallengeTypes = (board?.configurations ?? []).filter(
    (configuration) =>
      !selectedScope?.excludedChallengeTypeIds.includes(
        configuration.challengeTypeId,
      ) &&
      offeredToAuthors(
        configuration.challengeType,
        contentItem?.compatibleChallengeTypeIds,
      ),
  );
  // Off-board authoring: a candidate generated for an active World/Scope/Mechanic
  // that is not currently placed on the World board still needs its mechanic
  // metadata resolved so answer modes and locked selection render properly.
  const availableChallengeTypes: WorldChallengeConfiguration[] =
    lockedCandidateTarget &&
    !boardChallengeTypes.some(
      (cfg) => cfg.challengeTypeId === lockedCandidateTarget.challengeTypeId,
    )
      ? [
          ...boardChallengeTypes,
          {
            id: `off-board-${lockedCandidateTarget.challengeTypeId}`,
            worldId,
            challengeTypeId: lockedCandidateTarget.challengeTypeId,
            slotKey: "slot_1",
            effectiveName:
              lockedCandidateTarget.challengeTypeName ??
              lockedCandidateTarget.challengeTypeSlug ??
              "ميكانيكا المرشح",
            sortOrder: 0,
            isEnabled: true,
            challengeType: {
              id: lockedCandidateTarget.challengeTypeId,
              name:
                lockedCandidateTarget.challengeTypeName ??
                lockedCandidateTarget.challengeTypeSlug ??
                "ميكانيكا المرشح",
              slug: lockedCandidateTarget.challengeTypeSlug ?? "",
              family: "relational",
              itemStructure: "discrete_triple",
              answerMode: (lockedCandidateTarget.challengeAnswerMode ??
                (values.answer.mode === "multiple_choice"
                  ? "ryo"
                  : values.answer.mode)) as ChallengeAnswerMode,
              defaultPresentation: { inputType: "multiple-choice", timerSeconds: null },
              scoringRuleId: "",
              status: "active",
            },
          },
        ]
      : boardChallengeTypes;
  const selectedChallengeTypes = availableChallengeTypes.filter(
    (configuration) =>
      values.compatibleChallengeTypeIds.includes(configuration.challengeTypeId),
  );
  const patternOf = (answerMode: string) =>
    metadata?.answerModeCompatibility.find(
      (entry) => entry.challengeAnswerMode === answerMode,
    )?.contentPattern ?? "generic";
  // Only the payload modes every selected mechanic can consume, using the
  // compatibility table the backend enforces.
  const computedModes = selectedChallengeTypes.length
    ? selectedChallengeTypes
        .map(
          (configuration) =>
            metadata?.answerModeCompatibility.find(
              (entry) =>
                entry.challengeAnswerMode ===
                configuration.challengeType.answerMode,
            )?.itemAnswerModes ?? [],
        )
        .reduce((shared, modes) =>
          shared.filter((mode) => modes.includes(mode)),
        )
    : [];
  const availableModes: ContentAnswerPayload["mode"][] =
    computedModes.length > 0
      ? computedModes
      : lockedCandidateTarget
        ? [values.answer.mode]
        : [];

  const rakkibhaSelected = selectedChallengeTypes.some(
    (configuration) => configuration.challengeType.answerMode === "rakkibha",
  );
  const oneClueSelected = selectedChallengeTypes.some(
    (configuration) =>
      patternOf(configuration.challengeType.answerMode) === "one_clue",
  );
  const comboSelected = hasComboMechanic(selectedChallengeTypes);
  const marhalaSelected = hasMarhalaMechanic(selectedChallengeTypes);
  const oddPieceSelected = hasOddPieceMechanic(selectedChallengeTypes);
  const laqathaSelected = selectedChallengeTypes.some(
    (configuration) =>
      patternOf(configuration.challengeType.answerMode) === "laqatha",
  );
  const firstNoteSelected = hasFirstNoteMechanic(selectedChallengeTypes);
  const ekshifniSelected = hasEkshifniMechanic(selectedChallengeTypes);
  const laTahriqhaSelected = hasLaTahriqhaMechanic(selectedChallengeTypes);
  // Keep the payload flag in step with the selection, so deselecting the
  // mechanic stops emitting its payload.
  useEffect(() => {
    setValues((current) =>
      current.rakkibha.enabled === rakkibhaSelected
        ? current
        : {
            ...current,
            rakkibha: {
              ...current.rakkibha,
              enabled: rakkibhaSelected,
            },
          },
    );
  }, [rakkibhaSelected]);

  useEffect(() => {
    setValues((current) => {
      if (current.oneClue.enabled === oneClueSelected) return current;
      return {
        ...current,
        answer: oneClueSelected
          ? { ...current.answer, mode: "match" }
          : current.answer,
        oneClue: { ...current.oneClue, enabled: oneClueSelected },
      };
    });
  }, [oneClueSelected]);

  // Keep the payload flag in step with the selection. Deselecting Combo stops
  // emitting `comboStage` without touching any other mechanic's payload, and the
  // chosen stage is kept so re-selecting does not silently lose the author's work.
  useEffect(() => {
    setValues((current) =>
      current.combo.enabled === comboSelected
        ? current
        : { ...current, combo: { ...current.combo, enabled: comboSelected } },
    );
  }, [comboSelected]);

  // The same convention for المرحلة, including keeping the chosen band: a Scope
  // change clears the mechanic selection, and re-selecting المرحلة must not have
  // quietly cost the author their difficulty — nor may the Scope imply one.
  useEffect(() => {
    setValues((current) =>
      current.marhala.enabled === marhalaSelected
        ? current
        : {
            ...current,
            marhala: { ...current.marhala, enabled: marhalaSelected },
          },
    );
  }, [marhalaSelected]);

  useEffect(() => {
    setValues((current) => {
      if (current.oddPiece.enabled === oddPieceSelected) return current;
      return {
        ...current,
        answer: oddPieceSelected
          ? { ...current.answer, mode: "odd_piece" }
          : current.answer,
        oddPiece: { ...current.oddPiece, enabled: oddPieceSelected },
      };
    });
  }, [oddPieceSelected]);

  useEffect(() => {
    setValues((current) => {
      if (current.laqatha.enabled === laqathaSelected) return current;
      return {
        ...current,
        answer: laqathaSelected
          ? { ...current.answer, mode: "match" }
          : current.answer,
        laqatha: { ...current.laqatha, enabled: laqathaSelected },
      };
    });
  }, [laqathaSelected]);

  useEffect(() => {
    setValues((current) => {
      if (current.ekshifni.enabled === ekshifniSelected) return current;
      return {
        ...current,
        answer: ekshifniSelected
          ? { ...current.answer, mode: "match" }
          : current.answer,
        ekshifni: { ...current.ekshifni, enabled: ekshifniSelected },
      };
    });
  }, [ekshifniSelected]);

  // لا تحرقها answers in its own mode rather than borrowing MATCH: the five
  // correct cards are the answer, so there is no accepted-answer text to keep.
  useEffect(() => {
    setValues((current) => {
      if (current.laTahriqha.enabled === laTahriqhaSelected) return current;
      return {
        ...current,
        answer: laTahriqhaSelected
          ? { ...current.answer, mode: "la_tahriqha" }
          : current.answer,
        laTahriqha: { ...current.laTahriqha, enabled: laTahriqhaSelected },
      };
    });
  }, [laTahriqhaSelected]);

  useEffect(() => {
    setValues((current) =>
      current.firstNote.enabled === firstNoteSelected
        ? current
        : {
            ...current,
            answer: firstNoteSelected
              ? { ...current.answer, mode: "match" }
              : current.answer,
            firstNote: { ...current.firstNote, enabled: firstNoteSelected },
          },
    );
  }, [firstNoteSelected]);

  const formSubmit = useEntityFormSubmit<ContentItem>({
    entityId: contentItem?.id,
    createMutation: useCreateContentItem(),
    updateMutation: useUpdateContentItem(),
    successMessage: "تم حفظ عنصر المحتوى.",
    errorMessage: "تعذر حفظ عنصر المحتوى.",
  });

  const toggleChallengeType = (challengeTypeId: string) => {
    if (values.compatibleChallengeTypeIds.includes(challengeTypeId)) {
      set({
        compatibleChallengeTypeIds: values.compatibleChallengeTypeIds.filter(
          (value) => value !== challengeTypeId,
        ),
      });
      return;
    }
    const selected = availableChallengeTypes.find(
      (configuration) => configuration.challengeTypeId === challengeTypeId,
    );
    if (!selected) return;
    const patternById = Object.fromEntries(
      availableChallengeTypes.map((configuration) => [
        configuration.challengeTypeId,
        patternOf(configuration.challengeType.answerMode),
      ]),
    );
    set({
      compatibleChallengeTypeIds: selectCompatibleContentPattern(
        values.compatibleChallengeTypeIds,
        challengeTypeId,
        patternById,
      ),
    });
  };

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const problems = findLocalFormProblems(values, {
      isNewItem,
      isCandidateReview: Boolean(lockedCandidateTarget || onSubmitOverride),
    });
    setLocalProblems(problems);
    if (problems.length) return;
    const payload = buildContentItemPayload(
      lockedCandidateTarget
        ? {
            ...values,
            scopeId: lockedCandidateTarget.scopeId,
            compatibleChallengeTypeIds: [
              lockedCandidateTarget.challengeTypeId,
            ],
            status: "draft",
          }
        : values,
    );
    if (onSubmitOverride) {
      setOverridePending(true);
      try {
        await onSubmitOverride(payload);
        onSuccess();
      } catch (err) {
        const responseData = (
          err as {
            response?: {
              data?: {
                message?: string | string[];
                fieldErrors?: Array<{ field?: string; message?: string }>;
              };
            };
            message?: string;
          }
        )?.response?.data;
        const fieldMessages = Array.isArray(responseData?.fieldErrors)
          ? responseData.fieldErrors
              .map((fe) =>
                fe.field ? `${fe.field}: ${fe.message}` : fe.message,
              )
              .filter((msg): msg is string => Boolean(msg))
          : [];
        const topMessage = Array.isArray(responseData?.message)
          ? responseData.message.join(" — ")
          : typeof responseData?.message === "string"
            ? responseData.message
            : err instanceof Error && err.message
              ? err.message
              : "تعذر حفظ تعديلات المرشح. أعد تحميله وحاول مرة أخرى.";
        setLocalProblems((current) => [
          ...current,
          ...(fieldMessages.length > 0 ? fieldMessages : [topMessage]),
        ]);
      } finally {
        setOverridePending(false);
      }
      return;
    }
    const ok = await formSubmit.submit(payload);
    if (ok) onSuccess();
  };

  return (
    <form id={formId} onSubmit={onSubmit} className="space-y-4">
      {lockedCandidateTarget && (
        <div
          data-testid="locked-candidate-target-banner"
          className="rounded-lg bg-brand-gold-tint p-2.5 text-caption text-brand-bronze"
        >
          الهدف القانوني مثبت حسب مهمة التوليد (النطاق والميكانيكا وحالة المسودة
          غير قابلة لإعادة التوجيه أثناء مراجعة المرشح).
        </div>
      )}
      <div>
        <label className="mb-2 block text-small font-medium">النطاق</label>
        <Select
          value={values.scopeId}
          disabled={Boolean(lockedCandidateTarget)}
          onValueChange={(next: string) => {
            if (lockedCandidateTarget) return;
            set({ scopeId: next, compatibleChallengeTypeIds: [] });
          }}
        >
          <SelectTrigger aria-label="النطاق">
            <SelectValue placeholder="اختر نطاقاً" />
          </SelectTrigger>
          <SelectContent>
            {scopes.map((scope) => (
              <SelectItem key={scope.id} value={scope.id}>
                {scope.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <p className="mt-1 text-caption text-muted-foreground">
          {lockedCandidateTarget
            ? "النطاق مثبت على هدف مهمة التوليد ولا يمكن تغييره."
            : "العالم مشتق من النطاق تلقائياً."}
        </p>
      </div>

      {!oneClueSelected && (
        <>
          <div>
            <label className="mb-2 block text-small font-medium">نص السؤال</label>
            <Textarea
              value={values.promptAr}
              rows={3}
              onChange={(event) => set({ promptAr: event.target.value })}
            />
          </div>

          <div>
            <label className="mb-2 block text-small font-medium">
              النص بالإنجليزية (اختياري)
            </label>
            <Input
              value={values.promptEn}
              onChange={(event) => set({ promptEn: event.target.value })}
            />
          </div>
        </>
      )}

      <div className="space-y-2 rounded-xl border p-3">
        <p className="text-small font-semibold">التحديات المتوافقة</p>
        {!availableChallengeTypes.length && (
          <p className="text-small text-muted-foreground">
            لا توجد تحديات متاحة لهذا النطاق.
          </p>
        )}
        {availableChallengeTypes.map((configuration) => {
          const challengeName = worldChallengeConfigurationName(configuration);
          const hasWorldName =
            challengeName !== configuration.challengeType.name;

          return (
            <label
              key={configuration.id}
              className="flex cursor-pointer items-start gap-2 rounded-lg px-2 py-1.5 text-small hover:bg-muted/60"
            >
              <Checkbox
                className="mt-0.5"
                disabled={Boolean(lockedCandidateTarget)}
                checked={values.compatibleChallengeTypeIds.includes(
                  configuration.challengeTypeId,
                )}
                onCheckedChange={() => {
                  if (lockedCandidateTarget) return;
                  toggleChallengeType(configuration.challengeTypeId);
                }}
              />
              <span className="min-w-0">
                <span className="block font-medium">{challengeName}</span>
                {hasWorldName && (
                  <span className="block text-caption text-muted-foreground">
                    نوع التحدي: {configuration.challengeType.name}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>

      {oddPieceSelected ? null : oneClueSelected ? (
        <OneClueFields
          value={values.oneClue}
          acceptedAnswers={values.answer.acceptedAnswers}
          onChange={(oneClue) => set({ oneClue })}
          onAcceptedAnswersChange={(acceptedAnswers) =>
            set({ answer: { ...values.answer, acceptedAnswers } })
          }
        />
      ) : laqathaSelected ? (
        <LaqathaFields
          value={values.laqatha}
          acceptedAnswers={values.answer.acceptedAnswers}
          onChange={(laqatha) => set({ laqatha })}
          onAcceptedAnswersChange={(acceptedAnswers) =>
            set({ answer: { ...values.answer, acceptedAnswers } })
          }
        />
      ) : ekshifniSelected ? (
        <EkshifniFields
          value={values.ekshifni}
          acceptedAnswers={values.answer.acceptedAnswers}
          imageUrl={values.mediaUrls[0]}
          onChange={(ekshifni) => set({ ekshifni })}
          onAcceptedAnswersChange={(acceptedAnswers) =>
            set({ answer: { ...values.answer, acceptedAnswers } })
          }
        />
      ) : laTahriqhaSelected ? (
        <LaTahriqhaPantryFields
          worldId={worldId}
          value={values.laTahriqha}
          onChange={(laTahriqha) => set({ laTahriqha })}
        />
      ) : firstNoteSelected ? (
        <FirstNoteFields
          value={values.firstNote}
          acceptedAnswers={values.answer.acceptedAnswers}
          onChange={(firstNote) => set({ firstNote })}
          onAcceptedAnswersChange={(acceptedAnswers) =>
            set({ answer: { ...values.answer, acceptedAnswers } })
          }
        />
      ) : (
        <AnswerPayloadFields
          isNewItem={isNewItem}
          value={values.answer}
          onChange={(answer) => set({ answer })}
          availableModes={availableModes}
        />
      )}

      {values.answer.mode === "top_5" && (
        <Top5Fields value={values.top5} onChange={(top5) => set({ top5 })} />
      )}

      {values.combo.enabled && (
        <ComboFields
          value={values.combo}
          onChange={(combo) => set({ combo })}
        />
      )}

      {values.marhala.enabled && (
        <MarhalaFields
          value={values.marhala}
          onChange={(marhala) => set({ marhala })}
        />
      )}

      {values.oddPiece.enabled && (
        <OddPieceFields
          value={values.oddPiece}
          onChange={(oddPiece) => set({ oddPiece })}
          onUploadImage={async (file) => {
            setUploading(true);
            try {
              const asset = await uploadContentItemAsset(file);
              return asset.url;
            } finally {
              setUploading(false);
            }
          }}
        />
      )}

      {values.rakkibha.enabled && (
        <RakkibhaFields
          value={values.rakkibha}
          onChange={(rakkibha) => set({ rakkibha })}
        />
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className="mb-1.5 block text-small font-medium">الوسائط</label>
          <Select
            value={values.mediaType}
            onValueChange={(next: string) =>
              set({ mediaType: next as ContentMediaType })
            }
          >
            <SelectTrigger aria-label="الوسائط">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {MEDIA_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {MEDIA_TYPE_LABEL[type]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div>
          <label className="mb-1.5 block text-small font-medium">الحالة</label>
          <Select
            value={lockedCandidateTarget ? "draft" : values.status}
            disabled={Boolean(lockedCandidateTarget)}
            onValueChange={(next: string) => {
              if (lockedCandidateTarget) return;
              set({ status: next as ContentItemStatus });
            }}
          >
            <SelectTrigger aria-label="الحالة">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CONTENT_STATUSES.map((status) => (
                <SelectItem key={status} value={status}>
                  {CONTENT_STATUS_LABEL[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {values.mediaType === "image" && (
        <UploadField
          label="صورة السؤال"
          existingUrl={values.mediaUrls[0]}
          value={null}
          disabled={uploading}
          onChange={async (file) => {
            if (!file) return;
            setUploading(true);
            try {
              const asset = await uploadContentItemAsset(file);
              set({ mediaUrls: [asset.url] });
            } finally { setUploading(false); }
          }}
        />
      )}
      {values.mediaType === "image" && (
        <UploadField
          label="صورة الكشف (اختياري)"
          existingUrl={values.revealMediaUrl}
          value={null}
          disabled={uploading}
          onChange={async (file) => {
            if (!file) return;
            setUploading(true);
            try {
              const asset = await uploadContentItemAsset(file);
              set({ revealMediaUrl: asset.url });
            } finally {
              setUploading(false);
            }
          }}
        />
      )}
      {values.mediaType === "audio" && (
        <AudioUploadField
          label="ملف الصوت"
          existingUrl={values.mediaUrls.find((url) => url.trim())}
          disabled={uploading}
          onUpload={async (file) => {
            setUploading(true);
            try {
              const asset = await uploadContentItemAudio(file);
              set({ mediaUrls: [asset.url] });
            } finally {
              setUploading(false);
            }
          }}
          onClear={() => set({ mediaUrls: [] })}
          onDuration={(seconds) => {
            // The game listens to the clip before recording opens; its length
            // decides how long that is.
            if (values.answer.closestVoiceClipSeconds !== String(seconds)) {
              set({
                answer: {
                  ...values.answer,
                  closestVoiceClipSeconds: String(seconds),
                },
              });
            }
          }}
        />
      )}
      {values.mediaType === "video" && (
        <VideoClipFields
          value={{
            url: values.mediaUrls.find((url) => url.trim()),
            durationMs: values.mediaDurationMs,
            sourceUrl: values.mediaSourceUrl,
          }}
          disabled={uploading}
          onBusy={setUploading}
          onChange={(next) =>
            set({
              ...("url" in next
                ? {
                    mediaUrls: next.url ? [next.url] : [],
                    mediaDurationMs: next.durationMs,
                  }
                : {}),
              ...(next.sourceUrl !== undefined
                ? { mediaSourceUrl: next.sourceUrl }
                : {}),
            })
          }
        />
      )}
      {values.mediaType === "audio" && (
        <div>
          <label className="mb-1.5 block text-small font-medium">
            أو رابط الصوت (اختياري)
          </label>
          <Textarea
            rows={2}
            value={values.mediaUrls.join("\n")}
            onChange={(event) =>
              set({ mediaUrls: event.target.value.split("\n") })
            }
          />
        </div>
      )}

      <label className="flex items-center gap-2 text-small">
        <Checkbox
          checked={values.isReusableAcrossSessions}
          onCheckedChange={(checked: boolean | "indeterminate") =>
            set({ isReusableAcrossSessions: checked === true })
          }
        />
        <span>قابل للتكرار بين الجلسات</span>
      </label>
      <p className="-mt-2 text-caption text-muted-foreground">
        المحتوى العلائقي فقط يُعاد استخدامه عادة، لأن الإجابة تتغير مع المجموعة.
      </p>

      <div>
        <label className="mb-1.5 block text-small font-medium">ملاحظات</label>
        <Textarea
          rows={2}
          value={values.notes}
          onChange={(event) => set({ notes: event.target.value })}
        />
      </div>

      <FormIssueList
        error={formSubmit.error}
        issues={[...localProblems, ...formSubmit.issues]}
      />

      <EntityFormSubmit disabled={formSubmit.isPending || overridePending}>
        {formSubmit.isPending || overridePending
          ? "جاري الحفظ..."
          : submitLabel
            ? submitLabel
            : contentItem
              ? "حفظ العنصر"
              : "إضافة عنصر"}
      </EntityFormSubmit>
    </form>
  );
}
