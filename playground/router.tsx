import * as React from "react";

import { cn } from "../src";

/** Tiny hash router. Hash URLs (`#/components/avatar`) are deep-linkable and
 *  refresh-safe under the Vite dev server with zero SPA-fallback config. */

function readHash(): string {
  return location.hash.slice(1) || "/";
}

/** Subscribe to the current route path, e.g. "/components/avatar". */
export function useHashRoute(): string {
  const [path, setPath] = React.useState(readHash);
  React.useEffect(() => {
    const sync = () => setPath(readHash());
    globalThis.addEventListener("hashchange", sync);
    return () => globalThis.removeEventListener("hashchange", sync);
  }, []);
  return path;
}

export function navigate(to: string): void {
  location.hash = to;
}

export interface LinkProps {
  to: string;
  className?: string;
  /** Extra classes applied when `to` matches the current route. */
  activeClassName?: string;
  onNavigate?: () => void;
  children?: React.ReactNode;
}

export function Link({ to, className, activeClassName, onNavigate, children }: LinkProps) {
  const current = useHashRoute();
  const active = current === to;
  return (
    <a href={`#${to}`} aria-current={active ? "page" : undefined} onClick={onNavigate} className={cn(className, active && activeClassName)}>
      {children}
    </a>
  );
}
