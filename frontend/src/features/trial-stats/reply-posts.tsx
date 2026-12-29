import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import {
  AdminButton,
  AdminErrorBanner,
  AdminField,
  AdminInput,
} from "@/components/admin";

import { useSaveTrialReplyPost, useTrialReplyPosts } from "./api";
import { packLabel } from "./model";

/** X opens a post by its number, whoever wrote it. */
const postLink = (postId?: string) =>
  postId ? `https://x.com/i/status/${postId}` : "";

/**
 * One post on X for each pack. The trial's result then offers a reply to it;
 * a pack without one shows no button.
 */
export function ReplyPosts({ packs }: { packs: string[] }) {
  const posts = useTrialReplyPosts();
  if (posts.isError && !posts.data)
    return (
      <AdminErrorBanner
        message="ما قدرنا نجيب المنشورات."
        onRetry={() => void posts.refetch()}
      />
    );
  if (!posts.data) return <p className="text-brand-slate">جاري التحميل…</p>;
  return (
    <>
      <p className="text-small text-brand-slate">
        حط رابط المنشور من حسابنا، ويطلع للاعب زر يرد عليه بنتيجته. بدون رابط ما
        يطلع الزر.
      </p>
      <ul className="flex flex-col gap-4">
        {packs.map((packId) => {
          const postId = posts.data.find(
            (post) => post.packId === packId,
          )?.postId;
          return (
            <li key={packId}>
              {/* A new form once the saved post changes. */}
              <PostForm
                key={postId ?? ""}
                packId={packId}
                saved={postLink(postId)}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}

function PostForm({ packId, saved }: { packId: string; saved: string }) {
  const [link, setLink] = useState(saved);
  const [error, setError] = useState<string>();
  const save = useSaveTrialReplyPost();

  const send = async (next: string) => {
    setError(undefined);
    try {
      await save.mutateAsync({ packId, link: next });
      toast.success(next ? "انحفظ المنشور" : "انشال المنشور");
    } catch (failure) {
      const status = (failure as { response?: { status?: number } }).response
        ?.status;
      setError(
        status === 400
          ? "هذا مو رابط منشور على X. انسخه من زر المشاركة في المنشور."
          : "ما قدرنا نحفظ، جرّب مرة ثانية.",
      );
    }
  };
  const submit = (event: FormEvent) => {
    event.preventDefault();
    void send(link.trim());
  };

  return (
    <form
      onSubmit={submit}
      className="flex flex-col gap-2 sm:flex-row sm:items-start"
    >
      <AdminField
        label={packLabel(packId)}
        error={error}
        className="min-w-0 flex-1"
      >
        {({ id, describedBy }) => (
          <AdminInput
            id={id}
            aria-describedby={describedBy}
            aria-invalid={Boolean(error)}
            dir="ltr"
            inputMode="url"
            autoComplete="off"
            maxLength={300}
            placeholder="https://x.com/playakwaan/status/…"
            value={link}
            onChange={(event) => setLink(event.target.value)}
          />
        )}
      </AdminField>
      <div className="flex gap-2 sm:pt-7">
        <AdminButton
          type="submit"
          aria-label={`احفظ منشور ${packLabel(packId)}`}
          disabled={save.isPending || !link.trim() || link.trim() === saved}
        >
          احفظ
        </AdminButton>
        {saved && (
          <AdminButton
            type="button"
            variant="secondary"
            aria-label={`شيل منشور ${packLabel(packId)}`}
            disabled={save.isPending}
            onClick={() => void send("")}
          >
            شيل
          </AdminButton>
        )}
      </div>
    </form>
  );
}
