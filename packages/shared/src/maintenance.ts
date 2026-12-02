export const MAINTENANCE_MODE = {
  /** Flip `enabled` to `false` when ready to open the platform to the public. */
  enabled: true,
  badge: "Initial Stage • Maintenance Mode",
  title: "Platform is currently in maintenance mode",
  description:
    "Gately is in its initial development stage. Public sign-ups, merchant dashboards, and live checkout flows are temporarily paused while we finalize infrastructure and APIs.",
  statusNote: "We will be live soon. Thank you for your patience.",
} as const;
