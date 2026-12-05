import { describe, expect, test } from "vitest";

import { EMPTY_RATINGS, getTitleRatings, mapMdblistRatings } from "../src/ratings";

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
      imdbId: "tt1234567",
    });
  });

  test("an empty answer gives no scores", () => {
    expect(mapMdblistRatings({})).toEqual(EMPTY_RATINGS);
  });
});

describe("getTitleRatings", () => {
  test("without a key nothing is looked up", async () => {
    expect(await getTitleRatings("missing-title")).toEqual(EMPTY_RATINGS);
  });
});
