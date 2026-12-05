import { eq } from "drizzle-orm";
import { beforeEach, describe, expect, test } from "vitest";

import { titles } from "@mediarium/db/schema";
import { clearAllTables, insertTitle, testDb } from "@mediarium/test/db";

import {
  describeYoutubeApiKey,
  isSubtitledName,
  latamSearchEnabled,
  normalize,
  scoreLatamTrailer,
  setYoutubeApiKey,
} from "../src/youtube-trailer";

const names = ["La Odisea", "The Odyssey"];
const result = (title: string, channelTitle: string) => ({ videoId: "x", title, channelTitle });

describe("isSubtitledName", () => {
  test("spots subtitled trailers", () => {
    expect(isSubtitledName("La Odisea | Tráiler Oficial Subtitulado")).toBe(true);
    expect(isSubtitledName("Dune - Trailer (Subs. Español)")).toBe(true);
    expect(isSubtitledName("La Odisea | Tráiler Oficial Doblado")).toBe(false);
  });
});

describe("scoreLatamTrailer", () => {
  test("official Latin channel with the dubbed trailer scores high", () => {
    expect(
      scoreLatamTrailer(
        result("La Odisea | Tráiler Oficial Doblado", "Universal Pictures México"),
        names,
      ),
    ).toBeGreaterThanOrEqual(8);
  });

  test("subtitled, Spain or reactions lose; another title doesn't count", () => {
    const official = scoreLatamTrailer(
      result("La Odisea | Tráiler Oficial Doblado", "Universal Pictures México"),
      names,
    );
    expect(
      scoreLatamTrailer(
        result("La Odisea - Tráiler subtitulado", "Universal Pictures México"),
        names,
      ),
    ).toBeLessThan(official);
    expect(scoreLatamTrailer(result("La Odisea reacción al tráiler", "Fan"), names)).toBeLessThan(
      4,
    );
    expect(
      scoreLatamTrailer(result("Gladiador 2 tráiler latino", "Paramount Pictures México"), names),
    ).toBe(-1);
  });

  test("normalize drops accents and punctuation", () => {
    expect(normalize("Sony Pictures México!")).toBe("sony pictures mexico");
  });
});

describe("YouTube key in Settings", () => {
  beforeEach(() => clearAllTables());

  test("saved key is described by its last 4 and resets non-Spanish trailers", () => {
    insertTitle({ id: "m1", tmdbId: 1 });
    insertTitle({ id: "m2", tmdbId: 2 });
    testDb
      .update(titles)
      .set({ trailerVideoKey: "a", trailerLanguage: "en" })
      .where(eq(titles.id, "m1"))
      .run();
    testDb
      .update(titles)
      .set({ trailerVideoKey: "b", trailerLanguage: "es" })
      .where(eq(titles.id, "m2"))
      .run();

    setYoutubeApiKey("  AIzaTestKey1234 ");
    expect(describeYoutubeApiKey()).toEqual({
      configured: true,
      source: "settings",
      last4: "1234",
    });
    expect(latamSearchEnabled()).toBe(true);
    const langs = testDb.select({ id: titles.id, l: titles.trailerLanguage }).from(titles).all();
    expect(langs.find((r) => r.id === "m1")?.l).toBeNull();
    expect(langs.find((r) => r.id === "m2")?.l).toBe("es");

    setYoutubeApiKey(null);
    expect(describeYoutubeApiKey().source).toBeNull();
    expect(latamSearchEnabled()).toBe(false);
  });
});
