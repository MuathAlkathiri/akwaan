import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/components/auth/auth-provider";
import { rememberPostAuthDestination } from "@/features/auth/navigation/post-auth-destination";
import { tokenBalanceQueryKey } from "@/features/entitlements/api/token-balance";
import {
  createDraft,
  type DraftOccurrence,
} from "@/features/match-setup/state/match-setup-draft";
import { trackEvent } from "@/lib/analytics";
import type { MatchSetupController } from "@/features/match-setup/state/use-match-setup";
import { consumePlayNow, rememberPlayNow } from "../utils/play-now-intent";

/** What the «هذي عوالمكم» layer is showing. */
export type PlayNowLayer =
  | { stage: "picking" }
  | {
      stage: "cards";
      occurrences: DraftOccurrence[];
      /** The Match is being created: nothing else can be pressed. */
      creating: boolean;
      /** The last creation was refused; the cards stay and can be retried. */
      error?: string;
      /** The first set ran short at creation, so these are its replacement. */
      redrawn: boolean;
    }
  | { stage: "nothing-playable" }
  | { stage: "failed"; message: string };

/**
 * «العب الحين»: the tap opens a layer, the layer shows what was drawn, and only
 * the host's yes creates a Match.
 *
 * The tap is remembered rather than acted on at once, because on a fresh page
 * neither the session nor the Worlds may be known yet. Once they are, a guest
 * goes to sign in (and comes back to the same tap), and a player gets a set.
 */
export function usePlayNow({
  catalogue,
  reloadCatalogue,
  pick,
  launch,
}: {
  /** Whether the Worlds to draw from have been read. */
  catalogue: "loading" | "ready" | "failed";
  /** Reads the Worlds again; answers whether they came. */
  reloadCatalogue: () => Promise<boolean>;
  pick: () => Promise<DraftOccurrence[] | undefined>;
  launch: MatchSetupController["launch"];
}) {
  const router = useRouter();
  const client = useQueryClient();
  const { isAuthenticated, isLoading: authLoading } = useAuth();
  // Each press is a numbered request, answered once. A flag switched off again
  // is not enough: that update can land after the draw's own answer, and the
  // renders in between would draw again.
  const [request, setRequest] = useState(0);
  const served = useRef(0);
  const [layer, setLayer] = useState<PlayNowLayer>();
  const [outOfMatches, setOutOfMatches] = useState(false);
  // Which draw the layer is waiting for. Closing it moves this on, so a pick
  // that answers afterwards has nobody to answer to.
  const drawId = useRef(0);
  // Ref, not state: a second press must be refused in the same tick.
  const creating = useRef(false);

  const draw = useCallback(
    async (redrawn: boolean) => {
      const id = ++drawId.current;
      setLayer({ stage: "picking" });
      let next: PlayNowLayer;
      try {
        const occurrences = await pick();
        next = occurrences
          ? { stage: "cards", occurrences, creating: false, redrawn }
          : { stage: "nothing-playable" };
      } catch {
        next = {
          stage: "failed",
          message:
            "ما قدرنا نجهّز لكم مباراة. تأكد من اتصالك وجرّب مرة ثانية.",
        };
      }
      if (drawId.current === id) setLayer(next);
    },
    [pick],
  );

  useEffect(() => {
    if (authLoading) return;
    // Read whether or not it is used: somebody who came back without signing
    // in changed their mind, and must not be surprised by the layer later.
    if (consumePlayNow() && isAuthenticated) {
      setLayer({ stage: "picking" });
      setRequest((count) => count + 1);
    }
  }, [authLoading, isAuthenticated]);

  useEffect(() => {
    if (request === served.current || authLoading) return;
    if (isAuthenticated && catalogue === "loading") return;
    served.current = request;
    if (!isAuthenticated) {
      setLayer(undefined);
      rememberPlayNow();
      rememberPostAuthDestination("/");
      router.push("/login");
    } else if (catalogue === "failed") {
      setLayer({
        stage: "failed",
        message: "تعذر تحميل العوالم. تأكد من اتصالك وجرّب مرة ثانية.",
      });
    } else {
      void draw(false);
    }
  }, [authLoading, catalogue, draw, isAuthenticated, request, router]);

  const play = useCallback(() => {
    trackEvent("play_now_click", { signed_in: isAuthenticated });
    // A guest is on the way to sign in: no layer to flash past on the way out.
    if (authLoading || isAuthenticated) setLayer({ stage: "picking" });
    setRequest((count) => count + 1);
  }, [authLoading, isAuthenticated]);

  /** From the failed state: read again whatever could not be read. */
  const retry = useCallback(async () => {
    setLayer({ stage: "picking" });
    if (catalogue === "failed") {
      const id = ++drawId.current;
      const loaded = await reloadCatalogue();
      if (drawId.current !== id) return;
      if (!loaded) {
        setLayer({
          stage: "failed",
          message: "تعذر تحميل العوالم. تأكد من اتصالك وجرّب مرة ثانية.",
        });
        return;
      }
    }
    setRequest((count) => count + 1);
  }, [catalogue, reloadCatalogue]);

  const close = useCallback(() => {
    // A Match on its way cannot be called back by closing its card.
    if (creating.current) return;
    drawId.current += 1;
    served.current = request;
    setLayer(undefined);
  }, [request]);

  /** «يلا نجمع اللاعبين»: the one place a Match is created. */
  const start = useCallback(async () => {
    if (layer?.stage !== "cards" || creating.current) return;
    creating.current = true;
    const { occurrences, redrawn } = layer;
    setLayer({ stage: "cards", occurrences, redrawn, creating: true });
    const result = await launch({ ...createDraft(), occurrences });
    // A Match that started keeps the layer busy until the page is left: a
    // press during the move to its room would start a second one.
    if (result?.ok) return;

    const failure = result?.failure.detail;
    if (failure?.code === "MATCH_TOKEN_REQUIRED") {
      // What to say depends on what is really left, so read it again first.
      await client.invalidateQueries({ queryKey: tokenBalanceQueryKey });
      setLayer(undefined);
      setOutOfMatches(true);
    } else if (failure?.code === "MATCH_SCOPE_CONTENT_SHORT") {
      // It names a Scope to swap, and this host never picked any: draw another
      // set for them, once.
      if (redrawn) setLayer({ stage: "nothing-playable" });
      else void draw(true);
    } else {
      setLayer({
        stage: "cards",
        occurrences,
        redrawn,
        creating: false,
        ...(failure ? { error: failure.message } : {}),
      });
    }
    creating.current = false;
  }, [client, draw, launch, layer]);

  return { play, layer, start, retry, close, outOfMatches, setOutOfMatches };
}
