import { beforeEach, describe, expect, test } from "vitest";

import { titles } from "@mediarium/db/schema";
import { clearAllTables, eq, insertTitle, testDb } from "@mediarium/test/db";
import type { TmdbMovieDetails, TmdbTvDetails, TmdbVideo } from "@mediarium/tmdb/client";

import {
  applyEpisodeGroup,
  episodeIdsForGroupSeason,
  ensureBrowseTitlesExist,
  extractMovieContentRating,
  extractTvContentRating,
  pickBestTrailer,
  pickTrailer,
} from "../src/metadata";

beforeEach(() => {
  clearAllTables();
});

function makeVideo(overrides: Partial<TmdbVideo> = {}): TmdbVideo {
  return {
    id: "v1",
    key: "abc123",
    name: "Trailer",
    site: "YouTube",
    type: "Trailer",
    official: false,
    published_at: "2024-01-01T00:00:00.000Z",
    size: 1080,
    iso_639_1: "en",
    iso_3166_1: "US",
    ...overrides,
  };
}

describe("pickBestTrailer", () => {
  test("returns null for empty array", () => {
    expect(pickBestTrailer([])).toBeNull();
  });

  test("returns null when no YouTube videos", () => {
    const videos = [makeVideo({ site: "Vimeo", key: "vimeo1" })];
    expect(pickBestTrailer(videos)).toBeNull();
  });

  test("prefers official trailers over unofficial", () => {
    const videos = [
      makeVideo({ key: "unofficial", official: false, type: "Trailer" }),
      makeVideo({ key: "official", official: true, type: "Trailer" }),
    ];
    expect(pickBestTrailer(videos)).toBe("official");
  });

  test("prefers trailers over teasers", () => {
    const videos = [
      makeVideo({ key: "teaser", type: "Teaser" }),
      makeVideo({ key: "trailer", type: "Trailer" }),
    ];
    expect(pickBestTrailer(videos)).toBe("trailer");
  });

  test("falls back to teaser when no trailers", () => {
    const videos = [
      makeVideo({ key: "teaser", type: "Teaser" }),
      makeVideo({ key: "featurette", type: "Featurette" }),
    ];
    expect(pickBestTrailer(videos)).toBe("teaser");
  });

  test("returns null when only non-trailer/teaser types exist", () => {
    const videos = [
      makeVideo({ key: "feat", type: "Featurette" }),
      makeVideo({ key: "clip", type: "Clip" }),
    ];
    expect(pickBestTrailer(videos)).toBeNull();
  });

  test("prefers English over other languages", () => {
    const videos = [
      makeVideo({ key: "french", iso_639_1: "fr", type: "Trailer" }),
      makeVideo({ key: "english", iso_639_1: "en", type: "Trailer" }),
    ];
    expect(pickBestTrailer(videos)).toBe("english");
  });

  test("sorts by newest published_at", () => {
    const videos = [
      makeVideo({
        key: "older",
        type: "Trailer",
        official: true,
        published_at: "2023-01-01T00:00:00.000Z",
      }),
      makeVideo({
        key: "newer",
        type: "Trailer",
        official: true,
        published_at: "2024-06-01T00:00:00.000Z",
      }),
    ];
    expect(pickBestTrailer(videos)).toBe("newer");
  });

  test("handles missing published_at", () => {
    const videos = [
      makeVideo({
        key: "no-date",
        type: "Trailer",
        official: true,
        published_at: undefined as unknown as string,
      }),
      makeVideo({
        key: "with-date",
        type: "Trailer",
        official: true,
        published_at: "2024-01-01T00:00:00.000Z",
      }),
    ];
    expect(pickBestTrailer(videos)).toBe("with-date");
  });
});

describe("extractMovieContentRating", () => {
  test("returns US certification", () => {
    const movie = {
      release_dates: {
        results: [
          {
            iso_3166_1: "US",
            release_dates: [{ certification: "PG-13", type: 3 }],
          },
        ],
      },
    } as unknown as TmdbMovieDetails;
    expect(extractMovieContentRating(movie)).toBe("PG-13");
  });

  test("returns first non-empty certification", () => {
    const movie = {
      release_dates: {
        results: [
          {
            iso_3166_1: "US",
            release_dates: [
              { certification: "", type: 1 },
              { certification: "R", type: 3 },
            ],
          },
        ],
      },
    } as unknown as TmdbMovieDetails;
    expect(extractMovieContentRating(movie)).toBe("R");
  });

  test("returns null when no US entry", () => {
    const movie = {
      release_dates: {
        results: [
          {
            iso_3166_1: "GB",
            release_dates: [{ certification: "15", type: 3 }],
          },
        ],
      },
    } as unknown as TmdbMovieDetails;
    expect(extractMovieContentRating(movie)).toBeNull();
  });

  test("returns null when release_dates is undefined", () => {
    const movie = {} as unknown as TmdbMovieDetails;
    expect(extractMovieContentRating(movie)).toBeNull();
  });

  test("returns null when all US certifications are empty", () => {
    const movie = {
      release_dates: {
        results: [
          {
            iso_3166_1: "US",
            release_dates: [
              { certification: "", type: 1 },
              { certification: "", type: 3 },
            ],
          },
        ],
      },
    } as unknown as TmdbMovieDetails;
    expect(extractMovieContentRating(movie)).toBeNull();
  });
});

describe("extractTvContentRating", () => {
  test("returns US rating", () => {
    const show = {
      content_ratings: {
        results: [{ iso_3166_1: "US", rating: "TV-MA" }],
      },
    } as unknown as TmdbTvDetails;
    expect(extractTvContentRating(show)).toBe("TV-MA");
  });

  test("returns null when no US entry", () => {
    const show = {
      content_ratings: {
        results: [{ iso_3166_1: "DE", rating: "16" }],
      },
    } as unknown as TmdbTvDetails;
    expect(extractTvContentRating(show)).toBeNull();
  });

  test("returns null when content_ratings is undefined", () => {
    const show = {} as unknown as TmdbTvDetails;
    expect(extractTvContentRating(show)).toBeNull();
  });

  test("returns null when US rating is empty", () => {
    const show = {
      content_ratings: {
        results: [{ iso_3166_1: "US", rating: "" }],
      },
    } as unknown as TmdbTvDetails;
    expect(extractTvContentRating(show)).toBeNull();
  });
});

// ─── ensureBrowseTitlesExist ────────────────────────────────────────

describe("ensureBrowseTitlesExist", () => {
  test("creates shell titles for new entries", () => {
    const result = ensureBrowseTitlesExist([
      { tmdbId: 100, type: "movie", title: "Movie A", posterPath: "/a.jpg" },
      { tmdbId: 200, type: "tv", title: "Show B", posterPath: "/b.jpg" },
    ]);

    expect(result.size).toBe(2);
    expect(result.get("100-movie")).toBeDefined();
    expect(result.get("200-tv")).toBeDefined();

    const allTitles = testDb.select().from(titles).all();
    expect(allTitles).toHaveLength(2);
    // Shell titles have no lastFetchedAt
    expect(allTitles[0].lastFetchedAt).toBeNull();
    expect(allTitles[1].lastFetchedAt).toBeNull();
  });

  test("returns existing titles without creating duplicates", () => {
    insertTitle({ id: "existing-1", tmdbId: 100, type: "movie", title: "Movie A" });

    const result = ensureBrowseTitlesExist([
      { tmdbId: 100, type: "movie", title: "Movie A", posterPath: "/a.jpg" },
    ]);

    expect(result.size).toBe(1);
    expect(result.get("100-movie")?.id).toBe("existing-1");

    const allTitles = testDb.select().from(titles).all();
    expect(allTitles).toHaveLength(1);
  });

  test("handles mix of existing and new titles", () => {
    insertTitle({ id: "existing-1", tmdbId: 100, type: "movie", title: "Movie A" });

    const result = ensureBrowseTitlesExist([
      { tmdbId: 100, type: "movie", title: "Movie A", posterPath: "/a.jpg" },
      { tmdbId: 200, type: "tv", title: "Show B", posterPath: "/b.jpg" },
    ]);

    expect(result.size).toBe(2);
    expect(result.get("100-movie")?.id).toBe("existing-1");
    expect(result.get("200-tv")).toBeDefined();

    const allTitles = testDb.select().from(titles).all();
    expect(allTitles).toHaveLength(2);
  });

  test("gives the stored name of fully fetched titles, so lists match their pages", () => {
    insertTitle({
      id: "fetched-1",
      tmdbId: 100,
      type: "movie",
      title: "Atrapada en las vacaciones",
    });
    testDb
      .update(titles)
      .set({ lastFetchedAt: new Date() })
      .where(eq(titles.id, "fetched-1"))
      .run();
    insertTitle({ id: "shell-1", tmdbId: 200, type: "movie", title: "Shell" });

    const result = ensureBrowseTitlesExist([
      { tmdbId: 100, type: "movie", title: "In a Holidaze", posterPath: null },
      { tmdbId: 200, type: "movie", title: "Shell", posterPath: null },
    ]);

    expect(result.get("100-movie")?.title).toBe("Atrapada en las vacaciones");
    expect(result.get("200-movie")?.title).toBeUndefined();
  });

  test("gives the stored poster of fully fetched titles, so a title has one poster", () => {
    insertTitle({ id: "fetched-1", tmdbId: 100, type: "movie", title: "La galerista" });
    testDb
      .update(titles)
      .set({ lastFetchedAt: new Date(), posterPath: "/page.jpg" })
      .where(eq(titles.id, "fetched-1"))
      .run();

    const result = ensureBrowseTitlesExist([
      { tmdbId: 100, type: "movie", title: "La galerista", posterPath: "/list.jpg" },
    ]);

    expect(result.get("100-movie")?.posterPath).toBe("/page.jpg");
  });

  test("returns empty map for empty input", () => {
    const result = ensureBrowseTitlesExist([]);
    expect(result.size).toBe(0);
  });
});

// ── applyEpisodeGroup ───────────────────────────────────────────────

describe("applyEpisodeGroup", () => {
  const ep = (episodeNumber: number) => ({
    id: `e${episodeNumber}`,
    episodeNumber,
    name: `Episode ${episodeNumber}`,
    overview: null,
    stillPath: null,
    stillThumbHash: null,
    airDate: null,
    runtimeMinutes: null,
  });
  const tmdbSeasons = [
    { id: "s1", seasonNumber: 1, name: "Season 1", episodes: [1, 2, 3, 4].map(ep) },
  ];

  test("splits TMDB's single season into the group's seasons, keeping episode IDs", () => {
    const result = applyEpisodeGroup("t1", tmdbSeasons, {
      id: "g1",
      name: "Seasons",
      seasons: [
        {
          name: "Part 2",
          order: 2,
          episodes: [
            [1, 3],
            [1, 4],
          ],
        },
        {
          name: "Part 1",
          order: 1,
          episodes: [
            [1, 1],
            [1, 2],
          ],
        },
      ],
    });
    expect(result.map((s) => s.name)).toEqual(["Part 1", "Part 2"]);
    expect(result[1].id).toBe("group:t1:2");
    expect(result[1].episodes.map((e) => [e.id, e.episodeNumber])).toEqual([
      ["e3", 1],
      ["e4", 2],
    ]);
  });

  test("newer episodes the group doesn't list join its last season", () => {
    const result = applyEpisodeGroup("t1", tmdbSeasons, {
      id: "g1",
      name: "Seasons",
      seasons: [
        {
          name: "Part 1",
          order: 1,
          episodes: [
            [1, 1],
            [1, 2],
          ],
        },
      ],
    });
    expect(result).toHaveLength(1);
    expect(result[0].episodes.map((e) => [e.id, e.episodeNumber])).toEqual([
      ["e1", 1],
      ["e2", 2],
      ["e3", 3],
      ["e4", 4],
    ]);
  });

  test("an older episode the group skipped joins the season it aired in, in date order", () => {
    const dated = [1, 2, 3, 4].map((n) => ({ ...ep(n), airDate: `2020-01-0${n}` }));
    const result = applyEpisodeGroup(
      "t1",
      [{ id: "s1", seasonNumber: 1, name: null, episodes: dated }],
      {
        id: "g1",
        name: "Seasons",
        seasons: [
          {
            name: "Part 1",
            order: 1,
            episodes: [
              [1, 1],
              [1, 3],
            ],
          },
          { name: "Part 2", order: 2, episodes: [[1, 4]] },
        ],
      },
    );
    expect(result.map((s) => s.name)).toEqual(["Part 1", "Part 2"]);
    expect(result[0].episodes.map((e) => [e.id, e.episodeNumber])).toEqual([
      ["e1", 1],
      ["e2", 2],
      ["e3", 3],
    ]);
  });

  test("falls back to TMDB seasons when the group matches nothing", () => {
    const result = applyEpisodeGroup("t1", tmdbSeasons, {
      id: "g1",
      name: "Empty",
      seasons: [{ name: "X", order: 1, episodes: [[9, 9]] }],
    });
    expect(result).toBe(tmdbSeasons);
  });
});

describe("episodeIdsForGroupSeason", () => {
  test("ignores regular season IDs", () => {
    expect(episodeIdsForGroupSeason("season-1")).toBeNull();
  });

  test("returns no episodes for an unknown title", () => {
    expect(episodeIdsForGroupSeason("group:missing:1")).toEqual([]);
  });
});

describe("pickTrailer by language and country", () => {
  const videos = [
    makeVideo({ key: "en", iso_639_1: "en", iso_3166_1: "US", type: "Trailer", official: true }),
    makeVideo({ key: "es-es", iso_639_1: "es", iso_3166_1: "ES", type: "Trailer", official: true }),
    makeVideo({ key: "es-mx", iso_639_1: "es", iso_3166_1: "MX", type: "Trailer", official: true }),
    makeVideo({ key: "ja", iso_639_1: "ja", iso_3166_1: "JP", type: "Trailer", official: true }),
  ];
  const peru = { language: "es", region: "PE" };

  test("Latin America gets the Latin American dub", () => {
    expect(pickTrailer(videos, peru)).toEqual({ key: "es-mx", language: "es" });
  });

  test("Spain gets Spain's dub", () => {
    expect(pickTrailer(videos, { language: "es", region: "ES" })?.key).toBe("es-es");
  });

  test("no Latin dub: the original version (subtitled), never Spain's dub first", () => {
    const noLatam = videos.filter((v) => v.key !== "es-mx");
    expect(pickTrailer(noLatam, { ...peru, originalLanguage: "ja" })).toEqual({
      key: "ja",
      language: "ja",
    });
    expect(pickTrailer(noLatam, { ...peru, originalLanguage: "en" })?.key).toBe("en");
    // Spain's dub is never picked for Latin America, unless the film is from Spain
    const spainOnly = videos.filter((v) => v.key === "es-es");
    expect(pickTrailer(spainOnly, { ...peru, originalLanguage: "en" })).toBeNull();
    expect(pickTrailer(spainOnly, { ...peru, originalLanguage: "es" })?.key).toBe("es-es");
  });

  test("English users get English", () => {
    expect(pickTrailer(videos, { language: "en", region: "US" })?.key).toBe("en");
  });

  test("the Latin dub beats a subtitled trailer, which beats the original", () => {
    const sub = makeVideo({
      key: "es-sub",
      name: "Tráiler oficial subtitulado",
      iso_639_1: "es",
      iso_3166_1: "MX",
      type: "Trailer",
      official: true,
    });
    expect(pickTrailer([...videos, sub], peru)?.key).toBe("es-mx");
    const noDub = [...videos.filter((v) => v.key !== "es-mx"), sub];
    expect(pickTrailer(noDub, { ...peru, originalLanguage: "en" })?.key).toBe("es-sub");
  });
});
