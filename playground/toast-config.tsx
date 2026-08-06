import * as React from "react";

import type { ToastPosition } from "../src";

/** The `ToastProvider` props the playground can drive live. */
export interface ToastProviderConfig {
  position: ToastPosition;
  stacked: boolean;
  countdown: boolean;
  limit: number;
  duration: number;
}

/** Mirrors `ToastProvider`'s own defaults. */
export const TOAST_PROVIDER_DEFAULTS: ToastProviderConfig = {
  position: "top-right",
  stacked: true,
  countdown: true,
  limit: 3,
  duration: 5000,
};

interface ToastConfigValue {
  config: ToastProviderConfig;
  set: <K extends keyof ToastProviderConfig>(key: K, value: ToastProviderConfig[K]) => void;
  reset: () => void;
}

const ToastConfigContext = React.createContext<ToastConfigValue | null>(null);

/**
 * `ToastProvider` is a mount-once singleton, so its props can't be varied from a
 * page the way a component's can. This lifts them into `App` state and hands the
 * setter back down, letting the Toast page's provider playground reconfigure the
 * one real provider — position, stacking, limit and default duration — live.
 * Playground-only plumbing; consumers just pass props.
 */
export function ToastConfigProvider({ children }: { children: (config: ToastProviderConfig) => React.ReactNode }) {
  const [config, setConfig] = React.useState<ToastProviderConfig>(TOAST_PROVIDER_DEFAULTS);

  // `set`/`reset` MUST be identity-stable: a consumer parks `reset` in a
  // `useEffect` cleanup to restore the defaults on unmount, and a setter that
  // changed on every config edit would re-run that cleanup mid-session —
  // silently reverting each selection the moment it was made.
  const set = React.useCallback<ToastConfigValue["set"]>((key, next) => {
    setConfig((c) => ({ ...c, [key]: next }));
  }, []);
  const reset = React.useCallback(() => setConfig(TOAST_PROVIDER_DEFAULTS), []);

  const value = React.useMemo<ToastConfigValue>(() => ({ config, set, reset }), [config, set, reset]);

  return <ToastConfigContext.Provider value={value}>{children(config)}</ToastConfigContext.Provider>;
}

/** Read + drive the live `ToastProvider` config. Throws outside the playground app. */
export function useToastConfig(): ToastConfigValue {
  const value = React.useContext(ToastConfigContext);
  if (!value) {
    throw new Error("useToastConfig must be used inside <ToastConfigProvider>");
  }
  return value;
}
