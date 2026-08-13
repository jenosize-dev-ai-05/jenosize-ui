/* The ONE place cookie syntax is written.
 *
 * A cookie is the only client-writable store a SERVER can read, which is the whole reason this file
 * exists: `localStorage` is invisible to `renderToString`, so a preference kept there can only be
 * applied after hydration — i.e. after the browser has already painted the server's HTML. Anything
 * that must be right in the FIRST BYTE lives here instead.
 *
 * Deliberately framework-free. `next/headers`, Remix's request jar and Express's `req.cookies` are
 * three different shapes, so this reads the two that cover all of them: a raw header string and
 * anything with a `.get()`. Importing a framework to parse `a=1; b=2` would be the tail wagging the
 * dog, and would put a peer dependency on a library that has none.
 *
 * NO React import, NO `"use client"` — this module has to be reachable from a server component.
 */

/**
 * Anywhere a cookie can be read from.
 *
 * - a **string** — `document.cookie` in the browser, or a raw `Cookie:` request header on a server;
 * - a **jar** — Next's `await cookies()`, or any object exposing `.get(name)`. The return is typed
 *   loosely (`{ value?: string }`) because every framework spells the rest of that record
 *   differently and we only ever want the value.
 */
export type CookieSource = string | { get(name: string): { value?: string } | undefined };

/** A year. Long enough that a preference outlives a holiday; short enough to expire an abandoned one. */
const MAX_AGE_SECONDS = 60 * 60 * 24 * 365;

/**
 * Read one cookie. Returns `undefined` when it is absent, whatever the source shape.
 *
 * The string branch parses rather than regex-matches a name, because `name` can legally be a
 * substring of another cookie's name OR of any value: `sidebar=false; app-sidebar=true` would match
 * a naive `/sidebar=([^;]*)/` against the WRONG entry, and only for the users who happen to have
 * both.
 */
export function readCookie(source: CookieSource, name: string): string | undefined {
  if (typeof source !== "string") return source.get(name)?.value;

  for (const part of source.split(";")) {
    const eq = part.indexOf("=");
    if (eq === -1) continue;
    if (part.slice(0, eq).trim() !== name) continue;
    try {
      return decodeURIComponent(part.slice(eq + 1).trim());
    } catch {
      // A value some other writer did not encode. Hand back what is there rather than nothing.
      return part.slice(eq + 1).trim();
    }
  }
  return undefined;
}

/**
 * Write one cookie from the browser. A no-op on a server, where `document` does not exist.
 *
 * `Path=/` because a UI preference is the whole app's, not one route's — the default path is the
 * CURRENT directory, so a cookie written on `/settings/roles` would be invisible on `/dashboard`
 * and the rail would read as "it forgot".
 *
 * `SameSite=Lax` so it still arrives on a top-level navigation INTO the app (which is exactly the
 * request whose HTML has to be right); `Strict` would drop it there and re-introduce the flash for
 * anyone arriving from a link.
 *
 * No `Secure`: a rail's collapse state is not a secret, and `Secure` on plain `http://localhost` is
 * not portable across browsers — it would break every local dev server to protect nothing.
 */
export function writeCookie(name: string, value: string): void {
  if (typeof document === "undefined") return;
  /* eslint-disable-next-line unicorn/no-document-cookie -- the rule prefers `cookieStore.set()`, which
     is not an option here: Safari does not ship it at all, and it is ASYNC — a preference written on
     a click must land before a navigation the same gesture may start. `document.cookie` is the one
     write that works everywhere, and this is the only place in the library that performs it. */
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${MAX_AGE_SECONDS}; SameSite=Lax`;
}
