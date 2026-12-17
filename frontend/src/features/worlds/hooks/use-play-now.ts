import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { useAuth } from "@/components/auth/auth-provider";
import { rememberPostAuthDestination } from "@/features/auth/navigation/post-auth-destination";
import { tokenBalanceQueryKey } from "@/features/entitlements/api/token-balance";
import {
  createDraft,
  type DraftOccurrence,
} from "@/features/match-setup/state/match-setup-draft";
import type { MatchSetupController } from "@/features/match-setup/state/use-match-setup";
import { consumePlayNow, rememberPlayNow } from "../utils/play-now-intent";

/**
 * «العب الحين»: one tap from the home page to the waiting room.
 *
 * The tap is remembered rather than acted on at once, because on a fresh page
 * neither the session nor the Worlds may be known yet. Once they are, a guest
 * goes to sign in (and comes back to the same tap), and a player gets a Match.
 */
export function usePlayNow({
  catalogue,
  pick,
  launch,
  onNothingPlayable,
}: {
  /** Whether the Worlds to draw from have been read. */
  catalogue: "loading" | "ready" | "failed";
  pick: () => Promise<DraftOccurrence[] | undefined>;
  launch: MatchSetupController["launch"];
  /** No set could be drawn: take the host to the Worlds. */
  onNothingPlayable: () => void;
}) {
  const router = useRouter();
  const client = useQueryClient();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  const [wanted, setWanted] = useState(false);
  const [outOfMatches, setOutOfMatches] = useState(false);
  const running = useRef(false);

  const run = useCallback(async () => {
    const nothingPlayable = () => {
      toast.error("ما لقينا عوالم جاهزة لكم الحين، اختاروا بأنفسكم");
      onNothingPlayable();
    };
    try {
      const occurrences = await pick();
      if (!occurrences) {
        nothingPlayable();
        return false;
      }
      const result = await launch({ ...createDraft(), occurrences });
      if (!result) return false;
      if (result.ok) return true;
      const { code, message } = result.failure.detail;
      if (code === "MATCH_TOKEN_REQUIRED") {
        // What to say depends on what is really left, so read it again first.
        await client.invalidateQueries({ queryKey: tokenBalanceQueryKey });
        setOutOfMatches(true);
      } else if (code === "MATCH_SCOPE_CONTENT_SHORT") {
        // It names a Scope to swap, and this host never picked any.
        nothingPlayable();
      } else {
        toast.error(message);
      }
      return false;
    } catch {
      toast.error("ما قدرنا نجهّز لكم مباراة. تأكد من اتصالك وجرّب مرة ثانية.");
      return false;
    }
  }, [client, launch, onNothingPlayable, pick]);

  useEffect(() => {
    if (authLoading) return;
    // Read whether or not it is used: somebody who came back without signing
    // in changed their mind, and must not be surprised by a Match later.
    if (consumePlayNow() && isAuthenticated) setWanted(true);
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (!wanted || running.current || authLoading) return;
    if (!isAuthenticated) {
      setWanted(false);
      rememberPlayNow();
      rememberPostAuthDestination("/");
      router.push("/login");
      return;
    }
    if (catalogue === "loading") return;
    if (catalogue === "failed") {
      setWanted(false);
      toast.error("تعذر تحميل العوالم. تأكد من اتصالك وجرّب مرة ثانية.");
      return;
    }
    running.current = true;
    void run().then((started) => {
      // A Match that started keeps the button busy until the page is left:
      // a press during the move to its room would start a second one.
      if (started) return;
      running.current = false;
      setWanted(false);
    });
  }, [authLoading, catalogue, isAuthenticated, router, run, wanted]);

  return {
    play: useCallback(() => setWanted(true), []),
    preparing: wanted,
    outOfMatches,
    setOutOfMatches,
  };
}
