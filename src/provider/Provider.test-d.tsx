/**
 * Type-level gate for `JenosizeUIProvider.link` — runs under `pnpm typecheck`.
 *
 * **Every `@ts-expect-error` below MUST error.** The point is the router cookbook in
 * `docs/link-policy.md`: each entry there is a shape a real library ships, and this file pins that
 * `LinkComponent` accepts it. The stand-ins below mirror each router's DOCUMENTED prop signature —
 * they are not the packages themselves (none is a dependency here, and none should be), so this
 * proves the CONTRACT, not the integration.
 *
 * There are no runtime assertions; the file is never executed.
 */

import * as React from "react";

import { JenosizeUIProvider } from "./Provider";

import type { LinkComponent, LinkProps } from "../lib/link";

/* -------------------------------------------------------------------------- */
/*  Stand-ins, each matching one real library's prop signature                 */
/* -------------------------------------------------------------------------- */

/** `next/link`, `expo-router`, `wouter` — the destination is already called `href`, and the
 *  component is a `forwardRef`, which is exactly why the library renders it with `createElement`
 *  rather than calling it. */
const HrefLink = React.forwardRef<HTMLAnchorElement, { href: string; prefetch?: boolean } & React.AnchorHTMLAttributes<HTMLAnchorElement>>(function HrefLink(
  { href, prefetch, ...rest },
  ref
) {
  void prefetch;
  return <a ref={ref} href={href} {...rest} />;
});

/** `react-router` / `react-router-dom`, `@remix-run/react`, `gatsby` — the destination is `to`. */
function ToLink({ to, ...rest }: { to: string } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={to} {...rest} />;
}

/** `@tanstack/react-router` — `to` is narrowed to the registered route tree, so a bare `string`
 *  does not assign. The wrapper is where that cast lives; a per-item `render` keeps the typing. */
function TypedToLink({ to, ...rest }: { to: "/inbox" | "/members" } & React.AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={to} {...rest} />;
}

/* -------------------------------------------------------------------------- */
/*  Accepted: the component itself, when it already speaks `href`              */
/* -------------------------------------------------------------------------- */

export const bareComponent = <JenosizeUIProvider link={HrefLink} />;

/* A wrapper is a component too — for a router that names the destination differently, or to bake
 * in a per-app default. It must FORWARD its rest props or the merged className / `aria-current`
 * are dropped, which no type can catch. */
export const toWrapper = <JenosizeUIProvider link={({ href, ...rest }) => <ToLink to={href} {...rest} />} />;

export const typedToWrapper = <JenosizeUIProvider link={({ href, ...rest }) => <TypedToLink to={href as "/inbox"} {...rest} />} />;

export const withDefaults = <JenosizeUIProvider link={(props) => <HrefLink {...props} prefetch={false} />} />;

/* Assignable to the exported alias — what a consumer writes when they hoist the value. */
export const hoisted: LinkComponent = HrefLink;
export const hoistedWrapper: LinkComponent = ({ href, ...rest }: LinkProps) => <ToLink to={href} {...rest} />;

/* Omitting it entirely is the default — a plain `<a href>` at every site. */
export const noLink = <JenosizeUIProvider />;

/* -------------------------------------------------------------------------- */
/*  Rejected                                                                   */
/* -------------------------------------------------------------------------- */

export const rejectsAComponentThatCannotTakeHref = (
  // @ts-expect-error — `link` is handed an `href`; a component that does not accept one is not a link
  <JenosizeUIProvider link={ToLink} />
);

export const rejectsAnElement = (
  // @ts-expect-error — a COMPONENT, not an element: the library renders it per link, with each href
  <JenosizeUIProvider link={<HrefLink href="/inbox" />} />
);

export const rejectsATagName = (
  // @ts-expect-error — not a string tag: `createElement("a", …)` is already the default
  <JenosizeUIProvider link="a" />
);
