import { readdir, stat, unlink } from "node:fs/promises";
import path from "node:path";

import { CACHE_DIR } from "@mediarium/config";
import { purgeShellTitlesTransaction } from "@mediarium/db/queries/cache";
import { getLibraryTitleIds } from "@mediarium/db/queries/cron";
import { getImageFilenamesForTitles } from "@mediarium/db/queries/image-cache";
import { createLogger } from "@mediarium/logger";

import { deleteOrphanedImage, imageCacheEnabled } from "./image-cache";
import { getSetting, setSetting } from "./settings";

const log = createLogger("purge");

/**
 * Delete un-enriched "shell" titles that aren't in any user's library,
 * then clean up orphaned person records and their cached images.
 */
export function purgeMetadataCache(): {
  deletedTitles: number;
  deletedPersons: number;
} {
  const result = purgeShellTitlesTransaction();

  if (result.deletedTitles > 0) {
    log.info(`Purged ${result.deletedTitles} un-enriched titles`);
  } else {
    log.info("No un-enriched titles to purge");
  }

  if (result.deletedPersons > 0) {
    log.info(`Purged ${result.deletedPersons} orphaned persons`);
  }

  // Fire-and-forget cleanup of cached images for deleted titles/persons
  for (const img of result.orphanedImages) {
    deleteOrphanedImage(img.category, img.path);
  }

  if (result.orphanedImages.length > 0) {
    log.info(`Queued deletion of ${result.orphanedImages.length} orphaned cached images`);
  }

  return { deletedTitles: result.deletedTitles, deletedPersons: result.deletedPersons };
}

/** Image cache subdirectories to scan */
const IMAGE_CATEGORIES = ["posters", "backdrops", "stills", "logos", "profiles"] as const;

/**
 * Delete all cached images from disk.
 * Returns the count of files deleted and total bytes freed.
 */
export async function purgeImageCache(): Promise<{
  deletedFiles: number;
  freedBytes: number;
}> {
  let deletedFiles = 0;
  let freedBytes = 0;

  for (const category of IMAGE_CATEGORIES) {
    const dir = path.join(CACHE_DIR, category);

    let entries: string[];
    try {
      entries = await readdir(dir);
    } catch {
      // Directory doesn't exist yet, skip
      continue;
    }

    for (const filename of entries) {
      // Skip hidden files and temp files
      if (filename.startsWith(".")) continue;

      const filePath = path.join(dir, filename);
      try {
        const fileStat = await stat(filePath);
        if (!fileStat.isFile()) continue;

        freedBytes += fileStat.size;
        await unlink(filePath);
        deletedFiles++;
      } catch (err) {
        log.warn(`Failed to delete ${filePath}:`, err);
      }
    }
  }

  log.info(
    `Purged image cache: ${deletedFiles} files, ${(freedBytes / (1024 * 1024)).toFixed(1)} MB freed`,
  );

  return { deletedFiles, freedBytes };
}

/** Delete every file in one cache folder (optionally only those a test says to drop). */
async function sweepFolder(
  category: string,
  shouldDelete: (filename: string, mtimeMs: number) => boolean,
): Promise<{ deletedFiles: number; freedBytes: number }> {
  let deletedFiles = 0;
  let freedBytes = 0;
  const dir = path.join(CACHE_DIR, category);
  let entries: string[];
  try {
    entries = await readdir(dir);
  } catch {
    return { deletedFiles, freedBytes };
  }
  for (const filename of entries) {
    if (filename.startsWith(".")) continue;
    const filePath = path.join(dir, filename);
    try {
      const fileStat = await stat(filePath);
      if (!fileStat.isFile() || !shouldDelete(filename, fileStat.mtimeMs)) continue;
      await unlink(filePath);
      freedBytes += fileStat.size;
      deletedFiles++;
    } catch (err) {
      log.warn(`Failed to delete ${filePath}:`, err);
    }
  }
  return { deletedFiles, freedBytes };
}

const STILLS_SIZE_KEY = "imageCacheStillsSize";
const STILLS_SIZE = "w500";

/**
 * Episode pictures used to be saved 1280 px wide. Once, after updating, the old big ones are
 * deleted so they come back at the new size (when shown, or in the nightly image job).
 */
export async function shrinkCachedStillsOnce(): Promise<void> {
  if (!imageCacheEnabled() || getSetting(STILLS_SIZE_KEY) === STILLS_SIZE) return;
  const result = await sweepFolder("stills", () => true);
  setSetting(STILLS_SIZE_KEY, STILLS_SIZE);
  log.info(
    `Removed ${result.deletedFiles} large episode pictures (${(result.freedBytes / (1024 * 1024)).toFixed(1)} MB); they come back at ${STILLS_SIZE}`,
  );
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Weekly cleanup: cached pictures that belong to no title in anyone's library (things only
 * browsed in Discover or search) are deleted once they're a month old. Opening that title again
 * just downloads them again. Logos are tiny and shared, so they stay.
 */
export async function sweepUnusedImages(
  minAgeDays = 30,
  now = Date.now(),
): Promise<{ deletedFiles: number; freedBytes: number }> {
  if (!imageCacheEnabled()) return { deletedFiles: 0, freedBytes: 0 };
  const keep = getImageFilenamesForTitles(getLibraryTitleIds());
  const cutoff = now - minAgeDays * DAY_MS;
  let deletedFiles = 0;
  let freedBytes = 0;
  for (const category of ["posters", "backdrops", "stills", "profiles"]) {
    const r = await sweepFolder(
      category,
      (filename, mtimeMs) => mtimeMs < cutoff && !keep.has(filename),
    );
    deletedFiles += r.deletedFiles;
    freedBytes += r.freedBytes;
  }
  if (deletedFiles > 0) {
    log.info(
      `Removed ${deletedFiles} unused cached pictures (${(freedBytes / (1024 * 1024)).toFixed(1)} MB)`,
    );
  }
  return { deletedFiles, freedBytes };
}
