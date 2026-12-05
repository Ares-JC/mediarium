import { describe, expect, test } from "vitest";

import { matchSonarrToTmdb } from "../src/sonarr";

const tmdbEp = (seasonNumber: number, episodeNumber: number, airDate: string | null = null) => ({
  seasonNumber,
  episodeNumber,
  airDate,
});
const tvdbEp = (
  seasonNumber: number,
  episodeNumber: number,
  airDate?: string,
  absoluteEpisodeNumber?: number,
) => ({ seasonNumber, episodeNumber, airDate, absoluteEpisodeNumber });

/** Just the seasons and their TMDB episodes. */
const strip = (seasons: ReturnType<typeof matchSonarrToTmdb>) =>
  seasons.map(({ seasonNumber, episodes }) => ({ seasonNumber, episodes }));

describe("matchSonarrToTmdb", () => {
  test("splits TMDB's single season into TVDB's seasons, in order", () => {
    const tmdb = [1, 2, 3, 4].map((n) => tmdbEp(1, n));
    const tvdb = [tvdbEp(1, 1), tvdbEp(1, 2), tvdbEp(2, 1), tvdbEp(2, 2)];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([
      {
        seasonNumber: 1,
        episodes: [
          [1, 1],
          [1, 2],
        ],
      },
      {
        seasonNumber: 2,
        episodes: [
          [1, 3],
          [1, 4],
        ],
      },
    ]);
  });

  test("leaves specials out on both sides", () => {
    const tmdb = [tmdbEp(0, 1), tmdbEp(1, 1)];
    const tvdb = [tvdbEp(0, 1), tvdbEp(1, 1)];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([{ seasonNumber: 1, episodes: [[1, 1]] }]);
  });

  test("an episode only TMDB has doesn't shift the rest (matched by air date)", () => {
    const tmdb = [
      tmdbEp(1, 1, "2020-01-01"),
      tmdbEp(1, 2, "2020-01-08"),
      tmdbEp(1, 3, "2020-01-15"),
    ];
    const tvdb = [tvdbEp(1, 1, "2020-01-01"), tvdbEp(1, 2, "2020-01-15")];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([
      {
        seasonNumber: 1,
        episodes: [
          [1, 1],
          [1, 3],
        ],
      },
    ]);
  });

  test("an episode only TVDB has is skipped", () => {
    const tmdb = [tmdbEp(1, 1, "2020-01-01"), tmdbEp(1, 2, "2020-01-15")];
    const tvdb = [
      tvdbEp(1, 1, "2020-01-01"),
      tvdbEp(1, 2, "2020-01-08"),
      tvdbEp(1, 3, "2020-01-15"),
    ];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([
      {
        seasonNumber: 1,
        episodes: [
          [1, 1],
          [1, 2],
        ],
      },
    ]);
  });

  test("anime: pairs by absolute number, so specials and gaps don't shift episodes", () => {
    // TMDB: one long season of 5; TVDB: two seasons, numbered 1-3 and 1-2 (absolute 1-5)
    const tmdb = [1, 2, 3, 4, 5].map((n) => tmdbEp(1, n, `2020-01-0${n}`));
    const tvdb = [
      tvdbEp(1, 1, "2020-01-01", 1),
      tvdbEp(1, 2, "2020-01-02", 2),
      tvdbEp(1, 3, "2020-01-03", 3),
      tvdbEp(0, 1, "2020-01-03"),
      tvdbEp(2, 1, "2020-01-04", 4),
      tvdbEp(2, 2, "2020-01-05", 5),
    ];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([
      {
        seasonNumber: 1,
        episodes: [
          [1, 1],
          [1, 2],
          [1, 3],
        ],
      },
      {
        seasonNumber: 2,
        episodes: [
          [1, 4],
          [1, 5],
        ],
      },
    ]);
  });

  test("TVDB specials: by running number (an episode TMDB counts as regular) or by air date", () => {
    const tmdb = [
      tmdbEp(1, 1, "2020-01-01"),
      tmdbEp(1, 2, "2020-01-08"),
      tmdbEp(1, 3, "2020-01-15"),
      tmdbEp(0, 1, "2020-02-01"),
    ];
    const tvdb = [
      tvdbEp(1, 1, "2020-01-01", 1),
      tvdbEp(1, 2, "2020-01-15", 3),
      // TVDB lists absolute episode 2 as a special
      tvdbEp(0, 1, "2020-01-08", 2),
      tvdbEp(0, 2, "2020-02-01"),
      // A special TMDB doesn't have
      tvdbEp(0, 3, "2021-05-05"),
    ];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([
      {
        seasonNumber: 1,
        episodes: [
          [1, 1],
          [1, 3],
        ],
      },
      {
        seasonNumber: 0,
        episodes: [
          [1, 2],
          [0, 1],
        ],
      },
    ]);
  });

  test("lines up by position when both sites have the same episodes in order", () => {
    // TVDB: S1 = 1-2, special with running number 3, S2 = 4-5. TMDB: one season of 5.
    const tmdb = [1, 2, 3, 4, 5].map((n) => tmdbEp(1, n, `2020-01-0${n}`));
    const tvdb = [
      tvdbEp(1, 1, "2020-01-01", 1),
      tvdbEp(1, 2, "2020-01-02", 2),
      tvdbEp(0, 7, "2020-01-03", 3),
      tvdbEp(2, 1, "2020-01-04", 4),
      tvdbEp(2, 2, "2020-01-05", 5),
    ];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([
      {
        seasonNumber: 1,
        episodes: [
          [1, 1],
          [1, 2],
        ],
      },
      {
        seasonNumber: 2,
        episodes: [
          [1, 4],
          [1, 5],
        ],
      },
      { seasonNumber: 0, episodes: [[1, 3]] },
    ]);
  });

  test("an extra TMDB episode early on doesn't push later seasons out of place", () => {
    // TMDB has an extra episode (week 3) that TVDB doesn't count; dates are weekly
    const dates = [
      "2020-01-01",
      "2020-01-08",
      "2020-01-15",
      "2020-01-22",
      "2020-01-29",
      "2020-02-05",
      "2020-02-12",
    ];
    const tmdb = dates.map((d, i) => tmdbEp(1, i + 1, d));
    const tvdb = [
      tvdbEp(1, 1, dates[0], 1),
      tvdbEp(1, 2, dates[1], 2),
      tvdbEp(1, 3, dates[3], 3),
      tvdbEp(2, 1, dates[4], 4),
      tvdbEp(2, 2, dates[5], 5),
      tvdbEp(2, 3, dates[6], 6),
    ];
    expect(strip(matchSonarrToTmdb(tvdb, tmdb))).toEqual([
      {
        seasonNumber: 1,
        episodes: [
          [1, 1],
          [1, 2],
          [1, 4],
        ],
      },
      {
        seasonNumber: 2,
        episodes: [
          [1, 5],
          [1, 6],
          [1, 7],
        ],
      },
    ]);
  });

  test("keeps TVDB's episode numbers to translate TVDB numbering", () => {
    const tmdb = [1, 2, 3].map((n) => tmdbEp(1, n));
    const tvdb = [tvdbEp(1, 1), tvdbEp(2, 1), tvdbEp(2, 2)];
    expect(matchSonarrToTmdb(tvdb, tmdb)).toEqual([
      { seasonNumber: 1, episodes: [[1, 1]], tvdbEpisodes: [1] },
      {
        seasonNumber: 2,
        episodes: [
          [1, 2],
          [1, 3],
        ],
        tvdbEpisodes: [1, 2],
      },
    ]);
  });
});
