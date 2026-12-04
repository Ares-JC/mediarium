/** YouTube player options: subtitles on, in the given language (none when not needed). */
export function youtubeConfig(subtitles?: string | null) {
  return subtitles ? { cc_load_policy: 1, cc_lang_pref: subtitles, hl: subtitles } : {};
}

/**
 * Subtitles are offered when the trailer is in another language than the app (an English
 * trailer while using Mediarium in Spanish, because there was no dub).
 */
export function trailerSubtitles(trailerLanguage: string | null | undefined, appLocale: string) {
  const app = appLocale.split("-")[0]?.toLowerCase() ?? "en";
  if (!trailerLanguage || trailerLanguage === "und" || trailerLanguage === app) return null;
  return app;
}
