"use client";

import { useAuth } from "@/components/auth/auth-provider";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  playableMatches,
  useTokenAccount,
  type TokenAccount,
} from "../api/token-balance";
import { LAUNCH_GIFT_CODE, LAUNCH_GIFT_MATCHES } from "../launch-gift-code";
import { spokenMatches } from "../spoken-matches";
import { ContactLink } from "./contact-link";
import { GiftCodeForm } from "./gift-code-form";

/**
 * «العب الحين» with nothing left to play: what the strip under the hero says,
 * brought to the player, with the code field in hand.
 */
export function OutOfMatchesDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const { isAdmin, isAuthenticated, user } = useAuth();
  const { data: account } = useTokenAccount(isAuthenticated && !isAdmin);
  // A code that worked, typed right here.
  const left = account ? playableMatches(account) : 0;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        dir="rtl"
        data-testid="out-of-matches"
        className="max-h-[calc(100dvh/var(--host-zoom,1)_-_2rem)] overflow-y-auto sm:max-w-md"
      >
        <DialogHeader className="text-right sm:text-right">
          <DialogTitle className="font-display text-h3 font-extrabold text-brand-navy">
            {left > 0 ? `عندك ${spokenMatches(left)}` : "خلصت مبارياتك"}
          </DialogTitle>
          <DialogDescription className="text-body text-brand-slate">
            {left > 0 ? "اضغط «العب الحين» وابدأ." : wayToMore(account)}
          </DialogDescription>
        </DialogHeader>
        <GiftCodeForm />
        <ContactLink email={user?.email}>تبي أكثر؟ كلمنا</ContactLink>
      </DialogContent>
    </Dialog>
  );
}

function wayToMore(account: TokenAccount | undefined): string {
  if (account?.campaign?.inviteOnly) {
    return "التجربة الحالية بالدعوة: حط كود الدعوة وابدأ.";
  }
  if (account?.weekly?.limit) {
    return account.weekly.renewsAt
      ? "تتجدد يوم الخميس، وإذا عندك كود حطه هنا."
      : "وهذا آخر أسبوع في الشهر المجاني. إذا عندك كود حطه هنا.";
  }
  if (
    account?.weekly &&
    !account.giftCodesRedeemed?.includes(LAUNCH_GIFT_CODE)
  ) {
    return `حط كود ${LAUNCH_GIFT_CODE} وتاخذ ${spokenMatches(LAUNCH_GIFT_MATCHES)} زيادة لفترة محدودة.`;
  }
  return "إذا عندك كود حطه هنا.";
}
