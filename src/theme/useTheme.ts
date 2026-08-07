import * as React from "react";

import { ThemeContext } from "./ThemeProvider";

import type { ThemeContextValue } from "./types";

/** Read the current theme + setters. Must be inside a <ThemeProvider>. */
export function useTheme(): ThemeContextValue {
  const ctx = React.useContext(ThemeContext);
  if (!ctx) {
    throw new Error("[jenosize-ui] useTheme must be used within <ThemeProvider>.");
  }
  return ctx;
}
