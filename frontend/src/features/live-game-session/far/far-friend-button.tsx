"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { LookButton } from "@/components/look/look-button";
import look from "@/components/look/look.module.css";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { copyToClipboard, shareOrCopy } from "@/lib/share";
import { cn } from "@/lib/utils";
import {
  farPageUrl,
  getViewerLink,
  openViewerLink,
  turnOffViewerLink,
} from "./viewer-link-api";

/**
 * «معنا واحد بعيد»: the host's link for a friend who is not in the room. The
 * link is made on the first press, and the same one is given until it is
 * turned off.
 */
export function FarFriendButton({
  sessionId,
  corner = false,
}: {
  sessionId: string;
  /** Under «باقي أحد؟», where there is room for two short lines. */
  corner?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const queryClient = useQueryClient();
  const key = ["live-game-session", sessionId, "viewer-link"];
  const link = useQuery({
    queryKey: key,
    queryFn: () => getViewerLink(sessionId),
    retry: false,
    staleTime: 5 * 60_000,
  });
  const make = useMutation({
    mutationFn: () => openViewerLink(sessionId),
    onSuccess: (made) => queryClient.setQueryData(key, made),
  });
  const turnOff = useMutation({
    mutationFn: () => turnOffViewerLink(sessionId),
    onSuccess: () => {
      queryClient.setQueryData(key, null);
      setOpen(false);
      toast.success("قفلنا الرابط");
    },
    onError: () => toast.error("ما قدرنا نقفل الرابط. جرّبوا مرة ثانية."),
  });
  const token = link.data?.token;

  const show = () => {
    setOpen(true);
    // Asked every time: the answer is the link already open, if there is one.
    make.mutate();
  };
  const copy = async () => {
    const copied = await copyToClipboard(farPageUrl(token!));
    if (copied) toast.success("نسخنا الرابط");
    else toast.error("ما قدرنا ننسخ الرابط تلقائيًا.");
  };
  const send = async () => {
    const outcome = await shareOrCopy({
      title: "العب معنا في أكوان من مكانك",
      text: "افتح الرابط وتطلع لك شاشة المباراة عندك",
      url: farPageUrl(token!),
    });
    if (outcome === "copied") toast.success("نسخنا الرابط");
    else if (outcome === "failed") toast.error("ما قدرنا نشارك الرابط.");
  };

  return (
    <>
      <button
        type="button"
        data-testid="far-friend"
        onClick={show}
        className={cn(
          "bg-[var(--look-surface-3)] font-bold text-white transition-colors hover:bg-[var(--look-edge)] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold)]",
          corner
            ? "mt-1 rounded-[16px] px-2 py-1.5 text-[16px] leading-[21px]"
            : "min-h-11 rounded-full px-[18px] text-[18px]",
        )}
      >
        معنا واحد بعيد
      </button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent
          dir="rtl"
          data-testid="far-friend-dialog"
          className={cn(
            look.light,
            "gap-5 rounded-[26px] bg-[var(--look-cream)] p-6 text-center font-play text-[color:var(--look-ink)] sm:max-w-[460px]",
          )}
        >
          <DialogTitle className="text-[30px] font-normal leading-[42px] [font-family:var(--look-title-font)]">
            معنا واحد بعيد
          </DialogTitle>
          <DialogDescription className="m-0 text-[19px] leading-[30px] text-[color:var(--look-on-soft)]">
            أرسلوا له هالرابط، وتطلع له شاشتكم عنده. خلّوا المكالمة شغالة
            وكمّلوا لعب.
          </DialogDescription>
          {make.isError && !token ? (
            <div role="alert" className="flex flex-col items-center gap-3">
              <p className="m-0 text-[18px] font-bold">ما قدرنا نجهّز الرابط</p>
              <LookButton onClick={() => make.mutate()}>
                حاول مرة ثانية
              </LookButton>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5">
              <LookButton
                data-testid="far-friend-send"
                disabled={!token}
                onClick={() => void send()}
              >
                أرسل الرابط
              </LookButton>
              <LookButton
                tone="cream"
                data-testid="far-friend-copy"
                disabled={!token}
                onClick={() => void copy()}
                className="bg-white"
              >
                انسخ الرابط
              </LookButton>
              <button
                type="button"
                data-testid="far-friend-off"
                disabled={!token || turnOff.isPending}
                onClick={() => turnOff.mutate()}
                className="mx-auto min-h-11 rounded-full px-4 text-[17px] font-bold text-[color:var(--look-on-soft)] underline underline-offset-4 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[var(--look-gold-deep)] disabled:opacity-50"
              >
                اقفل الرابط
              </button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}
