import { Trans, useLingui } from "@lingui/react/macro";
import { IconMovie } from "@tabler/icons-react";
import { useAtom } from "jotai";

import { Card, CardContent, CardDescription, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { backdropTrailerAtom } from "@/lib/atoms/backdrop-trailer";

/** Per-browser switch for the silent trailer behind a title's header. */
export function BackdropTrailerSection() {
  const { t } = useLingui();
  const [enabled, setEnabled] = useAtom(backdropTrailerAtom);
  return (
    <Card>
      <CardContent className="flex items-start gap-3">
        <div className="bg-primary/10 mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg">
          <IconMovie aria-hidden={true} className="text-primary size-4" />
        </div>
        <div className="min-w-0 flex-1">
          <CardTitle>
            <Trans>Background trailer</Trans>
          </CardTitle>
          <CardDescription>
            <Trans>
              Plays the trailer without sound behind a title's header. Only on computers connected
              to Wi-Fi or cable, never on mobile data or with data saver on. This browser only.
            </Trans>
          </CardDescription>
        </div>
        <Switch
          checked={enabled}
          onCheckedChange={(checked) => setEnabled(checked)}
          aria-label={t`Background trailer`}
        />
      </CardContent>
    </Card>
  );
}
