import * as React from "react";

import { cn } from "../../src";
import { useAnchor, useRoute } from "../router";

/**
 * The `#` marker beside a block heading — a deep link to one story on a demo page.
 *
 * **The id is DERIVED from the title, never authored.** A `heading` prop nobody has to remember is
 * the only version of this that survives 63 pages: an opt-in id would be missing from exactly the
 * story a reader is hunting for, which is the problem it exists to solve.
 *
 * **The URL is an ORDINARY fragment** — `/components/color-picker#a-swatch-that-resolves-to-nothing`
 * — now that the route is a real path. _(It used to be a SECOND `#` inside the hash router's own
 * fragment, split by hand in `router.tsx`, because a plain `<a href="#id">` under a hash router
 * REPLACES the route and unmounts the page it was scrolling — `hash-router-kills-anchor-nav`. The
 * path router deletes that whole problem; the href below is just an href again.)_
 *
 * The effect is still needed even so, because the target may not exist yet on the first paint: a
 * `lazy()` page's Suspense boundary is still resolving when the browser makes its own attempt.
 *
 * It is still a real `<a>`, not a button: copy-link-address, middle-click and open-in-new-tab are
 * the whole point of a permalink, and a `<button>` has none of them.
 *
 * **Invisible at rest, on purpose.** `absolute` + `opacity-0` means it adds no layout box and paints
 * nothing until the group is hovered or it takes focus — so all 116 pixel baselines, which shoot
 * every page at rest, are untouched by putting one of these on every heading in the playground.
 */
export function BlockAnchor({ id, title }: { id: string; title: string }) {
  const path = useRoute();
  const anchor = useAnchor();

  /* Deep-link restore, and it lives HERE rather than in a page-level effect because only the block
   * knows its own id. `behavior: "auto"`: some pages are ~40,000px tall and animating the trip is a
   * long ride through content nobody asked to see. `block: "start"` lands on `scroll-mt-28`, which
   * clears the two stacked sticky bars — the same convention `SectionNav` established. */
  React.useEffect(() => {
    if (anchor !== id) return;
    // `querySelector`, not `getElementById` — `unicorn/prefer-query-selector`. The id is a slug of
    // `[a-z0-9-]` by construction, so there is nothing here to escape.
    document.querySelector(`#${id}`)?.scrollIntoView({ behavior: "auto", block: "start" });
  }, [anchor, id]);

  return (
    <a
      // `path` is carried rather than a bare `#id`, so copy-link-address yields the WHOLE permalink
      // — which is the only version of this a person can paste anywhere.
      href={`${path}#${id}`}
      aria-label={`Link to “${title}”`}
      className={cn(
        "absolute top-0.5 -left-5 font-mono text-md leading-6 font-normal text-quaternary opacity-0 transition-opacity",
        "group-hover/anchor:opacity-100 hover:text-brand-secondary focus-visible:opacity-100",
        "rounded-sm outline-focus-ring focus-visible:outline-2 focus-visible:outline-offset-2"
      )}
    >
      #
    </a>
  );
}

/**
 * A heading's title → its anchor id.
 *
 * Deliberately lossy and deliberately stable: the titles carry backticks, em dashes and curly
 * quotes, and a slug that kept them would be unreadable in a URL and would change the day a title
 * gains a comma. Two blocks on one page whose titles slugify the same share an id, which
 * `pnpm anchor:check` reports rather than tolerating — an ambiguous permalink scrolls to whichever
 * one mounted last, silently.
 */
export function slugify(title: string): string {
  return title
    .toLowerCase()
    .replaceAll(/[’']/gu, "")
    .replaceAll(/[^a-z0-9]+/gu, "-")
    .replaceAll(/^-+|-+$/gu, "");
}
