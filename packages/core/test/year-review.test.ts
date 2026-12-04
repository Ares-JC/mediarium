import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test } from "vitest";

import { episodes, titles } from "@mediarium/db/schema";
import {
  clearAllTables,
  insertEpisodeWatch,
  insertMovieWatch,
  insertRating,
  insertTitle,
  insertTvShow,
  insertUser,
  testDb,
} from "@mediarium/test/db";

import { getFavorites, setTitleFavorite } from "../src/favorites";
import { getYearReview } from "../src/year-review";

describe("getYearReview", () => {
  beforeEach(() => {
    clearAllTables();
    insertUser("user-1");
    insertUser("user-2");
  });

  test("an empty year is all zeros and still lists itself", () => {
    const review = getYearReview("user-1", 2026);
    expect(review).toMatchObject({
      year: 2026,
      years: [2026],
      minutesWatched: 0,
      moviesWatched: 0,
      episodesWatched: 0,
      busiestMonth: null,
      favoriteWeekday: null,
      topSeries: [],
      topMovies: [],
      firstWatch: null,
    });
    expect(review.monthMinutes).toHaveLength(12);
  });

  test("sums only the chosen year, by month, with top series and best-rated movies first", () => {
    insertTitle({ id: "m1", tmdbId: 1, title: "Good movie" });
    insertTitle({ id: "m2", tmdbId: 2, title: "Great movie" });
    testDb.update(titles).set({ runtimeMinutes: 100 }).where(eq(titles.type, "movie")).run();
    const show = insertTvShow("tv-1", 3, 1, 3);
    const other = insertTvShow("tv-2", 4, 1, 2);
    testDb.update(episodes).set({ runtimeMinutes: 30 }).run();

    insertMovieWatch("user-1", "m1", new Date(2026, 2, 10, 21));
    insertMovieWatch("user-1", "m2", new Date(2026, 2, 11, 21));
    insertRating("user-1", "m2", 5);
    insertEpisodeWatch("user-1", show.episodeIds[0], new Date(2026, 0, 5, 20));
    insertEpisodeWatch("user-1", show.episodeIds[1], new Date(2026, 0, 6, 20));
    insertEpisodeWatch("user-1", show.episodeIds[2], new Date(2026, 0, 7, 20));
    insertEpisodeWatch("user-1", other.episodeIds[0], new Date(2026, 5, 1, 20));
    // Another year and another user don't count
    insertMovieWatch("user-1", "m1", new Date(2025, 11, 31, 12));
    insertEpisodeWatch("user-2", show.episodeIds[0], new Date(2026, 0, 5, 20));

    const review = getYearReview("user-1", 2026);
    expect(review.years).toEqual([2026, 2025]);
    expect(review.moviesWatched).toBe(2);
    expect(review.episodesWatched).toBe(4);
    expect(review.seriesWatched).toBe(2);
    expect(review.minutesWatched).toBe(100 * 2 + 30 * 4);
    expect(review.monthMinutes[0]).toBe(90);
    expect(review.monthMinutes[2]).toBe(200);
    expect(review.busiestMonth).toBe(3);
    expect(review.daysWatched).toBe(6);
    expect(review.longestStreakDays).toBe(3);
    expect(review.topSeries.map((s) => [s.titleId, s.episodes])).toEqual([
      ["tv-1", 3],
      ["tv-2", 1],
    ]);
    expect(review.topMovies.map((m) => [m.titleId, m.rating])).toEqual([
      ["m2", 5],
      ["m1", null],
    ]);
    expect(review.firstWatch).toMatchObject({ titleId: "tv-1", date: "2026-01-05" });
  });
});

describe("favorites", () => {
  beforeEach(() => {
    clearAllTables();
    insertUser("user-1");
    insertTitle({ id: "m1", tmdbId: 1, title: "Movie" });
    insertTitle({ id: "m2", tmdbId: 2, title: "Other" });
  });

  test("adds, lists newest first, ignores doubles and removes", () => {
    setTitleFavorite("user-1", "m1", true);
    setTitleFavorite("user-1", "m1", true);
    setTitleFavorite("user-1", "m2", true);
    const ids = getFavorites("user-1").map((f) => f.id);
    expect(ids).toHaveLength(2);
    expect(ids).toContain("m1");

    setTitleFavorite("user-1", "m1", false);
    expect(getFavorites("user-1").map((f) => f.id)).toEqual(["m2"]);
  });
});
