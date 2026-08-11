/**
 * The app-wide date defaults — locale, timezone, era, week start.
 *
 * **Why this is a shared layer and not six props repeated.** Six components default these
 * per instance today (`useCalendar`, `DatePicker`, `DateRangePicker`, `DateCalendar`,
 * `DateRangeCalendar`, `DateInput`), each spelling `locale = enUS` and `era = "ce"` in its own
 * destructure. An app that is Thai is Thai in all six, so every one of those call sites repeats the
 * same answer — the shape `JenosizeUIProvider` exists to end, and `era` is the one most likely to be
 * forgotten on the seventh call site, where it silently renders a Gregorian year to a Thai user.
 *
 * **Resolution is `prop ?? provider ?? the shipped default`,** which is why the components' default
 * PARAMETERS had to go: `locale = enUS` fires on `undefined` and would shadow the provider entirely.
 *
 * **One thing this deliberately does not do: infer the week start from the locale.** `weekStartsOn`
 * stays `"monday"` in every locale — `src/lib/date.ts` records why at length (most locales are
 * Sunday-start and that is not what a work calendar wants). The provider makes it SETTABLE app-wide;
 * `"locale"` remains the opt-in member that defers to the date-fns locale's own answer.
 */

import * as React from "react";

import type { Era, WeekStart } from "./date";
import type { Locale } from "date-fns";

/** What an app can declare once for every date-bearing component beneath it. */
export interface LocaleConfig {
  /** date-fns locale — weekday names, month captions, every printed format. */
  locale?: Locale;
  /** IANA zone every instant is rendered in. Invalid or absent falls back to the runtime's. */
  timeZone?: string;
  /** Which era the YEAR prints in — `"be"` is the Thai Buddhist era (CE + 543). */
  era?: Era;
  /** Which day a week grid starts on. Still Monday by default, in every locale. */
  weekStartsOn?: WeekStart;
}

/** Read by {@link useLocaleConfig}. Exported for the provider that publishes it, nothing else. */
export const LocaleContext = React.createContext<LocaleConfig | undefined>(undefined);

if (process.env.NODE_ENV !== "production") LocaleContext.displayName = "JenosizeUILocaleContext";

/**
 * The app-wide date defaults, or an empty object outside a provider.
 *
 * A component reads this and applies its OWN shipped default last, so nothing changes for an app
 * that mounts no provider:
 *
 * ```ts
 * const app = useLocaleConfig();
 * const locale = localeProp ?? app.locale ?? enUS;
 * ```
 */
export function useLocaleConfig(): LocaleConfig {
  return React.useContext(LocaleContext) ?? EMPTY;
}

/** One frozen instance, so the no-provider path never makes a new object per render. */
const EMPTY: LocaleConfig = Object.freeze({});
