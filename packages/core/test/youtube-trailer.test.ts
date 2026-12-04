import { describe, expect, test } from "vitest";

import { normalize, scoreLatamTrailer } from "../src/youtube-trailer";

const titles = ["La Odisea", "The Odyssey"];
const result = (title: string, channelTitle: string) => ({ videoId: "x", title, channelTitle });

describe("scoreLatamTrailer", () => {
  test("official Latin channel with the dubbed trailer scores high", () => {
    expect(
      scoreLatamTrailer(result("La Odisea | Tráiler Oficial Doblado", "Universal Pictures México"), titles),
    ).toBeGreaterThanOrEqual(8);
  });

  test("subtitled, Spain or reactions lose; another title doesn't count", () => {
    const official = scoreLatamTrailer(
      result("La Odisea | Tráiler Oficial Doblado", "Universal Pictures México"),
      titles,
    );
    expect(
      scoreLatamTrailer(result("La Odisea - Tráiler subtitulado", "Universal Pictures México"), titles),
    ).toBeLessThan(official);
    expect(scoreLatamTrailer(result("La Odisea reacción al tráiler", "Fan"), titles)).toBeLessThan(4);
    expect(scoreLatamTrailer(result("Gladiador 2 tráiler latino", "Paramount Pictures México"), titles)).toBe(-1);
  });

  test("normalize drops accents and punctuation", () => {
    expect(normalize("Sony Pictures México!")).toBe("sony pictures mexico");
  });
});
