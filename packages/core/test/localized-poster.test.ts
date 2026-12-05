import { describe, expect, test } from "vitest";

import { pickLocalizedPoster } from "@mediarium/tmdb/client";

describe("pickLocalizedPoster", () => {
  const posters = [
    { file_path: "/en.jpg", iso_639_1: "en", iso_3166_1: "US", vote_average: 6 },
    { file_path: "/es-es.jpg", iso_639_1: "es", iso_3166_1: "ES", vote_average: 5.5 },
    { file_path: "/es-mx.jpg", iso_639_1: "es", iso_3166_1: "MX", vote_average: 5.3 },
  ];

  test("Latin American Spanish gets the Mexican poster over the English main one", () => {
    expect(pickLocalizedPoster(posters, "/en.jpg", "es-MX")).toBe("/es-mx.jpg");
  });

  test("Spain gets Spain's poster", () => {
    expect(pickLocalizedPoster(posters, "/en.jpg", "es-ES")).toBe("/es-es.jpg");
  });

  test("keeps the main poster when it already is in the language, or when there's none", () => {
    expect(pickLocalizedPoster(posters, "/es-es.jpg", "es-MX")).toBe("/es-es.jpg");
    expect(pickLocalizedPoster([posters[0]], "/en.jpg", "es-MX")).toBe("/en.jpg");
    expect(pickLocalizedPoster(posters, "/en.jpg", "en-US")).toBe("/en.jpg");
  });
});
