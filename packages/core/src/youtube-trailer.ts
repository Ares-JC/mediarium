import { YOUTUBE_API_KEY } from "@mediarium/config";
import { createLogger } from "@mediarium/logger";

const log = createLogger("youtube-trailer");

/**
 * Official Latin American channels of studios and streaming services (matched against the
 * channel's name, accents and case aside). Their trailers are the Latin American dub or the
 * original with Latin American subtitles.
 */
const LATAM_CHANNELS = [
  "sony pictures mexico",
  "sony pictures latinoamerica",
  "sony pictures entertainment latam",
  "warner bros pictures latinoamerica",
  "warner bros latinoamerica",
  "universal pictures mexico",
  "universal pictures latinoamerica",
  "paramount pictures mexico",
  "paramount pictures latinoamerica",
  "disney studios la",
  "disney studios latinoamerica",
  "marvel latinoamerica",
  "pixar latinoamerica",
  "20th century studios latinoamerica",
  "lionsgate latinoamerica",
  "diamond films latam",
  "diamond films mexico",
  "videocine",
  "corazon films",
  "netflix latinoamerica",
  "prime video latinoamerica",
  "prime video latam",
  "max latinoamerica",
  "hbo max latinoamerica",
  "disney+ latinoamerica",
  "star+ latinoamerica",
  "apple tv latinoamerica",
  "crunchyroll en espanol",
  "crunchyroll latinoamerica",
  "cinepolis",
  "cinemex",
];

/** Lowercase, no accents, no punctuation: "Sony Pictures México" → "sony pictures mexico". */
export function normalize(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9+ ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** A YouTube key is set: Latin trailers can be looked up. */
export function latamSearchEnabled(): boolean {
  return YOUTUBE_API_KEY !== "";
}

export interface YoutubeResult {
  videoId: string;
  title: string;
  channelTitle: string;
}

/**
 * Score a search result: an official Latin American channel, the title in its name, "doblado"
 * or "latino" in it. Subtitled versions, reactions, reviews and fan edits lose points. Below
 * the bar it isn't used.
 */
export function scoreLatamTrailer(result: YoutubeResult, titles: string[]): number {
  const name = normalize(result.title);
  const channel = normalize(result.channelTitle);
  const wanted = titles.map(normalize).filter((t) => t.length > 1);
  if (!wanted.some((t) => name.includes(t))) return -1;

  let score = 0;
  if (LATAM_CHANNELS.some((c) => channel.includes(c))) score += 5;
  if (/\b(doblad[oa]|latino|espanol latino|audio latino)\b/.test(name)) score += 3;
  if (/\b(trailer|trailer oficial|trailer final|avance)\b/.test(name)) score += 1;
  if (/\b(subtitulad[oa]|subs?|vose|castellano|espana)\b/.test(name)) score -= 4;
  if (/\b(reaccion|reaction|review|resena|fan made|fanmade|explicad[oa]|resumen|clip)\b/.test(name))
    score -= 6;
  return score;
}

/** Minimum score: an official channel, or "doblado/latino" plus "tráiler". */
const MIN_SCORE = 4;

/**
 * Looks for the Latin American trailer of a title on YouTube (one search, 100 units of the free
 * daily 10,000). Returns the video key, or null without a key, on errors or with no good match.
 */
export async function findLatamTrailer(opts: {
  title: string;
  originalTitle?: string | null;
  year?: string | null;
  type: "movie" | "tv";
}): Promise<string | null> {
  if (!YOUTUBE_API_KEY) return null;
  const query = [opts.title, opts.year, "tráiler oficial español latino", opts.type === "tv" ? "serie" : ""]
    .filter(Boolean)
    .join(" ");
  const params = new URLSearchParams({
    part: "snippet",
    type: "video",
    maxResults: "15",
    q: query,
    relevanceLanguage: "es",
    regionCode: "MX",
    key: YOUTUBE_API_KEY,
  });
  try {
    const res = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, {
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) {
      log.warn(`YouTube search failed (${res.status}) for "${opts.title}"`);
      return null;
    }
    const body = (await res.json()) as {
      items?: { id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string } }[];
    };
    const titles = [opts.title, opts.originalTitle ?? ""].filter(Boolean);
    const best = (body.items ?? [])
      .map((item) => ({
        videoId: item.id?.videoId ?? "",
        title: decodeEntities(item.snippet?.title ?? ""),
        channelTitle: item.snippet?.channelTitle ?? "",
      }))
      .filter((r) => r.videoId)
      .map((r) => ({ r, score: scoreLatamTrailer(r, titles) }))
      .sort((a, b) => b.score - a.score)[0];
    if (!best || best.score < MIN_SCORE) return null;
    log.debug(`Latin trailer for "${opts.title}": ${best.r.channelTitle} — ${best.r.title}`);
    return best.r.videoId;
  } catch (err) {
    log.warn(`YouTube search error for "${opts.title}":`, err);
    return null;
  }
}

/** YouTube titles come HTML-escaped ("&quot;", "&#39;"). */
function decodeEntities(text: string): string {
  return text
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}
