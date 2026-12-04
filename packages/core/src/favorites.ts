import { addFavorite, listFavorites, removeFavorite } from "@mediarium/db/queries/favorites";

/** Mark or unmark a title as favorite (the heart on its page). */
export function setTitleFavorite(userId: string, titleId: string, favorite: boolean): void {
  if (favorite) addFavorite(userId, titleId, new Date());
  else removeFavorite(userId, titleId);
}

/** The user's favorite titles, newest first. */
export function getFavorites(userId: string) {
  return listFavorites(userId);
}
