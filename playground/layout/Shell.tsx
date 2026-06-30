import * as React from "react";

import { Sidebar } from "./Sidebar";
import { Topbar } from "./Topbar";

export interface ShellProps {
  title: string;
  children: React.ReactNode;
}

/** App frame: fixed sidebar + sticky topbar + scrollable content outlet. */
export function Shell({ title, children }: ShellProps) {
  const [menuOpen, setMenuOpen] = React.useState(false);

  return (
    <div className="min-h-dvh bg-bg font-sans text-fg">
      <Sidebar open={menuOpen} onClose={() => setMenuOpen(false)} />
      <div className="md:pl-64">
        <Topbar title={title} onOpenMenu={() => setMenuOpen(true)} />
        <main className="mx-auto flex max-w-4xl flex-col gap-12 px-6 py-10">{children}</main>
      </div>
    </div>
  );
}
