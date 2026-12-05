import { Trans, useLingui } from "@lingui/react/macro";
import {
  IconCalendarEvent,
  IconCircleCheck,
  IconCircleX,
  IconDeviceTv,
  IconLoader,
  IconMovie,
  IconRefresh,
  IconStarFilled,
} from "@tabler/icons-react";
import { type ReactNode, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { ExpandableText } from "@/components/expandable-text";
import { TmdbLogo } from "@/components/tmdb-logo";
import { splitTitle } from "@/lib/split-title";
import { thumbHashToUrl } from "@/lib/thumbhash";
import { trailerSubtitles } from "@/lib/youtube";
import type { ColorPalette, ResolvedTitle } from "@mediarium/api/schemas";
import { i18n } from "@mediarium/i18n";

import { BackdropTrailer, TrailerControls, type TrailerState } from "./backdrop-trailer";
import { GenreCollapse } from "./genre-collapse";

export function TitleHero({
  title,
  trailerVideoKey,
  actions,
  tagline,
  hideSynopsis = false,
  tabs,
  children,
}: {
  title: ResolvedTitle;
  trailerVideoKey?: string | null;
  actions: ReactNode;
  /** A line above the synopsis (the title's tagline). */
  tagline?: ReactNode;
  /** Leave the synopsis out of the header (it's shown in the Overview tab instead). */
  hideSynopsis?: boolean;
  /** Tab buttons, at the bottom of the details, level with the poster's bottom edge. */
  tabs?: ReactNode;
  children?: ReactNode;
}) {
  const { t } = useLingui();
  const dateStr = title.releaseDate ?? title.firstAirDate;
  const year = dateStr?.slice(0, 4);
  const palette = title.colorPalette;
  // Background trailer: playing, sound, and "cinema" mode (a click on it makes it taller and
  // brighter, pushing the details down; another click brings them back)
  const [trailer, setTrailer] = useState<TrailerState>({ shown: false, playing: false });
  const trailerPlaying = trailer.shown;
  // ▶ pressed where it doesn't start by itself (phone, data saver…), and the pause button
  const [startTrailer, setStartTrailer] = useState(false);
  const [paused, setPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [cinema, setCinema] = useState(false);
  const [controlsShown, setControlsShown] = useState(false);
  const hideTimer = useRef<number | null>(null);
  const showControls = () => {
    setControlsShown(true);
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
    // The buttons fade after a moment, leaving the trailer clean
    hideTimer.current = window.setTimeout(() => setControlsShown(false), 2500);
  };
  useEffect(() => () => {
    if (hideTimer.current) window.clearTimeout(hideTimer.current);
  }, []);
  useEffect(() => {
    if (!trailerPlaying) setCinema(false);
  }, [trailerPlaying]);
  const dim = cinema ? "opacity-25" : "opacity-100";
  // English trailer (no dub in the app's language): YouTube subtitles in the app's language
  const subtitles = trailerSubtitles(title.trailerLanguage, i18n.locale);
  // CC button: starts with the automatic choice, then whatever the user picks
  const [captions, setCaptions] = useState<string | null>(subtitles);
  // Only warn about a trailer without subtitles when the user asked for them
  const captionsPicked = useRef(false);

  // Computers: the poster's top lines up with the title and its bottom with the tab buttons.
  // The poster grows with the details (2:3, 200–300 px wide); when the details are shorter than
  // the smallest poster, a gap above the tabs brings them down to its bottom edge. Only
  // re-measured when the details change size.
  const detailsRef = useRef<HTMLDivElement>(null);
  const spacerRef = useRef(0);
  const [posterWidth, setPosterWidth] = useState<number | null>(null);
  const [tabsGap, setTabsGap] = useState(0);
  useEffect(() => {
    const el = detailsRef.current;
    if (!el) return;
    const wide = window.matchMedia("(min-width: 768px)");
    const observer = new ResizeObserver(([entry]) => {
      if (!wide.matches) {
        spacerRef.current = 0;
        setPosterWidth(null);
        setTabsGap(0);
        return;
      }
      // The details without the gap we added ourselves (so it can't feed back)
      const base = Math.round(entry.contentRect.height) - spacerRef.current;
      const width = Math.min(300, Math.max(200, Math.round((base * 2) / 3)));
      const gap = Math.max(0, Math.round(width * 1.5) - base);
      spacerRef.current = gap;
      setPosterWidth(width);
      setTabsGap(gap);
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <>
      {/* Backdrop hero */}
      {title.backdropPath && (
        <div
          onClick={
            trailerPlaying
              ? () => {
                  setCinema((c) => !c);
                  showControls();
                }
              : undefined
          }
          onMouseMove={trailerPlaying ? showControls : undefined}
          className={`group/backdrop relative -mt-6 mr-[calc(-50vw+50%)] ml-[calc(-50vw+50%)] overflow-hidden transition-[height] duration-700 ease-out ${
            cinema ? "h-[26rem] md:h-[38rem]" : "h-80 md:h-[24rem]"
          } ${trailerPlaying ? "cursor-pointer" : ""}`}
          style={
            title.backdropThumbHash
              ? {
                  backgroundImage: `url(${thumbHashToUrl(title.backdropThumbHash)})`,
                  backgroundSize: "cover",
                }
              : undefined
          }
        >
          <img
            src={title.backdropPath}
            alt=""
            loading="eager"
            decoding="async"
            className="absolute inset-0 h-full w-full object-cover"
          />
          {trailerVideoKey && (
            <BackdropTrailer
              videoKey={trailerVideoKey}
              muted={muted}
              subtitles={subtitles}
              paused={paused}
              start={startTrailer}
              captions={captions}
              fit={cinema && captions ? "contain" : "cover"}
              onCaptionsMissing={() => {
                if (captionsPicked.current) toast(t`This trailer has no subtitles`);
              }}
              onStateChange={setTrailer}
            />
          )}
          {/* Shades over the picture; lighter in cinema mode so the trailer shows in full color.
              A long soft fade at the bottom blends it into the page (no hard edge). */}
          <div
            className={`from-background via-background/70 to-background/30 absolute inset-0 bg-gradient-to-t transition-opacity duration-700 ${dim}`}
          />
          <div
            className={`from-background via-background/40 absolute inset-x-0 bottom-0 bg-gradient-to-t to-transparent transition-[height] duration-700 ${
              cinema && captions ? "h-10" : "h-2/5"
            }`}
          />
          <div
            className={`from-background/90 via-background/40 absolute inset-0 bg-gradient-to-r to-transparent transition-opacity duration-700 ${dim}`}
          />
          <div className="from-background/50 absolute inset-0 bg-gradient-to-b via-transparent to-transparent" />
          <div className={`bg-background/15 absolute inset-0 transition-opacity duration-700 ${dim}`} />
          {palette?.darkMuted && (
            <div
              className="absolute inset-0 opacity-40 mix-blend-multiply"
              style={{
                background: `radial-gradient(ellipse at 25% 85%, ${palette.darkMuted} 0%, transparent 65%)`,
              }}
            />
          )}
          {palette?.vibrant && (
            <div
              className="absolute inset-0 opacity-[0.08]"
              style={{
                background: `radial-gradient(ellipse at 50% 70%, ${palette.vibrant} 0%, transparent 55%)`,
              }}
            />
          )}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.03]"
            style={{
              backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)'/%3E%3C/svg%3E")`,
            }}
          />
          {/* Netflix-style buttons: play/pause, sound and full screen at the bottom right;
              heart and more at the top right */}
          {trailerVideoKey && (
            <TrailerControls
              title={title}
              videoKey={trailerVideoKey}
              playing={trailer.playing}
              shown={trailer.shown}
              muted={muted}
              onTogglePlay={() => {
                if (!trailer.shown && !startTrailer) {
                  setStartTrailer(true);
                  setPaused(false);
                } else setPaused(trailer.playing);
              }}
              onToggleMuted={() => setMuted((m) => !m)}
              visible={controlsShown || !cinema}
              cinema={cinema}
              subtitles={subtitles}
              captions={captions}
              onCaptionsChange={(language) => {
                captionsPicked.current = true;
                setCaptions(language);
                // Subtitles sit at the bottom of the video: open it in full so they can be read
                if (language) {
                  setCinema(true);
                  showControls();
                }
              }}
            />
          )}
        </div>
      )}

      {/* Ambient glow orbs */}
      <AmbientGlow palette={palette} />

      {/* Title header. Phones: poster and title side by side over the backdrop, then the
          buttons, then the synopsis (like the mobile app). Desktop: poster on the left, details
          on the right. */}
      <div
        className={`flex flex-col gap-5 transition-[margin] duration-700 ease-out md:flex-row md:gap-8 ${
          // Cinema mode: the details move below the video, which is then seen whole
          title.backdropPath
            ? `relative z-10 ${cinema ? "mt-4 md:mt-6" : "-mt-36 md:-mt-48"}`
            : ""
        }`}
      >
        <div className="flex items-end gap-4 md:block md:shrink-0 md:self-start">
          {title.posterPath && (
            <div className="shrink-0">
              <div
                className="ring-foreground/5 overflow-hidden rounded-xl shadow-2xl ring-1 transition-shadow duration-500 md:rounded-2xl"
                style={{
                  boxShadow: palette?.darkVibrant
                    ? `0 25px 60px -12px ${palette.darkVibrant}50, 0 12px 28px -8px rgba(0,0,0,0.5)`
                    : "0 25px 50px -12px rgba(0,0,0,0.5)",
                  ...(title.posterThumbHash
                    ? {
                        backgroundImage: `url(${thumbHashToUrl(title.posterThumbHash)})`,
                        backgroundSize: "cover",
                      }
                    : {}),
                }}
              >
                <img
                  src={title.posterPath}
                  alt={title.title}
                  width={220}
                  height={330}
                  loading="eager"
                  decoding="async"
                  className="aspect-[2/3] w-[112px] object-cover md:w-[var(--poster-w,220px)]"
                  style={
                    posterWidth
                      ? ({ "--poster-w": `${posterWidth}px` } as React.CSSProperties)
                      : undefined
                  }
                />
              </div>
            </div>
          )}
          <div className="min-w-0 flex-1 pb-1 md:hidden">
            <div className="space-y-1.5">
              <TitleHeading title={title.title} englishTitle={title.titleEn} />
              {/* Desktop: single row with dot separators */}
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm md:gap-x-5 md:text-base">
                <div className="bg-primary text-primary-foreground md:bg-primary/10 md:text-primary inline-flex cursor-default items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium md:rounded md:px-1.5">
                  {title.type === "movie" ? (
                    <>
                      <IconMovie aria-hidden className="size-3.5 translate-y-[-0.5px]" />
                      <span className="hidden md:inline">
                        <Trans>Movie</Trans>
                      </span>
                    </>
                  ) : (
                    <>
                      <IconDeviceTv aria-hidden className="size-3.5 translate-y-[-0.5px]" />
                      <span className="hidden md:inline">
                        <Trans>TV</Trans>
                      </span>
                    </>
                  )}
                </div>
                {title.contentRating && (
                  <div className="border-muted-foreground/50 inline-flex border px-1.5 text-sm font-medium">
                    {title.contentRating}
                  </div>
                )}
                {year && <span>{year}</span>}
                {title.genres.length > 0 && <GenreCollapse genres={title.genres} />}
                {title.voteAverage != null && title.voteAverage > 0 && (
                  <span className="text-primary inline-flex items-center gap-1">
                    <IconStarFilled className="size-3.5 translate-y-[-0.5px]" />
                    {title.voteAverage.toFixed(1)}
                  </span>
                )}
                {title.status &&
                  !(title.type === "movie" && title.status === "Released") &&
                  !(title.type === "tv" && title.status === "Returning Series") && (
                    <span className="inline-flex items-center gap-1">
                      <StatusIcon status={title.status} />
                      {title.status}
                    </span>
                  )}
                <a
                  href={`https://www.themoviedb.org/${title.type === "movie" ? "movie" : "tv"}/${title.tmdbId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t`View on TMDB`}
                  className="inline-flex items-center opacity-70 transition-opacity hover:opacity-40"
                >
                  <TmdbLogo className="h-2.5 w-auto" />
                </a>
              </div>
            </div>
          </div>
        </div>

        <div ref={detailsRef} className="flex flex-1 flex-col gap-5 md:self-start">
          <div className="hidden md:block">
            <div className="space-y-1.5">
              <TitleHeading title={title.title} englishTitle={title.titleEn} />
              {/* Desktop: single row with dot separators */}
              <div className="text-muted-foreground flex flex-wrap items-center gap-x-3.5 gap-y-2 text-sm md:gap-x-5 md:text-base">
                <div className="bg-primary text-primary-foreground md:bg-primary/10 md:text-primary inline-flex cursor-default items-center justify-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium md:rounded md:px-1.5">
                  {title.type === "movie" ? (
                    <>
                      <IconMovie aria-hidden className="size-3.5 translate-y-[-0.5px]" />
                      <span className="hidden md:inline">
                        <Trans>Movie</Trans>
                      </span>
                    </>
                  ) : (
                    <>
                      <IconDeviceTv aria-hidden className="size-3.5 translate-y-[-0.5px]" />
                      <span className="hidden md:inline">
                        <Trans>TV</Trans>
                      </span>
                    </>
                  )}
                </div>
                {title.contentRating && (
                  <div className="border-muted-foreground/50 inline-flex border px-1.5 text-sm font-medium">
                    {title.contentRating}
                  </div>
                )}
                {year && <span>{year}</span>}
                {title.genres.length > 0 && <GenreCollapse genres={title.genres} />}
                {title.voteAverage != null && title.voteAverage > 0 && (
                  <span className="text-primary inline-flex items-center gap-1">
                    <IconStarFilled className="size-3.5 translate-y-[-0.5px]" />
                    {title.voteAverage.toFixed(1)}
                  </span>
                )}
                {title.status &&
                  !(title.type === "movie" && title.status === "Released") &&
                  !(title.type === "tv" && title.status === "Returning Series") && (
                    <span className="inline-flex items-center gap-1">
                      <StatusIcon status={title.status} />
                      {title.status}
                    </span>
                  )}
                <a
                  href={`https://www.themoviedb.org/${title.type === "movie" ? "movie" : "tv"}/${title.tmdbId}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={t`View on TMDB`}
                  className="inline-flex items-center opacity-70 transition-opacity hover:opacity-40"
                >
                  <TmdbLogo className="h-2.5 w-auto" />
                </a>
              </div>
            </div>
          </div>

          {!hideSynopsis && (title.overview || tagline) && (
            <div className="order-2 space-y-2 md:order-none">
              {tagline}
              {title.overview && <ExpandableText text={title.overview} />}
            </div>
          )}

          {actions}

          {children && <div className="order-3 md:order-none">{children}</div>}

          {tabs && (
            <div
              className="order-4 md:order-none"
              style={tabsGap > 0 ? { marginTop: tabsGap } : undefined}
            >
              {tabs}
            </div>
          )}
        </div>
      </div>
    </>
  );
}

const statusIcons: Record<string, React.ReactNode> = {
  Ended: <IconCircleCheck className="size-3.5" />,
  Canceled: <IconCircleX className="size-3.5" />,
  "Returning Series": <IconRefresh className="size-3.5" />,
  "In Production": <IconLoader className="size-3.5" />,
  "Post Production": <IconLoader className="size-3.5" />,
  Planned: <IconCalendarEvent className="size-3.5" />,
  Pilot: <IconCalendarEvent className="size-3.5" />,
  Rumored: <IconCalendarEvent className="size-3.5" />,
};

function StatusIcon({ status }: { status: string }) {
  return statusIcons[status] ?? null;
}

function AmbientGlow({ palette }: { palette: ColorPalette | null }) {
  if (!palette) return null;

  const glowColor = palette.vibrant ?? palette.darkMuted ?? palette.muted;

  return (
    <>
      {/* Mobile: single full-bleed color wash that flows from the backdrop edge-to-edge */}
      {glowColor && (
        <div
          className="pointer-events-none absolute top-0 right-[calc(-50dvw+50%)] left-[calc(-50dvw+50%)] -z-10 h-[600px] md:hidden"
          style={{
            background: `radial-gradient(ellipse 100% 60% at 50% 0%, ${glowColor}18 0%, transparent 70%)`,
          }}
        />
      )}

      {/* Desktop: multi-orb ambient glow with room to breathe */}
      <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 hidden h-[800px] md:block">
        {palette.vibrant && (
          <div
            className="absolute top-16 -left-32 h-[500px] w-[500px] rounded-full opacity-[0.07] blur-[120px]"
            style={{ background: palette.vibrant }}
          />
        )}
        {palette.darkMuted && (
          <div
            className="absolute top-48 -right-24 h-[400px] w-[600px] rounded-full opacity-[0.05] blur-[140px]"
            style={{ background: palette.darkMuted }}
          />
        )}
        {palette.muted && (
          <div
            className="absolute top-[500px] left-1/3 h-[300px] w-[400px] rounded-full opacity-[0.04] blur-[100px]"
            style={{ background: palette.muted }}
          />
        )}
      </div>
    </>
  );
}

/**
 * The title, or for long ones the saga small in gold on top and the part's own name big:
 * "DEMON SLAYER: KIMETSU NO YAIBA" / "Castillo infinito".
 */
function TitleHeading({ title, englishTitle }: { title: string; englishTitle?: string | null }) {
  const split = splitTitle(title, englishTitle);
  return (
    <h1 className="font-display pb-2 text-[1.625rem] leading-tight tracking-tight text-balance md:pb-4 md:text-6xl md:leading-[1.08]">
      {split ? (
        <>
          <span className="text-primary mb-1.5 block font-sans text-sm leading-snug font-semibold tracking-[0.12em] uppercase md:mb-3 md:text-xl">
            {split.franchise}
          </span>
          <span className="block">{split.subtitle}</span>
        </>
      ) : (
        title
      )}
    </h1>
  );
}
