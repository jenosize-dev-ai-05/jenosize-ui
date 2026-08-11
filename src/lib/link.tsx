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

import { useRender } from "@base-ui/react/use-render";
import * as React from "react";

/** What a {@link LinkComponent} is handed: the destination, plus everything the host component
 *  merges on (className, `aria-current`, `onClick`, children, `target`/`rel`). */
export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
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
export type LinkComponent = React.ComponentType<LinkProps>;

/** Read by {@link useLinkElement}. Exported for the provider that publishes it, nothing else. */
export const LinkContext = React.createContext<LinkComponent | undefined>(undefined);

if (process.env.NODE_ENV !== "production") LinkContext.displayName = "JenosizeUILinkContext";

/** What the host knows about a destination beyond its `href`. */
export interface LinkOptions {
  /** The anchor target the caller asked for. `_blank` leaves the SPA entirely. */
  target?: React.HTMLAttributeAnchorTarget;
}

/** Builds the `render` element for one `href`. `undefined` in, `undefined` out. */
export type LinkResolver = (href: string | undefined, options?: LinkOptions) => React.ReactElement | undefined;

/** The default when no provider is mounted: exactly the `<a href>` all nine sites rendered before
 *  this layer existed, so an app that adopts nothing sees no change. */
const plainAnchor = (href: string) => <a href={href} />;

/**
 * Destinations a client router cannot own, which therefore stay a plain `<a>` even when the app
 * has configured a `link`.
 *
 * - **An absolute URL or a protocol** (`https://`, `//cdn…`, `mailto:`, `tel:`) is not a route.
 *   Next's `<Link>` happens to degrade to an anchor for these; React Router's `<Link to>` does
 *   NOT — it resolves the string as a path, so `mailto:a@b.com` becomes a navigation to
 *   `/mailto:a@b.com`. Silently, and only in production routing.
 * - **A download or a fragment-only jump** is likewise not a route change.
 *
 * Deliberately a prefix test on the STRING, not a `new URL()` round-trip: `href` may be a relative
 * path with no base, and this runs per link per render.
 *
 * Two forms are here because a BROWSER treats them as external even though they do not look it, and
 * both fail in the direction that breaks a real destination: `\\evil.com` (backslashes, which every
 * browser normalises to `//`) and a leading space (which browsers strip). React Router would resolve
 * either as a path — `/\\evil.com` — silently, and only in production, exactly as `mailto:` does.
 * The `trim()` is at the call site so the test sees what the browser would see.
 */
const NOT_A_ROUTE = /^([a-z][a-z\d+.-]*:|\/\/|\\\\|#)/i;

/**
 * Does the app's router own this destination?
 *
 * **`target="_blank"` is the interesting case, and the answer is no.** A new tab is a fresh
 * document by definition — there is no client-side transition to make, so a router link buys
 * nothing and can cost something: it still mounts the router's prefetch and interception
 * machinery for a navigation that will never happen in this document. A plain `<a>` is both
 * cheaper and exactly what the caller asked for.
 */
function routerOwns(href: string, options: LinkOptions | undefined): boolean {
  if (options?.target != null && options.target !== "_self") return false;
  return !NOT_A_ROUTE.test(href.trim());
}

/**
 * The resolver, for a component that renders MANY links.
 *
 * ONE hook call at the top of the component, then call the result inside the `.map()` — which is
 * what makes this usable at the five sites that build their links in a loop (Toast's action row,
 * Callout's actions, a menu's items, a row's actions, a nav's rows). Extracting a component per
 * link just to call a hook is the other way, and it is four new components for nothing.
 *
 * ```tsx
 * const resolveLink = useLinkResolver();
 * return actions.map((a) => <Button key={a.label} render={resolveLink(a.href, { target: a.target })} />);
 * ```
 */
export function useLinkResolver(): LinkResolver {
  const Link = React.useContext(LinkContext);
  return React.useMemo<LinkResolver>(
    /* `!href`, not `href == null` — an EMPTY string is not a destination either. It was the one
     * question this layer exists to centralise that four call sites still answered for themselves,
     * and they disagreed: `href: ""` was a `<button>` in a Callout, a non-interactive lockup in a
     * header, and an `<a href="">` — a link that silently reloads the current page — in a sidebar
     * brand, every nav row and every crumb. Answering it here means a caller can pass `href`
     * straight through and get one behaviour. */
    () => (href, options) => (href ? (Link && routerOwns(href, options) ? React.createElement(Link, { href }) : plainAnchor(href)) : undefined),
    [Link]
  );
}

/**
 * The element to hand a `useRender` `render` prop (or a Base UI part's `render`) for ONE `href`.
 *
 * Returns `undefined` when there is no `href` — which is what `useRender` wants for "keep your
 * default tag", so a caller can pass the result straight through:
 *
 * ```tsx
 * useRender({ defaultTagName: "button", render: item.render ?? useLinkElement(item.href), … })
 * ```
 */
export function useLinkElement(href: string | undefined, options?: LinkOptions): React.ReactElement | undefined {
  return useLinkResolver()(href, options);
}

export interface LinkOrButtonProps {
  /** The element to render as. `undefined` keeps the default `<button>`. */
  render?: React.ReactElement;
  /** Layout/visual classes, merged onto whatever element wins. */
  className?: string;
  /** Emits `aria-current="page"` — a nav row's "you are here", which colour alone never says. */
  ariaCurrent?: boolean;
  /** Accessible name, for a row whose visible label is an icon (a collapsed rail). */
  ariaLabel?: string;
  onClick?: (event: React.MouseEvent<HTMLElement>) => void;
  children?: React.ReactNode;
}

/**
 * A nav row: the app's router link, a plain `<a>`, or a `<button>` when there is no destination —
 * whichever it is, carrying the SAME className, `aria-current`, name and handler.
 *
 * Both navs used to hand-write all three branches, which is how a variant comes to differ by
 * accident: `aria-current` on two of them, the class on all three, the handler on two. One
 * `useRender` call cannot drift that way. Same shape as `Breadcrumb`'s `Crumb`, which reached the
 * same conclusion first.
 */
export function LinkOrButton({ render, className, ariaCurrent, ariaLabel, onClick, children }: LinkOrButtonProps) {
  return useRender({
    defaultTagName: "button",
    render,
    props: {
      className,
      "aria-current": ariaCurrent ? ("page" as const) : undefined,
      "aria-label": ariaLabel,
      onClick,
      children,
      // `type` belongs only on the default <button> form — putting it in the shared object would
      // leak a bogus attribute onto an <a> or a router <Link>. (Breadcrumb's Crumb, verbatim.)
      ...(render == null && { type: "button" as const }),
    },
  });
}
