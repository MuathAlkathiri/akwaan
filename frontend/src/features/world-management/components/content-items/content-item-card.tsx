"use client";
import { Archive, ArchiveRestore, Pencil, Trash2 } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ReadinessBadge, ReadinessChecklist } from "../shared";
import { difficultyBadgeOf } from "../../services/mechanic-difficulty.presentation";
import {
  ANSWER_MODE_LABEL,
  CONTENT_STATUS_LABEL,
  FAMILY_LABEL,
} from "../../utils/world-content.labels";
import type { ContentItem } from "../../types";

interface ContentItemCardProps {
  item: ContentItem;
  onEdit: () => void;
  onDelete: () => void;
  /** «احتياطي» switch for this one question. */
  onToggleFallback?: () => void;
  fallbackPending?: boolean;
  /** Present while the list is in selection mode. */
  selected?: boolean;
  onSelectedChange?: (selected: boolean) => void;
}

export function ContentItemCard({
  item,
  onEdit,
  onDelete,
  onToggleFallback,
  fallbackPending,
  selected,
  onSelectedChange,
}: ContentItemCardProps) {
  // The difficulty the author saved on the item, for whichever mechanic asked for
  // one. Never derived from the item's Scope, which says nothing about difficulty,
  // and absent entirely for content no mechanic authored a difficulty for.
  const difficulty = difficultyBadgeOf(item);
  return (
    <div className="space-y-2 rounded-xl border p-3">
      <div className="flex items-start gap-3">
        {onSelectedChange && (
          <Checkbox
            className="mt-1"
            checked={Boolean(selected)}
            onCheckedChange={() => onSelectedChange(!selected)}
            aria-label="تحديد السؤال"
          />
        )}
        <div className="min-w-0 flex-1">
          <p className="font-medium">{item.prompt.ar}</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2">
            <Badge variant="outline">{CONTENT_STATUS_LABEL[item.status]}</Badge>
            {item.isFallback && (
              <Badge variant="secondary" data-testid="fallback-badge">
                احتياطي
              </Badge>
            )}
            {difficulty && (
              <Badge
                className="font-normal"
                data-testid={`${difficulty.dimension.key}-difficulty-badge`}
              >
                الصعوبة: {difficulty.label}
              </Badge>
            )}
            <Badge variant="outline" className="font-normal">
              {ANSWER_MODE_LABEL[item.answerPayload.mode]}
            </Badge>
            {item.compatibleFamilies.map((family) => (
              <Badge key={family} variant="secondary" className="font-normal">
                {FAMILY_LABEL[family]}
              </Badge>
            ))}
            {item.isReusableAcrossSessions && (
              <Badge variant="outline" className="font-normal">
                قابل للتكرار
              </Badge>
            )}
            <ReadinessBadge readiness={item.readiness?.readiness} />
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {onToggleFallback && (
            <Button
              size="icon-sm"
              variant="ghost"
              disabled={fallbackPending}
              aria-label={
                item.isFallback ? "أرجعه سؤالاً أساسياً" : "اجعله احتياطياً"
              }
              title={
                item.isFallback ? "أرجعه سؤالاً أساسياً" : "اجعله احتياطياً"
              }
              onClick={onToggleFallback}
            >
              {item.isFallback ? (
                <ArchiveRestore className="size-3.5" />
              ) : (
                <Archive className="size-3.5" />
              )}
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="تعديل العنصر"
            onClick={onEdit}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            size="icon-sm"
            variant="ghost"
            aria-label="حذف العنصر"
            onClick={onDelete}
          >
            <Trash2 className="size-3.5 text-foreground" />
          </Button>
        </div>
      </div>

      <ReadinessChecklist report={item.readiness} satisfiedText="جاهز للعب." />
    </div>
  );
}
