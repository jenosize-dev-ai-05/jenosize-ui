import * as React from "react";

import { Button, Card, cn } from "../../src";
import { CheckIcon, CopyIcon, MoonIcon, SunIcon } from "../../src/entries/icons";

import { BlockAnchor, slugify } from "./anchor";
import { renderChildrenToCode } from "./childrenToCode";
import { PROSE } from "./prose";

export interface ExampleBlockProps {
  title: string;
  description?: React.ReactNode;
  /** Hand-authored source for the Code tab. Falls back to serializing `children`. */
  code?: string;
  /** Horizontal alignment of the preview content. @default "start" */
  align?: "start" | "center";
  /** Controls that select WHICH example this block is showing — rendered between the header and
   *  the stage, and kept mounted across both tabs. The stage unmounts on the Code tab, so a switch
   *  living in `children` disappears exactly when the reader wants to point it somewhere else and
   *  re-read the source. A control that is part of the demo ITSELF (replay, a field to type into)
   *  still belongs in `children` — it has nothing to say while the source is up. Rendered as a
   *  column, so a caller composes its own rows. */
  controls?: React.ReactNode;
  /** Layout/spacing only. */
  className?: string;
  /** Mark this block's preview as the component's gallery hero (captured by `pnpm gallery`
   *  via `data-hero`). Pick the block that shows the visually-distinct variants — not size
   *  tiling, not the interactive Playground. One per page. */
  hero?: boolean;
  children: React.ReactNode;
}

type View = "preview" | "code";

const VIEWS: ReadonlyArray<{ value: View; label: string }> = [
  { value: "preview", label: "Preview" },
  { value: "code", label: "Code" },
];

/** A titled docs example: heading + per-block toolbar (theme · copy · Preview/Code)
 *  + a framed preview card that flips to source. Replaces the old inline `Section`. */
export function ExampleBlock({ title, description, code, align = "start", className, hero, controls, children }: ExampleBlockProps) {
  const [view, setView] = React.useState<View>("preview");
  const [dark, setDark] = React.useState(false);
  const [copied, setCopied] = React.useState(false);

  // Flipping this block's preview to `.dark` re-resolves every token, so any child
  // with `transition-colors` would ANIMATE the swap (e.g. a bordered card's border
  // sliding gray-800 → gray-200) — the "dark-then-light" flash. The global
  // ThemeProvider.applyTheme suppresses transitions during its flip; mirror that
  // here: hold `[&_*]:!transition-none` on the container for the commit that adds/
  // removes `.dark`, then release it on the next frame so live interactions still
  // animate. (Same fix shape as ThemeProvider's transition-suppression.)
  const [snapTheme, setSnapTheme] = React.useState(false);
  const toggleDark = React.useCallback(() => {
    setSnapTheme(true);
    setDark((d) => !d);
  }, []);
  React.useLayoutEffect(() => {
    if (!snapTheme) return;
    const id = requestAnimationFrame(() => setSnapTheme(false));
    return () => cancelAnimationFrame(id);
  }, [snapTheme]);

  // Serialize lazily — only pay the cost when the Code tab of an unauthored block shows.
  const source = code ?? (view === "code" ? renderChildrenToCode(children) : "");

  const onCopy = React.useCallback(() => {
    void navigator.clipboard?.writeText(code ?? renderChildrenToCode(children));
    setCopied(true);
  }, [code, children]);

  React.useEffect(() => {
    if (!copied) return;
    const id = globalThis.setTimeout(() => setCopied(false), 1500);
    return () => globalThis.clearTimeout(id);
  }, [copied]);

  return (
    <section id={slugify(title)} className={cn("flex scroll-mt-28 flex-col gap-3", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="group/anchor relative flex flex-col gap-1">
          <BlockAnchor id={slugify(title)} title={title} />
          <h3 className="text-lg font-semibold text-primary">{title}</h3>
          {description ? <p className={cn(PROSE, "text-sm text-tertiary")}>{description}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="tertiary"
            size="sm"
            iconOnly
            aria-label={dark ? "Preview in light theme" : "Preview in dark theme"}
            onClick={toggleDark}
            leading={dark ? <SunIcon /> : <MoonIcon />}
          >
            Toggle preview theme
          </Button>
          <Button
            variant="tertiary"
            size="sm"
            iconOnly
            aria-label={copied ? "Copied" : "Copy code"}
            onClick={onCopy}
            leading={copied ? <CheckIcon /> : <CopyIcon />}
          >
            Copy code
          </Button>
          <div role="group" aria-label="View" className="inline-flex gap-0.5 rounded-lg border border-secondary p-0.5">
            {VIEWS.map((v) => {
              const active = v.value === view;
              return (
                <button
                  key={v.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setView(v.value)}
                  className={cn(
                    "cursor-pointer rounded-lg px-2.5 py-1 font-sans text-sm font-medium transition-colors outline-none",
                    "focus-visible:ring-2 focus-visible:ring-focus-ring",
                    active ? "bg-tertiary text-primary shadow-sm" : "text-tertiary hover:text-primary"
                  )}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {controls ? <div className="flex flex-col gap-2">{controls}</div> : null}

      {view === "preview" ? (
        // Flat, never lifted: the stage is the page's own surface, so a `shadow` would make the demo
        // read as a floating object rather than as the backdrop the component sits on. Same call
        // StoryPlayground makes for its stage.
        <Card
          variant="outlined"
          padding="lg"
          data-hero={hero ? "" : undefined}
          className={cn(
            "flex flex-wrap items-end gap-4",
            dark && "dark",
            snapTheme && "[&_*]:!animate-none [&_*]:!transition-none",
            align === "center" && "justify-center"
          )}
        >
          {children}
        </Card>
      ) : (
        <Card variant="outlined" padding="none">
          <pre className="overflow-x-auto rounded-[inherit] p-4 font-mono text-sm leading-relaxed text-primary">
            <code>{source}</code>
          </pre>
        </Card>
      )}
    </section>
  );
}
