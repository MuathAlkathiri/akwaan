/** SPIKE — throwaway, not for `main`. */

const STAGING_HOST = 'akwaan-api-staging.onrender.com';

/**
 * The key callers must show, or `undefined` when the spike is off.
 *
 * Off unless `DRAWING_SPIKE_KEY` is set to 24 characters or more. Staging runs
 * with `NODE_ENV=production` too, so that alone cannot tell the two apart: a
 * production build answers only on the one host Render names as staging, and
 * any other, production included, stays off whatever is configured.
 */
export function drawingSpikeKey(
  env: NodeJS.ProcessEnv = process.env,
): string | undefined {
  const key = env.DRAWING_SPIKE_KEY?.trim();
  if (!key || key.length < 24) return undefined;
  const deployed = env.NODE_ENV === 'production' || Boolean(env.RENDER);
  if (deployed && env.RENDER_EXTERNAL_HOSTNAME !== STAGING_HOST)
    return undefined;
  return key;
}
