/**
 * The deploy base, and the two functions that keep it out of everything else.
 *
 * In dev and under `vite preview` the base is `/`, so both functions are identities and nothing in
 * the app can tell this file exists. It exists for **GitHub Pages**, which serves the playground
 * from `/jenosize-ui/` — a project site cannot be served from the domain root.
 *
 * The reason it is needed at all is that the router reads `location.pathname` and writes `href`s
 * directly. Under a base, the browser reports `/jenosize-ui/components/button` and the app is
 * looking for `/components/button`: every route misses, and the deployed site shows Not found on
 * every deep link while working perfectly in dev. The split is deliberate and one-directional —
 * **route paths inside the app never carry the base** (so the registry, the sidebar's
 * `link.href.replace("/components/", "")` read-back, and every comparison stay unchanged), and the
 * base is added at exactly two edges: the `href` an anchor renders, and the URL pushed to history.
 */

/* Vite substitutes this at build time; the trailing slash is always present, and stripping it keeps
 * `withBase("/components/x")` from producing a double slash. */
const BASE = import.meta.env.BASE_URL.replace(/\/+$/, "");

/** A route path (`/components/button`) → the URL the browser should see. */
export function withBase(path: string): string {
  return `${BASE}${path}`;
}

/** A browser pathname → the route path the app matches on. */
export function stripBase(pathname: string): string {
  if (BASE === "") return pathname;
  if (pathname === BASE) return "/";
  return pathname.startsWith(`${BASE}/`) ? pathname.slice(BASE.length) : pathname;
}
