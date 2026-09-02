import * as React from "react";

import { cn } from "../src";

import { stripBase, withBase } from "./base";

/**
 * Tiny **path** router — `/components/avatar`, with the in-page anchor as an ordinary
 * `#story-slug` fragment.
 *
 * _(This REPLACES the hash router the playground shipped with. The reason it existed was
 * refresh-safety with zero config; Vite's dev server and `vite preview` both do SPA fallback out of
 * the box, so a deep path reloads fine and the hash bought nothing but an unclickable URL.)_
 *
 * **The URL is the whole reason for the change.** `http://localhost:5173/#/components/avatar` is one
 * token a human has to trust; `?theme=light#/…` is worse, because a terminal, a chat client and
 * Slack all stop linkifying at the `?` and hand the reader half a URL. A path has neither problem,
 * and the anchor goes back to being the thing HTML already had:
 *
 * ```
 * /components/color-picker#a-swatch-that-resolves-to-nothing
 * ```
 *
 * Two consequences worth stating, because the hash router's shape hid both:
 *
 * - **`pushState` fires no event.** `popstate` covers Back/Forward only, so {@link navigate}
 *   dispatches its own — subscribing to `popstate` alone would leave every in-app link updating the
 *   URL and nothing else.
 * - **A `<Link>` must guard the modifier keys itself.** It calls `preventDefault()`, and a plain
 *   `<a>` that swallows ⌘-click has taken away open-in-new-tab. Same guard the library's own
 *   `link.tsx` documents — `metaKey || ctrlKey || shiftKey || altKey || button !== 0` falls through
 *   to the browser.
 */

/** The custom event `navigate` dispatches, since `pushState` is silent. */
const NAVIGATED = "playground:navigated";

/** Subscribe to a route change from ANY source — Back/Forward, an in-app `<Link>`, `navigate()`. */
function subscribe(sync: () => void): () => void {
  globalThis.addEventListener("popstate", sync);
  globalThis.addEventListener(NAVIGATED, sync);
  return () => {
    globalThis.removeEventListener("popstate", sync);
    globalThis.removeEventListener(NAVIGATED, sync);
  };
}

/**
 * Put back a `#` that something on the way here percent-encoded into the PATH.
 *
 * **A real report, not a hypothetical:** `/components/rich-text-editor#what-gets-stored` pasted out
 * of a terminal arrives as `/components/rich-text-editor%23what-gets-stored`. Terminals, chat
 * clients and issue trackers all linkify a bare URL, and several of them encode the fragment on the
 * way out — at which point the whole string is one path segment, no route matches it, and the reader
 * lands on Not found instead of the story someone sent them.
 *
 * Nothing outside this app can be fixed, so the app repairs it: split at the `%23`, put the
 * fragment back where it belongs, and `replaceState` so the address bar shows the URL the sender
 * meant — and so Back does not walk into the broken one.
 *
 * Called from `main.tsx` BEFORE the first render — a module-level call here would be a top-level
 * side effect in an exported module (`unicorn/no-top-level-side-effects`), and the entry is where a
 * one-shot bootstrap belongs anyway. Running it late would show a flash of Not found.
 */
export function repairEncodedFragment(): void {
  const at = location.pathname.indexOf("%23");
  if (at === -1) return;
  const path = location.pathname.slice(0, at);
  const fragment = location.pathname.slice(at + 3);
  history.replaceState(null, "", `${path}${location.search}${fragment === "" ? "" : `#${fragment}`}`);
}

/** The current path, normalised — no trailing slash, `/` for the root, deploy base removed. */
function readPath(): string {
  const raw = stripBase(location.pathname).replace(/\/+$/, "");
  return raw === "" ? "/" : raw;
}

/**
 * A slug, or `null`.
 *
 * **Validated rather than trusted**, and that is not defensive dressing: the fragment is whatever a
 * person typed in the address bar, and `document.querySelector("#not a slug")` THROWS a
 * `SyntaxError` rather than returning null. `BlockAnchor` builds its ids out of `[a-z0-9-]`
 * (`slugify`), so anything else cannot be one of ours and is not worth crashing the page over.
 */
function readAnchor(): string | null {
  const raw = location.hash.slice(1);
  return /^[a-z0-9-]+$/.test(raw) ? raw : null;
}

/** Subscribe to the current route path, e.g. "/components/avatar". */
export function useRoute(): string {
  const [path, setPath] = React.useState(readPath);
  React.useEffect(() => subscribe(() => setPath(readPath())), []);
  return path;
}

/** Subscribe to the block a permalink points at, e.g. "a-swatch-that-resolves-to-nothing". */
export function useAnchor(): string | null {
  const [anchor, setAnchor] = React.useState(readAnchor);
  React.useEffect(() => {
    const sync = () => setAnchor(readAnchor());
    // `hashchange` ON TOP of the route sources: an anchor can change with the path standing still,
    // which is exactly what clicking a `#` permalink on the page already showing does.
    const off = subscribe(sync);
    globalThis.addEventListener("hashchange", sync);
    return () => {
      globalThis.removeEventListener("hashchange", sync);
      off();
    };
  }, []);
  return anchor;
}

/**
 * Go to a path, as an in-app transition.
 *
 * **Scrolls to the top unless the destination names an anchor**, which the hash router never had to
 * do — a hash change made the browser attempt its own scroll. Without it, navigating from the foot
 * of a 40,000px page lands you at the foot of the next one.
 */
export function navigate(to: string): void {
  history.pushState(null, "", withBase(to));
  globalThis.dispatchEvent(new Event(NAVIGATED));
  if (!to.includes("#")) globalThis.scrollTo({ top: 0, behavior: "auto" });
}

/**
 * The playground's own `<a>`, for `<JenosizeUIProvider link={RouterLink}>`.
 *
 * **The hash router made this unnecessary and the path router makes it mandatory.** Every `href` the
 * library renders — a `SidebarNavigation` row, a `Breadcrumb`, a `DropdownMenu` item, a `Callout`
 * action — is a plain `<a>`, and under a hash URL that was a fragment change: cheap, and the shell
 * stayed put. Under a path it is a **FULL DOCUMENT LOAD**, so a 61-row rail would reload the whole
 * playground and snap its scroll to 0 on every click. That is the exact defect `docs/link-policy.md`
 * is written about, and this is the fix it prescribes, so the playground now dogfoods it.
 *
 * `forwardRef` because the library renders this with `createElement` and hands it a ref — and
 * because `next/link` and React Router's `Link` are both forwardRef objects, so a playground link
 * that was a plain function would be testing a shape no real consumer has.
 *
 * `rest` is spread FIRST so nothing here can discard a caller's value (AGENTS §4).
 */
export const RouterLink = React.forwardRef<HTMLAnchorElement, React.ComponentPropsWithoutRef<"a">>(function RouterLink({ href, onClick, ...rest }, ref) {
  return (
    <a
      ref={ref}
      href={href === undefined || /^([a-z]+:|\/\/|#)/i.test(href) ? href : withBase(href)}
      {...rest}
      onClick={(event) => {
        onClick?.(event);
        if (event.defaultPrevented) return;
        // A destination the router does not own stays a real navigation: a new tab is a fresh
        // document, and a scheme or a bare fragment is not a route. Same list as `src/lib/link.tsx`.
        if (href === undefined || rest.target === "_blank" || /^([a-z]+:|\/\/|#)/i.test(href)) return;
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        navigate(href);
      }}
    />
  );
});

export interface LinkProps {
  to: string;
  className?: string;
  /** Extra classes applied when `to` matches the current route. */
  activeClassName?: string;
  onNavigate?: () => void;
  children?: React.ReactNode;
}

export function Link({ to, className, activeClassName, onNavigate, children }: LinkProps) {
  const current = useRoute();
  const active = current === to;
  return (
    <a
      href={withBase(to)}
      aria-current={active ? "page" : undefined}
      onClick={(event) => {
        // See the header — the browser keeps ⌘/Ctrl/Shift/Alt-click and middle-click.
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
        event.preventDefault();
        navigate(to);
        onNavigate?.();
      }}
      className={cn(className, active && activeClassName)}
    >
      {children}
    </a>
  );
}
