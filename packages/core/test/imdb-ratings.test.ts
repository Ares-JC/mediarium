import { describe, expect, test } from "vitest";

import { parseRatingLine } from "../src/imdb-ratings";

describe("parseRatingLine", () => {
  test("reads a title with enough votes", () => {
    expect(parseRatingLine("tt4154796\t8.4\t1300000")).toEqual({
      imdbId: "tt4154796",
      rating: 8.4,
      votes: 1300000,
    });
  });

  test("skips the header, few votes and broken lines", () => {
    expect(parseRatingLine("tconst\taverageRating\tnumVotes")).toBeNull();
    expect(parseRatingLine("tt0000001\t5.7\t12")).toBeNull();
    expect(parseRatingLine("tt0000002\tx\t5000")).toBeNull();
  });
});
