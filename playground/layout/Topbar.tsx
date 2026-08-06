import { Button, ThemeToggle } from "../../src";
import { Menu01Icon } from "../../src/entries/icons";

export interface TopbarProps {
  title: string;
  onOpenMenu: () => void;
}

export function Topbar({ title, onOpenMenu }: TopbarProps) {
  return (
    <div className="sticky top-0 z-20 flex h-14 items-center justify-between gap-3 border-b border-secondary bg-primary/80 px-6 backdrop-blur">
      <div className="flex min-w-0 items-center gap-2">
        <Button variant="tertiary" size="sm" iconOnly leading={<Menu01Icon />} aria-label="Open navigation" className="md:hidden" onClick={onOpenMenu} />
        <span className="truncate font-sans text-sm font-medium text-tertiary">{title}</span>
      </div>
      <ThemeToggle size="sm" />
    </div>
  );
}
