import {
  getAnimeTitleIdSet,
  getContinueWatchingFeed,
  getUserStats,
  getUpcomingFeed,
} from "@mediarium/core/discovery";
import { getFavorites } from "@mediarium/core/favorites";
import { getFilteredLibraryFeed, getLibraryGenresList } from "@mediarium/core/library";
import { getProfileOverview } from "@mediarium/core/profile";
import { getYearReview } from "@mediarium/core/year-review";
import { tmdbImageUrl } from "@mediarium/tmdb/image";

import { os } from "../context";
import { authed } from "../middleware";

export const list = os.library.list.use(authed).handler(({ input, context }) => {
  const result = getFilteredLibraryFeed(context.user.id, {
    search: input.search,
    statuses: input.statuses,
    type: input.type,
    genreId: input.genreId,
    ratingMin: input.ratingMin,
    ratingMax: input.ratingMax,
    yearMin: input.yearMin,
    yearMax: input.yearMax,
    contentRating: input.contentRating,
    onMyServices: input.onMyServices,
    anime: input.anime,
    sortBy: input.sortBy,
    sortDirection: input.sortDirection,
    page: input.page,
    limit: input.limit,
  });

  return {
    items: result.items.map((item) => ({
      id: item.titleId,
      tmdbId: item.tmdbId,
      type: item.type,
      title: item.title,
      posterPath: tmdbImageUrl(item.posterPath, "posters"),
      posterThumbHash: item.posterThumbHash ?? null,
      releaseDate: item.releaseDate ?? null,
      firstAirDate: item.firstAirDate ?? null,
      voteAverage: item.voteAverage,
      userStatus: item.userStatus,
      userRating: item.userRating,
    })),
    page: result.page,
    totalPages: result.totalPages,
    totalResults: result.totalResults,
  };
});

export const genres = os.library.genres.use(authed).handler(({ context }) => {
  return { genres: getLibraryGenresList(context.user.id) };
});

export const stats = os.library.stats.use(authed).handler(({ context }) => {
  const userStats = getUserStats(context.user.id);
  return { size: userStats.librarySize, completed: userStats.completed };
});

export const profile = os.library.profile.use(authed).handler(({ context }) => {
  const overview = getProfileOverview(context.user.id);
  return {
    ...overview,
    cover: overview.cover
      ? { ...overview.cover, backdropPath: tmdbImageUrl(overview.cover.backdropPath, "backdrops") }
      : null,
  };
});

export const favorites = os.library.favorites.use(authed).handler(({ context }) => ({
  items: getFavorites(context.user.id).map((item) => ({
    ...item,
    posterPath: tmdbImageUrl(item.posterPath, "posters"),
    favoritedAt: item.favoritedAt.toISOString(),
  })),
}));

export const yearReview = os.library.yearReview.use(authed).handler(({ input, context }) => {
  const review = getYearReview(context.user.id, input.year);
  const images = <T extends { posterPath: string | null; backdropPath: string | null }>(t: T) => ({
    ...t,
    posterPath: tmdbImageUrl(t.posterPath, "posters"),
    backdropPath: tmdbImageUrl(t.backdropPath, "backdrops"),
  });
  return {
    ...review,
    topSeries: review.topSeries.map(images),
    topMovies: review.topMovies.map(images),
    firstWatch: review.firstWatch ? images(review.firstWatch) : null,
  };
});

export const continueWatching = os.library.continueWatching.use(authed).handler(({ context }) => {
  const feed = getContinueWatchingFeed(context.user.id);
  const anime = getAnimeTitleIdSet(feed.map((item) => item.title.id));
  const items = feed.map((item) => ({
    title: {
      id: item.title.id,
      title: item.title.title,
      backdropPath: tmdbImageUrl(item.title.backdropPath, "backdrops"),
      backdropThumbHash: item.title.backdropThumbHash,
    },
    nextEpisode: item.nextEpisode
      ? {
          id: item.nextEpisode.id,
          seasonNumber: item.nextEpisode.seasonNumber,
          episodeNumber: item.nextEpisode.episodeNumber,
          name: item.nextEpisode.name,
          stillPath: tmdbImageUrl(item.nextEpisode.stillPath, "stills"),
          stillThumbHash: item.nextEpisode.stillThumbHash,
        }
      : null,
    totalEpisodes: item.totalEpisodes,
    watchedEpisodes: item.watchedEpisodes,
    titleType: item.title.type === "movie" ? ("movie" as const) : ("tv" as const),
    isAnime: anime.has(item.title.id),
    playback: item.playback
      ? {
          positionSeconds: item.playback.positionSeconds,
          durationSeconds: item.playback.durationSeconds,
        }
      : null,
  }));
  return { items };
});

export const upcoming = os.library.upcoming.use(authed).handler(({ input, context }) => {
  const result = getUpcomingFeed(context.user.id, {
    days: input.days,
    limit: input.limit,
    cursor: input.cursor,
    mediaType: input.mediaType,
    statusFilter: input.statusFilter,
    direction: input.direction,
  });
  const anime = getAnimeTitleIdSet([...new Set(result.items.map((item) => item.titleId))]);
  return {
    items: result.items.map((item) => ({
      ...item,
      isAnime: anime.has(item.titleId),
      posterPath: tmdbImageUrl(item.posterPath, "posters"),
      backdropPath: tmdbImageUrl(item.backdropPath, "backdrops"),
      streamingProvider: item.streamingProvider
        ? {
            ...item.streamingProvider,
            logoPath: tmdbImageUrl(item.streamingProvider.logoPath, "logos"),
          }
        : null,
    })),
    nextCursor: result.nextCursor,
  };
});
