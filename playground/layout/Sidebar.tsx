import { cn } from "../../src";
import { REGISTRY } from "../components-registry";
import { useHashRoute } from "../router";

import { SidebarLink } from "./SidebarLink";

export interface SidebarProps {
  open: boolean;
  onClose: () => void;
}

export function Sidebar({ open, onClose }: SidebarProps) {
  const route = useHashRoute();

  return (
    <>
      {open ? <div aria-hidden="true" onClick={onClose} className="fixed inset-0 z-30 bg-gray-950/40 md:hidden" /> : null}

      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-40 w-64 overflow-y-auto border-r border-border bg-bg-subtle px-4 py-6 transition-transform",
          "md:translate-x-0",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <a href="#/" onClick={onClose} className="mb-6 block px-3 font-sans text-lg font-semibold text-fg">
          jenosizeui
        </a>

        <nav className="flex flex-col gap-6">
          <div className="flex flex-col gap-1">
            <SidebarLink to="/" label="Overview" active={route === "/"} onNavigate={onClose} />
          </div>

          {REGISTRY.map((group) => (
            <div key={group.label} className="flex flex-col gap-1">
              <span className="px-3 pb-1 font-sans text-xs font-semibold tracking-wide text-fg-subtle uppercase">{group.label}</span>
              {group.items.map((item) => {
                const to = `/components/${item.slug}`;
                return <SidebarLink key={item.slug} to={to} label={item.title} active={route === to} soon={item.status === "todo"} onNavigate={onClose} />;
              })}
            </div>
          ))}

          <div className="flex flex-col gap-1 border-t border-border pt-4">
            <SidebarLink to="/legacy" label="All (legacy)" active={route === "/legacy"} onNavigate={onClose} />
          </div>
        </nav>
      </aside>
    </>
  );
}
