import * as React from "react";

import { cn } from "../../src";

import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export interface ShellProps {
  title: string;
  /** Widen the content column for data-dense pages (registry `wide`). */
  wide?: boolean;
  children: React.ReactNode;
}

/** App frame: fixed sidebar + sticky topbar + scrollable content outlet. */
export function Shell({ title, wide = false, children }: ShellProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <div className="min-h-dvh bg-primary font-sans text-primary">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="md:pl-70">
        <Topbar title={title} onOpenMenu={() => setMenuOpen(true)} />
        <main className={cn("mx-auto flex flex-col gap-12 px-6 py-10", wide ? "max-w-[1600px]" : "max-w-4xl")}>{children}</main>
      </div>
    </div>
  );
}
