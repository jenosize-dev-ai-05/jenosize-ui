import * as React from "react";

import { cn } from "../../src";

export interface SectionNavItem {
  /** The `id` on the section heading this chip jumps to. */
  id: string;
  label: string;
}

export interface SectionNavProps {
  /**
   * The sections, in page order. Pass a **module-level const** — the active-section effect
   * re-subscribes whenever this identity changes, and an inline array changes it every render.
   */
  sections: readonly SectionNavItem[];
}

/**
 * A sticky in-page table of contents for a long demo page.
 *
 * Sits directly under the app `Topbar` (`sticky top-0 z-20 h-14`), so it takes `top-14` and a
 * lower `z` — and the document is the scroll container (`Shell` renders `<main>` in normal flow),
 * so plain `position: sticky` is all it needs.
 *
 * Horizontal, not a right rail: the pages long enough to want this (Table, Combobox, Select) are
 * exactly the ones whose previews need every pixel of width, and a rail would take 240 of them.
 *
 * The chips are `<button>`s, not `<a href="#id">`: the playground is a HASH router, so a fragment
 * link overwrites the route and navigates off the page instead of scrolling down it. They call
 * `scrollIntoView`, which honours the `scroll-mt-28` each target section carries to clear both
 * sticky bars.
 */
export function SectionNav({ sections }: SectionNavProps) {
  const [active, setActive] = React.useState(() => sections[0]?.id ?? "");

  // The observer's root is cropped to a BAND under the sticky chrome: 140px down (topbar 56 + this
  // bar ~44 + slack) to just under half the viewport. The active section is then the FIRST one in
  // document order that overlaps it — i.e. whoever owns the content at the top of the band, which
  // is what a table of contents is actually asking. Both margins matter: with the bottom cropped
  // past the top the rect inverts and nothing ever intersects.
  React.useEffect(() => {
    const elements = sections.map((section) => document.querySelector<HTMLElement>(`#${section.id}`)).filter((el): el is HTMLElement => el !== null);
    if (elements.length === 0) return;

    const crossing = new Set<string>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) crossing.add(entry.target.id);
          else crossing.delete(entry.target.id);
        }
        // Sections tile the page but the gaps between them do not — when the band lands in one,
        // nothing is crossing and the last answer is still the right one.
        const first = sections.find((section) => crossing.has(section.id));
        if (first) setActive(first.id);
      },
      { rootMargin: "-140px 0px -55% 0px" }
    );

    for (const el of elements) observer.observe(el);
    return () => observer.disconnect();
  }, [sections]);

  return (
    // `-mx-6 px-6` bleeds the rule to the content column's edges instead of stopping short of the
    // page gutter. Translucent + blur mirrors the Topbar it docks against.
    <nav aria-label="On this page" className="sticky top-14 z-10 -mx-6 border-b border-secondary bg-primary/85 px-6 py-2 backdrop-blur">
      <ul className="scrollbar-none flex gap-1 overflow-x-auto">
        {sections.map((section) => {
          const current = section.id === active;
          return (
            <li key={section.id}>
              <button
                type="button"
                aria-current={current ? "location" : undefined}
                // Instant, not smooth: this page is ~40,000px tall, and animating a 30,000px jump
                // is a long ride through content nobody asked to see.
                onClick={() => document.querySelector(`#${section.id}`)?.scrollIntoView({ behavior: "auto", block: "start" })}
                className={cn(
                  "block cursor-pointer rounded-lg px-2.5 py-1 text-sm font-medium whitespace-nowrap outline-focus-ring transition-colors",
                  "focus-visible:outline-2",
                  current ? "bg-brand-primary text-brand-secondary" : "text-tertiary hover:bg-secondary hover:text-primary"
                )}
              >
                {section.label}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
