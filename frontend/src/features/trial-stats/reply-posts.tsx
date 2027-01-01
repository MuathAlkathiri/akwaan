import { AdminErrorBanner } from "@/components/admin";

import { useSaveTrialReplyPost, useTrialReplyPosts } from "./api";
import { packLabel } from "./model";
import { XPostForm } from "./x-post-form";

/**
 * One post on X for each pack. The trial's result then offers a reply to it;
 * a pack without one shows no button.
 */
export function ReplyPosts({ packs }: { packs: string[] }) {
  const posts = useTrialReplyPosts();
  const save = useSaveTrialReplyPost();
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
          const post = posts.data.find((one) => one.packId === packId);
          return (
            <li key={packId}>
              <XPostForm
                label={packLabel(packId)}
                name={packLabel(packId)}
                postId={post?.postId}
                onSave={(link) => save.mutateAsync({ packId, link })}
              />
            </li>
          );
        })}
      </ul>
    </>
  );
}
