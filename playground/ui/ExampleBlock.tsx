import { Moon, Sun, Copy, Check } from "lucide-react";
import * as React from "react";

import { Button, cn } from "../../src";

import { renderChildrenToCode } from "./childrenToCode";

export interface ExampleBlockProps {
  title: string;
  description?: React.ReactNode;
  /** Hand-authored source for the Code tab. Falls back to serializing `children`. */
  code?: string;
  /** Horizontal alignment of the preview content. @default "start" */
  align?: "start" | "center";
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
export function ExampleBlock({ title, description, code, align = "start", className, hero, children }: ExampleBlockProps) {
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
    <section className={cn("flex flex-col gap-3", className)}>
      <div className="flex items-start justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h3 className="text-lg font-semibold text-fg">{title}</h3>
          {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            variant="tertiary"
            size="sm"
            iconOnly
            aria-label={dark ? "Preview in light theme" : "Preview in dark theme"}
            onClick={toggleDark}
            leadingIcon={dark ? <Sun /> : <Moon />}
          >
            Toggle preview theme
          </Button>
          <Button
            variant="tertiary"
            size="sm"
            iconOnly
            aria-label={copied ? "Copied" : "Copy code"}
            onClick={onCopy}
            leadingIcon={copied ? <Check /> : <Copy />}
          >
            Copy code
          </Button>
          <div role="group" aria-label="View" className="inline-flex gap-0.5 rounded-lg border border-border p-0.5">
            {VIEWS.map((v) => {
              const active = v.value === view;
              return (
                <button
                  key={v.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setView(v.value)}
                  className={cn(
                    "cursor-pointer rounded-md px-2.5 py-1 font-sans text-sm font-medium transition-colors outline-none",
                    "focus-visible:ring-2 focus-visible:ring-ring",
                    active ? "bg-bg-muted text-fg shadow-sm" : "text-fg-muted hover:text-fg"
                  )}
                >
                  {v.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {view === "preview" ? (
        <div
          data-hero={hero ? "" : undefined}
          className={cn(
            "flex flex-wrap items-end gap-4 rounded-lg border border-border bg-bg p-6",
            dark && "dark",
            snapTheme && "[&_*]:!animate-none [&_*]:!transition-none",
            align === "center" && "justify-center"
          )}
        >
          {children}
        </div>
      ) : (
        <pre className="overflow-x-auto rounded-lg border border-border bg-bg-subtle p-4 font-mono text-sm leading-relaxed text-fg">
          <code>{source}</code>
        </pre>
      )}
    </section>
  );
}
