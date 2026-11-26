import * as React from 'react';
import { k as LibraryLabels } from './labels-CuSlirP_.js';
import { W as WeekStart } from './date-vMJBKAFK.js';
import { Locale } from 'date-fns';
import { E as Era } from './date-utils-7hTFTXNK.js';

/**
 * The ONE place the library decides what element an `href` becomes.
 *
 * **Why this is a shared layer and not a prop on one component.** Seven components own an
 * `<a href>` across twelve sites — SidebarNavigation (row, collapsed RAIL ROW, brand lockup),
 * HeaderNavigation (row, brand lockup), DropdownMenu, Toast (primary AND secondary), Callout,
 * Table's row actions and Breadcrumb. The canonical register — including the definition of a "site"
 * and the one known UNROUTED site — is `docs/link-policy.md`; do not restate the count here, because
 * three copies of it drifted into three different numbers. (The sidebar's second site is the
 * collapsed rail ROW; the collapsed FLYOUT is DropdownMenu's.) In a
 * client-routed app (Next App Router, React Router) a plain anchor is a FULL DOCUMENT navigation:
 * the bundle re-downloads, React re-mounts, and every piece of shell state resets — measured on a
 * 34-row rail, the nav's own scroll position snaps back to 0 on every click.
 *
 * `BreadcrumbItem.render` already shipped the escape hatch, documented as "the router escape hatch
 * … per the house `useRender` doctrine (AGENTS §4)". It was right, and it was applied in one place
 * out of seven. This finishes the rollout without pasting the idiom eight more times.
 *
 * **Two layers, and they compose.** A per-item `render` is the precise, local answer; the
 * provider's `link` is the app-wide default so a 34-row menu is not 34 `<Link>` elements typed
 * into an `items` array. Per item wins — it is the more specific statement.
 *
 * **What it deliberately does NOT do.** It never wraps, never adds a DOM level, and never guesses
 * a router: the caller hands us an element and we clone the caller's own component. Modifier-key
 * behaviour (⌘-click, middle-click) belongs to that element too — `next/link` already handles it,
 * and a library-side `metaKey || ctrlKey || shiftKey || button !== 0` guard would be a second,
 * conflicting implementation. The guard stays only on the `onNavigate` fallback path, where the
 * library really is the one intercepting the click.
 */

/** What a {@link LinkComponent} is handed: the destination, plus everything the host component
 *  merges on (className, `aria-current`, `onClick`, children, `target`/`rel`). */
interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
    href: string;
}
/**
 * The COMPONENT every `href` in the library renders as — your router's link.
 *
 * ```tsx
 * <JenosizeUIProvider link={Link} />                                  // next/link, as-is
 * const AppLink = ({ href, ...rest }: LinkProps) => <Link to={href} {...rest} />;   // HOIST it — an
 * <JenosizeUIProvider link={AppLink} />   // inline arrow is a new type per render and remounts every link
 * ```
 *
 * **A component, not a render function, and that distinction is load-bearing.** It used to be
 * `(props) => ReactElement`, invoked as a plain call — which meant `link={Link}` threw
 * `TypeError: renderLink is not a function`, because `next/link` and React Router's `Link` are
 * BOTH `forwardRef` results: objects with a `$$typeof`, not callables. The one shape the whole
 * feature exists to accept was the one shape it rejected, and the documented arrow wrapper only
 * hid it. Rendering through `createElement` accepts every component form — `forwardRef`, `memo`,
 * a plain function — and gives a hand-written wrapper real hooks and a real place in the tree
 * instead of borrowing its caller's.
 *
 * **The contract is: forward the props you are given.** The host merges `className`,
 * `aria-current`, handlers and children onto this element, so a wrapper must spread its rest
 * (`{...rest}`) or they are dropped — losing `aria-current` costs nothing visible and everything
 * to a screen reader. `next/link` and React Router's `Link` both forward by construction, which is
 * why the bare `link={Link}` form cannot get this wrong.
 */
type LinkComponent = React.ComponentType<LinkProps>;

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

/** What an app can declare once for every date-bearing component beneath it. */
interface LocaleConfig {
    /** date-fns locale — weekday names, month captions, every printed format. */
    locale?: Locale;
    /** IANA zone every instant is rendered in. Invalid or absent falls back to the runtime's. */
    timeZone?: string;
    /** Which era the YEAR prints in — `"be"` is the Thai Buddhist era (CE + 543). */
    era?: Era;
    /** Which day a week grid starts on. Still Monday by default, in every locale. */
    weekStartsOn?: WeekStart;
}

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

interface JenosizeUIProviderProps {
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
declare function JenosizeUIProvider(props: JenosizeUIProviderProps): React.JSX.Element;
declare namespace JenosizeUIProvider {
    var displayName: string;
}

export { JenosizeUIProvider, type JenosizeUIProviderProps, type LinkComponent, type LinkProps };
