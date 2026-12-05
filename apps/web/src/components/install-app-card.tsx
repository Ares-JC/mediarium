import { Trans, useLingui } from "@lingui/react/macro";
import { IconDeviceMobile, IconDownload, IconShare2, IconX } from "@tabler/icons-react";
import { useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  isAppleMobile,
  isInstalledApp,
  promptInstall,
  useCanPromptInstall,
} from "@/lib/install-prompt";

const DISMISS_KEY = "mediarium:install-card:dismissed";

function readDismissed() {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * "Put Mediarium on your home screen": opens full screen with its own icon, like an app. Shows
 * the browser's install button when there is one, otherwise the steps for that phone. Hidden once
 * installed or closed with ×.
 */
export function InstallAppCard() {
  const { t } = useLingui();
  const canPrompt = useCanPromptInstall();
  const [dismissed, setDismissed] = useState(readDismissed);
  if (dismissed || isInstalledApp()) return null;

  const apple = isAppleMobile();
  // Android and computers only install pages opened with https (a domain), not http://qnap:7341
  const needsHttps = !window.isSecureContext && !apple;

  function dismiss() {
    setDismissed(true);
    try {
      localStorage.setItem(DISMISS_KEY, "1");
    } catch {
      // Hidden for this visit only
    }
  }

  async function install() {
    if (await promptInstall()) toast.success(t`Mediarium is on your home screen`);
  }

  return (
    <section className="border-border/60 bg-card/50 relative flex items-start gap-4 rounded-2xl border p-4 pe-11">
      <span className="bg-highlight/15 text-highlight flex size-11 shrink-0 items-center justify-center rounded-xl">
        <IconDeviceMobile aria-hidden={true} className="size-5.5" />
      </span>
      <div className="min-w-0 flex-1 space-y-1.5">
        <p className="font-medium">
          <Trans>Use Mediarium like an app</Trans>
        </p>
        <p className="text-muted-foreground text-sm leading-relaxed">
          {canPrompt ? (
            <Trans>
              Install it: it gets its own icon and opens full screen, without the browser bar.
            </Trans>
          ) : apple ? (
            <>
              {t`In Safari, tap Share`}{" "}
              <IconShare2 aria-hidden={true} className="inline size-4 align-text-bottom" />{" "}
              {t`and then “Add to Home Screen”.`}
            </>
          ) : needsHttps ? (
            <Trans>
              To install it, open Mediarium with its https address (your domain). Over http the
              browser only adds a shortcut.
            </Trans>
          ) : (
            <Trans>In your browser's menu (⋮), choose “Install app” or “Add to Home screen”.</Trans>
          )}
        </p>
        {canPrompt && (
          <Button size="sm" onClick={install} className="mt-1.5">
            <IconDownload aria-hidden={true} />
            {t`Install app`}
          </Button>
        )}
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label={t`Close`}
        className="text-muted-foreground hover:text-foreground absolute end-2 top-2 flex size-8 items-center justify-center rounded-full"
      >
        <IconX aria-hidden={true} className="size-4" />
      </button>
    </section>
  );
}
