import type { CalendarEvent, CalendarSize } from "../types";
import type { UseCalendarResult } from "../use-calendar";
import type * as React from "react";

/**
 * What every view receives. **Only the instance ＋ presentational props** — the same exclusivity the
 * public `<Calendar>` holds, one level down, so a view can never grow its own data channel either.
 */
export interface ViewProps<E extends CalendarEvent> {
  instance: UseCalendarResult<E>;
  size: CalendarSize;
  showNowLine: boolean;
  /** The view's root, so `<Calendar>` can measure it and route the sticky warning through it. */
  focusRef?: React.Ref<HTMLDivElement>;
}
