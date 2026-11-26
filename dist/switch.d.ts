import * as React from 'react';
import { SwitchRoot } from '@base-ui/react/switch';

/** `md` = 36×20 track (the default; UUI's `sm`) · `lg` = 44×24 (UUI's `md`).
 *  There is no `sm` — see the NAMING note in `field/option-row.tsx`. */
type SwitchSize = "md" | "lg";
interface SwitchProps extends Omit<SwitchRoot.Props, "render" | "readOnly" | "uncheckedValue" | "inputRef" | "className" | "onCheckedChange"> {
    /** Track + thumb dimensions (`md` = 36×20, `lg` = 44×24). @default "md" */
    size?: SwitchSize;
    /** Optional text shown to the right of the track; associated to the switch and clickable to toggle. Omit and pass `aria-label` (or `aria-labelledby`, to point at a label the caller already renders) for a standalone switch. */
    label?: string;
    /** Optional supporting text rendered under the `label`. Clickable as part of the whole-row label (clicking it toggles the switch); not an accessible name — pair it with `label` (or `aria-label`). */
    hint?: React.ReactNode;
    /** Fires when the user toggles. `event` is the native event forwarded from Base UI. */
    onCheckedChange?: (checked: boolean, event: Event) => void;
    /** Wrap the switch + text in a bordered card whose border turns brand when checked. @default false */
    bordered?: boolean;
    /** **Layout/spacing only** (margin, width, flex/grid placement), merged via `cn()`; never restyles internals. */
    className?: string;
}
declare function Switch(props: SwitchProps): React.JSX.Element;

export { Switch, type SwitchProps, type SwitchSize };
