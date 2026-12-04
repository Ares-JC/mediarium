import { WATCH_REGION } from "@mediarium/config";
import { resetAvailabilityChecks } from "@mediarium/db/queries/metadata";
import { createLogger } from "@mediarium/logger";

import { getSetting, setSetting } from "./settings";

const log = createLogger("watch-region");

const REGION_KEY = "watchRegion";
const COUNTRY_CODE = /^[A-Z]{2}$/;

/**
 * Country used for "Where to watch" (which services have a title, and links to it). Set in
 * Settings; the WATCH_REGION environment variable (default US) is the fallback.
 */
export function getWatchRegion(): string {
  const stored = getSetting(REGION_KEY)?.toUpperCase();
  if (stored && COUNTRY_CODE.test(stored)) return stored;
  const fallback = WATCH_REGION.toUpperCase();
  return COUNTRY_CODE.test(fallback) ? fallback : "US";
}

/**
 * Switch the country. Every title's "Where to watch" is marked for a recheck, so the next
 * availability refresh (and the next visit to a title) fetches that country's services.
 * Returns whether anything changed.
 */
export function changeWatchRegion(region: string): boolean {
  const next = region.trim().toUpperCase();
  if (!COUNTRY_CODE.test(next) || next === getWatchRegion()) return false;
  setSetting(REGION_KEY, next);
  resetAvailabilityChecks();
  log.info(`Watch region set to ${next}; availability will be refreshed`);
  return true;
}
