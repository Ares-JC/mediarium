import { createLogger } from "@mediarium/logger";

import { getSetting, setSetting } from "./settings";

const APP_VERSION = process.env.APP_VERSION || "0.0.0";

const log = createLogger("update-check");

const VERSION_PREFIX_RE = /^v/;
// Mediarium's releases on GitHub. PUBLIC_API_URL, when set, points to a public API that answers
// /v1/version instead.
const GITHUB_LATEST_RELEASE_URL = "https://api.github.com/repos/Ares-JC/mediarium/releases/latest";
const CHECK_INTERVAL_MS = 6 * 60 * 60 * 1000; // 6 hours
// Cron fires on exact boundaries but the timestamp is written after the network
// call finishes, so allow some slack or every other scheduled run is skipped.
const SCHEDULE_TOLERANCE_MS = 10 * 60 * 1000;

export interface UpdateCheckResult {
  updateAvailable: boolean;
  currentVersion: string;
  latestVersion: string | null;
  releaseUrl: string | null;
  lastCheckedAt: string | null;
}

export function isUpdateCheckEnabled(): boolean {
  const setting = getSetting("updateCheckEnabled");
  // Default to true when no setting exists
  return setting !== "false";
}

/** @internal Returns true if `latest` is strictly newer than `current` using semver comparison. */
export function isNewerVersion(latest: string, current: string): boolean {
  const parse = (v: string) => v.replace(VERSION_PREFIX_RE, "").split(".").map(Number);
  const [lMajor = 0, lMinor = 0, lPatch = 0] = parse(latest);
  const [cMajor = 0, cMinor = 0, cPatch = 0] = parse(current);
  if (lMajor !== cMajor) return lMajor > cMajor;
  if (lMinor !== cMinor) return lMinor > cMinor;
  return lPatch > cPatch;
}

export function getCachedUpdateCheck(): UpdateCheckResult {
  const latestVersion = getSetting("updateCheckLatestVersion");
  const releaseUrl = getSetting("updateCheckReleaseUrl");
  const lastCheckedAt = getSetting("updateCheckLastCheckedAt");

  return {
    updateAvailable: latestVersion ? isNewerVersion(latestVersion, APP_VERSION) : false,
    currentVersion: APP_VERSION,
    latestVersion,
    releaseUrl,
    lastCheckedAt,
  };
}

export async function performUpdateCheck(): Promise<UpdateCheckResult> {
  if (!isUpdateCheckEnabled()) {
    return {
      updateAvailable: false,
      currentVersion: APP_VERSION,
      latestVersion: null,
      releaseUrl: null,
      lastCheckedAt: null,
    };
  }

  // Respect cache interval
  const lastChecked = getSetting("updateCheckLastCheckedAt");
  if (lastChecked) {
    const elapsed = Date.now() - new Date(lastChecked).getTime();
    if (elapsed < CHECK_INTERVAL_MS - SCHEDULE_TOLERANCE_MS) {
      return getCachedUpdateCheck();
    }
  }

  try {
    const publicApiUrl = process.env.PUBLIC_API_URL;
    const res = await fetch(
      publicApiUrl ? `${publicApiUrl}/v1/version` : GITHUB_LATEST_RELEASE_URL,
      {
        headers: {
          "User-Agent": "mediarium-update-check",
          ...(publicApiUrl ? {} : { Accept: "application/vnd.github+json" }),
        },
        signal: AbortSignal.timeout(10_000),
      },
    );
    if (!res.ok) throw new Error(`Update check ${res.status}`);

    // Public API: { version, release_url }. GitHub: { tag_name, html_url }.
    const raw = (await res.json()) as {
      version?: string;
      release_url?: string;
      tag_name?: string;
      html_url?: string;
    };
    const version = (raw.version ?? raw.tag_name ?? "").replace(VERSION_PREFIX_RE, "");
    if (!version) throw new Error("Update check: no version in the answer");
    const data = { version, release_url: raw.release_url ?? raw.html_url ?? "" };

    setSetting("updateCheckLatestVersion", version);
    setSetting("updateCheckReleaseUrl", data.release_url);
    setSetting("updateCheckLastCheckedAt", new Date().toISOString());

    log.info(`Update check complete: current=${APP_VERSION}, latest=${version}`);

    return {
      updateAvailable: isNewerVersion(version, APP_VERSION),
      currentVersion: APP_VERSION,
      latestVersion: version,
      releaseUrl: data.release_url,
      lastCheckedAt: new Date().toISOString(),
    };
  } catch (err) {
    log.warn("Update check failed:", err);
    return getCachedUpdateCheck();
  }
}
