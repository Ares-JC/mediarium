import path from "node:path";

import { ORPCError } from "@orpc/server";

import { AppErrorCode } from "@mediarium/api/errors";
import { BACKUP_DIR } from "@mediarium/config";
import {
  createBackup,
  deleteBackup,
  ensureBackupDir,
  listBackups,
  restoreFromBackup,
} from "@mediarium/core/backup";
import {
  purgeImageCache as purgeImagesFn,
  purgeMetadataCache as purgeMetadataFn,
} from "@mediarium/core/cache";
import { changeMetadataLanguage, getMetadataLanguage } from "@mediarium/core/metadata-language";
import {
  describeMdblistApiKey,
  setMdblistApiKey,
  testMdblistApiKey,
} from "@mediarium/core/ratings";
import { getSetting, setSetting } from "@mediarium/core/settings";
import { getSonarrSettings, saveSonarrSettings, testSonarr } from "@mediarium/core/sonarr";
import { getSystemHealth } from "@mediarium/core/system-health";
import { isTelemetryEnabled } from "@mediarium/core/telemetry";
import { getCachedUpdateCheck, isUpdateCheckEnabled } from "@mediarium/core/update-check";
import { changeWatchRegion, getWatchRegion } from "@mediarium/core/watch-region";
import {
  describeYoutubeApiKey,
  setYoutubeApiKey,
  testYoutubeApiKey,
} from "@mediarium/core/youtube-trailer";

import {
  getJobSchedules,
  pauseJobs,
  rescheduleBackup,
  resumeJobs,
  triggerJob as triggerCronJob,
} from "../../cron";
import { os } from "../context";
import { admin } from "../middleware";

// ─── Settings (consolidated) ──────────────────────────────────

export const settingsGet = os.admin.settings.get.use(admin).handler(() => {
  const updateCheckEnabled = isUpdateCheckEnabled();
  const check = updateCheckEnabled ? getCachedUpdateCheck() : null;

  return {
    registration: {
      open: getSetting("registrationOpen") === "true",
    },
    updateCheck: {
      enabled: updateCheckEnabled,
      updateAvailable: check?.updateAvailable ?? null,
      currentVersion: check?.currentVersion ?? null,
      latestVersion: check?.latestVersion ?? null,
      releaseUrl: check?.releaseUrl ?? null,
      lastCheckedAt: check?.lastCheckedAt ?? null,
    },
    telemetry: {
      enabled: isTelemetryEnabled(),
      lastReportedAt: getSetting("telemetryLastReportedAt") ?? null,
    },
    metadata: {
      language: getMetadataLanguage(),
      region: getWatchRegion(),
    },
    youtube: describeYoutubeApiKey(),
    mdblist: describeMdblistApiKey(),
  };
});

export const settingsTestYoutube = os.admin.settings.testYoutube
  .use(admin)
  .handler(async ({ input }) => {
    const reason = await testYoutubeApiKey(input.apiKey);
    return { ok: reason == null, reason };
  });

export const settingsTestMdblist = os.admin.settings.testMdblist
  .use(admin)
  .handler(async ({ input }) => {
    const reason = await testMdblistApiKey(input.apiKey);
    return { ok: reason == null, reason };
  });

export const settingsUpdate = os.admin.settings.update.use(admin).handler(({ input }) => {
  if (input.registration) {
    setSetting("registrationOpen", String(input.registration.open));
  }
  if (input.updateCheck) {
    setSetting("updateCheckEnabled", String(input.updateCheck.enabled));
  }
  if (input.telemetry) {
    setSetting("telemetryEnabled", String(input.telemetry.enabled));
  }
  if (input.metadata?.language && changeMetadataLanguage(input.metadata.language)) {
    // Re-download library titles in the new language now rather than waiting for tonight.
    triggerCronJob("nightlyRefreshLibrary");
  }
  if (input.metadata?.region && changeWatchRegion(input.metadata.region)) {
    // Fetch the new country's services for the library now
    triggerCronJob("refreshAvailability");
  }
  if (input.youtube) {
    setYoutubeApiKey(input.youtube.apiKey);
  }
  if (input.mdblist) {
    setMdblistApiKey(input.mdblist.apiKey);
  }
});

// ─── Backups ──────────────────────────────────────────────────

export const backupsList = os.admin.backups.list.use(admin).handler(async () => {
  const backups = await listBackups();
  return { backups };
});

export const backupsCreate = os.admin.backups.create.use(admin).handler(async () => {
  return await createBackup();
});

export const backupsDelete = os.admin.backups.delete.use(admin).handler(async ({ input }) => {
  await deleteBackup(input.filename);
});

export const backupsRestore = os.admin.backups.restore
  .use(admin)
  .handler(async ({ input: file }) => {
    await ensureBackupDir();
    const tmpPath = path.join(BACKUP_DIR, `.upload-${Date.now()}-${crypto.randomUUID()}.db`);
    pauseJobs();
    try {
      await Bun.write(tmpPath, file);
      await restoreFromBackup(tmpPath);
    } catch (err) {
      const f = Bun.file(tmpPath);
      if (await f.exists()) await f.delete();
      if (err instanceof ORPCError) throw err;
      const msg = err instanceof Error ? err.message : String(err);
      throw new ORPCError("BAD_REQUEST", {
        message: msg,
        data: { code: AppErrorCode.BACKUP_RESTORE_FAILED },
      });
    } finally {
      resumeJobs();
    }
  });

export const backupsSchedule = os.admin.backups.schedule.use(admin).handler(() => {
  const enabled = getSetting("scheduledBackups") === "true";
  return {
    enabled,
    maxRetention: Number.parseInt(getSetting("maxBackupRetention") ?? "7", 10),
    frequency: (getSetting("backupScheduleFrequency") ?? "1d") as "6h" | "12h" | "1d" | "7d",
    time: getSetting("backupScheduleTime") ?? "02:00",
    dayOfWeek: Number.parseInt(getSetting("backupScheduleDow") ?? "0", 10),
    nextRunAt: enabled
      ? (getJobSchedules().find((j) => j.jobName === "scheduledBackup")?.nextRunAt ?? null)
      : null,
    timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
});

export const backupsUpdateSchedule = os.admin.backups.updateSchedule
  .use(admin)
  .handler(({ input }) => {
    if (input.enabled !== undefined) setSetting("scheduledBackups", String(input.enabled));
    if (input.frequency !== undefined) setSetting("backupScheduleFrequency", input.frequency);
    if (input.time !== undefined) setSetting("backupScheduleTime", input.time);
    if (input.dayOfWeek !== undefined) setSetting("backupScheduleDow", String(input.dayOfWeek));
    if (input.maxRetention !== undefined)
      setSetting("maxBackupRetention", String(input.maxRetention));

    if (input.frequency || input.time || input.dayOfWeek !== undefined) {
      rescheduleBackup();
    }
  });

// ─── Jobs ─────────────────────────────────────────────────────

export const triggerJob = os.admin.triggerJob.use(admin).handler(({ input }) => {
  const outcome = triggerCronJob(input.name);
  if (outcome === "not_found") {
    throw new ORPCError("NOT_FOUND", {
      message: "Job not found",
      data: { code: AppErrorCode.JOB_NOT_FOUND },
    });
  }
  if (outcome === "busy") {
    throw new ORPCError("CONFLICT", {
      message: "Job is already running",
      data: { code: AppErrorCode.JOB_ALREADY_RUNNING },
    });
  }
  return { ok: true as const };
});

// ─── Purge ────────────────────────────────────────────────────

export const purgeMetadataCache = os.admin.purgeMetadataCache
  .use(admin)
  .handler(() => purgeMetadataFn());

export const purgeImageCache = os.admin.purgeImageCache
  .use(admin)
  .handler(async () => purgeImagesFn());

// ─── System Health ────────────────────────────────────────────

export const systemHealth = os.admin.systemHealth.use(admin).handler(async () => {
  return await getSystemHealth();
});

// ─── Sonarr (TVDB season numbering) ──────────────────────────

export const sonarrGet = os.admin.sonarr.get.use(admin).handler(() => getSonarrSettings());

export const sonarrUpdate = os.admin.sonarr.update.use(admin).handler(({ input }) => {
  saveSonarrSettings(input.url, input.apiKey);
  return getSonarrSettings();
});

export const sonarrTest = os.admin.sonarr.test
  .use(admin)
  .handler(({ input }) => testSonarr(input.url, input.apiKey));
