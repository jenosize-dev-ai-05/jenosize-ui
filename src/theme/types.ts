export type Theme = "light" | "dark" | "system";
export type ResolvedTheme = "light" | "dark";

export interface ThemeContextValue {
  /** The chosen preference (may be "system"). */
  theme: Theme;
  /** The actually-applied theme ("system" resolved against the OS). */
  resolvedTheme: ResolvedTheme;
  /** What the OS currently prefers. */
  systemTheme: ResolvedTheme;
  /** Set the preference (persisted to localStorage). */
  setTheme: (theme: Theme) => void;
  /** Flip the *resolved* theme to the opposite explicit preference. */
  toggle: () => void;
}
