"use client";

import { useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * A join QR that a player can enlarge to scan from across the room.
 *
 * The inline code is small on purpose — it shares a strip with the join code and
 * the copy button — but a phone photographing a phone needs a bigger target and a
 * clear quiet zone. Tapping the inline code opens the *same* payload, blown up,
 * with nothing layered over it.
 *
 * One QR value drives both renders: the enlarged dialog is handed the identical
 * `value`, so the two can never encode different URLs. This component only changes
 * how the join URL is *displayed*; it never builds or alters the URL.
 *
 * The trigger is a real button (keyboard-openable, focus-visible), and the dialog
 * is the app's canonical `Dialog` — so Escape, the close button and outside-click
 * all work without this component reimplementing any of it.
 */
export function ScannableQr({
  value,
  size = 88,
  enlargedTitle = "كبّر رمز QR للانضمام",
  dialogTitle,
  hint = "اضغط على الكود عشان تكبّره",
  level = "M",
  fluid = false,
  enlargedVariant = "default",
  className,
}: {
  /** The join URL. Rendered as-is, inline and enlarged, never transformed. */
  value: string;
  /** Inline pixel size. The enlarged size is viewport-responsive, not this. */
  size?: number;
  enlargedTitle?: string;
  /** The dialog's visible title. Defaults to `enlargedTitle`, which stays the trigger's label. */
  dialogTitle?: string;
  hint?: string;
  /** Fill the box instead of taking `size`, for a screen that is short. */
  fluid?: boolean;
  level?: "L" | "M" | "Q" | "H";
  /** "ticket" frames the enlarged dialog like the challenge lobby's join ticket. */
  enlargedVariant?: "default" | "ticket";
  className?: string;
}) {
  const [open, setOpen] = useState(false);
  const ticket = enlargedVariant === "ticket";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        data-testid="qr-enlarge-trigger"
        aria-label={enlargedTitle}
        title={hint}
        className={cn(
          "group relative inline-flex cursor-pointer rounded-xl border border-border bg-white p-1.5 transition-shadow hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background",
          fluid && "size-full items-center justify-center",
          className,
        )}
      >
        <QRCodeSVG
          value={value}
          level={level}
          {...(fluid ? { style: { width: "100%", height: "auto" } } : { size })}
        />
      </button>

      <Dialog open={open} onOpenChange={setOpen}>
        {/* Square, and bounded by the viewport so it never overflows on a phone:
            the QR is min(large, most of the smaller screen edge). White padding is
            a real quiet zone the scanner needs, not decoration. */}
        <DialogContent
          data-testid="qr-enlarged-dialog"
          data-variant={enlargedVariant}
          className={cn(
            "sm:max-w-[min(calc(90vw/var(--host-zoom,1)),calc(90vh/var(--host-zoom,1)),32rem)]",
            // The lobby ticket's frame: gold border, 22px corners, two-layer offset shadow.
            ticket &&
              "gap-0 overflow-hidden rounded-[22px] border-8 border-lobby-gold bg-white p-0 text-lobby-ink ring-0 shadow-[7px_8px_0_hsl(var(--lobby-shadow-1)),14px_16px_0_hsl(var(--lobby-shadow-2))]",
          )}
        >
          <DialogHeader
            className={cn(
              ticket && "bg-lobby-gold px-12 pb-2 pt-3",
            )}
          >
            <DialogTitle
              className={cn(
                "text-center text-body font-black",
                ticket && "font-display text-[18px] font-extrabold leading-[34px]",
              )}
            >
              {dialogTitle ?? enlargedTitle}
            </DialogTitle>
          </DialogHeader>
          <div
            className={cn(
              "flex items-center justify-center px-2 pb-2",
              ticket && "px-4 pb-4 pt-4",
            )}
          >
            <div className="w-full max-w-[min(calc(80vw/var(--host-zoom,1)),calc(80vh/var(--host-zoom,1)),26rem)] rounded-2xl bg-white p-4 sm:p-6">
              <QRCodeSVG
                value={value}
                level={level}
                data-testid="qr-enlarged-image"
                // Fills its square container; the container is what the viewport
                // clamps, so the vector scales up without blur.
                className="h-auto w-full"
                style={{ width: "100%", height: "auto" }}
              />
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
