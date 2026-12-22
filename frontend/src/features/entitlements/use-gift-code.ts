import { useState } from "react";
import { getApiErrorMessage } from "@/lib/utils";
import { useRedeemGiftCode } from "./api/token-balance";

/** The server takes no longer code than this. */
export const GIFT_CODE_MAX_LENGTH = 32;

/**
 * Typing a code and sending it, for every place that has a code field.
 *
 * Two outcomes: the Matches were added, or the server's own sentence for why
 * not. A refused code stays typed, and editing it clears the refusal.
 */
export function useGiftCode() {
  const [code, setCode] = useState("");
  const redeem = useRedeemGiftCode();

  return {
    code,
    /** The code as it is sent. Empty: there is nothing to send. */
    typed: code.trim(),
    edit(next: string) {
      setCode(next);
      if (redeem.isError || redeem.isSuccess) redeem.reset();
    },
    submit() {
      const typed = code.trim();
      if (!typed || redeem.isPending) return;
      redeem.mutate(typed, { onSuccess: () => setCode("") });
    },
    isPending: redeem.isPending,
    /** How many Matches the last code added. */
    added: redeem.isSuccess ? redeem.data.tokens : undefined,
    error: redeem.isError
      ? getApiErrorMessage(
          redeem.error,
          "ما قدرنا نفعّل الكود. جرّب مرة ثانية.",
        )
      : undefined,
  };
}
