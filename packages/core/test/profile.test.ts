import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test } from "vitest";

import { episodes, titles } from "@mediarium/db/schema";
import {
  clearAllTables,
  insertEpisodeWatch,
  insertMovieWatch,
  insertTitle,
  insertTvShow,
  insertUser,
  testDb,
} from "@mediarium/test/db";

import { computeStreaks, getProfileOverview, levelForHours } from "../src/profile";

describe("levelForHours", () => {
  test("starts at level 1 and climbs at each threshold", () => {
    expect(levelForHours(0)).toEqual({ level: 1, fromHours: 0, nextHours: 10 });
    expect(levelForHours(9.9).level).toBe(1);
    expect(levelForHours(10)).toEqual({ level: 2, fromHours: 10, nextHours: 50 });
    expect(levelForHours(400).level).toBe(5);
  });

  test("the top level has no next threshold", () => {
    expect(levelForHours(10_000)).toEqual({ level: 8, fromHours: 3000, nextHours: null });
  });
});

describe("computeStreaks", () => {
  test("counts consecutive days back from today", () => {
    const days = ["2026-12-04", "2026-12-03", "2026-12-02", "2026-11-30"];
    expect(computeStreaks(days, "2026-12-04")).toEqual({ current: 3, longest: 3 });
  });

  test("a streak isn't broken until the day ends: counts from yesterday", () => {
    const days = ["2026-12-03", "2026-12-02"];
    expect(computeStreaks(days, "2026-12-04").current).toBe(2);
  });

  test("a gap before yesterday breaks the current streak but keeps the longest", () => {
    const days = ["2026-12-01", "2026-11-30", "2026-11-29", "2026-11-28"];
    expect(computeStreaks(days, "2026-12-04")).toEqual({ current: 0, longest: 4 });
  });

  test("crosses month and year ends", () => {
    const days = ["2027-01-01", "2026-12-31", "2026-12-30"];
    expect(computeStreaks(days, "2027-01-01")).toEqual({ current: 3, longest: 3 });
  });

  test("no watches: zero", () => {
    expect(computeStreaks([], "2026-12-04")).toEqual({ current: 0, longest: 0 });
  });
});

describe("getProfileOverview", () => {
  beforeEach(() => {
    clearAllTables();
    insertUser("user-1");
    insertUser("user-2");
  });

  test("an empty profile is all zeros at level 1", () => {
    const overview = getProfileOverview("user-1");
    expect(overview).toMatchObject({
      moviesWatched: 0,
      episodesWatched: 0,
      seriesWatched: 0,
      minutesWatched: 0,
      currentStreakDays: 0,
      level: { level: 1 },
      cover: null,
    });
  });

  test("counts movies, episodes, series and watch time; rewatches add time", () => {
    insertTitle({ id: "m1", tmdbId: 1, title: "Movie" });
    testDb.update(titles).set({ runtimeMinutes: 120 }).where(eq(titles.id, "m1")).run();
    const { episodeIds } = insertTvShow("tv-1", 2, 1, 3);
    testDb.update(episodes).set({ runtimeMinutes: 24 }).run();
    testDb
      .update(titles)
      .set({ backdropPath: "/show.jpg" })
      .where(eq(titles.id, "tv-1"))
      .run();

    insertMovieWatch("user-1", "m1");
    insertMovieWatch("user-1", "m1");
    insertEpisodeWatch("user-1", episodeIds[0]);
    insertEpisodeWatch("user-1", episodeIds[1]);
    insertEpisodeWatch("user-2", episodeIds[2]);

    const overview = getProfileOverview("user-1");
    expect(overview.moviesWatched).toBe(1);
    expect(overview.episodesWatched).toBe(2);
    expect(overview.seriesWatched).toBe(1);
    expect(overview.minutesWatched).toBe(120 * 2 + 24 * 2);
    expect(overview.currentStreakDays).toBe(1);
    expect(overview.cover).toMatchObject({ titleId: "tv-1", backdropPath: "/show.jpg" });
  });
});
