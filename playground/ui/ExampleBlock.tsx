import * as React from "react";

import { cn } from "../../src";

import { CodeBlock } from "./CodeBlock";

export interface ExampleBlockProps {
  title: string;
  description?: React.ReactNode;
  /** Optional source shown in a CodeBlock beneath the preview. */
  code?: string;
  /** Horizontal alignment of the preview content. @default "start" */
  align?: "start" | "center";
  /** Layout/spacing only. */
  className?: string;
  children: React.ReactNode;
}

/** A titled docs example: heading + framed preview card + optional source.
 *  Replaces the playground's old inline `Section` helper. */
export function ExampleBlock({ title, description, code, align = "start", className, children }: ExampleBlockProps) {
  return (
    <section className={cn("flex flex-col gap-3", className)}>
      <div className="flex flex-col gap-1">
        <h3 className="text-lg font-semibold text-fg">{title}</h3>
        {description ? <p className="text-sm text-fg-muted">{description}</p> : null}
      </div>
      <div className={cn("flex flex-wrap items-end gap-4 rounded-lg border border-border bg-bg p-6", align === "center" && "justify-center")}>{children}</div>
      {code ? <CodeBlock code={code} /> : null}
    </section>
  );
}
