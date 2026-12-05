import { beforeEach, describe, expect, test } from "vitest";

import { titleExtras } from "@mediarium/db/schema";
import { clearAllTables, insertTitle, testDb } from "@mediarium/test/db";

import { getTitleExtras, mapTitleExtras } from "../src/title-extras";

describe("mapTitleExtras", () => {
  test("keeps YouTube trailers first, text-free pictures first, and both keyword shapes", () => {
    const extras = mapTitleExtras({
      tagline: "  Evil has had many names.  ",
      created_by: [
        { id: 1, name: "Patrick McKay", profile_path: "/p.jpg" },
        { id: 2, name: "" },
      ],
      networks: [{ id: 3, name: "Prime Video", logo_path: "/n.png" }],
      keywords: { results: [{ id: 10, name: "elves" }] },
      images: {
        backdrops: [
          { file_path: "/text.jpg", iso_639_1: "en", vote_average: 9 },
          { file_path: "/clean.jpg", iso_639_1: null, vote_average: 5 },
        ],
      },
      videos: {
        results: [
          { key: "clip", site: "YouTube", type: "Clip" },
          { key: "vimeo", site: "Vimeo", type: "Trailer" },
          { key: "trailer", site: "YouTube", type: "Trailer", official: true },
          { key: "bloopers", site: "YouTube", type: "Bloopers" },
        ],
      },
    });
    expect(extras.tagline).toBe("Evil has had many names.");
    expect(extras.creators).toEqual([{ tmdbId: 1, name: "Patrick McKay", profilePath: "/p.jpg" }]);
    expect(extras.networks[0]?.name).toBe("Prime Video");
    expect(extras.keywords).toEqual([{ id: 10, name: "elves" }]);
    expect(extras.images.map((i) => i.path)).toEqual(["/clean.jpg", "/text.jpg"]);
    expect(extras.videos.map((v) => v.key)).toEqual(["trailer", "clip"]);
    expect(mapTitleExtras({ keywords: { keywords: [{ id: 5, name: "heist" }] } }).keywords).toEqual(
      [{ id: 5, name: "heist" }],
    );
  });

  test("an empty answer gives empty lists", () => {
    expect(mapTitleExtras({})).toEqual({
      tagline: null,
      creators: [],
      networks: [],
      companies: [],
      keywords: [],
      images: [],
      videos: [],
      facts: {
        countries: [],
        languages: [],
        budget: null,
        revenue: null,
        seasons: null,
        episodes: null,
        lastAirDate: null,
        certifications: [],
        homepage: null,
        showType: null,
      },
    });
  });

  test("facts: countries, languages, money and seasons", () => {
    const { facts } = mapTitleExtras({
      production_countries: [{ iso_3166_1: "US", name: "United States" }],
      origin_country: ["US", "JP"],
      spoken_languages: [{ iso_639_1: "en" }],
      budget: 356000000,
      revenue: 0,
      number_of_seasons: 2,
    });
    expect(facts.countries).toEqual(["US", "JP"]);
    expect(facts.languages).toEqual(["en"]);
    expect(facts.budget).toBe(356000000);
    expect(facts.revenue).toBeNull();
    expect(facts.seasons).toBe(2);
  });

  test("facts: age ratings per country, official site and kind of show", () => {
    const { facts } = mapTitleExtras({
      homepage: "https://example.com",
      type: "Scripted",
      content_ratings: { results: [{ iso_3166_1: "US", rating: "TV-14" }] },
      release_dates: {
        results: [
          {
            iso_3166_1: "MX",
            release_dates: [
              { certification: "", type: 4 },
              { certification: "B", type: 3 },
            ],
          },
        ],
      },
    });
    expect(facts.certifications).toEqual([
      { region: "US", rating: "TV-14" },
      { region: "MX", rating: "B" },
    ]);
    expect(facts.homepage).toBe("https://example.com");
    expect(facts.showType).toBe("Scripted");
  });
});

describe("getTitleExtras", () => {
  beforeEach(() => clearAllTables());

  test("a recent saved copy is used without asking TMDB", async () => {
    insertTitle({ id: "m1", tmdbId: 1 });
    testDb
      .insert(titleExtras)
      .values({
        titleId: "m1",
        tagline: "Saved",
        creators: "[]",
        networks: "[]",
        companies: "[]",
        keywords: JSON.stringify([{ id: 1, name: "space" }]),
        images: "not json",
        videos: null,
        facts: JSON.stringify({ countries: ["US"], certifications: [] }),
        fetchedAt: new Date(),
      })
      .run();
    const extras = await getTitleExtras("m1");
    expect(extras.tagline).toBe("Saved");
    expect(extras.keywords).toEqual([{ id: 1, name: "space" }]);
    expect(extras.images).toEqual([]);
    expect(extras.videos).toEqual([]);
  });
});
