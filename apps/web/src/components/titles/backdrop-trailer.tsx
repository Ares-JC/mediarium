import { useLingui } from "@lingui/react/macro";
import {
  IconBadgeCc,
  IconCheck,
  IconDots,
  IconExternalLink,
  IconMaximize,
  IconPlayerPauseFilled,
  IconPlayerPlay,
  IconPlayerPlayFilled,
  IconShare,
  IconVolume,
  IconVolumeOff,
} from "@tabler/icons-react";
import { useAtomValue } from "jotai";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { backdropTrailerAtom } from "@/lib/atoms/backdrop-trailer";
import { youtubeConfig } from "@/lib/youtube";
import type { ResolvedTitle } from "@mediarium/api/schemas";

import { FavoriteButton } from "./favorite-button";
import { VideoDialog } from "./trailer-dialog";

const YoutubeVideo = lazy(() => import("youtube-video-element/react"));

/** Wait this long after the page opens, so the trailer never slows the page down. */
const START_DELAY_MS = 2500;

type NetworkInfo = { type?: string; effectiveType?: string; saveData?: boolean };

/**
 * Whether a silent background trailer may play here. Never with "data saver" on, on mobile data
 * or with reduced motion. Computers (a mouse and a wide screen) play it unless the browser says
 * it's not on Wi-Fi or cable; browsers that don't say (Safari, Firefox) count as a computer at
 * home. Phones only when the browser confirms Wi-Fi (Chrome on Android); an iPhone can't tell, so
 * it never plays there.
 */
export function canPlayBackdropTrailer(): boolean {
  if (typeof window === "undefined") return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  const connection = (navigator as Navigator & { connection?: NetworkInfo }).connection;
  if (connection?.saveData) return false;
  if (connection?.effectiveType && connection.effectiveType !== "4g") return false;
  const computer = window.matchMedia("(min-width: 768px) and (pointer: fine)").matches;
  if (computer) return !connection?.type || ["wifi", "ethernet"].includes(connection.type);
  return connection?.type === "wifi";
}

type VideoElement = HTMLElement & {
  play?: () => Promise<void>;
  pause?: () => void;
  muted?: boolean;
};

type YoutubePlayer = {
  loadModule?: (name: string) => void;
  unloadModule?: (name: string) => void;
  getOption?: (module: string, option: string) => unknown;
  setOption?: (module: string, option: string, value: unknown) => void;
};

/**
 * Subtitles through YouTube's player: the track in that language if the video has one, else
 * another track translated by YouTube; null turns them off. Tried again shortly after, since the
 * list of tracks only exists once the captions module has loaded.
 */
function applyCaptions(
  video: HTMLElement | null,
  language: string | null,
  onMissing?: () => void,
): () => void {
  const timers: number[] = [];
  let done = false;
  const run = (last: boolean) => {
    if (done) return;
    const api = (video as (HTMLElement & { api?: YoutubePlayer }) | null)?.api;
    if (!api?.setOption) return;
    if (!language) {
      api.unloadModule?.("captions");
      done = true;
      return;
    }
    api.loadModule?.("captions");
    const tracks = (api.getOption?.("captions", "tracklist") ?? []) as { languageCode?: string }[];
    const own = tracks.find((tr) => tr.languageCode?.toLowerCase().startsWith(language));
    if (own?.languageCode) {
      api.setOption("captions", "track", { languageCode: own.languageCode });
      done = true;
    } else if (tracks[0]?.languageCode) {
      // No track in that language: YouTube translates another one
      api.setOption("captions", "track", {
        languageCode: tracks[0].languageCode,
        translationLanguage: { languageCode: language },
      });
      done = true;
    } else if (last) {
      onMissing?.();
    }
  };
  // The list of tracks only shows up once the captions module has loaded, so try a few times
  const delays = [0, 700, 1800, 3500];
  delays.forEach((delay, i) => {
    timers.push(window.setTimeout(() => run(i === delays.length - 1), delay));
  });
  return () => {
    done = true;
    timers.forEach((id) => window.clearTimeout(id));
  };
}

export interface TrailerState {
  /** The video has appeared (it played at least once). */
  shown: boolean;
  playing: boolean;
}

/**
 * The title's trailer playing behind the header, like streaming apps. It starts by itself (muted,
 * a few seconds after the page opens) only where allowed, or right away when the ▶ button asks
 * for it. It fades in once it's really playing, pauses while off screen, in a hidden tab or when
 * paused with the button, and can be turned off in Settings. The video streams from YouTube to
 * the browser: the server isn't involved.
 */
export function BackdropTrailer({
  videoKey,
  muted = true,
  paused = false,
  start = false,
  subtitles,
  captions = null,
  fit = "cover",
  onCaptionsMissing,
  onStateChange,
}: {
  videoKey: string;
  /** Sound off (default) or on, from the sound button. */
  muted?: boolean;
  /** Paused with the button. */
  paused?: boolean;
  /** Start now, even where it wouldn't start by itself (the user pressed ▶). */
  start?: boolean;
  /** Language for YouTube's subtitles when the trailer isn't in the app's language. */
  subtitles?: string | null;
  /** Subtitles chosen with the CC button ("es", "en"), or null for none. */
  captions?: string | null;
  /** "contain" shows the whole video (no zoom), so YouTube's subtitles at its bottom show. */
  fit?: "cover" | "contain";
  onCaptionsMissing?: () => void;
  onStateChange?: (state: TrailerState) => void;
}) {
  const enabled = useAtomValue(backdropTrailerAtom);
  const [mounted, setMounted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const [shown, setShown] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<VideoElement | null>(null);
  const missingRef = useRef(onCaptionsMissing);
  useEffect(() => {
    missingRef.current = onCaptionsMissing;
  }, [onCaptionsMissing]);
  const pausedRef = useRef(paused);
  const syncRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted, playing]);

  useEffect(() => {
    if (!shown) return;
    return applyCaptions(videoRef.current, captions, () => missingRef.current?.());
  }, [captions, shown]);

  useEffect(() => {
    pausedRef.current = paused;
    syncRef.current();
  }, [paused]);

  // By itself: after a short wait, only where allowed. Asked for: right away.
  useEffect(() => {
    if (start) {
      setMounted(true);
      return;
    }
    if (!enabled || !canPlayBackdropTrailer()) return;
    const timer = window.setTimeout(() => setMounted(true), START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [enabled, start]);

  useEffect(() => {
    onStateChange?.({ shown, playing });
  }, [shown, playing, onStateChange]);

  // Follow the video, and pause it while unseen
  useEffect(() => {
    const box = boxRef.current;
    if (!mounted || !box) return;
    let video: VideoElement | null = null;
    let onScreen = true;
    const sync = () => {
      if (!video) return;
      if (onScreen && document.visibilityState === "visible" && !pausedRef.current) {
        void video.play?.()?.catch(() => {});
      } else video.pause?.();
    };
    syncRef.current = sync;
    const onPlaying = () => {
      setPlaying(true);
      setShown(true);
    };
    const onStopped = () => setPlaying(false);
    // The video element appears once its code has loaded
    const find = window.setInterval(() => {
      video = box.querySelector("youtube-video");
      if (!video) return;
      videoRef.current = video;
      // Browsers only autoplay silent videos: make sure it's muted, then start it ourselves
      video.muted = true;
      video.setAttribute("muted", "");
      window.clearInterval(find);
      video.addEventListener("playing", onPlaying);
      video.addEventListener("pause", onStopped);
      video.addEventListener("ended", onStopped);
      video.addEventListener("error", onStopped);
      sync();
    }, 200);
    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      sync();
    });
    observer.observe(box);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.clearInterval(find);
      observer.disconnect();
      document.removeEventListener("visibilitychange", sync);
      syncRef.current = () => {};
      video?.removeEventListener("playing", onPlaying);
      video?.removeEventListener("pause", onStopped);
      video?.removeEventListener("ended", onStopped);
      video?.removeEventListener("error", onStopped);
    };
  }, [mounted]);

  if (!mounted || (!enabled && !start)) return null;
  return (
    <div
      ref={boxRef}
      aria-hidden={true}
      // Sized like "object-fit: cover" with container units, so the 16:9 video fills the header
      style={{ containerType: "size" }}
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
        shown ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Zoomed in a bit: most trailers are widescreen with black bars baked into the video,
          and this crops them away so the picture reaches the top bar */}
      <div
        className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 transition-[scale] duration-700 ${
          fit === "contain"
            ? "h-[min(56.25cqw,100cqh)] w-[min(100cqw,177.78cqh)] scale-100"
            : "h-[max(56.25cqw,100cqh)] w-[max(100cqw,177.78cqh)] scale-[1.34]"
        }`}
      >
        <Suspense>
          <YoutubeVideo
            src={`https://www.youtube-nocookie.com/watch?v=${videoKey}`}
            playsInline={true}
            // Media properties of the element (muted, autoplay, loop), its size, and YouTube's
            // own options (subtitles in the app's language when the trailer is in another one)
            {...({
              muted: true,
              autoplay: true,
              loop: true,
              style: { width: "100%", height: "100%" },
              config: youtubeConfig(subtitles),
            } as Record<string, unknown>)}
          />
        </Suspense>
      </div>
    </div>
  );
}

/**
 * Buttons over the trailer area, like Netflix: heart and "more" at the top right; play/pause,
 * sound and full screen in a row of round buttons at the bottom right. In cinema mode they fade
 * out after a moment (the trailer stays clean) and come back when the mouse moves.
 */
export function TrailerControls({
  title,
  videoKey,
  playing,
  shown,
  muted,
  onTogglePlay,
  onToggleMuted,
  visible,
  cinema = false,
  subtitles,
  captions = null,
  onCaptionsChange,
}: {
  title: ResolvedTitle;
  videoKey: string;
  /** The background trailer is playing right now. */
  playing: boolean;
  /** The background trailer has appeared (so sound makes sense). */
  shown: boolean;
  muted: boolean;
  onTogglePlay: () => void;
  onToggleMuted: () => void;
  visible: boolean;
  /** Cinema mode: nothing covers the video, so the buttons sit at its bottom edge. */
  cinema?: boolean;
  subtitles?: string | null;
  /** Subtitles of the background trailer, from the CC button. */
  captions?: string | null;
  onCaptionsChange?: (language: string | null) => void;
}) {
  const { t } = useLingui();
  const [fullTrailer, setFullTrailer] = useState(false);

  async function share() {
    const url = window.location.href.split("?")[0] ?? window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: title.title, url });
      else {
        await navigator.clipboard.writeText(url);
        toast.success(t`Link copied`);
      }
    } catch {
      // Closing the share sheet isn't an error
    }
  }

  const round =
    "flex size-11 items-center justify-center rounded-full bg-black/45 text-white ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-black/65";
  // Netflix-style: outlined circles
  const outlined =
    "flex size-11 items-center justify-center rounded-full border-2 border-white/85 bg-black/25 text-white backdrop-blur-sm transition-[background-color,transform] hover:bg-white/15 active:scale-95";
  // Clicks on the buttons shouldn't also switch cinema mode
  const stop = (e: React.SyntheticEvent) => e.stopPropagation();

  return (
    <div
      className={`pointer-events-none absolute inset-0 z-20 transition-opacity duration-500 ${
        visible ? "opacity-100" : "opacity-0"
      }`}
    >
      <div
        className="pointer-events-auto absolute end-4 top-4 flex gap-2.5 md:end-6 md:top-5"
        onClick={stop}
        onKeyDown={stop}
      >
        <FavoriteButton className={round} iconClassName="size-5" />
        <DropdownMenu modal={false}>
          <DropdownMenuTrigger
            render={<button type="button" aria-label={t`More options`} className={round} />}
          >
            <IconDots aria-hidden={true} className="size-5" />
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" sideOffset={8} className="w-60 p-1.5">
            <DropdownMenuItem onClick={share} className="flex h-11 items-center gap-3 px-3">
              <IconShare aria-hidden={true} className="text-primary size-4.5" />
              {t`Share`}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => setFullTrailer(true)}
              className="flex h-11 items-center gap-3 px-3"
            >
              <IconPlayerPlay aria-hidden={true} className="text-primary size-4.5" />
              {t`Watch trailer with sound`}
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() =>
                window.open(
                  `https://www.themoviedb.org/${title.type}/${title.tmdbId}`,
                  "_blank",
                  "noopener",
                )
              }
              className="flex h-11 items-center gap-3 px-3"
            >
              <IconExternalLink aria-hidden={true} className="text-primary size-4.5" />
              {t`Open in TMDB`}
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      <div
        className={`pointer-events-auto absolute end-4 flex gap-2.5 transition-[bottom] duration-700 md:end-6 ${
          cinema ? "bottom-6" : "bottom-40 md:bottom-52"
        }`}
        onClick={stop}
        onKeyDown={stop}
      >
        <button
          type="button"
          onClick={onTogglePlay}
          aria-label={playing ? t`Pause trailer` : t`Play trailer`}
          title={playing ? t`Pause trailer` : t`Play trailer`}
          className={outlined}
        >
          {playing ? (
            <IconPlayerPauseFilled aria-hidden={true} className="size-5" />
          ) : (
            <IconPlayerPlayFilled aria-hidden={true} className="size-5" />
          )}
        </button>
        {shown && (
          <button
            type="button"
            onClick={onToggleMuted}
            aria-pressed={!muted}
            aria-label={muted ? t`Turn sound on` : t`Turn sound off`}
            title={muted ? t`Turn sound on` : t`Turn sound off`}
            className={outlined}
          >
            {muted ? (
              <IconVolumeOff aria-hidden={true} className="size-5" />
            ) : (
              <IconVolume aria-hidden={true} className="size-5" />
            )}
          </button>
        )}
        {shown && onCaptionsChange && (
          <DropdownMenu modal={false}>
            <DropdownMenuTrigger
              render={
                <button
                  type="button"
                  aria-label={t`Subtitles`}
                  title={t`Subtitles`}
                  className={`${outlined} ${captions ? "bg-white/20" : ""}`}
                />
              }
            >
              <IconBadgeCc aria-hidden={true} className="size-5" />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" side="top" sideOffset={8} className="w-52 p-1.5">
              {[
                { value: "es", label: t`Spanish` },
                { value: "en", label: t`English` },
                { value: null, label: t`No subtitles` },
              ].map((option) => (
                <DropdownMenuItem
                  key={option.value ?? "off"}
                  onClick={() => onCaptionsChange(option.value)}
                  className="flex h-10 items-center gap-3 px-3"
                >
                  <IconCheck
                    aria-hidden={true}
                    className={`size-4 ${captions === option.value ? "text-primary" : "opacity-0"}`}
                  />
                  {option.label}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <button
          type="button"
          onClick={() => setFullTrailer(true)}
          aria-label={t`Watch trailer with sound`}
          title={t`Full screen`}
          className={outlined}
        >
          <IconMaximize aria-hidden={true} className="size-5" />
        </button>
      </div>

      <span onClick={stop} onKeyDown={stop} className="pointer-events-auto">
        <VideoDialog
          subtitles={subtitles}
          videoKey={fullTrailer ? videoKey : null}
          title={t`Trailer`}
          onClose={() => setFullTrailer(false)}
        />
      </span>
    </div>
  );
}
