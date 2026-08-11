import { cn } from "../../../lib/cn";
import { formatIn } from "../../../lib/date";
import { useLabels } from "../../../lib/labels";
import { Card } from "../../card/Card";
import { EventChip } from "../EventChip";
import { CALENDAR_LABELS } from "../labels";
import { DAY_NUMBER_TODAY, GRID_LINE, WEEKDAY_HEADER } from "../shared";

import type { CalendarEvent } from "../types";
import type { ViewProps } from "./shared";

/**
 * Agenda view — the honest mobile / list read of the same week.
 *
 * A `<dl>`: each day is a `<dt>` heading and its events a `<dd>`. Wrapped in `<Card padding="none">`
 * rather than replaced by one, so the Card owns the edge and fill while the `<dl>` keeps its
 * semantics (`<Card>` renders a `<div>`, and a `<div>` is not a legal child of `<dl>`). That is the
 * `surface:check` rule and the `card-migration-wrap-not-render` note.
 *
 * Days with nothing on them still get a heading. An agenda that silently skipped empty days would
 * make a quiet week look like a short one.
 */
export function AgendaView<E extends CalendarEvent>({ instance, size, focusRef }: ViewProps<E>) {
  const { config, layout, onEventClick } = instance;
  const { groups } = layout;
  // Views are rendered from inside `<Calendar>`, which republishes its own `labels` — so they read
  // the table rather than taking a prop each.
  const t = useLabels("calendar", CALENDAR_LABELS, undefined);

  const total = groups.reduce((sum, g) => sum + g.events.length, 0);

  if (total === 0) {
    return (
      <div ref={focusRef} className="min-w-0">
        <Card variant="subtle" padding="lg" className="text-center">
          <p className="text-sm text-tertiary">{t.agendaEmpty}</p>
        </Card>
      </div>
    );
  }

  return (
    <div ref={focusRef} className="min-w-0">
      <Card variant="outlined" padding="none">
        <dl className="m-0 flex flex-col">
          {groups.map((group, index) => (
            <div key={group.key} className={cn("flex min-w-0 flex-col gap-2 p-4 sm:flex-row sm:gap-6", index > 0 && cn("border-t", GRID_LINE))}>
              {/* Today is brand TEXT here, not the disc the other views wear: this heading prints
                  "5 Aug", and a disc around two tokens reads as a pill rather than as a date.
                  `WEEKDAY_HEADER` is shared, so the de-uppercasing lands here for free. */}
              <dt className="flex shrink-0 items-baseline gap-2 sm:w-32 sm:flex-col sm:gap-0.5">
                <span className={WEEKDAY_HEADER}>{formatIn(group.date, config.timeZone, "EEE", config.locale)}</span>
                <span className={cn("text-md font-semibold text-primary tabular-nums", group.key === todayKey(instance) && DAY_NUMBER_TODAY)}>
                  {formatIn(group.date, config.timeZone, "d MMM", config.locale)}
                </span>
              </dt>
              <dd className="m-0 flex min-w-0 flex-1 flex-col gap-1">
                {group.events.length === 0 ? (
                  <p className="text-sm text-quaternary">—</p>
                ) : (
                  group.events.map((event) => (
                    // `row`: the one variant that WRAPS rather than truncating, because an agenda has
                    // the width to give and a clipped title in a list is just a worse list.
                    <EventChip key={event.id} event={event} size={size} variant="row" config={config} onActivate={onEventClick} />
                  ))
                )}
              </dd>
            </div>
          ))}
        </dl>
      </Card>
    </div>
  );
}

/** The `dayKey` of the config's `now`, read off the layout's own days so nothing is recomputed. */
function todayKey<E extends CalendarEvent>(instance: ViewProps<E>["instance"]): string | undefined {
  return instance.layout.days.find((d) => d.today)?.key;
}

AgendaView.displayName = "AgendaView";
