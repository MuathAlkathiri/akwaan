/**
 * The fact store: families with a `factRecipe` ask the facts the engine found
 * itself. Off by default, and then no family differs from before.
 */
export const ENGINE_FACT_STORE_ENABLED = 'ENGINE_FACT_STORE_ENABLED';

/**
 * Collect again by itself when a family runs low. It spends money without a
 * person asking, so it has a switch of its own, off by default.
 */
export const ENGINE_FACT_TOPUP_ENABLED = 'ENGINE_FACT_TOPUP_ENABLED';

/** The most one collection job may spend, in riyals. */
export const ENGINE_HARVEST_JOB_CAP_SAR = 'ENGINE_HARVEST_JOB_CAP_SAR';
export const DEFAULT_HARVEST_JOB_CAP_SAR = 2;

/** The model that reads the pages; absent, the quality model. */
export const ENGINE_HARVEST_MODEL = 'ENGINE_HARVEST_MODEL';

/** Fewer unasked facts than this, and the top-up collects more. */
export const FACT_TOPUP_BELOW = 20;

/** The ledger's name for what collecting costs. */
export const HARVEST_STAGE = 'harvest';

export const isOn = (value: string | undefined): boolean =>
  ['true', '1', 'yes', 'on'].includes(value?.trim().toLowerCase() ?? '');
