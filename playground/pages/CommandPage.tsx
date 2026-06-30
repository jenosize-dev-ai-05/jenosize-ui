import { CreditCard, LayoutDashboard, LogOut, Mail, Moon, Plus, Search, Settings, User } from "lucide-react";
import * as React from "react";

import { Button, Command, cn } from "../../src";
import { CodeBlock } from "../ui/CodeBlock";
import { ControlPanel } from "../ui/controls/ControlPanel";
import { ControlTextInput } from "../ui/controls/ControlTextInput";
import { ControlToggle } from "../ui/controls/ControlToggle";
import { Field } from "../ui/controls/Field";
import { SegmentedControl } from "../ui/controls/SegmentedControl";
import { ExampleBlock } from "../ui/ExampleBlock";
import { PageHeader } from "../ui/PageHeader";

import type { CommandSize } from "../../src";

/* ---------------------------------------------------------------- shared data */

type Action = {
  label: string;
  icon: React.ReactNode;
  shortcut?: string;
  keywords?: string[];
};

const NAVIGATION: readonly Action[] = [
  { label: "Go to dashboard", icon: <LayoutDashboard />, shortcut: "G D" },
  { label: "Go to profile", icon: <User />, shortcut: "G P" },
  { label: "Go to settings", icon: <Settings />, shortcut: "G S" },
  { label: "Go to billing", icon: <CreditCard />, shortcut: "G B", keywords: ["payment", "invoice", "plan"] },
];

const ACTIONS: readonly Action[] = [
  { label: "New document", icon: <Plus />, shortcut: "⌘N", keywords: ["create", "add"] },
  { label: "Invite teammate", icon: <Mail />, keywords: ["member", "user", "people"] },
  { label: "Toggle dark mode", icon: <Moon />, keywords: ["theme", "appearance"] },
  { label: "Sign out", icon: <LogOut />, keywords: ["logout", "leave"] },
];

const ALL_ACTIONS: readonly Action[] = [...NAVIGATION, ...ACTIONS];

/* ---------------------------------------------------------------- building blocks */

/** The fixed-look palette surface (inline Command.Root has no shell of its own). */
function PaletteCard({ children, fidelity, className }: { children: React.ReactNode; fidelity?: string; className?: string }) {
  return (
    <div className={cn("w-full max-w-xl overflow-hidden rounded-xl border border-border bg-bg shadow-sm", className)} data-fidelity={fidelity}>
      {children}
    </div>
  );
}

/** A keyboard-shortcut chip used on the modal trigger. */
function Kbd({ children, className }: { children: React.ReactNode; className?: string }) {
  return <kbd className={cn("rounded border border-border bg-bg-muted px-1.5 py-0.5 font-mono text-xs font-medium text-fg-muted", className)}>{children}</kbd>;
}

interface CommandGroupsProps {
  withIcons?: boolean;
  withShortcuts?: boolean;
  disabledLabel?: string;
  onRun?: (label: string) => void;
}

/** The shared Navigation + Actions clusters, reused inline and in the dialog. */
function CommandGroups({ withIcons = true, withShortcuts = true, disabledLabel, onRun }: CommandGroupsProps) {
  const item = (a: Action) => (
    <Command.Item
      key={a.label}
      icon={withIcons ? a.icon : undefined}
      shortcut={withShortcuts ? a.shortcut : undefined}
      keywords={a.keywords}
      disabled={a.label === disabledLabel}
      onSelect={() => onRun?.(a.label)}
    >
      {a.label}
    </Command.Item>
  );

  return (
    <>
      <Command.Group heading="Navigation">{NAVIGATION.map(item)}</Command.Group>
      <Command.Separator />
      <Command.Group heading="Actions">{ACTIONS.map(item)}</Command.Group>
    </>
  );
}

interface ActionPaletteProps {
  size?: CommandSize;
  loop?: boolean;
  placeholder?: string;
  withIcons?: boolean;
  withShortcuts?: boolean;
  disabledLabel?: string;
  emptyText?: string;
  fidelity?: string;
  className?: string;
  onRun?: (label: string) => void;
}

/** A complete inline palette: surface + Input + List + grouped items (real fuzzy filtering). */
function ActionPalette({
  size,
  loop,
  placeholder = "Type a command or search…",
  withIcons,
  withShortcuts,
  disabledLabel,
  emptyText = "No results found.",
  fidelity,
  className,
  onRun,
}: ActionPaletteProps) {
  return (
    <PaletteCard fidelity={fidelity} className={className}>
      <Command.Root size={size} loop={loop}>
        {/* Inline palettes must not steal focus on mount — autoFocus is for the modal. */}
        <Command.Input autoFocus={false} placeholder={placeholder} />
        <Command.List>
          <Command.Empty>{emptyText}</Command.Empty>
          <CommandGroups withIcons={withIcons} withShortcuts={withShortcuts} disabledLabel={disabledLabel} onRun={onRun} />
        </Command.List>
      </Command.Root>
    </PaletteCard>
  );
}

/* ---------------------------------------------------------------- modal (⌘K) */

/** Discoverable ⌘K launcher: trigger button + global keydown + Command.Dialog. */
function CommandMenu() {
  const [open, setOpen] = React.useState(false);
  const [last, setLast] = React.useState<string | null>(null);

  // ⌘K / Ctrl+K toggles the palette (the shortcut is wired here, not by `shortcut`).
  React.useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "k" || (!e.metaKey && !e.ctrlKey)) return;
      e.preventDefault();
      setOpen((o) => !o);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  // Close, then run — keeps the palette feeling instant.
  const run = (label: string) => {
    setOpen(false);
    setLast(label);
  };

  return (
    <div className="flex w-full flex-col items-start gap-3" data-fidelity="dialog">
      <Button variant="secondary" leadingIcon={<Search />} trailingIcon={<Kbd className="ml-2">⌘K</Kbd>} onClick={() => setOpen(true)}>
        Search or jump to…
      </Button>

      <p className="text-sm text-fg-muted">
        {last ? (
          <>
            Last run: <span className="font-medium text-fg">{last}</span>
          </>
        ) : (
          <>
            Press <Kbd>⌘K</Kbd> (or <Kbd>Ctrl K</Kbd>) anywhere to open.
          </>
        )}
      </p>

      <Command.Dialog open={open} onOpenChange={(o) => setOpen(o)} label="Command palette">
        <Command.Input placeholder="Type a command or search…" />
        <Command.List>
          <Command.Empty>No results found.</Command.Empty>
          <CommandGroups onRun={run} />
        </Command.List>
      </Command.Dialog>
    </div>
  );
}

/* ---------------------------------------------------------------- loading */

/** A palette frozen in the pending state, so the skeleton rows are always visible. */
function LoadingPalette() {
  return (
    <PaletteCard fidelity="loading">
      <Command.Root>
        <Command.Input autoFocus={false} placeholder="Searching…" />
        <Command.List>
          <Command.Loading label="Loading results">
            <div className="flex flex-col gap-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-9 animate-pulse rounded-md bg-bg-muted" />
              ))}
            </div>
          </Command.Loading>
        </Command.List>
      </Command.Root>
    </PaletteCard>
  );
}

/** Live async demo: typing feeds a fake 600 ms request; Loading shows while pending. */
function AsyncPalette() {
  const [query, setQuery] = React.useState("");
  const [pending, setPending] = React.useState(false);
  const [results, setResults] = React.useState<readonly Action[]>([]);

  React.useEffect(() => {
    const q = query.trim().toLowerCase();
    if (q === "") {
      setPending(false);
      setResults([]);
      return;
    }
    setPending(true);
    const id = globalThis.setTimeout(() => {
      setResults(ALL_ACTIONS.filter((a) => a.label.toLowerCase().includes(q) || a.keywords?.some((k) => k.includes(q))));
      setPending(false);
    }, 600);
    return () => globalThis.clearTimeout(id);
  }, [query]);

  const idle = !pending && query.trim() === "";
  const noResults = !pending && query.trim() !== "" && results.length === 0;

  return (
    <PaletteCard>
      {/* shouldFilter={false}: we rank server-side and feed the items in directly. */}
      <Command.Root shouldFilter={false}>
        <Command.Input autoFocus={false} placeholder="Search actions…" value={query} onValueChange={setQuery} />
        <Command.List>
          {pending ? <Command.Loading>Searching…</Command.Loading> : null}
          {idle ? <div className="px-4 py-6 text-center text-sm text-fg-muted">Type to search actions…</div> : null}
          {noResults ? <div className="px-4 py-6 text-center text-sm text-fg-muted">No actions found.</div> : null}
          {!pending
            ? results.map((a) => (
                <Command.Item key={a.label} icon={a.icon} shortcut={a.shortcut}>
                  {a.label}
                </Command.Item>
              ))
            : null}
        </Command.List>
      </Command.Root>
    </PaletteCard>
  );
}

/* ---------------------------------------------------------------- playground */

type Cfg = {
  size: CommandSize;
  loop: boolean;
  placeholder: string;
};

const SIZE_OPTIONS = [
  { value: "sm", label: "sm" },
  { value: "md", label: "md" },
] as const;

/* The returned string is example source code, so the literal JSX braces
   (`icon={<User />}`, `keywords={[…]}`) are intentional, not real interpolation. */
/* eslint-disable unicorn/no-incorrect-template-string-interpolation */
function buildCommandCode(c: Cfg): string {
  const root: string[] = [];
  if (c.size !== "md") root.push(`size="${c.size}"`);
  if (c.loop) root.push("loop");
  const rootAttrs = root.length > 0 ? ` ${root.join(" ")}` : "";

  return `<Command.Root${rootAttrs}>
  <Command.Input placeholder="${c.placeholder}" />
  <Command.List>
    <Command.Empty>No results found.</Command.Empty>

    <Command.Group heading="Navigation">
      <Command.Item icon={<User />} shortcut="G P" onSelect={goToProfile}>
        Go to profile
      </Command.Item>
      <Command.Item icon={<Settings />} shortcut="G S" onSelect={goToSettings}>
        Go to settings
      </Command.Item>
    </Command.Group>

    <Command.Separator />

    <Command.Group heading="Actions">
      <Command.Item icon={<Plus />} shortcut="⌘N" keywords={["create", "add"]} onSelect={newDocument}>
        New document
      </Command.Item>
      <Command.Item icon={<Moon />} onSelect={toggleTheme}>
        Toggle dark mode
      </Command.Item>
    </Command.Group>
  </Command.List>
</Command.Root>`;
}
/* eslint-enable unicorn/no-incorrect-template-string-interpolation */

function CommandPlayground() {
  const [cfg, setCfg] = React.useState<Cfg>({
    size: "md",
    loop: false,
    placeholder: "Type a command or search…",
  });

  function set<K extends keyof Cfg>(key: K, value: Cfg[K]) {
    setCfg((c) => ({ ...c, [key]: value }));
  }

  const preview = <ActionPalette size={cfg.size} loop={cfg.loop} placeholder={cfg.placeholder} fidelity="inline" className="max-w-none" />;

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">Command playground</h3>
        <p className="text-sm text-fg-muted">Configure the inline palette and copy the code. Click in and type to fuzzy-filter.</p>
      </div>

      <div className="grid gap-6 rounded-xl border border-border bg-bg-subtle p-6 sm:grid-cols-[minmax(0,1fr)_280px]">
        <div className="flex min-h-[320px] items-start justify-center rounded-lg border border-border bg-bg p-6">{preview}</div>

        <ControlPanel>
          <Field label="Size">
            <SegmentedControl aria-label="Size" value={cfg.size} options={SIZE_OPTIONS} onChange={(v) => set("size", v)} />
          </Field>
          <ControlTextInput label="Placeholder" value={cfg.placeholder} onChange={(v) => set("placeholder", v)} />
          <ControlToggle label="Loop (wrap arrows)" checked={cfg.loop} onChange={(v) => set("loop", v)} />
        </ControlPanel>
      </div>

      <CodeBlock code={buildCommandCode(cfg)} />
    </section>
  );
}

/* ---------------------------------------------------------------- page */

export function CommandPage() {
  return (
    <div className="flex flex-col gap-12">
      <PageHeader
        title="Command"
        description="A ⌘K command palette: fuzzy-search over actions and pages with grouped results, leading icons, and trailing shortcut hints. cmdk owns the search/list engine; Base UI Dialog owns the modal shell. Use Command.Root inline (embedded in a page) or Command.Dialog as a global launcher."
        importLine={'import { Command } from "jenosizeui"'}
      />

      <CommandPlayground />

      <ExampleBlock
        title="Inline palette"
        description="Command.Root is the engine with no modal shell. Type to filter (fuzzy, case-insensitive), Up/Down to move the highlight, Enter to fire onSelect. cmdk auto-highlights the top match as the query changes."
      >
        <ActionPalette fidelity="inline" />
      </ExampleBlock>

      <ExampleBlock
        title="Modal dialog (⌘K)"
        description="Command.Dialog wraps the engine in a Base UI Dialog (backdrop, focus trap, scroll-lock, Esc/outside dismiss). It ships no trigger — wire the global ⌘K / Ctrl+K keydown yourself and drive open / onOpenChange. Select an item to close and run it."
      >
        <CommandMenu />
      </ExampleBlock>

      <ExampleBlock
        title="Groups & separators"
        description="Cluster items with Command.Group heading=… and split clusters with Command.Separator. Filtering narrows within each group and hides any group that ends up empty."
      >
        <ActionPalette fidelity="groups" placeholder="Filter actions…" />
      </ExampleBlock>

      <ExampleBlock
        title="Icons & shortcuts"
        description="Each item can carry a leading icon (tinted muted, sized to size) and a trailing shortcut hint. The shortcut is display-only — it renders the keys but never binds them."
      >
        <ActionPalette fidelity="icons" placeholder="Search commands…" />
      </ExampleBlock>

      <ExampleBlock
        title="Keywords (forgiving search)"
        description="keywords fold synonyms into fuzzy matching. Type “payment”, “theme”, or “invite” to surface items whose label doesn’t contain those words (Go to billing, Toggle dark mode, Invite teammate)."
      >
        <ActionPalette placeholder="Try “payment” or “theme”…" />
      </ExampleBlock>

      <ExampleBlock
        title="Empty state"
        description="Always render a Command.Empty so a filtered-to-nothing query is never silent. cmdk toggles it automatically when no item matches — type gibberish (e.g. “zzz”) to see it."
      >
        <ActionPalette fidelity="empty" placeholder="Type “zzz” for no match…" emptyText="No results found." />
      </ExampleBlock>

      <ExampleBlock
        title="Loading row"
        description="Command.Loading is a role=progressbar region for pending results — here frozen open with skeleton rows. Empty is suppressed while loading."
      >
        <LoadingPalette />
      </ExampleBlock>

      <ExampleBlock
        title="Loading state (async)"
        description="For server data, set shouldFilter={false}, fetch in the input’s onValueChange, and render Command.Loading while pending. Type a name to trigger the simulated 600 ms request."
      >
        <AsyncPalette />
      </ExampleBlock>

      <ExampleBlock
        title="Sizes"
        description="sm and md set item / heading density only (icon size, gaps, padding). There is no lg/xl and no width variant — the surface width is fixed."
      >
        <div className="flex w-full flex-col gap-6">
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">sm</span>
            <ActionPalette size="sm" placeholder="Small palette…" />
          </div>
          <div className="flex flex-col gap-2">
            <span className="text-sm font-medium text-fg-muted">md (default)</span>
            <ActionPalette size="md" placeholder="Medium palette…" fidelity="sizes" />
          </div>
        </div>
      </ExampleBlock>

      <ExampleBlock
        title="Disabled item"
        description="A disabled Command.Item is dimmed, takes no pointer events, and is skipped by arrow-key navigation — but keeps its DOM position so screen-reader counts stay stable. Here “Sign out” is disabled."
      >
        <ActionPalette fidelity="disabled" disabledLabel="Sign out" placeholder="Navigate — Sign out is disabled…" />
      </ExampleBlock>
    </div>
  );
}
