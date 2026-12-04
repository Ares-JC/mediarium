import { useLingui } from "@lingui/react/macro";
import { IconPlayerPlayFilled } from "@tabler/icons-react";
import { lazy, Suspense, useState } from "react";

import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { youtubeConfig } from "@/lib/youtube";

const YoutubeVideo = lazy(() => import("youtube-video-element/react"));
const MediaThemeSutro = lazy(() => import("@player.style/sutro/react"));

export function TrailerDialog({
  videoKey,
  variant = "badge",
  subtitles,
}: {
  videoKey: string;
  variant?: "badge" | "backdrop";
  /** Subtitle language when the trailer isn't in the app's language. */
  subtitles?: string | null;
}) {
  const { t } = useLingui();
  const [open, setOpen] = useState(false);

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {variant === "backdrop" ? (
        <button
          type="button"
          aria-label={t`Play trailer`}
          onClick={() => setOpen(true)}
          className="group flex size-12 items-center justify-center rounded-full bg-white/10 ring-1 ring-white/20 backdrop-blur-md transition-[transform,background-color,box-shadow] duration-300 hover:scale-105 hover:bg-white/20 hover:ring-white/30 active:scale-100 sm:size-16"
        >
          <IconPlayerPlayFilled className="size-6 text-white drop-shadow-lg sm:size-8" />
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="border-border/50 text-muted-foreground hover:border-border hover:text-foreground inline-flex h-5 items-center gap-1 rounded border px-2 text-xs transition-colors"
        >
          <IconPlayerPlayFilled aria-hidden={true} className="h-2.5 w-2.5" />
          {t`Trailer`}
        </button>
      )}
      <DialogContent className="overflow-hidden border-white/10 bg-black p-0 sm:max-w-4xl">
        <DialogTitle className="sr-only">{t`Trailer`}</DialogTitle>
        <div className="aspect-video w-full">
          <Suspense>
            <MediaThemeSutro
              style={
                {
                  width: "100%",
                  height: "100%",
                } as React.CSSProperties
              }
            >
              <YoutubeVideo
                slot="media"
                src={`https://www.youtube-nocookie.com/watch?v=${videoKey}`}
                playsInline
                crossOrigin="anonymous"
                {...({ config: youtubeConfig(subtitles) } as Record<string, unknown>)}
              />
            </MediaThemeSutro>
          </Suspense>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** A YouTube video in a window, opened from outside (the Videos row of the Overview tab). */
export function VideoDialog({
  videoKey,
  title,
  onClose,
  subtitles,
}: {
  videoKey: string | null;
  title: string;
  onClose: () => void;
  subtitles?: string | null;
}) {
  return (
    <Dialog open={videoKey != null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="overflow-hidden border-white/10 bg-black p-0 sm:max-w-5xl">
        <DialogTitle className="sr-only">{title}</DialogTitle>
        <div className="aspect-video w-full">
          {videoKey && (
            <Suspense>
              <MediaThemeSutro style={{ width: "100%", height: "100%" } as React.CSSProperties}>
                <YoutubeVideo
                  slot="media"
                  src={`https://www.youtube-nocookie.com/watch?v=${videoKey}`}
                  playsInline
                  crossOrigin="anonymous"
                  {...({ config: youtubeConfig(subtitles) } as Record<string, unknown>)}
                />
              </MediaThemeSutro>
            </Suspense>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
