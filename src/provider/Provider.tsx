/**
 * App-level configuration for the whole library.
 *
 * **Why a fourth provider.** `ThemeProvider` owns a preference, `SidebarProvider` owns one
 * component's state, `Tooltip.Provider` owns a delay group — each is scoped to a thing. This one
 * is scoped to the APP: settings that are true of the host application rather than of any
 * component, and that a component therefore cannot ask for through its own props without every
 * call site repeating the same answer. A 34-row rail should not carry 34 `<Link>` elements, and a
 * table added next month should inherit whatever the app already declared rather than silently
 * reverting to the library's default.
 *
 * **It is optional, always.** Every setting here has a default that is exactly what the library
 * rendered before it existed, so mounting nothing changes nothing. That is the test a new field
 * has to pass to belong here.
 *
 * Not a compound: there are no parts, and `useJenosizeUI` is internal. The public surface is the
 * one component and its props.
 */

import * as React from "react";

import { devWarn } from "../lib/dev-warn";
import { LabelsContext, mergeLabels, type LibraryLabels } from "../lib/labels";
import { LinkContext, type LinkComponent } from "../lib/link";
import { LocaleContext, type LocaleConfig } from "../lib/locale";

export interface JenosizeUIProviderProps {
  /**
   * What an `href` renders as, app-wide — the router escape hatch.
   *
   * Seven components own an `<a href>` (SidebarNavigation, HeaderNavigation, DropdownMenu, Toast,
   * Callout, Table's row actions, Breadcrumb). In a client-routed app a plain anchor is a full
   * document navigation, so hand the library your router's link instead — **the component itself,
   * not a wrapper**:
   *
   * ```tsx
   * import Link from "next/link";
   * <JenosizeUIProvider link={Link}>
   *
   * // React Router names the destination `to`, so that one needs a wrapper — which must
   * // FORWARD its rest props, or the className and `aria-current` the library merges are lost, and
   * // must be HOISTED (or `useCallback`'d): an inline arrow is a new component type per render, which
   * // remounts every link in the app and drops keyboard focus. A dev warning fires if it changes.
   * const AppLink = ({ href, ...rest }: LinkProps) => <Link to={href} {...rest} />;
   * <JenosizeUIProvider link={AppLink}>
   * ```
   *
   * A per-item `render` (`BreadcrumbItem.render`, `NavLink.render`, …) still wins over this — it
   * is the more specific statement. And a destination the router cannot own (`target="_blank"`, a
   * scheme, a bare `#fragment`) stays a plain `<a>` whatever is configured here.
   *
   * @default a plain `<a href>`
   */
  link?: LinkComponent;
  /**
   * What the library's own copy says, app-wide — the i18n seam.
   *
   * Twenty-two components author text the caller never passes in: `aria-label="Select row"`, a
   * `sr-only` "Actions", the live region's "Move cancelled. Card returned to Backlog." Without
   * this, an app can restyle every pixel of the library and still ship an English screen reader.
   *
   * Keyed by component, every key optional — a scope you never mention, and a key you leave out of
   * a scope you do, both stay English:
   *
   * ```tsx
   * <JenosizeUIProvider
   *   labels={{
   *     table: { selectRow: "เลือกแถว", selectionCount: (c) => t("table.selected", { count: c.count }) },
   *     pagination: { rowsPerPage: "แถวต่อหน้า" },
   *   }}
   * />
   * ```
   *
   * A key that interpolates takes a function; one that does not takes a string — and a function key
   * also accepts a plain string when a language does not need the hole. A per-instance `labels`
   * prop still wins over this, and a content prop (`placeholder`, `emptyMessage`, `aria-label`)
   * wins over both. Nested providers merge per scope. Full doc: `docs/i18n-policy.md`.
   *
   * @default the built-in English table
   */
  labels?: LibraryLabels;
  /**
   * The app-wide date defaults — `locale`, `timeZone`, `era`, `weekStartsOn`.
   *
   * Six components default these per instance (`useCalendar`, `DatePicker`, `DateRangePicker`, the
   * two standalone calendars, `DateInput`), so an app that is Thai repeats the same answer at every
   * call site — and `era="be"` forgotten on the seventh renders a Gregorian year to a Thai user.
   *
   * **`timeZone` is the exception: only `useCalendar` reads it**, and that is correct rather than a
   * gap. The other five hold CALENDAR DATES — a plain y-m-d, which has no instant and therefore no
   * zone to convert into. Only a calendar holds an `Event.start`, which IS an instant. Saying "six"
   * of this field was simply wrong; the split is asserted in `src/lib/locale.integration.test.tsx`.
   *
   * ```tsx
   * <JenosizeUIProvider locale={th} timeZone="Asia/Bangkok" era="be">
   * ```
   *
   * A per-instance prop still wins. `weekStartsOn` stays Monday by default in EVERY locale — this
   * makes it settable app-wide, not locale-derived (see `src/lib/date.ts`).
   *
   * @default the runtime timezone, `enUS`, `"ce"`, Monday
   */
  locale?: LocaleConfig["locale"];
  /** @see locale */
  timeZone?: LocaleConfig["timeZone"];
  /** @see locale */
  era?: LocaleConfig["era"];
  /** @see locale */
  weekStartsOn?: LocaleConfig["weekStartsOn"];
  children?: React.ReactNode;
}

/**
 * Publishes app-level settings to every jenosize-ui component beneath it. Mount it once, at the
 * app root, outside `ThemeProvider` or inside — the two are independent.
 */
export function JenosizeUIProvider(props: JenosizeUIProviderProps) {
  const { link, labels, locale, timeZone, era, weekStartsOn, children } = props;
  // Nested providers MERGE, per scope: an inner one overrides only the keys it declares, exactly as
  // `<FormMessages>` composes. A subtree that translates one table must not blank the other 21.
  const outer = React.useContext(LabelsContext);
  const mergedLabels = React.useMemo(() => mergeLabels(outer, labels), [outer, labels]);

  // Nested providers merge here too, and for the same reason: a subtree that pins a timezone must
  // not blank the locale the app already declared.
  const outerLocale = React.useContext(LocaleContext);
  const localeConfig = React.useMemo<LocaleConfig | undefined>(() => {
    const own = { locale, timeZone, era, weekStartsOn };
    const declared = Object.fromEntries(Object.entries(own).filter(([, v]) => v !== undefined));
    if (Object.keys(declared).length === 0) return outerLocale;
    return { ...outerLocale, ...declared };
  }, [outerLocale, locale, timeZone, era, weekStartsOn]);

  /* And here, for the third time — an omitted `link` INHERITS rather than blanks. This one was the
   * odd field out, and it failed the worst of the three: nesting a provider to translate one table
   * (the shape `src/lib/labels.test.tsx` documents as supported) reverted every nav row, crumb, toast
   * action and table row action in that subtree to a plain `<a href>` — a FULL DOCUMENT navigation,
   * silently, in production only, and invisible to all 110 pixel baselines. There is deliberately no
   * way to say "no link" in an inner provider: you cannot blank a label or a locale either. */
  const outerLink = React.useContext(LinkContext);

  /**
   * An inline `link` wrapper REMOUNTS every link in the app, and the library cannot fix that for you.
   *
   * Every `to`-router recipe reads `link={({ href, ...rest }) => <Link to={href} {...rest} />}`, and an
   * inline arrow is a NEW component type on each render of this provider. `useLinkResolver` renders it
   * with `React.createElement(Link, …)`, and React cannot reconcile an element whose type changed — it
   * unmounts the old subtree and mounts a new one. So every nav row, crumb, toast action, menu row and
   * table row action remounts on each provider re-render, taking keyboard focus and any router prefetch
   * state with it, worst in the case the feature exists for: a client-routed root that re-renders on
   * navigation.
   *
   * **Why this is a warning and not a fix.** Stabilising it inside the library was tried and does not
   * work: a memoised wrapper keeps its own type stable but still renders `<Current />` as a child, so
   * the caller's changing type remounts that subtree regardless. The only way to preserve identity
   * would be to CALL the wrapper instead of rendering it — which is exactly the design this layer
   * moved AWAY from, because `next/link` and React Router's `Link` are `forwardRef` objects that throw
   * when called, and because a rendered wrapper gets real hooks and a real place in the tree. So the
   * caller owns the identity, and the honest thing is to say so at the moment it goes wrong.
   */
  const previousLink = React.useRef(link);
  if (link != null && previousLink.current != null && link !== previousLink.current) {
    devWarn(
      "`JenosizeUIProvider link` changed identity between renders, which REMOUNTS every link in the app " +
        "(losing keyboard focus and router prefetch state). Hoist the wrapper to module scope — " +
        "`const AppLink = ({ href, ...rest }) => <Link to={href} {...rest} />` — or wrap it in `useCallback`."
    );
  }
  previousLink.current = link;

  return (
    <LinkContext.Provider value={link ?? outerLink}>
      <LabelsContext.Provider value={mergedLabels}>
        <LocaleContext.Provider value={localeConfig}>{children}</LocaleContext.Provider>
      </LabelsContext.Provider>
    </LinkContext.Provider>
  );
}

JenosizeUIProvider.displayName = "JenosizeUIProvider";
