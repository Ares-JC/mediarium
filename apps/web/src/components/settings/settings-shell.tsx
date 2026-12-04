import { Trans } from "@lingui/react/macro";
import { IconLogout, IconSettings } from "@tabler/icons-react";
import { useNavigate } from "@tanstack/react-router";
import { motion } from "motion/react";
import { Children, type ReactNode } from "react";

import { Button } from "@/components/ui/button";
import { useResetUserState } from "@/hooks/use-reset-user-state";
import { signOut } from "@/lib/auth/client";

const sectionVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 200, damping: 24 },
  },
};

export function SettingsShell({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const navigate = useNavigate();
  const resetUserState = useResetUserState();
  return (
    <motion.div
      className="mx-auto max-w-2xl space-y-8"
      initial="hidden"
      animate="visible"
      variants={{
        hidden: {},
        visible: { transition: { staggerChildren: 0.15 } },
      }}
    >
      <motion.div variants={sectionVariants} className="flex items-start gap-4">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <IconSettings aria-hidden={true} className="text-primary size-5" />
            <h1 className="font-display text-3xl tracking-tight text-balance">
              <Trans>Settings</Trans>
            </h1>
          </div>
          <p className="text-muted-foreground mt-1 text-sm">
            <Trans>Manage your account and preferences</Trans>
          </p>
        </div>
        {/* Sign out sits at the top, the first thing in Settings */}
        <Button
          variant="destructive"
          className="shrink-0"
          onClick={async () => {
            await signOut();
            await navigate({ to: "/" });
            resetUserState();
          }}
        >
          <IconLogout aria-hidden={true} />
          <Trans>Sign out</Trans>
        </Button>
      </motion.div>

      {Children.map(children, (child) => (
        <motion.div variants={sectionVariants}>{child}</motion.div>
      ))}

      {footer && <motion.div variants={sectionVariants}>{footer}</motion.div>}
    </motion.div>
  );
}
