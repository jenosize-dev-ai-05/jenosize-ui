# Link policy — the library never owns your router

> Source of truth for AGENTS §4 `Links`. Implementation: **`src/lib/link.tsx`** ＋
> **`src/provider/Provider.tsx`**.

## The rule

**Any component that renders an `href` must let the caller choose the element.** Two layers, and
they compose:

| Layer                                                | Scope   | Shape                                            |
| ---------------------------------------------------- | ------- | ------------------------------------------------ |
| `<JenosizeUIProvider link={Link}>`                   | the app | one declaration, every component                 |
| a per-item `render` (`NavLink`, `BreadcrumbItem`, …) | one row | wins over the provider — more specific statement |

With neither, every site renders a plain `<a href>` — exactly what it rendered before this layer
existed. **The provider is optional and changes nothing by default.**

```tsx
// Next App Router — the component itself, no wrapper
<JenosizeUIProvider link={Link}>

// React Router names the destination `to`, so this one needs a wrapper — and the wrapper
// must FORWARD its rest props, or the className / aria-current the library merges are lost.
<JenosizeUIProvider link={({ href, ...rest }) => <Link to={href} {...rest} />}>

// one row only
items={[{ label: "Members", href: "/members", render: <Link href="/members" /> }]}
```

**`link` is a COMPONENT, and the library renders it with `createElement`.** It was a render
function invoked directly at first, and that made `link={Link}` throw
`TypeError: renderLink is not a function` — `next/link` and React Router's `Link` are both
`forwardRef` results, which are objects with a `$$typeof`, not callables. The one shape this
feature exists to accept was the one shape it rejected, and the documented arrow wrapper only hid
it. A component also gets real hooks and a real place in the tree instead of borrowing its
caller's.

## Router cookbook

Find your router, copy the line. Each entry is written against that library's own documented prop
name; the **shapes** are type-pinned in `src/provider/Provider.test-d.tsx`, but the packages are
not dependencies here — so treat these as the contract rather than as a tested integration.

| Router                 | Its prop     | What you write      |
| ---------------------- | ------------ | ------------------- |
| Next.js (App or Pages) | `href`       | `link={Link}`       |
| Expo Router            | `href`       | `link={Link}`       |
| wouter v3              | `href`       | `link={Link}`       |
| React Router v6 / v7   | `to`         | a one-line wrapper  |
| Remix v2               | `to`         | a one-line wrapper  |
| Gatsby                 | `to`         | a one-line wrapper  |
| TanStack Router        | `to` (typed) | a wrapper ＋ a cast |
| none                   | —            | omit `link`         |

### Next.js — App Router or Pages Router

```tsx
import Link from "next/link";

<JenosizeUIProvider link={Link}>{children}</JenosizeUIProvider>;
```

### React Router (v7 `react-router`, v6 `react-router-dom`)

```tsx
import { Link } from "react-router";

// HOIST the wrapper — see "A wrapper must have a stable identity" below. Declaring it inline in the
// `link={…}` prop remounts every link in the app on each provider re-render.
const AppLink = ({ href, ...rest }: LinkProps) => <Link to={href} {...rest} />;

<JenosizeUIProvider link={AppLink}>{children}</JenosizeUIProvider>;
```

### A wrapper must have a stable identity

**`link` is a component TYPE, so its identity is part of the contract.** An arrow function written
inline in the prop is a _new type on every render of the provider_ — and the library renders it with
`React.createElement(Link, …)`, which React cannot reconcile across a type change. It unmounts the old
subtree and mounts a new one, so **every nav row, crumb, toast action, menu row and table row action
remounts**, losing keyboard focus and any router prefetch state. It bites hardest in the case this
whole feature exists for: a client-routed app root that re-renders on navigation.

Two forms are correct — module scope (as above), or `useCallback` when the wrapper closes over
something:

```tsx
const AppLink = React.useCallback(({ href, ...rest }: LinkProps) => <Link to={`/${locale}${href}`} {...rest} />, [locale]);
```

The library cannot fix this for you, and the reason is worth stating: stabilising it inside the
provider was tried and does not work — a memoised internal wrapper keeps its own type stable but still
renders the caller's changing type as a child, so that subtree remounts anyway. Preserving identity
would mean _calling_ the wrapper instead of rendering it, which is precisely the design this layer
moved away from (`next/link` and React Router's `Link` are `forwardRef` objects that throw when
called, and a rendered wrapper gets real hooks and a real place in the tree). So the caller owns the
identity — and a dev-mode warning fires the moment it changes, rather than leaving you to notice focus
vanishing.

The bare `link={Link}` form cannot get this wrong, which is another reason to prefer it wherever the
router's own component already takes `href`.

### Remix v2 — identical, different import

```tsx
import { Link } from "@remix-run/react";

<JenosizeUIProvider link={({ href, ...rest }) => <Link to={href} {...rest} />}>{children}</JenosizeUIProvider>;
```

### TanStack Router — a typed `to`, so the cast lives in the wrapper

```tsx
import { Link } from "@tanstack/react-router";

<JenosizeUIProvider link={({ href, ...rest }) => <Link to={href as never} {...rest} />}>{children}</JenosizeUIProvider>;
```

TanStack narrows `to` to the registered route tree, and a `NavLink.href` is a `string`. The
provider is app-wide, so it necessarily gives up that narrowing — a real trade, not a detail. Where
a route's typing matters, use the per-item escape hatch and keep it:
`{ label: "Inbox", render: <Link to="/inbox" /> }`.

### Gatsby

```tsx
import { Link } from "gatsby";

<JenosizeUIProvider link={({ href, ...rest }) => <Link to={href} {...rest} />}>{children}</JenosizeUIProvider>;
```

### Expo Router / wouter

```tsx
import { Link } from "expo-router"; // or "wouter"

<JenosizeUIProvider link={Link}>{children}</JenosizeUIProvider>;
```

### No router at all

Omit `link`. Every site renders the plain `<a href>` it always did — that is the default, and it is
why adopting the provider is never a prerequisite for anything else.

### Every wrapper must forward its rest props

`{...rest}` is not optional politeness. The host merges `className`, `aria-current`, `onClick` and
children onto your element; drop them and the row loses its styling and its "you are here" — the
second of which is invisible in a screenshot and total to a screen reader. `link={Link}` cannot get
this wrong, which is the argument for the bare form wherever it is available.

### Why `link={Link}` is not universal — the measured reason

Making the bare component work for a `to`-router means passing both names —
`createElement(Link, { href, to: href })` — and the cost of that is not theoretical:

```html
<a href="/members" to="/members"></a>
```

`next/link` forwards unknown props straight to its anchor, so every link in the app would carry a
stray invalid attribute — into the DOM, into consumers' snapshot tests, into the accessibility
tree's attribute list. Detecting which prop a component wants is not available either: a
`forwardRef` object exposes no usable signature. So the library asks for `href`, and a `to`-router
pays one line.

### Baking in a per-app default

`link` is a component, so anything you can wrap, you can configure. **Every snippet below is written
inline for brevity and must be hoisted (or `useCallback`'d) in real code** — see "A wrapper must have a
stable identity" above; an inline wrapper remounts every link on each provider render.

```tsx
// Prefetch off by default; a row can still opt back in via its own `render`.
<JenosizeUIProvider link={(props) => <Link {...props} prefetch={false} />}>

// A locale or basename prefix applied once, instead of at 34 call sites.
<JenosizeUIProvider link={({ href, ...rest }) => <Link href={`/${locale}${href}`} {...rest} />}>

// Analytics on every link the library renders.
<JenosizeUIProvider link={({ href, onClick, ...rest }) => (
  <Link href={href} onClick={(e) => { track("nav", href); onClick?.(e); }} {...rest} />
)}>
```

Spread `props` FIRST and put your override after it, as above — the reverse lets a merged prop
silently beat the default you meant to set. And if you intercept `onClick`, call the one you were
given, or the nav's `onNavigate` stops firing.

### A stub for tests and Storybook

```tsx
<JenosizeUIProvider link={({ href, ...rest }) => <a href={href} onClick={(e) => e.preventDefault()} {...rest} />}>
```

## Why it exists

In a client-routed app a plain anchor is a **full document navigation**: the bundle re-downloads,
React re-mounts, and every piece of shell state resets. The visible cost is small and constant —
on a 34-row rail, measured, the nav's own scroll position snaps back to 0 on every click, so the
row you just came from is off-screen when the next page paints.

A page cannot fix it from outside. `SidebarNavigation` builds the `<a>` itself, so the app's only
recourse was to intercept `onNavigate`, `preventDefault`, and re-implement routing by hand — which
also means re-implementing the `metaKey || ctrlKey || shiftKey || button !== 0` guard, and that is
exactly how ⌘-click support gets lost in one app and not another.

## This register: thirteen sites

A **site** is one place the library turns an `href` into an element — so `Toast`'s `primary` and
`secondary` shapes are two (two distinct elements), while `Table`'s row action is one (`display: "link"`
and `"icon"` share a single resolved element). That definition is written down because the count was
not checked and drifted into three different answers — this table said "ten" over its rows,
`src/lib/link.tsx` said "nine", and `AGENTS.md` said "ten". Three counts means none of them was
being read.

`useLinkElement` (one link) or `useLinkResolver` (links built in a `.map()`):

| Component           | Sites                                                      |
| ------------------- | ---------------------------------------------------------- |
| `SidebarNavigation` | row · collapsed rail row · brand lockup                    |
| `HeaderNavigation`  | row · **brand lockup**                                     |
| `DropdownMenu`      | action item                                                |
| `Toast`             | action row — **both** the `primary` and `secondary` shapes |
| `Callout`           | action                                                     |
| `InlineBanner`      | action                                                     |
| `Table`             | row action (`display: "link"` and `"icon"`)                |
| `Breadcrumb`        | crumb                                                      |

`Button` is deliberately absent: it already takes `render` directly, which is where the whole
idiom came from.

### The twelfth site — `HeaderNavigation` under `secondary="tabs"`

Routed as of 2026-08-11, and recorded at length because of what it was. Under `secondary="tabs"` the
tier-2 rows are mapped to `TabItem[]`, a type that carried neither `href` nor `render`, so the
navigation was performed imperatively with `globalThis.location.assign(link.href)`. It was the one
navigation in `src/` that rendered no anchor at all: no ⌘-click, no middle-click, no "open in new
tab", no status-bar URL, and no `aria-current` (a `role="tab"` says `aria-selected`, which is not
"you are here"). Neither the provider's `link` nor a per-item `render` could reach it. Worse, the tab
list sets `activateOnFocus`, so **arrow-keying the strip fired a full document navigation on the
first keypress** — the tier could not be traversed by keyboard at all. And `onNavigate` was handed
`{} as React.MouseEvent`, so a caller following the documented interception pattern got
`TypeError: event.preventDefault is not a function`.

**How it was fixed.** `TabItem` gained a `render` channel — same shape and same name as
`NavLink.render` and `BreadcrumbItem.render` — and the tier now resolves every row through
`useLinkResolver`: `link.render` first, then the app-wide provider `link`, then a plain `<a href>`,
and a `<button>` when there is no destination. The `location.assign` is gone. `onNavigate` fires from
the anchor's own `onClick`, so it receives the REAL React event, and nothing re-checks
`defaultPrevented`: the navigation IS the anchor's default action, so `preventDefault()` stops it by
definition. A disabled row keeps Base UI's own `<button disabled>`, because "no destination ⇒ no
link" applies to `disabled` too.

The keyboard fix falls out of the same change rather than needing one of its own: `value` is a
controlled function of the route, so arrow-key focus now moves **without** moving the selection —
which is what a nav strip wants, since "you are here" must not change until you have arrived.

Six tests in `src/provider/Provider.test.tsx` cover this tier and the two sites below it, each one
verified to fail against the pre-fix source rather than merely to pass against the new one.

**The brand lockup was the one this register got wrong.** It shipped listed as a `SidebarNavigation`
site only, while `HeaderNavigation` rendered its wordmark as a hand-written `<a href={logoHref}>` —
so the single most-clicked control in a header stayed a full document load in every client-routed
app, in the one component whose whole job is navigation. Nothing caught it: the row above it was
converted and tested, and a bare anchor renders identically in a screenshot. Its three invariants
now have tests in `src/provider/Provider.test.tsx` — it routes through a configured `link`, it stays
a plain `<a href>` with no provider, and `logo` without `logoHref` renders no interactive element at
all.

## What it deliberately does not do

- **No wrapper, no extra DOM level.** The caller's element IS the row; `useRender` merges
  `className`, `aria-current`, the handler and the children onto it.
- **No modifier-key guard.** ⌘-click, middle-click and `target` belong to the element the caller
  supplied — `next/link` already handles them, and a second implementation inside the library
  would fight it. The guard stays only on the `onNavigate` fallback, where the library really is
  the one intercepting the click.
- **No router detection.** The library never imports, sniffs or special-cases a router.
- **No router for a destination the router does not own.** Even with a `link` configured, these
  stay a plain `<a>`:

  | Destination                                                       | Why                                                                                                                                                                                                                                     |
  | ----------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `target="_blank"` (anything but `_self`)                          | A new tab is a fresh document by definition — there is no client-side transition to make, so a router link buys nothing and still mounts prefetch/interception machinery for a navigation this document never does.                     |
  | `https://…`, `//cdn…`, `mailto:`, `tel:` — anything with a scheme | Not a route. Next's `<Link>` happens to degrade to an anchor; **React Router's `<Link to>` does not** — it resolves the string as a path, so `mailto:a@b.com` navigates to `/mailto:a@b.com`. Silently, and only in production routing. |
  | `#section` — a fragment-only jump                                 | Not a route change.                                                                                                                                                                                                                     |

  It is a prefix test on the string (`NOT_A_ROUTE` in `src/lib/link.tsx`), not a `new URL()`
  round-trip: an `href` may be a relative path with no base, and this runs per link per render.

- **Never a link without a destination.** A row with only `onClick` stays a `<button>`: an `<a>`
  with no `href` has no role, takes no focus and answers no Enter key. A **disabled** row also
  never takes the link form — an `<a>` has no disabled state, so it would stay clickable and
  navigate.

## Invariants a change here must keep

1. **`aria-current="page"` survives the swap.** It is the only thing that says "you are here" to a
   screen reader; colour says it to nobody. Invisible to a screenshot, total to a user.
2. **`target` / `rel` survive it too — in BOTH directions.** Toast clones them onto whatever the
   app returned (a new tab without `rel` leaks the referrer whichever element opens it), and it
   clones **only the keys the action actually declares**. `cloneElement` writes an explicit
   `undefined` straight over the element's own prop — a function component has no `defaultProps` to
   fall back to in React 19 — so a blanket `{ target: action.target }` STRIPS a `target` the app's
   own `link` renderer had set. Measured: with `link={({href}) => <Link href={href} target="_blank" />}`
   a nav row and a crumb kept `_blank` while a toast action silently lost it. One library, two
   answers, and nothing failed.
3. **A component with two link shapes routes both.** Toast's `secondary` action is a text link and
   its `primary` is a `<Button>`; the first rollout updated only one of them, and the test that
   caught it asserted the DOM element rather than a class.

## Where it lives

- **`src/lib/link.tsx`** — `LinkContext`, `LinkComponent`, `LinkProps`, `useLinkResolver`, `useLinkElement`, and
  `LinkOrButton` (the shared nav-row control: router link, `<a>`, or `<button>`, one `useRender`
  call so the three cannot drift).
- **`src/provider/Provider.tsx`** — `JenosizeUIProvider`, which publishes it.
- **`src/provider/Provider.test.tsx`** — one test per site, asserting the rendered element.
