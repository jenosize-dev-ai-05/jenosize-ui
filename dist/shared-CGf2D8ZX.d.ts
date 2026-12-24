import { Popover } from '@base-ui/react/popover';
import * as React from 'react';

type PopoverSize = "sm" | "md" | "lg" | "panel";
/** A footer is a plain node, or a render-fn given a `close()` helper — the latter lets
 *  footer buttons dismiss the popover in BOTH controlled and uncontrolled (`trigger`)
 *  modes without a `Popover.Close` part. Same contract as `DialogFooter`. */
type PopoverFooter = React.ReactNode | ((close: () => void) => React.ReactNode);
type PopoverSide = "top" | "right" | "bottom" | "left";
type PopoverAlign = "start" | "center" | "end";
/**
 * What a trigger-less popover positions against.
 *
 * Derived from the primitive rather than re-typed, so an element, a ref, a getter and a virtual
 * element (a `{ getBoundingClientRect }` object — how you anchor to a text range) all stay legal
 * without this file owning that list.
 */
type PopoverAnchor = NonNullable<React.ComponentProps<typeof Popover.Positioner>["anchor"]>;

export type { PopoverAlign as P, PopoverAnchor as a, PopoverFooter as b, PopoverSide as c, PopoverSize as d };
