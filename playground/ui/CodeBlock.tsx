import * as React from "react";

import { Button, Card, cn } from "../../src";
import { CheckIcon, Copy01Icon } from "../../src/entries/icons";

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
    // `padding="none"` hands the gutter to the <pre>, which needs it on the SCROLLING box so the
    // padding travels with the content instead of stopping at the first overflow.
    <Card variant="outlined" padding="none" className={cn("relative", className)}>
      {/* pr-24 reserves the floating Copy button's footprint so long one-liners
          scroll clear of it instead of running underneath. */}
      <pre className="overflow-x-auto rounded-[inherit] p-4 pr-24 font-mono text-sm leading-relaxed text-primary">
        <code>{code}</code>
      </pre>
      <Button variant="secondary" size="sm" className="absolute top-2 right-2" leading={copied ? <CheckIcon /> : <Copy01Icon />} onClick={onCopy}>
        {copied ? "Copied" : "Copy"}
      </Button>
    </Card>
  );
}
