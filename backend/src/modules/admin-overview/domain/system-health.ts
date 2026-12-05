/** `GET /admin/system-health`: the facts the overview does not already carry. */
export interface SystemHealth {
  checkedAt: string;
  server: {
    /** The deployed commit, or null when the host did not say. */
    commit: string | null;
    startedAt: string;
  };
  database: { ok: boolean; pingMs: number | null };
  payments: {
    /** Whether the keys are set; never their values. */
    secretKeyConfigured: boolean;
    webhookSecretConfigured: boolean;
    lastPaidAt: string | null;
  };
  play: { lastMatchStartedAt: string | null };
}
