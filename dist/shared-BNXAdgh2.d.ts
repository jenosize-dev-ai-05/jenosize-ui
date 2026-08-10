import * as React from 'react';

type DialogSize = "sm" | "md" | "lg";
/** A footer is a plain node, or a render-fn given a `close()` helper — the latter
 *  lets footer buttons dismiss the dialog in BOTH controlled and uncontrolled
 *  (`trigger`) modes without a `Dialog.Close` part. */
type DialogFooter = React.ReactNode | ((close: () => void) => React.ReactNode);

export type { DialogFooter as D, DialogSize as a };
