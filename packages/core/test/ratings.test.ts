import { describe, expect, test } from "vitest";

import {
  EMPTY_RATINGS,
  getTitleRatings,
  mapMdblistRatings,
  pickAnilistScore,
} from "../src/ratings";

describe("mapMdblistRatings", () => {
  test("picks each site's score and the IMDb votes", () => {
    const ratings = mapMdblistRatings({
      ids: { imdb: "tt1234567" },
      ratings: [
        { source: "imdb", value: 7.1, score: 71, votes: 520000 },
        { source: "tomatoes", value: 79, score: 79 },
        { source: "popcorn", value: 78, score: 78 },
        { source: "metacritic", value: 0, score: null },
        { source: "letterboxd", value: 3.4, score: 68 },
      ],
    });
    expect(ratings).toEqual({
      imdb: 7.1,
      imdbVotes: 520000,
      tomatoes: 79,
      popcorn: 78,
      metacritic: null,
      letterboxd: 3.4,
      anilist: null,
      imdbId: "tt1234567",
    });
  });

  test("an empty answer gives no scores", () => {
    expect(mapMdblistRatings({})).toEqual(EMPTY_RATINGS);
  });
});

describe("pickAnilistScore", () => {
  const media = [
    { averageScore: 70, startDate: { year: 1997 } },
    { averageScore: 86, startDate: { year: 2023 } },
  ];

  test("takes the one from the title's year", () => {
    expect(pickAnilistScore(media, 2023)).toBe(86);
  });

  test("no match for the year gives nothing", () => {
    expect(pickAnilistScore(media, 2010)).toBeNull();
  });
});

describe("getTitleRatings", () => {
  test("an unknown title has no scores", async () => {
    expect(await getTitleRatings("missing-title")).toEqual(EMPTY_RATINGS);
  });
});
