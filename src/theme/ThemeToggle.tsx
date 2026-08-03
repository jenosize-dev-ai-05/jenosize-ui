import * as React from "react";

import { Button, type ButtonSize } from "../components/button/Button";

import { useTheme } from "./useTheme";

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="hidden dark:block"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="block dark:hidden"
    >
      <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79Z" />
    </svg>
  );
}

export interface ThemeToggleProps {
  /** Button size. @default "sm" */
  size?: ButtonSize;
  /** Layout/spacing only, merged via `cn()`. */
  className?: string;
}

/**
 * An Untitled UI icon button that flips light/dark. Renders both icons and swaps
 * them with `dark:` utilities so the correct one shows before hydration (driven
 * by the .dark class the no-flash script sets).
 */
export function ThemeToggle({ size = "sm", className }: ThemeToggleProps) {
  const { resolvedTheme, toggle } = useTheme();

  /*
   * The label is direction-specific ("Switch to dark theme"), and that made it a HYDRATION
   * MISMATCH. `ThemeProvider` seeds its state from `localStorage`/`matchMedia`, and those
   * initialisers run during the hydration render — so the server rendered one label and a client
   * with `jz-theme=dark` hydrated the other. A text node, the loudest kind of mismatch, and
   * `suppressHydrationWarning` on <html> (which both install docs tell you to add) covers that one
   * element only, never a descendant.
   *
   * So the first render — server AND hydration — is a direction-agnostic label that cannot
   * disagree, and the specific one appears once mounted. Not a CSS swap like the two icons above:
   * an icon may lean on `dark:` utilities, but an accessible NAME must not depend on a stylesheet
   * having loaded, and `hidden` would concatenate both labels wherever it hasn't.
   */
  const [mounted, setMounted] = React.useState(false);
  React.useEffect(() => setMounted(true), []);
  const label = mounted ? (resolvedTheme === "dark" ? "Switch to light theme" : "Switch to dark theme") : "Toggle theme";

  return (
    <Button
      variant="secondary"
      size={size}
      iconOnly
      aria-label={label}
      onClick={toggle}
      className={className}
      leading={
        <>
          <MoonIcon />
          <SunIcon />
        </>
      }
    >
      {label}
    </Button>
  );
}
