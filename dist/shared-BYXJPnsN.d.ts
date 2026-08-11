import * as React from 'react';

type PopoverSize = "sm" | "md" | "lg";
/** A footer is a plain node, or a render-fn given a `close()` helper — the latter lets
 *  footer buttons dismiss the popover in BOTH controlled and uncontrolled (`trigger`)
 *  modes without a `Popover.Close` part. Same contract as `DialogFooter`. */
type PopoverFooter = React.ReactNode | ((close: () => void) => React.ReactNode);
type PopoverSide = "top" | "right" | "bottom" | "left";
type PopoverAlign = "start" | "center" | "end";

export type { PopoverAlign as P, PopoverFooter as a, PopoverSide as b, PopoverSize as c };
