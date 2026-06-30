import { Copy, Check } from "lucide-react";
import * as React from "react";

import { Button, cn } from "../../src";

export interface CodeBlockProps {
  code: string;
  language?: "tsx" | "bash";
  /** Layout/spacing only. */
  className?: string;
}

export function CodeBlock({ code, className }: CodeBlockProps) {
  const [copied, setCopied] = React.useState(false);

  const onCopy = React.useCallback(() => {
    void navigator.clipboard?.writeText(code);
    setCopied(true);
  }, [code]);

  React.useEffect(() => {
    if (!copied) return;
    const id = globalThis.setTimeout(() => setCopied(false), 1500);
    return () => globalThis.clearTimeout(id);
  }, [copied]);

  return (
    <div className={cn("relative", className)}>
      <pre className="overflow-x-auto rounded-lg border border-border bg-bg-subtle p-4 font-mono text-sm leading-relaxed text-fg">
        <code>{code}</code>
      </pre>
      <Button variant="secondary" size="sm" className="absolute top-2 right-2" leadingIcon={copied ? <Check /> : <Copy />} onClick={onCopy}>
        {copied ? "Copied" : "Copy"}
      </Button>
    </div>
  );
}
