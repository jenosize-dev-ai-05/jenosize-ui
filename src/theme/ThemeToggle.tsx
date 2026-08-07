import * as React from "react";

import { Button, type ButtonSize } from "../components/button/Button";
import { MoonIcon, SunIcon } from "../components/icons/core";

import { useTheme } from "./useTheme";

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
          {/* Both mounted, one shown per theme via CSS — so the swap needs no JS and cannot
              flash the wrong glyph before hydration. */}
          <MoonIcon className="block dark:hidden" />
          <SunIcon className="hidden dark:block" />
        </>
      }
    >
      {label}
    </Button>
  );
}
