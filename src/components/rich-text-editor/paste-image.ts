/**
 * **Pasting a URL that is an image.**
 *
 * Sibling of `paste.ts`, and a different question: that file cleans pasted *markup*, this one decides
 * what a pasted *plain-text URL* becomes. They never overlap — `transformPastedHTML` runs on the
 * `text/html` payload, and everything here is about the paste that carries no HTML at all.
 *
 * **The `text/html` case already works and is deliberately not touched.** `Copy image` puts an
 * `<img src>` on the clipboard, and Tiptap's Image extension declares `img[src]:not([src^="data:"])`
 * as its parse rule (read from `@tiptap/extension-image` 3.30.1), so ProseMirror builds the node with
 * no help from us. The gap this file fills is `Copy image address`, the address bar, and every paste
 * out of Slack or Docs — a bare URL in `text/plain`, which Link's `autolink` turns into a link.
 *
 * **Why a network probe, and why it is not paranoia.** The obvious implementation sniffs the file
 * extension, and it fails the single most common case:
 *
 * ```
 * https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQWcByVuh6…&s
 * ```
 *
 * That is what Google Images gives you. The path is `/images`, there is no extension, and **nothing
 * in the string proves it is an image** — the same is true of every signed S3 link and most CDN
 * transforms. Only the network knows. So the classification is two-tier: a URL that names an image
 * extension is one synchronously, and any other `http(s)` URL is a *candidate* whose answer costs a
 * request.
 *
 * The cost is real and is the reason `pasteImageUrl` exists as an opt-out: pasting
 * `https://internal.corp/secret` fires a GET at it. Two things keep that as small as it can be —
 * `referrerPolicy = "no-referrer"`, so the request never says which page you pasted into, and the
 * per-editor memo below, so re-pasting a URL never asks twice.
 *
 * Internal — `RichTextEditor` is Tier A and ships no public parts.
 */

/**
 * Applied to `URL.pathname`, never to the raw string: the parser has already removed `?w=800` and
 * `#hash`, so the regex does not have to guess where the path stopped. `svg` is included — an SVG
 * loaded through `<img>` cannot run script, which is the only reason it would be unsafe.
 */
const IMAGE_EXTENSION = /\.(png|jpe?g|gif|webp|avif|svg)$/i;

/**
 * What a pasted string is:
 *
 * - `"image"` — an image, now, with no network call.
 * - `"probe"` — an `http(s)` URL that *might* be an image; only {@link probeImage} can say.
 * - `"no"` — not a single URL, or not one we would ever load.
 */
export type PastedUrlKind = "image" | "probe" | "no";

/**
 * Classify one pasted string. The ONE table — every decision about what gets loaded is here, and
 * nothing downstream re-derives a second answer from the string's shape (AGENTS §4).
 *
 * This is a full `new URL()` parse rather than the prefix test in `src/lib/link.tsx` (`NOT_A_ROUTE`).
 * That helper answers a different question — *"does the router own this href?"* — for a value that may
 * legitimately be relative. Here a relative path is a non-answer: an image needs an origin, and the
 * protocol has to be read rather than pattern-matched, because `data:`, `blob:` and `javascript:` all
 * have to lose.
 */
export function classifyPastedUrl(text: string): PastedUrlKind {
  const trimmed = text.trim();
  // A paragraph that happens to contain a URL is prose, not a URL paste. Any internal whitespace —
  // including the newline a multi-line copy ends with — disqualifies it.
  if (trimmed.length === 0 || /\s/.test(trimmed)) return "no";

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    // Relative, malformed, or a bare hostname. A bare hostname is deliberately NOT upgraded to
    // `https://` the way `normalizeHref` does for the link field: there the user typed it into a box
    // labelled "URL" and meant it, here they pasted a word.
    return "no";
  }

  // `data:` is refused here rather than downstream so the refusal can be REPORTED — the schema's
  // `allowBase64: false` drops it silently, which is the failure `hasBase64Image` exists to warn about.
  if (url.protocol !== "http:" && url.protocol !== "https:") return "no";

  return IMAGE_EXTENSION.test(url.pathname) ? "image" : "probe";
}

/**
 * Does a pasted payload carry a base64 image the schema will silently discard?
 *
 * Both halves of the clipboard are checked because both fail the same way and neither says so:
 * `allowBase64: false` makes the parse rule `img[src]:not([src^="data:"])`, so a screenshot pasted as
 * HTML is dropped by the parser, and a `data:` URL pasted as text is refused by
 * {@link classifyPastedUrl} above. Silent absorption is the thing AGENTS §4 forbids; the caller turns
 * this into a dev warning.
 */
export function hasBase64Image(text: string, html: string): boolean {
  return /^\s*data:image\//i.test(text) || /<img[^>]+src\s*=\s*["']?\s*data:image\//i.test(html);
}

/** One editor's probe: the in-flight requests, the answers already known, and the way to stop both. */
export interface ImageProbe {
  /** Resolves `true` when the URL loaded as an image. Never rejects — a failure IS an answer. */
  check(url: string): Promise<boolean>;
  /** Abort every in-flight probe and refuse any that start afterwards. Idempotent. */
  dispose(): void;
}

/**
 * Ask the network whether a URL is an image, by loading it the way the document would.
 *
 * `new Image()` rather than `fetch(…, { method: "HEAD" })` for one decisive reason: **a HEAD request
 * is subject to CORS and an `<img>` load is not.** Fetching cross-origin would fail on exactly the
 * CDNs this exists to support, and would fail in a way indistinguishable from "not an image". The
 * image loader has no such restriction — the browser only enforces CORS on *reading the pixels back*,
 * which nothing here does. For the same reason **`crossOrigin` is never set**: setting it opts into
 * the CORS check we are avoiding.
 *
 * `naturalWidth > 0` rather than a bare `load`: a zero-dimension load is the tracking-pixel case, and
 * a 1×1 GIF is not what the user meant to paste.
 */
export function createImageProbe(): ImageProbe {
  // Keyed by URL so re-pasting the same address never asks twice — and so a `no` stays `no` without a
  // second request. Bounded by how many distinct URLs one editor session pastes, which is small.
  const answered = new Map<string, boolean>();
  const pending = new Map<string, Promise<boolean>>();
  const controller = new AbortController();

  function load(url: string): Promise<boolean> {
    // Every server, and jsdom without a stub. `false` is the honest answer: the link stays a link.
    if (typeof Image === "undefined") return Promise.resolve(false);

    const { signal } = controller;
    return new Promise<boolean>((resolve) => {
      const probe = new Image();
      // Both listeners take the controller's `signal`, so aborting removes them — there is no manual
      // teardown that a later edit could forget to keep in step.
      probe.addEventListener("load", () => resolve(probe.naturalWidth > 0), { once: true, signal });
      probe.addEventListener("error", () => resolve(false), { once: true, signal });
      signal.addEventListener(
        "abort",
        () => {
          // Cancels the in-flight request in every engine that honours it, harmless where not.
          probe.src = "";
          resolve(false);
        },
        { once: true }
      );
      // Never leak which document the paste happened in. A probe is a request the USER did not ask
      // for, so it says as little as possible about them.
      probe.referrerPolicy = "no-referrer";
      probe.decoding = "async";
      // Last, so both handlers are attached before anything can fire.
      probe.src = url;
    });
  }

  return {
    async check(url) {
      if (controller.signal.aborted) return false;
      const known = answered.get(url);
      if (known !== undefined) return known;
      // A second paste of the same URL while the first is still in flight awaits that one request
      // rather than opening a second.
      const inFlight = pending.get(url);
      if (inFlight) return inFlight;

      const request = load(url);
      pending.set(url, request);
      try {
        const result = await request;
        // An aborted probe answered nothing, so it must not be remembered as a `false`.
        if (!controller.signal.aborted) answered.set(url, result);
        return result;
      } finally {
        pending.delete(url);
      }
    },
    dispose() {
      if (!controller.signal.aborted) controller.abort();
      pending.clear();
    },
  };
}
