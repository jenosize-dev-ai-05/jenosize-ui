import { Badge, cn } from "../../src";

export interface SidebarLinkProps {
  to: string;
  label: string;
  active: boolean;
  soon?: boolean;
  onNavigate?: () => void;
}

export function SidebarLink({ to, label, active, soon, onNavigate }: SidebarLinkProps) {
  return (
    <a
      href={`#${to}`}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(
        "flex items-center justify-between gap-2 rounded-md px-3 py-1.5 font-sans text-sm transition-colors outline-none",
        "focus-visible:ring-2 focus-visible:ring-focus-ring",
        active ? "bg-tertiary font-medium text-primary" : "text-tertiary hover:bg-quaternary hover:text-primary"
      )}
    >
      <span className="truncate">{label}</span>
      {soon ? (
        <Badge color="neutral" variant="subtle" size="sm">
          soon
        </Badge>
      ) : null}
    </a>
  );
}
