/**
 * Generate a watch URL for a provider using its URL template.
 * Templates use {title} as a placeholder for the URL-encoded title name.
 */
export function generateProviderUrl(urlTemplate: string | null, titleName: string): string | null {
  if (!urlTemplate) return null;
  return urlTemplate.replace("{title}", encodeURIComponent(titleName));
}

const LATIN = /\p{Script=Latin}/u;

/**
 * What to type in a service's search box. Their catalogs (US storefronts, Crunchyroll…) know
 * titles in English and their search fails on punctuation such as "¡!" or ":", so
 * "Dragon Ball Z: ¡Devuélvanme a mi Gohan!" is searched as "Dragon Ball Z Dead Zone".
 * Spanish-language originals keep their own title.
 */
export function providerSearchName(title: {
  title: string;
  titleEn?: string | null;
  originalTitle?: string | null;
  originalLanguage?: string | null;
}): string {
  const original = title.originalTitle?.trim();
  const name =
    title.originalLanguage === "es" && original
      ? original
      : title.titleEn?.trim() ||
        (original && LATIN.test(original) && title.originalLanguage === "en" ? original : "") ||
        title.title;
  return name
    .replace(/[¡!¿?:;–—"“”«»()[\]]/g, " ")
    .replace(/\s+-\s+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
