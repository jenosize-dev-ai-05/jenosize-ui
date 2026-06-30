import * as React from "react";

import { cn } from "../../../src";

export interface ControlPanelProps {
  children: React.ReactNode;
  /** Layout/spacing only. */
  className?: string;
}

/** Vertical stack of `Field`s for a live-preview playground. */
export function ControlPanel({ children, className }: ControlPanelProps) {
  return <div className={cn("flex flex-col gap-4", className)}>{children}</div>;
}
