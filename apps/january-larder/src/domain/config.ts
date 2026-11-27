/** Rule 1: Value density constants. */
export const HALF_LIFE_DAYS = 30;
export const ACTIVE_BOOST = 1.25;
export const PAST_USE_BY_MULTIPLIER = 0.5;

/** Rule 2: Shelf life (days) by impact score (1–5). */
export const SHELF_LIFE_DAYS: Record<number, number> = {
  5: 90,
  4: 60,
  3: 45,
  2: 30,
  1: 21,
};

/** Rule 3: Duplicate detection threshold. */
export const DUPLICATE_JACCARD_THRESHOLD = 0.6;

/** Rule 4: Safe close proposal constants. */
export const SAFE_CLOSE_INACTIVE_DAYS = 45;
export const SAFE_CLOSE_MAX_IMPACT = 2;
export const SAFE_CLOSE_MIN_PINGS = 2;
export const BULK_MAX = 25;
export const REOPEN_WINDOW_DAYS = 14;

/** Rule 5: Deferral review window (days). */
export const MAX_DEFER_DAYS = 30;
