import { Trans, useLingui } from "@lingui/react/macro";
import { IconHeart, IconHeartFilled } from "@tabler/icons-react";
import { useState } from "react";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

import { useTitleUserInfo } from "./title-context";
import { useTitleActions } from "./use-title-actions";

/**
 * The heart. Adding is one click, with a spinner while it saves. Removing asks first,
 * like taking a title out of the library, so a stray click doesn't undo a favorite.
 */
export function FavoriteButton({
  className,
  activeClassName = "",
  idleClassName = "",
  iconClassName = "size-4.5",
}: {
  className: string;
  activeClassName?: string;
  idleClassName?: string;
  iconClassName?: string;
}) {
  const { t } = useLingui();
  const { isFavorite } = useTitleUserInfo();
  const { handleFavorite } = useTitleActions();
  const [pending, setPending] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);

  async function toggle() {
    if (pending) return;
    setPending(true);
    try {
      // Saving takes a blink; the ring stays a moment so the click is clearly felt
      await Promise.all([handleFavorite(), new Promise((r) => setTimeout(r, 650))]);
    } finally {
      setPending(false);
    }
  }

  const label = isFavorite ? t`Remove from favorites` : t`Add to favorites`;

  return (
    <>
      <button
        type="button"
        onClick={() => (isFavorite ? setConfirmOpen(true) : void toggle())}
        disabled={pending}
        aria-busy={pending}
        aria-pressed={isFavorite}
        aria-label={label}
        title={label}
        className={`${className} ${isFavorite ? activeClassName : idleClassName} disabled:cursor-wait`}
      >
        {pending ? (
          <span
            aria-hidden={true}
            className={`${iconClassName} animate-spin rounded-full border-2 border-rose-400 border-t-transparent`}
          />
        ) : isFavorite ? (
          <IconHeartFilled
            aria-hidden={true}
            className={`${iconClassName} animate-in zoom-in-50 text-rose-400 duration-300`}
          />
        ) : (
          <IconHeart aria-hidden={true} className={iconClassName} />
        )}
      </button>

      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              <Trans>Remove from favorites?</Trans>
            </AlertDialogTitle>
            <AlertDialogDescription>
              <Trans>
                It will no longer show up among the favorites on your profile. It stays in your
                library.
              </Trans>
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>
              <Trans>Cancel</Trans>
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                setConfirmOpen(false);
                void toggle();
              }}
            >
              <Trans>Remove</Trans>
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
