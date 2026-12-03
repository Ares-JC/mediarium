import { useLingui } from "@lingui/react/macro";

/**
 * TMDB leaves some TV genre names in English even when asked for Spanish ("Action & Adventure",
 * "Kids"…). Gives every genre a name in the app's language, by its TMDB ID.
 */
export function useGenreName() {
  const { t } = useLingui();
  const names: Record<number, string> = {
    10759: t`Action & Adventure`,
    10762: t`Kids`,
    10763: t`News`,
    10764: t`Reality`,
    10765: t`Sci-Fi & Fantasy`,
    10766: t`Soap`,
    10767: t`Talk`,
    10768: t`War & Politics`,
  };
  return (genre: { id: number; name: string }) => names[genre.id] ?? genre.name;
}
