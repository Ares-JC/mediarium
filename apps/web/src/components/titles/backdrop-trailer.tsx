import { useLingui } from "@lingui/react/macro";
import {
  IconDots,
  IconExternalLink,
  IconHeart,
  IconHeartFilled,
  IconPlayerPlay,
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

import { useTitleUserInfo } from "./title-context";
import { VideoDialog } from "./trailer-dialog";
import { useTitleActions } from "./use-title-actions";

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

/**
 * The title's trailer playing muted behind the header, like streaming apps. It starts a few
 * seconds after the page opens, fades in once it's really playing, pauses while the header is
 * off screen or the tab is hidden, and can be turned off in Settings. The video streams from
 * YouTube to the browser: the server isn't involved.
 */
type VideoElement = HTMLElement & {
  play?: () => Promise<void>;
  pause?: () => void;
  muted?: boolean;
};

export function BackdropTrailer({
  videoKey,
  muted = true,
  subtitles,
  onPlayingChange,
}: {
  videoKey: string;
  /** Sound off (default) or on, from the sound button. */
  muted?: boolean;
  /** Language for YouTube's subtitles when the trailer isn't in the app's language. */
  subtitles?: string | null;
  onPlayingChange?: (playing: boolean) => void;
}) {
  const enabled = useAtomValue(backdropTrailerAtom);
  const [mounted, setMounted] = useState(false);
  const [playing, setPlaying] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<VideoElement | null>(null);

  useEffect(() => {
    if (videoRef.current) videoRef.current.muted = muted;
  }, [muted, playing]);

  // Start after a short wait, only where it's allowed
  useEffect(() => {
    if (!enabled || !canPlayBackdropTrailer()) return;
    const timer = window.setTimeout(() => setMounted(true), START_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [enabled]);

  useEffect(() => {
    onPlayingChange?.(mounted && playing && enabled);
  }, [mounted, playing, enabled, onPlayingChange]);

  // Follow the video, and pause it while unseen
  useEffect(() => {
    const box = boxRef.current;
    if (!mounted || !box) return;
    let video: VideoElement | null = null;
    let onScreen = true;
    const sync = () => {
      if (!video) return;
      if (onScreen && document.visibilityState === "visible") void video.play?.()?.catch(() => {});
      else video.pause?.();
    };
    const onPlaying = () => setPlaying(true);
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
      video?.removeEventListener("playing", onPlaying);
      video?.removeEventListener("pause", onStopped);
      video?.removeEventListener("ended", onStopped);
      video?.removeEventListener("error", onStopped);
    };
  }, [mounted]);

  if (!enabled || !mounted) return null;
  return (
    <div
      ref={boxRef}
      aria-hidden={true}
      // Sized like "object-fit: cover" with container units, so the 16:9 video fills the header
      style={{ containerType: "size" }}
      className={`pointer-events-none absolute inset-0 overflow-hidden transition-opacity duration-1000 ${
        playing ? "opacity-100" : "opacity-0"
      }`}
    >
      {/* Zoomed in a bit: most trailers are widescreen with black bars baked into the video,
          and this crops them away so the picture reaches the top bar */}
      <div className="absolute top-1/2 left-1/2 h-[max(56.25cqw,100cqh)] w-[max(100cqw,177.78cqh)] -translate-x-1/2 -translate-y-1/2 scale-[1.34]">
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
 * Buttons over the playing trailer: heart and "more" at the top right, sound at the bottom
 * right. They fade out in cinema mode after a moment (the trailer stays clean) and come back when
 * the mouse moves.
 */
export function TrailerControls({
  title,
  videoKey,
  muted,
  onToggleMuted,
  visible,
  cinema = false,
  subtitles,
}: {
  title: ResolvedTitle;
  videoKey: string;
  muted: boolean;
  onToggleMuted: () => void;
  visible: boolean;
  /** Cinema mode: nothing covers the video, so the sound button sits at its bottom corner. */
  cinema?: boolean;
  subtitles?: string | null;
}) {
  const { t } = useLingui();
  const { isFavorite } = useTitleUserInfo();
  const { handleFavorite } = useTitleActions();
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
        <button
          type="button"
          onClick={handleFavorite}
          aria-pressed={isFavorite}
          aria-label={isFavorite ? t`Remove from favorites` : t`Add to favorites`}
          className={round}
        >
          {isFavorite ? (
            <IconHeartFilled aria-hidden={true} className="size-5 text-rose-400" />
          ) : (
            <IconHeart aria-hidden={true} className="size-5" />
          )}
        </button>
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
      <button
        type="button"
        onClick={(e) => {
          stop(e);
          onToggleMuted();
        }}
        aria-pressed={!muted}
        aria-label={muted ? t`Turn sound on` : t`Turn sound off`}
        className={`${round} pointer-events-auto absolute end-4 transition-[bottom] duration-700 md:end-6 ${
          cinema ? "bottom-6" : "bottom-40 md:bottom-32"
        }`}
      >
        {muted ? (
          <IconVolumeOff aria-hidden={true} className="size-5" />
        ) : (
          <IconVolume aria-hidden={true} className="size-5" />
        )}
      </button>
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
