"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { LookButton } from "@/components/look/look-button";
import { extractJoinCode } from "@/lib/share";

/** «ادخل للغرفة»: the code on the shared screen, or the pasted invitation. */
export function JoinRoomDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const router = useRouter();
  const [rawCode, setRawCode] = useState("");
  const [codeError, setCodeError] = useState<string>();

  const submit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const code = extractJoinCode(rawCode);
    if (code.length < 4) {
      setCodeError("اكتب كود الغرفة الصحيح (أو الصق رابط الدعوة).");
      return;
    }
    setCodeError(undefined);
    onOpenChange(false);
    router.push(`/join/live-session/${encodeURIComponent(code)}`);
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(next: boolean) => {
        if (!next) setCodeError(undefined);
        onOpenChange(next);
      }}
    >
      <DialogContent
        dir="rtl"
        className="max-h-[calc(100dvh/var(--host-zoom,1)_-_2rem)] overflow-y-auto border-0 bg-[var(--look-cream)] text-[color:var(--look-ink)] sm:max-w-md"
      >
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle className="text-h2 font-normal [font-family:var(--look-title-font)]">
            ادخل غرفة المباراة
          </DialogTitle>
          <DialogDescription className="text-body leading-7 text-[#4a4668]">
            اكتب الكود الظاهر على الشاشة المشتركة، أو الصق رابط الدعوة اللي
            أرسله لك المضيف.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} className="mt-2 space-y-4">
          <div className="space-y-2">
            <Input
              dir="ltr"
              autoFocus
              autoComplete="off"
              placeholder="YQ6WBTN"
              aria-label="كود الغرفة"
              data-testid="hero-join-code-input"
              value={rawCode}
              onChange={(event) => {
                setRawCode(event.target.value);
                if (codeError) setCodeError(undefined);
              }}
              className="h-14 rounded-2xl border-2 border-[#8a84a8] bg-white text-center text-lead font-black uppercase tracking-[0.18em] text-[color:var(--look-ink)]"
            />
            {codeError && (
              <p
                role="alert"
                className="text-small font-bold text-[color:var(--look-wrong)]"
              >
                {codeError}
              </p>
            )}
          </div>
          <LookButton
            type="submit"
            data-testid="hero-join-code-submit"
            className="w-full"
          >
            ادخل الغرفة
          </LookButton>
        </form>
      </DialogContent>
    </Dialog>
  );
}
