import { d as TagInputBaseProps } from './TagInput-CTJYOB4J.js';
export { T as TagInput, a as TagInputProps, b as TagInputSeparator, c as TagInputSize } from './TagInput-CTJYOB4J.js';
import * as React from 'react';

type TagInputOuterProps = TagInputBaseProps;
/** Tag input with removable pills rendered in a block BELOW the field.
 *  Type + Enter/comma to add; Backspace/ArrowLeft on an empty draft focuses the
 *  last pill (UUI roving model) — Delete/Backspace then removes it, ArrowRight
 *  returns to the input. */
declare function TagInputOuter(props: TagInputOuterProps): React.JSX.Element;

export { TagInputOuter, type TagInputOuterProps };
