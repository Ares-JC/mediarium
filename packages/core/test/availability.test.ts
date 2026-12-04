import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { titleAvailability, titles } from "@mediarium/db/schema";
import {
  clearAllTables,
  eq,
  insertPlatform,
  insertTitle,
  insertTitleAvailability,
  testDb,
} from "@mediarium/test/db";

const { getWatchProviders } = vi.hoisted(() => ({
  getWatchProviders: vi.fn<() => Promise<{ results: Record<string, unknown> }>>(async () => ({
    results: {},
  })),
}));

vi.mock("@mediarium/tmdb/client", () => ({
  getWatchProviders,
}));

import { refreshAvailability } from "../src/availability";

beforeEach(() => {
  clearAllTables();
  getWatchProviders.mockImplementation(async () => ({ results: {} }));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("refreshAvailability", () => {
  test("clears stale US offers when TMDB returns no US availability", async () => {
    insertTitle({ id: "movie-1", tmdbId: 101, type: "movie", title: "Movie" });
    const platformId = insertPlatform({ id: "p-1", tmdbProviderId: 8 });
    insertTitleAvailability("movie-1", platformId);

    await refreshAvailability("movie-1");

    const offers = testDb
      .select()
      .from(titleAvailability)
      .where(eq(titleAvailability.titleId, "movie-1"))
      .all();

    expect(offers).toHaveLength(0);
  });

  test("records availabilityCheckedAt even when TMDB has no providers", async () => {
    insertTitle({ id: "movie-2", tmdbId: 102, type: "movie", title: "Movie 2" });

    await refreshAvailability("movie-2");

    const row = testDb.select().from(titles).where(eq(titles.id, "movie-2")).get();
    expect(row?.availabilityCheckedAt).toBeInstanceOf(Date);
  });

  test("stores JustWatch's direct link for the matching service", async () => {
    insertTitle({ id: "movie-3", tmdbId: 103, type: "movie", title: "Movie 3" });
    getWatchProviders.mockImplementation(async () => ({
      results: {
        US: {
          flatrate: [{ provider_id: 283, provider_name: "Crunchyroll", display_priority: 1 }],
          buy: [{ provider_id: 2, provider_name: "Apple TV", display_priority: 2 }],
        },
      },
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({
          data: {
            popularTitles: {
              edges: [
                {
                  node: {
                    objectType: "MOVIE",
                    content: { externalIds: { tmdbId: "999" } },
                    offers: [],
                  },
                },
                {
                  node: {
                    objectType: "MOVIE",
                    content: { externalIds: { tmdbId: "103" } },
                    offers: [
                      {
                        monetizationType: "FLATRATE",
                        standardWebURL: "https://www.crunchyroll.com/watch/X",
                        package: { packageId: 283, clearName: "Crunchyroll" },
                      },
                    ],
                  },
                },
              ],
            },
          },
        }),
      ),
    );

    await refreshAvailability("movie-3");

    const rows = testDb
      .select()
      .from(titleAvailability)
      .where(eq(titleAvailability.titleId, "movie-3"))
      .all();
    expect(rows.find((r) => r.offerType === "flatrate")?.watchUrl).toBe(
      "https://www.crunchyroll.com/watch/X",
    );
    // No link for Apple TV: it keeps using the service's search page
    expect(rows.find((r) => r.offerType === "buy")?.watchUrl).toBeNull();
  });

  test("keeps the offers when JustWatch fails", async () => {
    insertTitle({ id: "movie-4", tmdbId: 104, type: "movie", title: "Movie 4" });
    getWatchProviders.mockImplementation(async () => ({
      results: {
        US: { flatrate: [{ provider_id: 8, provider_name: "Netflix", display_priority: 1 }] },
      },
    }));
    vi.stubGlobal(
      "fetch",
      vi.fn(async () => {
        throw new Error("offline");
      }),
    );

    await refreshAvailability("movie-4");

    const rows = testDb
      .select()
      .from(titleAvailability)
      .where(eq(titleAvailability.titleId, "movie-4"))
      .all();
    expect(rows).toHaveLength(1);
    expect(rows[0].watchUrl).toBeNull();
  });
});
