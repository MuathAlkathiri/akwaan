import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AdminButton, AdminField, AdminInput } from "@/components/admin";

/** X opens a post by its number, whoever wrote it. */
const postLink = (postId?: string | null) =>
  postId ? `https://x.com/i/status/${postId}` : "";

interface Props {
  label: string;
  /** What its buttons call it: «احفظ منشور …». */
  name: string;
  postId?: string | null;
  /** An empty link takes the post away. */
  onSave: (link: string) => Promise<unknown>;
}

/** The link of one post on X. A new form once the saved post changes. */
export const XPostForm = (props: Props) => (
  <PostForm key={props.postId ?? ""} {...props} />
);

function PostForm({ label, name, postId, onSave }: Props) {
  const saved = postLink(postId);
  const [link, setLink] = useState(saved);
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const send = async (next: string) => {
    setError(undefined);
    setSaving(true);
    try {
      await onSave(next);
      toast.success(next ? "انحفظ المنشور" : "انشال المنشور");
    } catch (failure) {
      const status = (failure as { response?: { status?: number } }).response
        ?.status;
      setError(
        status === 400
          ? "هذا مو رابط منشور على X. انسخه من زر المشاركة في المنشور."
          : "ما قدرنا نحفظ، جرّب مرة ثانية.",
      );
    } finally {
      setSaving(false);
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
      <AdminField label={label} error={error} className="min-w-0 flex-1">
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
          aria-label={`احفظ منشور ${name}`}
          disabled={saving || !link.trim() || link.trim() === saved}
        >
          احفظ
        </AdminButton>
        {saved && (
          <AdminButton
            type="button"
            variant="secondary"
            aria-label={`شيل منشور ${name}`}
            disabled={saving}
            onClick={() => void send("")}
          >
            شيل
          </AdminButton>
        )}
      </div>
    </form>
  );
}
