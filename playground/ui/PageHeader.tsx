import * as React from "react";

import { CodeBlock } from "./CodeBlock";

export interface PageHeaderProps {
  title: string;
  description?: React.ReactNode;
  /** Optional import line shown as a small code block, e.g. `import { Avatar } from "jenosize-ui"`. */
  importLine?: string;
}

export function PageHeader({ title, description, importLine }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-3">
      <h1 className="text-display-sm font-semibold tracking-tight text-primary">{title}</h1>
      {description ? <p className="max-w-2xl text-md text-tertiary">{description}</p> : null}
      {/* w-fit: size to the one-liner (plus CodeBlock's reserved Copy-button
          padding) instead of clipping it at an arbitrary max-w. */}
      {importLine ? <CodeBlock code={importLine} className="w-fit max-w-full" /> : null}
    </header>
  );
}
